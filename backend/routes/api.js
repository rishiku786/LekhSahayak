const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const router = express.Router();
const Complaint = require('../models/Complaint');
const AuditLog = require('../models/AuditLog');
const IdempotencyRecord = require('../models/IdempotencyRecord');
const User = require('../models/User');
const { processComplaint, detectLocationFromPhoto } = require('../agents/orchestrator');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');
const { complaintLimiter } = require('../middleware/rateLimiter');
const upload = require('../middleware/upload');
const {
  PRIORITIES,
  calculateSlaDeadline,
  canTransitionStatus,
  resolveUserDepartmentName,
  canAccessComplaint,
  serializePublicComplaint,
} = require('../policy/complaintPolicy');
const { sendStatusUpdate } = require('../services/notifications');

const STALE_PROCESSING_MS = Number(process.env.IDEMPOTENCY_STALE_MS) || 120000;
const IN_PROGRESS_POLL_ATTEMPTS = 20;
const IN_PROGRESS_POLL_DELAY_MS = 100;

let idempotencyIndexPromise = null;
const ensureIdempotencyIndexes = () => {
  if (!idempotencyIndexPromise) {
    idempotencyIndexPromise = IdempotencyRecord.init().catch((err) => {
      idempotencyIndexPromise = null;
      throw err;
    });
  }
  return idempotencyIndexPromise;
};

const cleanupUploadedFiles = (files) => {
  if (!Array.isArray(files) || files.length === 0) return;
  for (const file of files) {
    if (file && file.path) {
      try {
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      } catch (err) {
        console.error('[Upload Cleanup Error]:', err.message);
      }
    }
  }
};

const computeRequestHash = (req) => {
  const fileDigests = (req.files || []).map((file) => {
    const fileBytes = fs.readFileSync(file.path);
    return {
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      sha256: crypto.createHash('sha256').update(fileBytes).digest('hex'),
    };
  });

  const canonical = JSON.stringify({
    message: typeof req.body?.message === 'string' ? req.body.message.trim() : '',
    lat: req.body?.lat !== undefined && req.body?.lat !== null ? String(req.body.lat) : null,
    lng: req.body?.lng !== undefined && req.body?.lng !== null ? String(req.body.lng) : null,
    locationText: typeof req.body?.locationText === 'string' ? req.body.locationText.trim() : '',
    files: fileDigests,
  });

  return crypto.createHash('sha256').update(canonical).digest('hex');
};

const applyMassOutageClustering = async (complaint) => {
  try {
    if (complaint.location && !complaint.location.toLowerCase().includes('unknown')) {
      const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
      const similarComplaints = await Complaint.find({
        problemType: complaint.problemType,
        department: complaint.department,
        location: complaint.location,
        createdAt: { $gte: fortyEightHoursAgo }
      });

      if (similarComplaints.length >= 3) {
        console.log(`[Clustering] Detected Mass Outage! Found ${similarComplaints.length} complaints for ${complaint.problemType} at ${complaint.location}`);
        for (const comp of similarComplaints) {
          if (!comp.isMassOutage) {
            comp.isMassOutage = true;
            comp.priority = 'Critical';
            comp.priorityScore = 100;
            comp.timeline.push({
              status: comp.status,
              note: 'System Auto-Escalated: Mass Outage Detected in area due to multiple reports.',
              actor: 'System (Cluster AI)'
            });
            await comp.save();
          }
        }
      }
    }
  } catch (clusterErr) {
    console.error('[Clustering Error]:', clusterErr);
  }
};

const ensureCreatedAuditLog = async (complaint, req) => {
  const existingAudit = await AuditLog.findOne({
    action: 'complaint_created',
    targetType: 'complaint',
    targetId: complaint.trackingId,
  });
  if (existingAudit) return existingAudit;

  return AuditLog.create({
    action: 'complaint_created',
    targetType: 'complaint',
    targetId: complaint.trackingId,
    actor: req.user ? req.user._id : null,
    actorName: req.user ? req.user.name : 'Unknown Citizen',
    details: `New complaint filed: ${complaint.problemType}`,
    ipAddress: req.ip,
  });
};

