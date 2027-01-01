const mongoose = require("mongoose");

const assignmentHistorySchema = new mongoose.Schema({
  action: {
    type: String,
    required: true,
    enum: [
      "assignment_created",
      "assignment_accepted",
      "assignment_rejected",
      "collection_started",
      "collection_resolved",
      "completion_approved",
      "completion_rejected",
      "reassigned",
      "team_assignment_claimed",
      "team_assignment_rejected",
      "team_assignment_cancelled"
    ]
  },
  actor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  note: {
    type: String,
    trim: true,
    maxlength: 500,
    default: ""
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

const assignmentSchema = new mongoose.Schema({
  complaint: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Complaint",
    required: true
  },
  staff: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },
  team: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Team",
    default: null
  },
  assignmentType: {
    type: String,
    enum: ["individual", "team"],
    default: "individual"
  },
  claimedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },
  claimedAt: Date,
  assignedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  assignedAt: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ["pending", "accepted", "rejected", "in_progress", "resolved", "verification_pending", "verified", "completion_rejected", "cancelled"],
    default: "pending"
  },
  acceptedAt: Date,
  rejectedAt: Date,
  rejectionReason: {
    type: String,
    trim: true,
    maxlength: 500,
    default: ""
  },
  startedAt: Date,
  resolvedAt: Date,
  verifiedAt: Date,
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },
  completionRejectionReason: {
    type: String,
    trim: true,
    maxlength: 500,
    default: ""
  },
  history: [assignmentHistorySchema]
}, { timestamps: true });

assignmentSchema.index({ complaint: 1, status: 1, createdAt: -1 });
assignmentSchema.index({ staff: 1, status: 1, updatedAt: -1 });
assignmentSchema.index({ assignedBy: 1, createdAt: -1 });
assignmentSchema.index({ team: 1, status: 1, updatedAt: -1 });

module.exports = mongoose.model("Assignment", assignmentSchema);
