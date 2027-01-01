const mongoose = require("mongoose");
const fs = require("fs/promises");
const Assignment = require("../models/Assignment");
const Complaint = require("../models/Complaint");
const Team = require("../models/Team");
const {
  processAndStoreImage,
  removeStoredImage,
  resolveStoredImage
} = require("../utils/imageStorage");

function isValidObjectId(value) {
  return typeof value === "string"
    && /^[a-f\d]{24}$/i.test(value)
    && mongoose.Types.ObjectId.isValid(value);
}

async function getActiveAssignment(complaintId) {
  return Assignment.findOne({
    complaint: complaintId,
    status: { $nin: ["rejected", "cancelled", "completion_rejected"] }
  }).sort({ assignedAt: -1 });
}

async function getOrCreateLegacyAssignment(complaint) {
  let assignment = await Assignment.findOne({
    complaint: complaint._id
  }).sort({ assignedAt: -1 });

  if (assignment) return assignment;
  if (!complaint.assignedTo) return null;

  assignment = await Assignment.create({
    complaint: complaint._id,
    staff: complaint.assignedTo,
    assignedBy: complaint.statusHistory
      .slice()
      .reverse()
      .find(item => item.status === "assigned")?.changedBy
      || complaint.citizen,
    assignedAt: complaint.updatedAt,
    status: complaint.status === "in_progress"
      ? "in_progress"
      : complaint.status === "resolved"
        ? "verification_pending"
        : "pending",
    acceptedAt: complaint.status === "in_progress" || complaint.status === "resolved"
      ? complaint.updatedAt
      : undefined,
    startedAt: complaint.status === "in_progress" || complaint.status === "resolved"
      ? complaint.updatedAt
      : undefined,
    resolvedAt: complaint.status === "resolved"
      ? complaint.resolvedAt || complaint.updatedAt
      : undefined,
    history: [{
      action: "assignment_created",
      actor: complaint.statusHistory
        .slice()
        .reverse()
        .find(item => item.status === "assigned")?.changedBy
        || complaint.citizen,
      note: "Legacy assignment migrated to the Assignment model",
      timestamp: complaint.updatedAt
    }]
  });

  return assignment;
}

async function getAssignmentByComplaint(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid complaint ID" });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found" });
    }

    const isAdmin = req.user.role === "admin";
    const isCitizenOwner =
      req.user.role === "citizen"
      && complaint.citizen.toString() === req.user._id.toString();
    const isAssignedStaff =
      req.user.role === "collection_staff"
      && complaint.assignedTo?.toString() === req.user._id.toString();
    let isTeamMember = false;
    if (req.user.role === "collection_staff" && complaint.assignedTeam) {
      const team = await Team.findOne({
        _id: complaint.assignedTeam,
        members: req.user._id,
        isActive: true
      }).select("_id");
      isTeamMember = Boolean(team);
    }

    if (!isAdmin && !isCitizenOwner && !isAssignedStaff && !isTeamMember) {
      return res.status(403).json({ success: false, message: "You do not have permission to access this assignment" });
    }

    const assignment = await getOrCreateLegacyAssignment(complaint);
    if (!assignment) {
      return res.status(404).json({ success: false, message: "No assignment found" });
    }

    await assignment.populate("staff", "name email phone area");
    await assignment.populate("assignedBy", "name email");

    return res.json({ success: true, assignment });
  } catch (error) {
    next(error);
  }
}

async function claimTeamAssignment(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid complaint ID" });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found" });
    }
    if (!complaint.assignedTeam) {
      return res.status(409).json({ success: false, message: "This complaint is not assigned to a team" });
    }

    const team = await Team.findOne({
      _id: complaint.assignedTeam,
      isActive: true,
      members: req.user._id
    });
    if (!team) {
      return res.status(403).json({ success: false, message: "Only active members of the assigned team can claim this assignment" });
    }

    const now = new Date();
    const assignment = await Assignment.findOneAndUpdate(
      {
        complaint: complaint._id,
        team: team._id,
        assignmentType: "team",
        status: "pending",
        staff: null,
        claimedBy: null
      },
      {
        $set: {
          staff: req.user._id,
          claimedBy: req.user._id,
          claimedAt: now
        },
        $push: {
          history: {
            action: "team_assignment_claimed",
            actor: req.user._id,
            note: "Team assignment claimed by responsible staff",
            timestamp: now
          }
        }
      },
      { new: true }
    );

    if (!assignment) {
      return res.status(409).json({ success: false, message: "This team assignment has already been claimed or changed" });
    }

    complaint.assignedTo = req.user._id;
    try {
      await complaint.save();
    } catch (saveError) {
      await Assignment.findByIdAndUpdate(assignment._id, {
        $set: {
          staff: null,
          claimedBy: null,
          claimedAt: null
        },
        $pull: {
          history: { action: "team_assignment_claimed", actor: req.user._id, timestamp: now }
        }
      });
      throw saveError;
    }

    await assignment.populate("staff", "name email phone area");
    await assignment.populate("team", "name area isActive");

    return res.json({
      success: true,
      message: "Team assignment claimed successfully",
      assignment,
      complaint
    });
  } catch (error) {
    next(error);
  }
}

