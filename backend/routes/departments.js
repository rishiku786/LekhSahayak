const express = require('express');
const router = express.Router();
const Department = require('../models/Department');
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { authenticate, authorize } = require('../middleware/auth');
const { resolveUserDepartmentName } = require('../policy/complaintPolicy');

// Get all departments
router.get('/', async (req, res) => {
  try {
    const departments = await Department.find()
      .populate('head', 'name email')
      .populate('officers', 'name email');
    res.json(departments);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch departments' });
  }
});

// Get department by slug
router.get('/:slug', async (req, res) => {
  try {
    const dept = await Department.findOne({ slug: req.params.slug })
      .populate('head', 'name email')
      .populate('officers', 'name email');
    if (!dept) {
      return res.status(404).json({ error: 'Department not found' });
    }
    res.json(dept);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch department' });
  }
});

// Get complaints for a specific department
router.get('/:slug/complaints', authenticate, authorize('officer', 'department_head', 'super_admin'), async (req, res) => {
  try {
    const dept = await Department.findOne({ slug: req.params.slug });
    if (!dept) {
      return res.status(404).json({ error: 'Department not found' });
    }

    if (req.user.role !== 'super_admin') {
      const resolvedDept = await resolveUserDepartmentName(req.user);
      if (!resolvedDept || resolvedDept !== dept.name) {
        return res.status(403).json({ error: 'Not authorized to view complaints of another department.' });
      }
    }

    const { status, priority, page = 1, limit = 20 } = req.query;
    const query = { department: dept.name };
    if (status && status !== 'All') query.status = status;
    if (priority && priority !== 'All') query.priority = priority;
    if (req.user.role === 'officer') {
      query.$or = [
        { assignedOfficer: req.user._id },
        { assignedOfficer: null },
      ];
    }

    const complaints = await Complaint.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('assignedOfficer', 'name email');

    const total = await Complaint.countDocuments(query);

    res.json({
      complaints,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch department complaints' });
  }
});

// Get department stats
router.get('/:slug/stats', async (req, res) => {
  try {
    const dept = await Department.findOne({ slug: req.params.slug });
    if (!dept) {
      return res.status(404).json({ error: 'Department not found' });
    }

    const total = await Complaint.countDocuments({ department: dept.name });
    const pending = await Complaint.countDocuments({ department: dept.name, status: 'Pending' });
    const inProgress = await Complaint.countDocuments({ department: dept.name, status: 'In Progress' });
    const resolved = await Complaint.countDocuments({ department: dept.name, status: 'Resolved' });
    const escalated = await Complaint.countDocuments({ department: dept.name, status: 'Escalated' });

    // Avg resolution time (for resolved complaints)
    const resolvedComplaints = await Complaint.find({
      department: dept.name,
      status: 'Resolved',
    }).select('createdAt updatedAt');

    let avgResolutionHours = 0;
    if (resolvedComplaints.length > 0) {
      const totalHours = resolvedComplaints.reduce((sum, c) => {
        return sum + (new Date(c.updatedAt) - new Date(c.createdAt)) / (1000 * 60 * 60);
      }, 0);
      avgResolutionHours = Math.round(totalHours / resolvedComplaints.length);
    }

    // SLA breaches
    const slaBreaches = await Complaint.countDocuments({
      department: dept.name,
      status: { $in: ['Pending', 'In Progress'] },
      slaDeadline: { $lt: new Date() },
    });

    res.json({
      departmentName: dept.name,
      total,
      pending,
      inProgress,
      resolved,
      escalated,
      avgResolutionHours,
      slaBreaches,
      officerCount: dept.officers.length,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch department stats' });
  }
});

// Assign officer to complaint
router.put('/:slug/assign', authenticate, authorize('department_head', 'super_admin'), async (req, res) => {
  try {
    const { complaintId, officerId } = req.body;
    const dept = await Department.findOne({ slug: req.params.slug });
    if (!dept) {
      return res.status(404).json({ error: 'Department not found' });
    }

    if (req.user.role !== 'super_admin') {
      const resolvedDept = await resolveUserDepartmentName(req.user);
      if (!resolvedDept || resolvedDept !== dept.name) {
        return res.status(403).json({ error: 'Not authorized to assign officers for another department.' });
      }
    }

    const complaint = await Complaint.findById(complaintId);
    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found' });
    }

    if (complaint.department !== dept.name) {
      return res.status(403).json({ error: 'Complaint does not belong to this department.' });
    }

    if (['Resolved', 'Closed'].includes(complaint.status)) {
      return res.status(409).json({ error: `Cannot assign officer to '${complaint.status}' complaint.` });
    }

    const officer = await User.findById(officerId);
    if (!officer || !['officer', 'department_head'].includes(officer.role)) {
      return res.status(400).json({ error: 'Valid department officer is required.' });
    }

    const officerDept = await resolveUserDepartmentName(officer);
    if (officerDept !== dept.name) {
      return res.status(403).json({ error: 'Officer does not belong to this department.' });
    }

    const updated = await Complaint.findOneAndUpdate(
      {
        _id: complaint._id,
        status: { $nin: ['Resolved', 'Closed'] },
        __v: complaint.__v,
      },
      {
        $set: { assignedOfficer: officer._id },
        $push: {
          timeline: {
            status: complaint.status,
            note: `Assigned to officer ${officer.name}`,
            actor: req.user.name,
          },
        },
        $inc: { __v: 1 },
      },
      { returnDocument: 'after' }
    ).populate('assignedOfficer', 'name email');

    if (!updated) {
      return res.status(409).json({ error: 'Complaint was updated concurrently. Please refresh and retry.' });
    }

    await AuditLog.create({
      action: 'officer_assigned',
      actor: req.user._id,
      actorName: req.user.name,
      targetType: 'complaint',
      targetId: updated.trackingId,
      details: `Assigned to ${officer.name}`,
      ipAddress: req.ip,
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to assign officer' });
  }
});

module.exports = router;
