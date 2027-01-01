const mongoose = require("mongoose");
const Complaint = require("../models/Complaint");
const User = require("../models/User");
const Assignment = require("../models/Assignment");
const Team = require("../models/Team");
const fs = require("fs/promises");
const {
  processAndStoreImage,
  removeStoredImage,
  resolveStoredImage
} = require("../utils/imageStorage");

const VALID_STATUSES = [
  "pending",
  "verified",
  "assigned",
  "in_progress",
  "resolved",
  "rejected"
];

const VALID_WASTE_TYPES = [
  "Household waste",
  "Recyclables",
  "Organic waste",
  "Construction debris",
  "Hazardous waste",
  "Illegal dumping"
];

function isValidObjectId(value) {
  return typeof value === "string"
    && /^[a-f\d]{24}$/i.test(value)
    && mongoose.Types.ObjectId.isValid(value);
}

function getPagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 10)
  );

  return {
    page,
    limit,
    skip: (page - 1) * limit
  };
}

const ALLOWED_TRANSITIONS = {
  pending: ["verified", "rejected"],
  verified: ["assigned", "rejected"],
  assigned: ["in_progress", "rejected"],
  in_progress: ["resolved", "rejected"],
  resolved: [],
  rejected: []
};

async function createComplaint(req, res, next) {
  try {
    if (!req.user || req.user.role !== "citizen") {
      return res.status(403).json({
        success: false,
        message: "Only citizens can create complaints"
      });
    }

    const { title, description, wasteType, image, location } = req.body || {};

    if (!title || !description || !wasteType || !location) {
      return res.status(400).json({
        success: false,
        message: "Title, description, waste type and location are required"
      });
    }

    const complaint = await Complaint.create({
      citizen: req.user._id,
      title,
      description,
      wasteType,
      image,
      location,
      statusHistory: [{
        status: "pending",
        changedBy: req.user._id,
        note: "Complaint submitted",
        changedAt: new Date()
      }]
    });

    return res.status(201).json({
      success: true,
      message: "Complaint created successfully",
      complaint
    });
  } catch (error) {
    next(error);
  }
}

async function getMyComplaints(req, res, next) {
  try {
    if (!req.user || req.user.role !== "citizen") {
      return res.status(403).json({
        success: false,
        message: "Citizen access required"
      });
    }

    const { page, limit, skip } = getPagination(req.query);
    const filter = { citizen: req.user._id };

    const [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Complaint.countDocuments(filter)
    ]);

    return res.json({
      success: true,
      complaints,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
}

async function getComplaintById(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid complaint ID"
      });
    }

    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: "Complaint not found"
      });
    }

    // Only admin, complaint owner, or assigned staff can access.
    const isAdmin = req.user.role === "admin";

    const isCitizenOwner =
      req.user.role === "citizen" &&
      complaint.citizen.toString() === req.user._id.toString();

    const isAssignedStaff =
      req.user.role === "collection_staff" &&
      complaint.assignedTo?.toString() === req.user._id.toString();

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
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this complaint"
      });
    }

    const plain = complaint.toObject();
    const assignment = await Assignment.findOne({ complaint: complaint._id })
      .sort({ assignedAt: -1 });
    plain.assignment = assignment ? {
      id: assignment._id,
      status: assignment.status,
      staff: assignment.staff,
      team: assignment.team,
      assignmentType: assignment.assignmentType,
      claimedBy: assignment.claimedBy,
      claimedAt: assignment.claimedAt,
      assignedAt: assignment.assignedAt,
      acceptedAt: assignment.acceptedAt,
      rejectedAt: assignment.rejectedAt,
      rejectionReason: assignment.rejectionReason,
      startedAt: assignment.startedAt,
      resolvedAt: assignment.resolvedAt,
      verifiedAt: assignment.verifiedAt,
      history: assignment.history
    } : null;

    return res.json({
      success: true,
      complaint: plain
    });
  } catch (error) {
    next(error);
  }
}

