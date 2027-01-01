const mongoose = require("mongoose");
const Team = require("../models/Team");
const User = require("../models/User");
const Assignment = require("../models/Assignment");
const Complaint = require("../models/Complaint");

function isValidObjectId(value) {
  return typeof value === "string"
    && /^[a-f\d]{24}$/i.test(value)
    && mongoose.Types.ObjectId.isValid(value);
}

function getPagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10));
  return { page, limit, skip: (page - 1) * limit };
}

async function findTeamOr404(req, res) {
  if (!isValidObjectId(req.params.id)) {
    res.status(400).json({ success: false, message: "Invalid team ID" });
    return null;
  }
  const team = await Team.findById(req.params.id);
  if (!team) {
    res.status(404).json({ success: false, message: "Team not found" });
    return null;
  }
  return team;
}

async function getTeams(req, res, next) {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (typeof req.query.isActive !== "undefined") {
      if (!["true", "false"].includes(req.query.isActive)) {
        return res.status(400).json({ success: false, message: "isActive must be true or false" });
      }
      filter.isActive = req.query.isActive === "true";
    }
    if (req.query.search) {
      const search = String(req.query.search).trim();
      if (search) filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { area: { $regex: search, $options: "i" } }
      ];
    }

    if (req.user.role === "collection_staff") {
      filter.members = req.user._id;
    }

    const [teams, total] = await Promise.all([
      Team.find(filter)
        .populate("leader", "name email phone area isActive")
        .populate("members", "name email phone area isActive")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Team.countDocuments(filter)
    ]);

    return res.json({
      success: true,
      teams,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
}

async function getTeam(req, res, next) {
  try {
    const team = await findTeamOr404(req, res);
    if (!team) return;

    const isAdmin = req.user.role === "admin";
    const isMember = team.members.some(member => member.toString() === req.user._id.toString());
    if (!isAdmin && !(req.user.role === "collection_staff" && isMember)) {
      return res.status(403).json({ success: false, message: "You do not have permission to view this team" });
    }

    await team.populate("leader", "name email phone area isActive");
    await team.populate("members", "name email phone area isActive");
    await team.populate("createdBy", "name email");

    return res.json({ success: true, team });
  } catch (error) {
    next(error);
  }
}

async function createTeam(req, res, next) {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const description = typeof req.body?.description === "string" ? req.body.description.trim() : "";
    const area = typeof req.body?.area === "string" ? req.body.area.trim() : "";
    const isActive = typeof req.body?.isActive === "boolean" ? req.body.isActive : true;

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({ success: false, message: "Team name must be between 2 and 100 characters" });
    }
    if (!area || area.length > 120) {
      return res.status(400).json({ success: false, message: "Operational area is required and cannot exceed 120 characters" });
    }
    if (description.length > 1000) {
      return res.status(400).json({ success: false, message: "Team description cannot exceed 1000 characters" });
    }

    const team = await Team.create({
      name,
      description,
      area,
      isActive,
      createdBy: req.user._id,
      members: [],
      leader: null
    });

    return res.status(201).json({ success: true, message: "Team created successfully", team });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "A team with this name already exists" });
    }
    next(error);
  }
}

async function updateTeam(req, res, next) {
  try {
    const team = await findTeamOr404(req, res);
    if (!team) return;

    if (typeof req.body?.name === "string") team.name = req.body.name.trim();
    if (typeof req.body?.description === "string") team.description = req.body.description.trim();
    if (typeof req.body?.area === "string") team.area = req.body.area.trim();
    if (typeof req.body?.isActive === "boolean") team.isActive = req.body.isActive;

    if (team.isActive === false) {
      const activeAssignment = await Assignment.findOne({
        team: team._id,
        status: { $nin: ["rejected", "cancelled", "verified"] }
      }).lean();
      if (activeAssignment) {
        return res.status(409).json({
          success: false,
          message: "Team cannot be deactivated while it has active assignments"
        });
      }
    }

    if (team.name.length < 2 || team.name.length > 100) {
      return res.status(400).json({ success: false, message: "Team name must be between 2 and 100 characters" });
    }
    if (!team.area || team.area.length > 120) {
      return res.status(400).json({ success: false, message: "Operational area is required and cannot exceed 120 characters" });
    }
    if (team.description.length > 1000) {
      return res.status(400).json({ success: false, message: "Team description cannot exceed 1000 characters" });
    }

    await team.save();
    await team.populate("leader", "name email phone area isActive");
    await team.populate("members", "name email phone area isActive");

    return res.json({ success: true, message: "Team updated successfully", team });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "A team with this name already exists" });
    }
    next(error);
  }
}