async function acceptAssignment(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid complaint ID" });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });

    const assignment = await getOrCreateLegacyAssignment(complaint);
    if (!assignment) return res.status(404).json({ success: false, message: "No assignment found" });
    if (!assignment.staff || assignment.staff.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "This assignment is not assigned to you" });
    }
    if (assignment.status !== "pending") {
      return res.status(409).json({ success: false, message: `Assignment cannot be accepted from status "${assignment.status}"` });
    }

    assignment.status = "accepted";
    assignment.acceptedAt = new Date();
    assignment.history.push({
      action: "assignment_accepted",
      actor: req.user._id,
      note: "Assignment accepted by collection staff",
      timestamp: new Date()
    });
    await assignment.save();

    return res.json({ success: true, message: "Assignment accepted", assignment });
  } catch (error) {
    next(error);
  }
}

async function rejectAssignment(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid complaint ID" });
    }

    const reason = String(req.body?.reason || "").trim();
    if (!reason) {
      return res.status(400).json({ success: false, message: "A rejection reason is required" });
    }
    if (reason.length > 500) {
      return res.status(400).json({ success: false, message: "Rejection reason cannot exceed 500 characters" });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });

    const assignment = await getOrCreateLegacyAssignment(complaint);
    if (!assignment) return res.status(404).json({ success: false, message: "No assignment found" });
    if (!assignment.staff || assignment.staff.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "This assignment is not assigned to you" });
    }
    if (!["pending", "accepted"].includes(assignment.status)) {
      return res.status(409).json({ success: false, message: `Assignment cannot be rejected from status "${assignment.status}"` });
    }

    const now = new Date();
    assignment.status = "rejected";
    assignment.rejectedAt = now;
    assignment.rejectionReason = reason;
    assignment.history.push({
      action: assignment.assignmentType === "team" ? "team_assignment_rejected" : "assignment_rejected",
      actor: req.user._id,
      note: reason,
      timestamp: now
    });
    await assignment.save();

    complaint.status = "rejected";
    complaint.assignedTo = null;
    complaint.assignedTeam = null;
    complaint.statusHistory.push({
      status: "rejected",
      changedBy: req.user._id,
      note: `Assignment rejected: ${reason}`,
      changedAt: now
    });
    await complaint.save();

    return res.json({ success: true, message: "Assignment rejected", assignment, complaint });
  } catch (error) {
    next(error);
  }
}

async function uploadCollectionPhoto(req, res, next) {
  try {
    if (!["before", "after"].includes(req.params.kind)) {
      return res.status(400).json({ success: false, message: "Photo type must be before or after" });
    }
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid complaint ID" });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: "A collection photo is required" });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });
    if (complaint.assignedTo?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "This complaint is not assigned to you" });
    }

    const assignment = await getOrCreateLegacyAssignment(complaint);
    if (!assignment) return res.status(404).json({ success: false, message: "No assignment found" });

    if (req.params.kind === "before" && !["accepted", "in_progress"].includes(assignment.status)) {
      return res.status(409).json({ success: false, message: "Accept or start the assignment before uploading before photos" });
    }
    if (req.params.kind === "after" && assignment.status !== "in_progress" && complaint.status !== "in_progress") {
      return res.status(409).json({ success: false, message: "Start the collection before uploading after photos" });
    }

    const existing = complaint.collectionPhotos.filter(item => item.kind === req.params.kind);
    if (existing.length >= 3) {
      return res.status(400).json({ success: false, message: `A maximum of three ${req.params.kind} photos is allowed` });
    }

    let imageMetadata;
    try {
      imageMetadata = await processAndStoreImage(req.file.buffer);
    } catch (error) {
      return next(error);
    }

    complaint.collectionPhotos.push({
      kind: req.params.kind,
      storageName: imageMetadata.storageName,
      url: `/api/complaints/${complaint._id}/collection-photos/${req.params.kind}`,
      mimeType: imageMetadata.mimeType,
      size: imageMetadata.size,
      width: imageMetadata.width,
      height: imageMetadata.height,
      uploadedBy: req.user._id,
      uploadedAt: imageMetadata.uploadedAt
    });

    const photo = complaint.collectionPhotos[complaint.collectionPhotos.length - 1];
    photo.url = `/api/complaints/${complaint._id}/collection-photos/${photo._id}`;

    try {
      await complaint.save();
    } catch (saveError) {
      complaint.collectionPhotos.pull(photo._id);
      await removeStoredImage(imageMetadata.storageName);
      throw saveError;
    }

    return res.status(201).json({
      success: true,
      message: `${req.params.kind === "before" ? "Before" : "After"}-collection photo uploaded`,
      photo
    });
  } catch (error) {
    next(error);
  }
}