async function getAllComplaints(req, res, next) {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access required"
      });
    }

    const { page, limit, skip } = getPagination(req.query);
    const filter = {};

    if (req.query.status) {
      if (!VALID_STATUSES.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid complaint status"
        });
      }

      filter.status = req.query.status;
    }

    if (req.query.wasteType) {
      if (!VALID_WASTE_TYPES.includes(req.query.wasteType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid waste type"
        });
      }

      filter.wasteType = req.query.wasteType;
    }

    const [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .populate("citizen", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Complaint.countDocuments(filter)
    ]);

    const assignments = await Assignment.find({
      complaint: { $in: complaints.map(item => item._id) }
    }).sort({ assignedAt: -1 });

    const complaintsWithAssignment = complaints.map(complaint => {
      const plain = complaint.toObject();
      const assignment = assignments.find(
        item => item.complaint.toString() === complaint._id.toString()
          && item.status !== "rejected"
          && item.status !== "cancelled"
      );
      plain.assignment = assignment ? {
        id: assignment._id,
        status: assignment.status,
        staff: assignment.staff,
        team: assignment.team,
        assignmentType: assignment.assignmentType,
        claimedBy: assignment.claimedBy,
        claimedAt: assignment.claimedAt,
        acceptedAt: assignment.acceptedAt,
        rejectedAt: assignment.rejectedAt,
        rejectionReason: assignment.rejectionReason,
        startedAt: assignment.startedAt,
        resolvedAt: assignment.resolvedAt,
        verifiedAt: assignment.verifiedAt,
        history: assignment.history
      } : null;
      return plain;
    });

    return res.json({
      success: true,
      complaints: complaintsWithAssignment,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
}

async function assignComplaint(req, res, next) {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access required"
      });
    }

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid complaint ID"
      });
    }

    if (!isValidObjectId(req.body?.staffId)) {
      return res.status(400).json({
        success: false,
        message: "A valid staff ID is required"
      });
    }

    const staff = await User.findOne({
      _id: req.body.staffId,
      role: "collection_staff",
      isActive: true
    });

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: "Active collection staff member not found"
      });
    }

    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: "Complaint not found"
      });
    }

    // Assignment is only allowed when the current status
    // permits the transition to "assigned".
    const allowedTransitions = ALLOWED_TRANSITIONS[complaint.status] || [];

    if (complaint.status !== "assigned" && !allowedTransitions.includes("assigned")) {
      return res.status(400).json({
        success: false,
        message: `Complaint cannot be assigned while its status is "${complaint.status}"`
      });
    }

    const team = await Team.findOne({
      members: staff._id,
      isActive: true
    }).select("_id");

    complaint.assignedTo = staff._id;
    complaint.assignedTeam = team?._id || null;
    complaint.status = "assigned";

    complaint.statusHistory.push({
      status: "assigned",
      changedBy: req.user._id,
      note: "Complaint assigned to collection staff",
      changedAt: new Date()
    });

    await complaint.save();

    await Assignment.updateMany(
      { complaint: complaint._id, status: { $in: ["pending", "accepted", "rejected", "in_progress", "verification_pending", "completion_rejected"] } },
      {
        $set: { status: "cancelled" },
        $push: {
          history: {
            action: "reassigned",
            actor: req.user._id,
            note: "Assignment cancelled because the complaint was reassigned",
            timestamp: new Date()
          }
        }
      }
    );

    const assignment = await Assignment.create({
      complaint: complaint._id,
      staff: staff._id,
      team: team?._id || null,
      assignmentType: "individual",
      assignedBy: req.user._id,
      assignedAt: new Date(),
      status: "pending",
      history: [{
        action: "assignment_created",
        actor: req.user._id,
        note: "Complaint assigned to collection staff",
        timestamp: new Date()
      }]
    });

    return res.json({
      success: true,
      message: "Complaint assigned successfully",
      complaint,
      assignment
    });
  } catch (error) {
    next(error);
  }
}