async function deleteTeam(req, res, next) {
  try {
    const team = await findTeamOr404(req, res);
    if (!team) return;

    const activeAssignment = await Assignment.findOne({
      team: team._id,
      status: { $nin: ["rejected", "cancelled", "verified"] }
    }).lean();
    if (activeAssignment) {
      return res.status(409).json({
        success: false,
        message: "Team cannot be deleted while it has active assignments"
      });
    }

    await Team.deleteOne({ _id: team._id });
    await Assignment.updateMany(
      { team: team._id },
      { $set: { team: null } }
    );

    return res.json({ success: true, message: "Team deleted successfully" });
  } catch (error) {
    next(error);
  }
}

async function addMember(req, res, next) {
  try {
    const team = await findTeamOr404(req, res);
    if (!team) return;
    if (!team.isActive) {
      return res.status(409).json({ success: false, message: "Inactive teams cannot accept new members" });
    }

    const staffId = req.body?.staffId;
    if (!isValidObjectId(staffId)) {
      return res.status(400).json({ success: false, message: "A valid staff ID is required" });
    }

    const staff = await User.findOne({ _id: staffId, role: "collection_staff" });
    if (!staff) {
      return res.status(404).json({ success: false, message: "Collection staff member not found" });
    }
    if (!staff.isActive) {
      return res.status(409).json({ success: false, message: "Inactive staff cannot join a team" });
    }
    if (team.members.some(member => member.toString() === staff._id.toString())) {
      return res.status(409).json({ success: false, message: "Staff member is already in this team" });
    }

    const conflictingTeam = await Team.findOne({
      _id: { $ne: team._id },
      isActive: true,
      members: staff._id
    });
    if (conflictingTeam) {
      return res.status(409).json({
        success: false,
        message: `Staff member already belongs to active team "${conflictingTeam.name}"`
      });
    }

    team.members.push(staff._id);
    await team.save();
    await team.populate("leader", "name email phone area isActive");
    await team.populate("members", "name email phone area isActive");

    return res.json({ success: true, message: "Team member added successfully", team });
  } catch (error) {
    next(error);
  }
}

async function removeMember(req, res, next) {
  try {
    const team = await findTeamOr404(req, res);
    if (!team) return;
    if (!isValidObjectId(req.params.staffId)) {
      return res.status(400).json({ success: false, message: "Invalid staff ID" });
    }

    if (!team.members.some(member => member.toString() === req.params.staffId)) {
      return res.status(404).json({ success: false, message: "Staff member is not in this team" });
    }

    const activeAssignment = await Assignment.findOne({
      team: team._id,
      status: { $nin: ["rejected", "cancelled", "verified"] },
      $or: [
        { staff: req.params.staffId },
        { staff: null, assignmentType: "team" }
      ]
    }).lean();
    if (activeAssignment) {
      return res.status(409).json({
        success: false,
        message: "Staff member cannot be removed while holding an active team assignment"
      });
    }

    team.members = team.members.filter(member => member.toString() !== req.params.staffId);
    if (team.leader?.toString() === req.params.staffId) {
      team.leader = null;
    }
    await team.save();
    await team.populate("leader", "name email phone area isActive");
    await team.populate("members", "name email phone area isActive");

    return res.json({ success: true, message: "Team member removed successfully", team });
  } catch (error) {
    next(error);
  }
}

async function updateLeader(req, res, next) {
  try {
    const team = await findTeamOr404(req, res);
    if (!team) return;

    const leaderId = req.body?.leaderId;
    if (leaderId === null || leaderId === "") {
      team.leader = null;
      await team.save();
      return res.json({ success: true, message: "Team leader removed", team });
    }
    if (!isValidObjectId(leaderId)) {
      return res.status(400).json({ success: false, message: "A valid leader ID is required" });
    }
    if (!team.members.some(member => member.toString() === leaderId)) {
      return res.status(400).json({ success: false, message: "Team leader must be a member of this team" });
    }

    const leader = await User.findOne({
      _id: leaderId,
      role: "collection_staff",
      isActive: true
    });
    if (!leader) {
      return res.status(409).json({ success: false, message: "Only active collection staff can become team leader" });
    }

    team.leader = leader._id;
    await team.save();
    await team.populate("leader", "name email phone area isActive");
    await team.populate("members", "name email phone area isActive");

    return res.json({ success: true, message: "Team leader updated successfully", team });
  } catch (error) {
    next(error);
  }
}