// Helper to construct image URLs
const getFileUrl = (req, filename, type) => {
  return `${req.protocol}://${req.get('host')}/uploads/${type}/${filename}`;
};

// Post a new complaint
router.post('/complaint', optionalAuth, complaintLimiter, upload.array('images', 5), async (req, res) => {
  let idempotencyRecord = null;
  let idempotencyStatusFinalized = false;

  try {
    const { message, lat, lng, locationText } = req.body;
    const imagePaths = req.files ? req.files.map(f => f.path) : [];

    // Message ya images mein se kuch toh hona chahiye
    if (!message && imagePaths.length === 0) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({ error: 'Kripya apni samasya likhein ya photo upload karein' });
    }

    // Optional Idempotency handling
    const rawKey = req.get('Idempotency-Key') || req.body?.idempotencyKey;
    const idempotencyKey = typeof rawKey === 'string' ? rawKey.trim() : '';

    if (idempotencyKey) {
      if (idempotencyKey.length > 255) {
        cleanupUploadedFiles(req.files);
        return res.status(400).json({ error: 'Idempotency-Key must be 255 characters or fewer.' });
      }

      let scope;
      if (req.user) {
        scope = `user:${req.user._id.toString()}`;
      } else {
        const rawGuestCtx = req.get('X-Guest-Submission-Context') || req.body?.guestContext;
        const guestCtx = typeof rawGuestCtx === 'string' ? rawGuestCtx.trim() : '';
        if (!guestCtx) {
          cleanupUploadedFiles(req.files);
          return res.status(400).json({
            error: 'Guest idempotent requests require X-Guest-Submission-Context header or guestContext field.',
          });
        }
        scope = `guest:${guestCtx}`;
      }

      await ensureIdempotencyIndexes();
      const requestHash = computeRequestHash(req);

      try {
        idempotencyRecord = await IdempotencyRecord.create({
          scope,
          key: idempotencyKey,
          requestHash,
          status: 'processing',
          processingStartedAt: new Date(),
        });
      } catch (reserveErr) {
        if (reserveErr.code !== 11000) throw reserveErr;

        let existing = await IdempotencyRecord.findOne({ scope, key: idempotencyKey });
        if (!existing) {
          cleanupUploadedFiles(req.files);
          return res.status(409).json({ error: 'Idempotency reservation conflict. Please retry.' });
        }

        if (existing.requestHash !== requestHash) {
          cleanupUploadedFiles(req.files);
          return res.status(409).json({
            error: 'Idempotency-Key cannot be reused with different request content.',
          });
        }

        if (existing.status === 'processing') {
          const startedAt = existing.processingStartedAt ? new Date(existing.processingStartedAt).getTime() : 0;
          const isStale = Date.now() - startedAt > STALE_PROCESSING_MS;
          if (!isStale) {
            for (let attempt = 0; attempt < IN_PROGRESS_POLL_ATTEMPTS; attempt += 1) {
              await new Promise((resolve) => setTimeout(resolve, IN_PROGRESS_POLL_DELAY_MS));
              existing = await IdempotencyRecord.findOne({ scope, key: idempotencyKey });
              if (!existing || existing.status !== 'processing') break;
            }
          }
        }

        if (existing && existing.status === 'completed') {
          cleanupUploadedFiles(req.files);
          res.set('X-Idempotent-Replay', 'true');
          return res.status(existing.responseStatus || 201).json(existing.responseBody);
        }

        if (existing && existing.status === 'processing') {
          const startedAt = existing.processingStartedAt ? new Date(existing.processingStartedAt).getTime() : 0;
          if (Date.now() - startedAt <= STALE_PROCESSING_MS) {
            cleanupUploadedFiles(req.files);
            res.set('Retry-After', '2');
            return res.status(409).json({
              error: 'Request with this Idempotency-Key is currently in progress. Please retry shortly.',
            });
          }
        }

        if (existing) {
          idempotencyRecord = await IdempotencyRecord.findOneAndUpdate(
            {
              _id: existing._id,
              requestHash,
              $or: [
                { status: 'failed' },
                { status: 'processing', processingStartedAt: { $lt: new Date(Date.now() - STALE_PROCESSING_MS) } },
              ],
            },
            { $set: { status: 'processing', processingStartedAt: new Date(), lastError: null } },
            { returnDocument: 'after' }
          );
        }

        if (!idempotencyRecord) {
          cleanupUploadedFiles(req.files);
          res.set('Retry-After', '2');
          return res.status(409).json({
            error: 'Concurrent retry in progress for this Idempotency-Key. Please retry shortly.',
          });
        }
      }
    }

    // Crash-after-save recovery: if complaint was already saved on an earlier interrupted attempt
    let savedComplaint = null;
    if (idempotencyRecord && idempotencyRecord.trackingId) {
      savedComplaint = await Complaint.findOne({ trackingId: idempotencyRecord.trackingId });
    }

    if (savedComplaint) {
      cleanupUploadedFiles(req.files);
      await ensureCreatedAuditLog(savedComplaint, req);
      const replayBody = {
        success: true,
        message: 'Complaint submitted successfully',
        trackingId: savedComplaint.trackingId,
        isDuplicate: Boolean(savedComplaint.isDuplicate),
      };
      await IdempotencyRecord.updateOne(
        { _id: idempotencyRecord._id },
        {
          $set: {
            status: 'completed',
            complaintId: savedComplaint._id,
            trackingId: savedComplaint.trackingId,
            responseStatus: 201,
            responseBody: replayBody,
            lastError: null,
          },
        }
      );
      idempotencyStatusFinalized = true;
      res.set('X-Idempotent-Replay', 'true');
      return res.status(201).json(replayBody);
    }

    // Process image uploads
    const imageUrls = req.files ? req.files.map(file => getFileUrl(req, file.filename, 'complaints')) : [];

    // Reuse durable processing state on retry if AI/geocoding already succeeded
    let processedData = idempotencyRecord?.processedResult || null;
    if (!processedData) {
      const citizenMeta = req.user ? { name: req.user.name, email: req.user.email, phone: req.user.phone } : null;
      processedData = await processComplaint(message || '', lat || null, lng || null, imagePaths, locationText || null, citizenMeta);

      if (idempotencyRecord) {
        await IdempotencyRecord.updateOne(
          { _id: idempotencyRecord._id },
          {
            $set: {
              processedResult: processedData,
              trackingId: processedData.trackingId,
            },
          }
        );
      }
    }

    const isDuplicate = Boolean(processedData.isDuplicate);

    const metadata = {
      citizen: req.user ? req.user._id : null,
      images: imageUrls,
      coordinates: {
        lat: lat ? parseFloat(lat) : null,
        lng: lng ? parseFloat(lng) : null,
      },
      ...processedData
    };

    try {
      const newComplaint = new Complaint(metadata);
      savedComplaint = await newComplaint.save();
    } catch (saveErr) {
      if (saveErr.code === 11000 && processedData.trackingId) {
        savedComplaint = await Complaint.findOne({ trackingId: processedData.trackingId });
        if (!savedComplaint) throw saveErr;
        cleanupUploadedFiles(req.files);
      } else {
        throw saveErr;
      }
    }

    await applyMassOutageClustering(savedComplaint);
    await ensureCreatedAuditLog(savedComplaint, req);

    const responseBody = {
      success: true,
      message: 'Complaint submitted successfully',
      trackingId: savedComplaint.trackingId,
      isDuplicate
    };

    if (idempotencyRecord) {
      await IdempotencyRecord.updateOne(
        { _id: idempotencyRecord._id },
        {
          $set: {
            status: 'completed',
            complaintId: savedComplaint._id,
            trackingId: savedComplaint.trackingId,
            responseStatus: 201,
            responseBody,
            lastError: null,
          },
        }
      );
      idempotencyStatusFinalized = true;
    }

    res.status(201).json(responseBody);

  } catch (error) {
    cleanupUploadedFiles(req.files);

    if (idempotencyRecord && !idempotencyStatusFinalized) {
      try {
        await IdempotencyRecord.updateOne(
          { _id: idempotencyRecord._id },
          { $set: { status: 'failed', lastError: error.message } }
        );
      } catch (markErr) {
        console.error('[Idempotency Mark Failed Error]:', markErr.message);
      }
    }

    if (error.isValidationError) {
      return res.status(400).json({
        error: error.message || 'Invalid complaint',
        category: error.category || 'invalid',
        rejected: true
      });
    }

    if (error.isProviderError) {
      console.error('Provider unavailability during complaint submission:', error.message);
      return res.status(503).json({
        error: 'External AI or location service timed out or is temporarily unavailable. Please retry.',
      });
    }

    console.error('Error processing complaint:', error);
    res.status(500).json({ error: error.message || 'Failed to process complaint' });
  }
});