async function getCollectionPhoto(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id) || !isValidObjectId(req.params.photoId)) {
      return res.status(400).json({ success: false, message: "Invalid complaint or photo ID" });
    }

    const complaint = await Complaint.findById(req.params.id).select("citizen assignedTo collectionPhotos");
    if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });

    const photo = complaint.collectionPhotos.id(req.params.photoId);
    if (!photo) return res.status(404).json({ success: false, message: "Collection photo not found" });

    const isAdmin = req.user.role === "admin";
    const isOwner = req.user.role === "citizen" && complaint.citizen.toString() === req.user._id.toString();
    const isAssignedStaff =
      req.user.role === "collection_staff"
      && complaint.assignedTo?.toString() === req.user._id.toString();

    if (!isAdmin && !isAssignedStaff) {
      return res.status(403).json({ success: false, message: "Collection photos are restricted to assigned staff and administrators" });
    }

    const filePath = resolveStoredImage(photo.storageName);
    if (!filePath) return res.status(404).json({ success: false, message: "Photo file not found" });
    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({ success: false, message: "Photo file not found" });
    }

    res.set("Cache-Control", "private, no-store");
    res.set("X-Content-Type-Options", "nosniff");
    return res.type(photo.mimeType).sendFile(filePath);
  } catch (error) {
    next(error);
  }
}

async function deleteCollectionPhoto(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id) || !isValidObjectId(req.params.photoId)) {
      return res.status(400).json({ success: false, message: "Invalid complaint or photo ID" });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });
    if (complaint.assignedTo?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "This complaint is not assigned to you" });
    }
    if (!["assigned", "in_progress"].includes(complaint.status)) {
      return res.status(409).json({ success: false, message: "Collection photos can only be deleted before completion" });
    }

    const photo = complaint.collectionPhotos.id(req.params.photoId);
    if (!photo) return res.status(404).json({ success: false, message: "Collection photo not found" });
    if (photo.uploadedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "You can only delete photos you uploaded" });
    }

    const storageName = photo.storageName;
    photo.deleteOne();
    await complaint.save();
    await removeStoredImage(storageName);

    return res.json({ success: true, message: "Collection photo deleted" });
  } catch (error) {
    next(error);
  }
}

async function verifyCompletion(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid complaint ID" });
    }

    const decision = String(req.body?.decision || "").trim().toLowerCase();
    const reason = String(req.body?.reason || "").trim();
    if (!["approve", "reject"].includes(decision)) {
      return res.status(400).json({ success: false, message: "Decision must be approve or reject" });
    }
    if (decision === "reject" && !reason) {
      return res.status(400).json({ success: false, message: "A rejection reason is required" });
    }
    if (reason.length > 500) {
      return res.status(400).json({ success: false, message: "Reason cannot exceed 500 characters" });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });
    if (complaint.status !== "resolved") {
      return res.status(409).json({ success: false, message: "Only resolved complaints can be verified" });
    }
    if (complaint.collectionVerification.status !== "pending") {
      return res.status(409).json({ success: false, message: "Collection completion is not pending verification" });
    }

    const assignment = await getActiveAssignment(complaint._id);
    if (!assignment) {
      return res.status(404).json({ success: false, message: "No active assignment found" });
    }

    const now = new Date();

    if (decision === "approve") {
      assignment.status = "verified";
      assignment.verifiedAt = now;
      assignment.verifiedBy = req.user._id;
      assignment.history.push({
        action: "completion_approved",
        actor: req.user._id,
        note: reason || "Collection completion approved",
        timestamp: now
      });
      complaint.collectionVerification = {
        status: "approved",
        verifiedBy: req.user._id,
        verifiedAt: now,
        reason: reason || ""
      };
    } else {
      assignment.status = "in_progress";
      assignment.completionRejectionReason = reason;
      assignment.history.push({
        action: "completion_rejected",
        actor: req.user._id,
        note: reason,
        timestamp: now
      });
      complaint.status = "in_progress";
      complaint.collectionVerification = {
        status: "rejected",
        verifiedBy: req.user._id,
        verifiedAt: now,
        reason
      };
      complaint.statusHistory.push({
        status: "in_progress",
        changedBy: req.user._id,
        note: `Completion rejected: ${reason}`,
        changedAt: now
      });
      complaint.resolvedAt = null;
    }

    await assignment.save();
    await complaint.save();

    return res.json({
      success: true,
      message: decision === "approve" ? "Collection completion approved" : "Collection completion rejected",
      complaint,
      assignment
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAssignmentByComplaint,
  claimTeamAssignment,
  acceptAssignment,
  rejectAssignment,
  uploadCollectionPhoto,
  getCollectionPhoto,
  deleteCollectionPhoto,
  verifyCompletion
};