async function getTeamWorkload(req, res, next) {
  try {
    const team = await findTeamOr404(req, res);
    if (!team) return;

    const isAdmin = req.user.role === "admin";
    const isMember = team.members.some(member => member.toString() === req.user._id.toString());
    if (!isAdmin && !(req.user.role === "collection_staff" && isMember)) {
      return res.status(403).json({ success: false, message: "You do not have permission to view this team workload" });
    }

    const staffIds = team.members;
    const assignments = await Assignment.find({ team: team._id })
      .select("status complaint team staff");

    const workload = {
      totalAssigned: assignments.length,
      pending: assignments.filter(item => item.status === "pending").length,
      accepted: assignments.filter(item => item.status === "accepted").length,
      inProgress: assignments.filter(item => item.status === "in_progress").length,
      resolved: assignments.filter(item => item.status === "resolved").length,
      verificationPending: assignments.filter(item => item.status === "verification_pending").length,
      verified: assignments.filter(item => item.status === "verified").length,
      rejected: assignments.filter(item => item.status === "rejected").length,
      reopened: assignments.filter(item => item.status === "completion_rejected").length,
      cancelled: assignments.filter(item => item.status === "cancelled").length
    };

    const memberWorkload = await Promise.all(staffIds.map(async staffId => {
      const staffAssignments = assignments.filter(item => item.staff.toString() === staffId.toString());
      return {
        staffId,
        total: staffAssignments.length,
        inProgress: staffAssignments.filter(item => item.status === "in_progress").length,
        resolved: staffAssignments.filter(item => item.status === "resolved" || item.status === "verification_pending").length,
        verified: staffAssignments.filter(item => item.status === "verified").length
      };
    }));

    return res.json({ success: true, workload, memberWorkload });
  } catch (error) {
    next(error);
  }
}

async function getTeamComplaints(req, res, next) {
  try {
    const team = await findTeamOr404(req, res);
    if (!team) return;

    const isAdmin = req.user.role === "admin";
    const isMember = team.members.some(member => member.toString() === req.user._id.toString());
    if (!isAdmin && !(req.user.role === "collection_staff" && isMember)) {
      return res.status(403).json({ success: false, message: "You do not have permission to view these team complaints" });
    }

    const assignments = await Assignment.find({ team: team._id })
      .sort({ assignedAt: -1 });
    const complaintIds = assignments.map(item => item.complaint);
    const complaints = await Complaint.find({ _id: { $in: complaintIds } })
      .populate("citizen", "name email")
      .sort({ updatedAt: -1 });

    const complaintsWithAssignment = complaints.map(complaint => {
      const plain = complaint.toObject();
      const assignment = assignments.find(item => item.complaint.toString() === complaint._id.toString());
      plain.assignment = assignment ? {
        id: assignment._id,
        assignmentType: assignment.assignmentType,
        status: assignment.status,
        team: assignment.team,
        staff: assignment.staff,
        claimedBy: assignment.claimedBy,
        claimedAt: assignment.claimedAt,
        history: assignment.history
      } : null;
      return plain;
    });

    return res.json({ success: true, complaints: complaintsWithAssignment });
  } catch (error) {
    next(error);
  }
}

async function getMyTeam(req, res, next) {
  try {
    if (req.user.role !== "collection_staff") {
      return res.status(403).json({ success: false, message: "Collection staff access required" });
    }
    const team = await Team.findOne({ members: req.user._id, isActive: true })
      .populate("leader", "name email phone area isActive")
      .populate("members", "name email phone area isActive")
      .populate("createdBy", "name email");
    if (!team) return res.json({ success: true, team: null });
    return res.json({ success: true, team });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getTeams,
  getTeam,
  createTeam,
  updateTeam,
  deleteTeam,
  addMember,
  removeMember,
  updateLeader,
  getTeamWorkload,
  getTeamComplaints,
  getMyTeam
};