// Admin endpoint to get filtered complaints based on role (supports optional status filter & bounded pagination)
router.get('/admin/complaints', authenticate, authorize('officer', 'department_head', 'super_admin'), async (req, res) => {
  try {
    let query = {};
    const { role, _id } = req.user;
    const { status, priority, page, limit } = req.query;
    const resolvedDept = await resolveUserDepartmentName(req.user);

    if (role === 'department_head') {
      if (!resolvedDept) {
        return res.status(200).json([]);
      }
      query.department = resolvedDept;
    } else if (role === 'officer') {
      if (resolvedDept) {
        query.$or = [
          { assignedOfficer: _id, department: resolvedDept },
          { department: resolvedDept, assignedOfficer: null }
        ];
      } else {
        query.assignedOfficer = _id;
      }
    }
    // Super admin sees everything (query left as empty object)

    if (status && status !== 'All') query.status = status;
    if (priority && priority !== 'All') query.priority = priority;

    const findQuery = Complaint.find(query)
      .populate('citizen', 'name email phone')
      .populate('assignedOfficer', 'name email')
      .sort({ createdAt: -1, _id: -1 });

    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
      const [complaints, total] = await Promise.all([
        findQuery.skip((pageNum - 1) * limitNum).limit(limitNum),
        Complaint.countDocuments(query),
      ]);
      res.set('X-Total-Count', String(total));
      res.set('X-Page', String(pageNum));
      res.set('X-Limit', String(limitNum));
      res.set('X-Total-Pages', String(Math.ceil(total / limitNum)));
      return res.status(200).json(complaints);
    }

    const complaints = await findQuery;
    res.status(200).json(complaints);
  } catch (error) {
    console.error('Filter error:', error);
    res.status(500).json({ error: 'Failed to fetch complaints' });
  }
});