async function assignComplaintToTeam(req, res, next) {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Admin access required" });
    }
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid complaint ID" });
    }
    if (!isValidObjectId(req.body?.teamId)) {
      return res.status(400).json({ success: false, message: "A valid team ID is required" });
    }

    const team = await Team.findById(req.body.teamId);
    if (!team) {
      return res.status(404).json({ success: false, message: "Team not found" });
    }
    if (!team.isActive) {
      return res.status(409).json({ success: false, message: "Inactive teams cannot receive assignments" });
    }

    const activeMemberCount = await User.countDocuments({
      _id: { $in: team.members },
      role: "collection_staff",
      isActive: true
    });
    if (activeMemberCount < 1) {
      return res.status(409).json({ success: false, message: "Team must contain at least one active collection staff member" });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found" });
    }

    const allowedTransitions = ALLOWED_TRANSITIONS[complaint.status] || [];
    if (complaint.status !== "assigned" && !allowedTransitions.includes("assigned")) {
      return res.status(400).json({
        success: false,
        message: `Complaint cannot be assigned while its status is "${complaint.status}"`
      });
    }

    complaint.assignedTo = null;
    complaint.assignedTeam = team._id;
    complaint.status = "assigned";
    complaint.statusHistory.push({
      status: "assigned",
      changedBy: req.user._id,
      note: `Complaint assigned to team ${team.name}`,
      changedAt: new Date()
    });
    await complaint.save();

    await Assignment.updateMany(
      {
        complaint: complaint._id,
        status: { $nin: ["rejected", "cancelled", "verified"] }
      },
      {
        $set: { status: "cancelled" },
        $push: {
          history: {
            action: "reassigned",
            actor: req.user._id,
            note: "Assignment cancelled because the complaint was reassigned",
            timestamp: new Date()
          }
        }
      }
    );

    const assignment = await Assignment.create({
      complaint: complaint._id,
      staff: null,
      team: team._id,
      assignmentType: "team",
      claimedBy: null,
      claimedAt: null,
      assignedBy: req.user._id,
      assignedAt: new Date(),
      status: "pending",
      history: [{
        action: "assignment_created",
        actor: req.user._id,
        note: `Team assignment created for ${team.name}`,
        timestamp: new Date()
      }]
    });

    return res.json({
      success: true,
      message: `Complaint assigned to team ${team.name}`,
      complaint,
      assignment
    });
  } catch (error) {
    next(error);
  }
}

