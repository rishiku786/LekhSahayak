const mongoose = require('mongoose');

const IdempotencyRecordSchema = new mongoose.Schema({
  scope: {
    type: String,
    required: true,
    trim: true,
  },
  key: {
    type: String,
    required: true,
    trim: true,
    maxlength: 255,
  },
  requestHash: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['processing', 'completed', 'failed'],
    default: 'processing',
  },
  processingStartedAt: {
    type: Date,
    default: Date.now,
  },
  processedResult: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  complaintId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Complaint',
    default: null,
  },
  trackingId: {
    type: String,
    default: null,
  },
  responseStatus: {
    type: Number,
    default: null,
  },
  responseBody: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  lastError: {
    type: String,
    default: null,
  },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
  },
}, { timestamps: true });

IdempotencyRecordSchema.index({ scope: 1, key: 1 }, { unique: true });
IdempotencyRecordSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('IdempotencyRecord', IdempotencyRecordSchema);