// Admin check for duplicate complaints based on problemType & department
// NOTE: This must come BEFORE /complaint/:trackingId to avoid being swallowed by the param route
router.get('/complaint/check-duplicate', authenticate, authorize('officer', 'department_head', 'super_admin'), async (req, res) => {
  try {
    const { problemType, department, excludeId } = req.query;
    if (!problemType || !department) {
      return res.status(400).json({ error: 'problemType and department required' });
    }

    if (req.user.role !== 'super_admin') {
      const resolvedDept = await resolveUserDepartmentName(req.user);
      if (!resolvedDept || resolvedDept !== department) {
        return res.status(403).json({ error: 'Not authorized to inspect duplicates for another department.' });
      }
    }

    const query = {
      problemType,
      department,
      status: { $in: ['Pending', 'In Progress'] }
    };

    if (excludeId) {
      query._id = { $ne: excludeId };
    }

    const duplicates = await Complaint.find(query).limit(5);
    res.status(200).json(duplicates);
  } catch (error) {
    res.status(500).json({ error: 'Failed to check duplicates' });
  }
});

// Citizen/Public endpoint to check their specific complaint (staff of same dept/super_admin receive staff view; public receives redacted view)
router.get('/complaint/:trackingId', optionalAuth, async (req, res) => {
  try {
    const complaint = await Complaint.findOne({ trackingId: req.params.trackingId })
      .populate('assignedOfficer', 'name')
      .populate('citizen', 'name');

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found' });
    }

    if (req.user && ['officer', 'department_head', 'super_admin'].includes(req.user.role)) {
      const resolvedDept = await resolveUserDepartmentName(req.user);
      if (canAccessComplaint(req.user, complaint, resolvedDept, 'read')) {
        return res.status(200).json(complaint);
      }
    }

    res.status(200).json(serializePublicComplaint(complaint));
  } catch (error) {
    res.status(500).json({ error: 'Failed to find tracking ID' });
  }
});