async function updateComplaintStatus(req, res, next) {
  try {
    if (!req.user || !["admin", "collection_staff"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Admin or collection staff access required"
      });
    }

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid complaint ID"
      });
    }

    const status = req.body?.status;

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid complaint status"
      });
    }

    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: "Complaint not found"
      });
    }

    if (
      req.user.role === "collection_staff" &&
      complaint.assignedTo?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "This complaint is not assigned to you"
      });
    }

    if (!ALLOWED_TRANSITIONS[complaint.status].includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change complaint status from ${complaint.status} to ${status}`
      });
    }

    if (req.user.role === "collection_staff") {
      let assignment = await Assignment.findOne({
        complaint: complaint._id,
        staff: req.user._id
      }).sort({ assignedAt: -1 });

      if (!assignment) {
        assignment = await Assignment.create({
          complaint: complaint._id,
          staff: req.user._id,
          assignedBy: req.user._id,
          assignedAt: complaint.updatedAt,
          status: complaint.status === "in_progress" ? "in_progress" : "accepted",
          acceptedAt: complaint.status === "in_progress" ? complaint.updatedAt : new Date(),
          history: [{
            action: "assignment_created",
            actor: req.user._id,
            note: "Legacy assignment migrated during status update",
            timestamp: new Date()
          }]
        });
      }

      if (status === "in_progress") {
        if (assignment.status !== "accepted") {
          return res.status(409).json({
            success: false,
            message: "Assignment must be accepted before collection can start"
          });
        }
        assignment.status = "in_progress";
        assignment.startedAt = new Date();
        assignment.history.push({
          action: "collection_started",
          actor: req.user._id,
          note: String(req.body?.note || "").trim().slice(0, 500),
          timestamp: new Date()
        });
        await assignment.save();
      }

      if (status === "resolved") {
        if (assignment.status !== "in_progress") {
          return res.status(409).json({
            success: false,
            message: "Collection must be in progress before it can be resolved"
          });
        }
        const hasAfterPhoto = complaint.collectionPhotos.some(photo => photo.kind === "after");
        if (!hasAfterPhoto) {
          return res.status(400).json({
            success: false,
            message: "At least one after-collection photo is required before resolution"
          });
        }
        const now = new Date();
        complaint.resolvedAt = now;
        complaint.collectionVerification = {
          status: "pending",
          verifiedBy: null,
          verifiedAt: null,
          reason: ""
        };
        assignment.status = "verification_pending";
        assignment.resolvedAt = now;
        assignment.history.push({
          action: "collection_resolved",
          actor: req.user._id,
          note: String(req.body?.note || "").trim().slice(0, 500),
          timestamp: now
        });
        await assignment.save();
      }
    }

    complaint.status = status;

    complaint.statusHistory.push({
      status,
      changedBy: req.user._id,
      note: String(req.body?.note || "").trim().slice(0, 500),
      changedAt: new Date()
    });

    await complaint.save();

    return res.json({
      success: true,
      message: "Complaint status updated",
      complaint
    });
  } catch (error) {
    next(error);
  }
}

async function getAssignedComplaints(req, res, next) {
  try {
    if (!req.user || req.user.role !== "collection_staff") {
      return res.status(403).json({
        success: false,
        message: "Collection staff access required"
      });
    }

    const { page, limit, skip } = getPagination(req.query);
    const teams = await Team.find({
      members: req.user._id,
      isActive: true
    }).select("_id");
    const teamIds = teams.map(team => team._id);
    const teamAssignments = await Assignment.find({
      team: { $in: teamIds },
      $or: [
        { assignmentType: "team", status: "pending", staff: null },
        { assignmentType: "team", claimedBy: req.user._id },
        { assignmentType: "team", staff: req.user._id }
      ]
    }).select("complaint");
    const teamComplaintIds = teamAssignments.map(item => item.complaint);
    const filter = {
      $or: [
        { assignedTo: req.user._id },
        { _id: { $in: teamComplaintIds } }
      ]
    };

    const [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .populate("citizen", "name email")
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      Complaint.countDocuments(filter)
    ]);

    const assignments = await Assignment.find({
      complaint: { $in: complaints.map(item => item._id) }
    }).sort({ assignedAt: -1 });

    const complaintsWithAssignment = complaints.map(complaint => {
      const plain = complaint.toObject();
      const assignment = assignments.find(
        item => item.complaint.toString() === complaint._id.toString()
          && item.status !== "rejected"
          && item.status !== "cancelled"
      );
      plain.assignment = assignment ? {
        id: assignment._id,
        status: assignment.status,
        assignmentType: assignment.assignmentType,
        team: assignment.team,
        staff: assignment.staff,
        claimedBy: assignment.claimedBy,
        claimedAt: assignment.claimedAt,
        acceptedAt: assignment.acceptedAt,
        rejectedAt: assignment.rejectedAt,
        rejectionReason: assignment.rejectionReason,
        startedAt: assignment.startedAt,
        resolvedAt: assignment.resolvedAt,
        verifiedAt: assignment.verifiedAt,
        history: assignment.history
      } : null;
      return plain;
    });

    return res.json({
      success: true,
      complaints: complaintsWithAssignment,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
}

async function getComplaintAnalytics(req, res, next) {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access required"
      });
    }

    const [byStatus, byWasteType, totals] = await Promise.all([
      Complaint.aggregate([
        { $group: { _id: "$status", value: { $sum: 1 } } }
      ]),
      Complaint.aggregate([
        { $group: { _id: "$wasteType", value: { $sum: 1 } } }
      ]),
      Complaint.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            resolved: {
              $sum: {
                $cond: [{ $eq: ["$status", "resolved"] }, 1, 0]
              }
            },
            rejected: {
              $sum: {
                $cond: [{ $eq: ["$status", "rejected"] }, 1, 0]
              }
            }
          }
        }
      ])
    ]);

    return res.json({
      success: true,
      analytics: {
        byStatus,
        byWasteType,
        total: totals[0]?.total || 0,
        resolved: totals[0]?.resolved || 0,
        rejected: totals[0]?.rejected || 0
      }
    });
  } catch (error) {
    next(error);
  }
}

async function trackComplaintPublic(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid complaint ID"
      });
    }

    const complaint = await Complaint.findById(req.params.id).select(
      "_id title wasteType location.address status priority resolvedAt collectionVerification.status createdAt updatedAt statusHistory.status statusHistory.changedAt"
    );

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: "Complaint not found"
      });
    }

    return res.json({
      success: true,
      complaint: {
        id: complaint._id,
        title: complaint.title,
        type: complaint.wasteType,
        wasteType: complaint.wasteType,
        address: complaint.location?.address || "",
        status: complaint.status,
        priority: complaint.priority,
        date: complaint.createdAt ? complaint.createdAt.toISOString() : null,
        resolvedAt: complaint.resolvedAt,
        verificationStatus: complaint.collectionVerification?.status || "not_required",
        createdAt: complaint.createdAt,
        updatedAt: complaint.updatedAt,
        statusHistory: complaint.statusHistory.map(item => ({
          status: item.status,
          changedAt: item.changedAt
        }))
      }
    });
  } catch (error) {
    next(error);
  }
}

async function attachComplaintImage(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid complaint ID"
      });
    }

    if (!["citizen", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only a citizen or admin can attach complaint images"
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "An image file is required"
      });
    }

    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: "Complaint not found"
      });
    }

    if (
      req.user.role === "citizen" &&
      complaint.citizen.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You do not own this complaint"
      });
    }

    let imageMetadata;

    try {
      imageMetadata = await processAndStoreImage(req.file.buffer);
    } catch (error) {
      return next(error);
    }

    if (complaint.images.length >= 5) {
      await removeStoredImage(imageMetadata.storageName);

      return res.status(400).json({
        success: false,
        message: "A complaint cannot contain more than five images"
      });
    }

    complaint.images.push({
      storageName: imageMetadata.storageName,
      mimeType: imageMetadata.mimeType,
      size: imageMetadata.size,
      width: imageMetadata.width,
      height: imageMetadata.height,
      uploadedAt: imageMetadata.uploadedAt
    });

    const attachedImage = complaint.images[complaint.images.length - 1];
    attachedImage.url = `/api/complaints/${complaint._id}/images/${attachedImage._id}`;

    try {
      await complaint.save();
    } catch (saveError) {
      complaint.images.pull(attachedImage._id);
      await removeStoredImage(imageMetadata.storageName);
      throw saveError;
    }

    return res.status(201).json({
      success: true,
      message: "Image attached successfully",
      image: complaint.images[complaint.images.length - 1]
    });
  } catch (error) {
    next(error);
  }
}

async function getComplaintImage(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid complaint ID"
      });
    }

    const complaint = await Complaint.findById(req.params.id)
      .select("citizen assignedTo images");

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: "Complaint not found"
      });
    }

    const image = complaint.images.id(req.params.imageId);

    if (!image) {
      return res.status(404).json({
        success: false,
        message: "Image not found"
      });
    }

    const isAdmin = req.user.role === "admin";

    const isOwner =
      req.user.role === "citizen" &&
      complaint.citizen.toString() === req.user._id.toString();

    const isAssignedStaff =
      req.user.role === "collection_staff" &&
      complaint.assignedTo?.toString() === req.user._id.toString();

    if (!isAdmin && !isOwner && !isAssignedStaff) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to view this image"
      });
    }

    const filePath = resolveStoredImage(image.storageName);

    if (!filePath) {
      return res.status(404).json({
        success: false,
        message: "Image file not found"
      });
    }

    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({
        success: false,
        message: "Image file not found"
      });
    }

    res.set("Cache-Control", "private, no-store");
    res.set("X-Content-Type-Options", "nosniff");

    return res.type(image.mimeType).sendFile(filePath);
  } catch (error) {
    next(error);
  }
}

async function deleteComplaintImage(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    if (
      !isValidObjectId(req.params.id) ||
      !isValidObjectId(req.params.imageId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid complaint or image ID"
      });
    }

    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: "Complaint not found"
      });
    }

    if (
      req.user.role !== "admin" &&
      !(
        req.user.role === "citizen" &&
        complaint.citizen.toString() === req.user._id.toString()
      )
    ) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to remove this image"
      });
    }

    const image = complaint.images.id(req.params.imageId);

    if (!image) {
      return res.status(404).json({
        success: false,
        message: "Image not found"
      });
    }

    const storageName = image.storageName;

    image.deleteOne();
    await complaint.save();
    await removeStoredImage(storageName);

    return res.json({
      success: true,
      message: "Image removed successfully"
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createComplaint,
  getMyComplaints,
  getComplaintById,
  getAllComplaints,
  assignComplaint,
  assignComplaintToTeam,
  updateComplaintStatus,
  getAssignedComplaints,
  getComplaintAnalytics,
  trackComplaintPublic,
  attachComplaintImage,
  getComplaintImage,
  deleteComplaintImage
};