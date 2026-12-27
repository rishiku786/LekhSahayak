const cron = require('node-cron');
const Complaint = require('../models/Complaint');
const AuditLog = require('../models/AuditLog');
const { sendSlaBreachAlert } = require('../services/notifications');
const { buildEscalationKey } = require('../policy/complaintPolicy');

const MAX_NOTIFICATION_ATTEMPTS = 5;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const retryPendingEscalationNotifications = async (nowInput = new Date()) => {
  const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
  const complaintsWithPending = await Complaint.find({
    notificationIntents: {
      $elemMatch: {
        type: 'sla_breach',
        status: { $in: ['pending', 'failed'] },
        attempts: { $lt: MAX_NOTIFICATION_ATTEMPTS },
      },
    },
  });

  let sentCount = 0;
  let failedCount = 0;

  for (const complaint of complaintsWithPending) {
    const intents = (complaint.notificationIntents || []).filter(
      (i) => i.type === 'sla_breach' && ['pending', 'failed'].includes(i.status) && i.attempts < MAX_NOTIFICATION_ATTEMPTS
    );

    for (const intent of intents) {
      // Atomically claim delivery attempt so parallel ticks don't double-send
      const claimed = await Complaint.findOneAndUpdate(
        {
          _id: complaint._id,
          notificationIntents: {
            $elemMatch: {
              key: intent.key,
              status: { $in: ['pending', 'failed'] },
              attempts: intent.attempts,
            },
          },
        },
        {
          $inc: { 'notificationIntents.$.attempts': 1 },
        },
        { returnDocument: 'after' }
      );

      if (!claimed) continue;

      try {
        await sendSlaBreachAlert(claimed);
        await Complaint.updateOne(
          { _id: complaint._id, 'notificationIntents.key': intent.key },
          {
            $set: {
              'notificationIntents.$.status': 'sent',
              'notificationIntents.$.sentAt': now,
              'notificationIntents.$.lastError': null,
            },
          }
        );
        sentCount += 1;
      } catch (err) {
        await Complaint.updateOne(
          { _id: complaint._id, 'notificationIntents.key': intent.key },
          {
            $set: {
              'notificationIntents.$.status': 'failed',
              'notificationIntents.$.lastError': err.message || 'Notification delivery failed',
            },
          }
        );
        failedCount += 1;
      }
    }
  }

  return { sentCount, failedCount };
};

const runEscalationSweep = async (nowInput = new Date()) => {
  const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
  let slaEscalated = 0;
  let inactivityEscalated = 0;

  // ──────── 1. Standard SLA Breach (At or Past Deadline) ────────
  const breachedCandidates = await Complaint.find({
    status: { $in: ['Pending', 'In Progress'] },
    slaDeadline: { $lte: now },
    escalatedAt: null,
  });

  for (const candidate of breachedCandidates) {
    const escalationKey = buildEscalationKey(candidate._id, 'sla', candidate.slaDeadline);
    const committed = await Complaint.findOneAndUpdate(
      {
        _id: candidate._id,
        status: { $in: ['Pending', 'In Progress'] },
        slaDeadline: { $lte: now },
        escalatedAt: null,
        escalationKeys: { $ne: escalationKey },
      },
      {
        $set: {
          status: 'Escalated',
          escalatedAt: now,
          priority: 'Critical',
        },
        $addToSet: { escalationKeys: escalationKey },
        $push: {
          timeline: {
            status: 'Escalated',
            note: 'Auto-escalated by system due to SLA breach',
            actor: 'System (Scheduler)',
            timestamp: now,
          },
          notificationIntents: {
            key: escalationKey,
            type: 'sla_breach',
            status: 'pending',
            attempts: 0,
          },
        },
        $inc: { __v: 1 },
      },
      { returnDocument: 'after' }
    );

    if (!committed) continue;

    slaEscalated += 1;
    await AuditLog.create({
      action: 'complaint_escalated',
      actor: null,
      actorName: 'System Scheduler',
      targetType: 'complaint',
      targetId: committed.trackingId,
      details: 'Auto-escalated due to SLA breach past deadline',
    });
  }

  // ──────── 2. 7-Day Inactivity Escalation (To DC Office) ────────
  const sevenDaysAgo = new Date(now.getTime() - SEVEN_DAYS_MS);
  const inactiveCandidates = await Complaint.find({
    status: { $in: ['Pending', 'In Progress'] },
    updatedAt: { $lte: sevenDaysAgo },
    escalatedAt: null,
  });

  for (const candidate of inactiveCandidates) {
    const escalationKey = buildEscalationKey(candidate._id, 'inactivity7d', candidate.updatedAt);
    const committed = await Complaint.findOneAndUpdate(
      {
        _id: candidate._id,
        status: { $in: ['Pending', 'In Progress'] },
        updatedAt: { $lte: sevenDaysAgo },
        escalatedAt: null,
        escalationKeys: { $ne: escalationKey },
      },
      {
        $set: {
          status: 'Escalated',
          escalatedAt: now,
          priority: 'Critical',
        },
        $addToSet: { escalationKeys: escalationKey },
        $push: {
          timeline: {
            status: 'Escalated',
            note: 'System Note: Lower authorities did not update or resolve this for 7 days. Auto-escalated to Higher Authorities (DC Office).',
            actor: 'System (Scheduler)',
            timestamp: now,
          },
          notificationIntents: {
            key: escalationKey,
            type: 'sla_breach',
            status: 'pending',
            attempts: 0,
          },
        },
        $inc: { __v: 1 },
      },
      { returnDocument: 'after' }
    );

    if (!committed) continue;

    inactivityEscalated += 1;
    await AuditLog.create({
      action: 'complaint_escalated',
      actor: null,
      actorName: 'System Scheduler',
      targetType: 'complaint',
      targetId: committed.trackingId,
      details: 'Auto-escalated to DC Office due to 7 days of inactivity',
    });
  }

  // ──────── 3. Deliver / Retry Pending Escalation Notifications ────────
  const notifications = await retryPendingEscalationNotifications(now);

  return {
    slaEscalated,
    inactivityEscalated,
    notifications,
  };
};

const setupScheduler = () => {
  // Run every hour at minute 0
  const task = cron.schedule('0 * * * *', async () => {
    console.log('[Scheduler] Running SLA checker job...');
    try {
      await runEscalationSweep(new Date());
    } catch (error) {
      console.error('[Scheduler] Error running SLA checker:', error);
    }
  });

  console.log('[Scheduler] Job registered to run every hour.');
  return task;
};

module.exports = { setupScheduler, runEscalationSweep, retryPendingEscalationNotifications };