// Admin endpoint to push updates and emit via socket
router.put('/admin/complaint/:id', authenticate, authorize('officer', 'department_head', 'super_admin'), async (req, res) => {
  try {
    const { status, expectedStatus, expectedVersion } = req.body;

    const complaintDetails = await Complaint.findById(req.params.id);
    if (!complaintDetails) {
      return res.status(404).json({ error: 'Complaint not found' });
    }

    const resolvedDept = await resolveUserDepartmentName(req.user);
    if (!canAccessComplaint(req.user, complaintDetails, resolvedDept, 'update')) {
      return res.status(403).json({ error: 'Not authorized to update complaints outside your department or assignment.' });
    }

    if (expectedStatus !== undefined && complaintDetails.status !== expectedStatus) {
      return res.status(409).json({ error: `Status mismatch: expected '${expectedStatus}', found '${complaintDetails.status}'.` });
    }
    if (expectedVersion !== undefined && complaintDetails.__v !== Number(expectedVersion)) {
      return res.status(409).json({ error: 'Complaint version conflict. Please refresh and retry.' });
    }

    // Only update status if provided
    if (status && status !== complaintDetails.status) {
      if (['Resolved', 'Closed'].includes(complaintDetails.status) && status !== 'Closed') {
        return res.status(409).json({ error: `Complaint is already '${complaintDetails.status}' and cannot be reopened.` });
      }

      const transition = canTransitionStatus(complaintDetails.status, status, req.user.role);
      if (!transition.allowed) {
        return res.status(400).json({ error: transition.reason });
      }

      const previousStatus = complaintDetails.status;
      const updated = await Complaint.findOneAndUpdate(
        {
          _id: complaintDetails._id,
          status: previousStatus,
          __v: complaintDetails.__v,
        },
        {
          $set: { status },
          $push: {
            timeline: {
              status,
              note: `Status updated to ${status}`,
              actor: req.user.name,
            },
          },
          $inc: { __v: 1 },
        },
        { returnDocument: 'after' }
      );

      if (!updated) {
        return res.status(409).json({ error: 'Complaint was updated concurrently. Please refresh and retry.' });
      }

      await AuditLog.create({
        action: 'status_changed',
        actor: req.user._id,
        actorName: req.user.name,
        targetType: 'complaint',
        targetId: updated.trackingId,
        details: `Status changed from ${previousStatus} to ${status}`,
        ipAddress: req.ip,
      });

      const io = req.app.get('io');
      if (io) {
        io.to(updated.trackingId).emit('status_updated', {
          trackingId: updated.trackingId,
          newStatus: status,
          timestamp: new Date()
        });
      }

      if (updated.citizen) {
        try {
          const citizenUser = await User.findById(updated.citizen).select('phone email').lean();
          if (citizenUser) {
            await sendStatusUpdate(updated, citizenUser);
          }
        } catch (notifyErr) {
          console.error('[Notification Error]:', notifyErr.message);
        }
      }

      return res.status(200).json(updated);
    }

    res.status(200).json(complaintDetails);
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({ error: 'Failed to update content' });
  }
});

