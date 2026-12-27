const mongoose = require('mongoose');
const Department = require('../models/Department');

const STATUSES = ['Pending', 'In Progress', 'Resolved', 'Escalated', 'Closed'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const SLA_HOURS = {
  Critical: 24,
  High: 48,
  Medium: 72,
  Low: 120,
};

const ALLOWED_TRANSITIONS = {
  Pending: ['In Progress', 'Resolved', 'Escalated', 'Closed'],
  'In Progress': ['Pending', 'Resolved', 'Escalated', 'Closed'],
  Escalated: ['In Progress', 'Resolved', 'Closed'],
  Resolved: ['Closed'],
  Closed: [],
};

const calculateSlaDeadline = (priority, fromDate = new Date()) => {
  const hours = SLA_HOURS[priority] || SLA_HOURS.Medium;
  const baseMs = fromDate instanceof Date ? fromDate.getTime() : new Date(fromDate).getTime();
  return new Date(baseMs + hours * 60 * 60 * 1000);
};

const canTransitionStatus = (fromStatus, toStatus, actorRole = 'officer') => {
  if (!STATUSES.includes(fromStatus)) {
    return { allowed: false, reason: `Invalid current status: ${fromStatus}` };
  }
  if (!STATUSES.includes(toStatus)) {
    return { allowed: false, reason: `Invalid target status: ${toStatus}` };
  }
  if (fromStatus === toStatus) {
    return { allowed: false, reason: `Complaint is already in ${toStatus} status` };
  }
  const permitted = ALLOWED_TRANSITIONS[fromStatus] || [];
  if (!permitted.includes(toStatus)) {
    return {
      allowed: false,
      reason: `Transition from '${fromStatus}' to '${toStatus}' is not permitted`,
    };
  }
  if (toStatus === 'Escalated' && !['system', 'department_head', 'super_admin'].includes(actorRole)) {
    return {
      allowed: false,
      reason: `Role '${actorRole}' cannot manually escalate complaints`,
    };
  }
  return { allowed: true };
};

const resolveUserDepartmentName = async (user) => {
  if (!user || !user.department) return null;
  const rawDept = String(user.department).trim();
  if (!rawDept) return null;

  if (mongoose.isValidObjectId(rawDept)) {
    const dept = await Department.findById(rawDept).select('name').lean();
    if (dept && dept.name) return dept.name;
  }
  return rawDept;
};

const getRefId = (val) => {
  if (!val) return null;
  if (typeof val === 'object' && val._id) return val._id.toString();
  return val.toString();
};

const canAccessComplaint = (user, complaint, resolvedDeptName, action = 'read') => {
  if (!user || !complaint) return false;
  if (user.role === 'super_admin') return true;

  if (user.role === 'citizen') {
    if (action !== 'read' && action !== 'pdf') return false;
    const ownerId = getRefId(complaint.citizen);
    return Boolean(ownerId && ownerId === user._id.toString());
  }

  if (!resolvedDeptName || complaint.department !== resolvedDeptName) {
    return false;
  }

  if (user.role === 'department_head') {
    return true;
  }

  if (user.role === 'officer') {
    const assignedId = getRefId(complaint.assignedOfficer);
    return !assignedId || assignedId === user._id.toString();
  }

  return false;
};

const serializePublicComplaint = (complaint) => {
  const doc = typeof complaint.toObject === 'function' ? complaint.toObject() : complaint;
  return {
    _id: doc._id,
    trackingId: doc.trackingId,
    status: doc.status,
    problemType: doc.problemType,
    department: doc.department,
    priority: doc.priority,
    priorityScore: doc.priorityScore,
    isMassOutage: Boolean(doc.isMassOutage),
    location: doc.location,
    formalText: doc.formalText,
    formalTextTranslations: doc.formalTextTranslations || {},
    images: Array.isArray(doc.images) ? doc.images : [],
    resolutionProof: Array.isArray(doc.resolutionProof) ? doc.resolutionProof : [],
    timeline: Array.isArray(doc.timeline)
      ? doc.timeline.map((event) => ({
          status: event.status,
          note: event.note || '',
          actor: event.actor || 'System',
          timestamp: event.timestamp,
        }))
      : [],
    feedback: doc.feedback && doc.feedback.rating
      ? {
          rating: doc.feedback.rating,
          comment: doc.feedback.comment || '',
          timestamp: doc.feedback.timestamp,
        }
      : { rating: null, comment: '', timestamp: null },
    language: doc.language,
    slaDeadline: doc.slaDeadline,
    escalatedAt: doc.escalatedAt,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
};

const buildEscalationKey = (complaintId, kind, anchorDate) => {
  const idStr = complaintId.toString();
  const iso = anchorDate ? new Date(anchorDate).toISOString() : 'none';
  return `${kind}:${idStr}:${iso}`;
};

module.exports = {
  STATUSES,
  PRIORITIES,
  SLA_HOURS,
  ALLOWED_TRANSITIONS,
  calculateSlaDeadline,
  canTransitionStatus,
  resolveUserDepartmentName,
  canAccessComplaint,
  serializePublicComplaint,
  buildEscalationKey,
};