// Admin Manual Priority Override
router.put('/admin/complaint/:id/priority-override', authenticate, authorize('officer', 'department_head', 'super_admin'), async (req, res) => {
  try {
    const { priorityScore, priority, expectedVersion } = req.body;
    const complaintDetails = await Complaint.findById(req.params.id);
    if (!complaintDetails) return res.status(404).json({ error: 'Complaint not found' });

    const resolvedDept = await resolveUserDepartmentName(req.user);
    if (!canAccessComplaint(req.user, complaintDetails, resolvedDept, 'priority_override')) {
      return res.status(403).json({ error: 'Not authorized to override priority for this complaint.' });
    }

    if (['Resolved', 'Closed'].includes(complaintDetails.status)) {
      return res.status(409).json({ error: `Cannot override priority for '${complaintDetails.status}' complaint.` });
    }

    if (expectedVersion !== undefined && complaintDetails.__v !== Number(expectedVersion)) {
      return res.status(409).json({ error: 'Complaint version conflict. Please refresh and retry.' });
    }

    if (priority !== undefined && !PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: `Invalid priority: ${priority}` });
    }
    if (priorityScore !== undefined && (Number.isNaN(Number(priorityScore)) || Number(priorityScore) < 0 || Number(priorityScore) > 100)) {
      return res.status(400).json({ error: 'priorityScore must be between 0 and 100.' });
    }

    const prevScore = complaintDetails.priorityScore;
    const prevPriority = complaintDetails.priority;
    const nextScore = priorityScore !== undefined ? Number(priorityScore) : prevScore;
    const nextPriority = priority || prevPriority;
    const nextSlaDeadline = priority && priority !== prevPriority
      ? calculateSlaDeadline(nextPriority, complaintDetails.createdAt)
      : complaintDetails.slaDeadline;

    const updated = await Complaint.findOneAndUpdate(
      {
        _id: complaintDetails._id,
        status: { $nin: ['Resolved', 'Closed'] },
        __v: complaintDetails.__v,
      },
      {
        $set: {
          priorityScore: nextScore,
          priority: nextPriority,
          slaDeadline: nextSlaDeadline,
        },
        $push: {
          timeline: {
            status: complaintDetails.status,
            note: `Admin Overrode Priority: Score changed from ${prevScore} to ${nextScore}, Priority from ${prevPriority} to ${nextPriority}.`,
            actor: req.user.name,
          },
        },
        $inc: { __v: 1 },
      },
      { returnDocument: 'after' }
    );

    if (!updated) {
      return res.status(409).json({ error: 'Complaint was updated concurrently. Please refresh and retry.' });
    }

    await AuditLog.create({
      action: 'priority_override',
      actor: req.user._id,
      actorName: req.user.name,
      targetType: 'complaint',
      targetId: updated.trackingId,
      details: `Manual Priority Override to ${updated.priorityScore} (${updated.priority})`,
      ipAddress: req.ip,
    });

    res.status(200).json(updated);
  } catch (error) {
    console.error('Priority Override error:', error);
    res.status(500).json({ error: 'Failed to override priority' });
  }
});

// Post admin note
router.post('/admin/complaint/:id/notes', authenticate, authorize('officer', 'department_head', 'super_admin'), async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'Note text required' });

    const existing = await Complaint.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Complaint not found' });

    const resolvedDept = await resolveUserDepartmentName(req.user);
    if (!canAccessComplaint(req.user, existing, resolvedDept, 'note')) {
      return res.status(403).json({ error: 'Not authorized to add notes to this complaint.' });
    }

    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      {
        $push: {
          adminNotes: {
            text,
            author: req.user.name,
            authorId: req.user._id,
          }
        }
      },
      { returnDocument: 'after' }
    );

    if (!complaint) return res.status(404).json({ error: 'Complaint not found' });

    await AuditLog.create({
      action: 'note_added',
      actor: req.user._id,
      actorName: req.user.name,
      targetType: 'complaint',
      targetId: complaint.trackingId,
      details: 'Added internal note',
      ipAddress: req.ip,
    });

    res.status(200).json(complaint);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add admin note' });
  }
});

// Resolve a complaint with proof attachments
router.put('/admin/complaint/:id/resolve', authenticate, authorize('officer', 'department_head', 'super_admin'), (req, res, next) => {
  req.uploadType = 'proof';
  next();
}, upload.array('proofs', 3), async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      cleanupUploadedFiles(req.files);
      return res.status(404).json({ error: 'Complaint not found' });
    }

    const resolvedDept = await resolveUserDepartmentName(req.user);
    if (!canAccessComplaint(req.user, complaint, resolvedDept, 'resolve')) {
      cleanupUploadedFiles(req.files);
      return res.status(403).json({ error: 'Not authorized to resolve complaints outside your department or assignment.' });
    }

    const transition = canTransitionStatus(complaint.status, 'Resolved', req.user.role);
    if (!transition.allowed) {
      cleanupUploadedFiles(req.files);
      return res.status(409).json({ error: transition.reason });
    }

    const proofUrls = req.files ? req.files.map(file => getFileUrl(req, file.filename, 'proofs')) : [];

    const updated = await Complaint.findOneAndUpdate(
      {
        _id: complaint._id,
        status: { $in: ['Pending', 'In Progress', 'Escalated'] },
        __v: complaint.__v,
      },
      {
        $set: {
          status: 'Resolved',
          resolutionProof: proofUrls,
        },
        $push: {
          timeline: {
            status: 'Resolved',
            note: 'Complaint has been resolved by the department.',
            actor: req.user.name,
          },
        },
        $inc: { __v: 1 },
      },
      { returnDocument: 'after' }
    );

    if (!updated) {
      cleanupUploadedFiles(req.files);
      return res.status(409).json({ error: 'Complaint was updated concurrently. Please refresh and retry.' });
    }

    await AuditLog.create({
      action: 'complaint_resolved',
      actor: req.user._id,
      actorName: req.user.name,
      targetType: 'complaint',
      targetId: updated.trackingId,
      details: 'Complaint resolved',
      ipAddress: req.ip,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(updated.trackingId).emit('status_updated', {
        trackingId: updated.trackingId,
        newStatus: 'Resolved',
        timestamp: new Date()
      });
    }

    if (updated.citizen) {
      try {
        const citizenUser = await User.findById(updated.citizen).select('phone email').lean();
        if (citizenUser) {
          await sendStatusUpdate(updated, citizenUser);
        }
      } catch (notifyErr) {
        console.error('[Notification Error]:', notifyErr.message);
      }
    }

    res.status(200).json(updated);
  } catch (error) {
    cleanupUploadedFiles(req.files);
    console.error('Resolve error:', error);
    res.status(500).json({ error: 'Failed to resolve complaint' });
  }
});

// Submit feedback for a resolved complaint
router.put('/complaint/:trackingId/feedback', async (req, res) => {
  try {
    const { rating, comment } = req.body;
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Valid rating (1-5) required' });
    }

    const complaint = await Complaint.findOne({ trackingId: req.params.trackingId });
    if (!complaint) return res.status(404).json({ error: 'Complaint not found' });
    if (complaint.status !== 'Resolved') {
      return res.status(400).json({ error: 'Can only submit feedback for resolved complaints' });
    }

    complaint.feedback = {
      rating,
      comment: comment || '',
      timestamp: new Date()
    };
    await complaint.save();

    await AuditLog.create({
      action: 'feedback_submitted',
      actor: null,
      targetType: 'complaint',
      targetId: complaint.trackingId,
      details: `Feedback submitted: Rating ${rating}`,
      ipAddress: req.ip,
    });

    res.status(200).json({ success: true, message: 'Feedback submitted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit feedback' });
  }
});

// Photo se location detect karo
router.post('/detect-location', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Image required' });
    }

    const result = await detectLocationFromPhoto(req.file.path);

    if (!result) {
      return res.status(200).json({
        found: false,
        message: 'Location not detected in this photo'
      });
    }

    res.status(200).json({
      found: true,
      source: result.source,
      lat: result.lat,
      lng: result.lng,
      address: result.address,
      confidence: result.confidence || 'high',
      clues: result.clues || null
    });

  } catch (err) {
    console.error('Location detection error:', err);
    if (err.isProviderError) {
      return res.status(503).json({ error: 'Location AI service timed out or is unavailable' });
    }
    res.status(500).json({ error: 'Failed to detect location' });
  } finally {
    if (req.file) {
      cleanupUploadedFiles([req.file]);
    }
  }
});

module.exports = router;
