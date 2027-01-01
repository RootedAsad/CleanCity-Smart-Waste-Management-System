require("dotenv").config();
const mongoose = require("mongoose");
const sharp = require("sharp");
const User = require("../models/User");
const Team = require("../models/Team");
const Complaint = require("../models/Complaint");
const Assignment = require("../models/Assignment");

const baseUrl = "http://127.0.0.1:5000/api";
const runId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const password = `Test-${runId}-Password123`;
const adminEmail = `phase9team-admin-${runId}@example.test`;
const staffAEmail = `phase9team-staff-a-${runId}@example.test`;
const staffBEmail = `phase9team-staff-b-${runId}@example.test`;
const outsiderEmail = `phase9team-outsider-${runId}@example.test`;
const citizenEmail = `phase9team-citizen-${runId}@example.test`;

function options(method, token, payload) {
  return {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(payload !== undefined ? { body: JSON.stringify(payload) } : {})
  };
}

async function request(path, requestOptions) {
  const response = await fetch(`${baseUrl}${path}`, requestOptions);
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body };
}

async function login(email) {
  const result = await request("/auth/login", options("POST", null, { email, password }));
  if (result.status !== 200 || !result.body.token) {
    throw new Error(`Login failed for ${email}`);
  }
  return result.body.token;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function pngBuffer() {
  return sharp({
    create: {
      width: 40,
      height: 40,
      channels: 4,
      background: { r: 30, g: 120, b: 60, alpha: 1 }
    }
  }).png().toBuffer();
}

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  let admin;
  let staffA;
  let staffB;
  let outsider;
  let citizen;
  let team;
  let inactiveTeam;
  let complaint;
  const complaintIds = [];

  try {
    admin = await User.create({ name: "Phase9 Team Admin", email: adminEmail, password, role: "admin" });
    staffA = await User.create({ name: "Phase9 Team Staff A", email: staffAEmail, password, role: "collection_staff", isActive: true });
    staffB = await User.create({ name: "Phase9 Team Staff B", email: staffBEmail, password, role: "collection_staff", isActive: true });
    outsider = await User.create({ name: "Phase9 Team Outsider", email: outsiderEmail, password, role: "collection_staff", isActive: true });
    citizen = await User.create({ name: "Phase9 Team Citizen", email: citizenEmail, password, role: "citizen" });

    team = await Team.create({
      name: `Phase9 Team ${runId}`,
      description: "Temporary team-level assignment test",
      area: "Phase9 Test Area",
      isActive: true,
      createdBy: admin._id,
      members: [staffA._id, staffB._id],
      leader: staffA._id
    });
    inactiveTeam = await Team.create({
      name: `Phase9 Inactive Team ${runId}`,
      area: "Inactive Test Area",
      isActive: false,
      createdBy: admin._id,
      members: [outsider._id]
    });

    const adminToken = await login(adminEmail);
    const staffAToken = await login(staffAEmail);
    const staffBToken = await login(staffBEmail);
    const outsiderToken = await login(outsiderEmail);
    const citizenToken = await login(citizenEmail);

    complaint = await Complaint.create({
      citizen: citizen._id,
      title: `Phase9 Team Assignment ${runId}`,
      description: "Temporary team-level assignment verification complaint.",
      wasteType: "Recyclables",
      location: { address: "Phase9 team test address", type: "Point", coordinates: [73.0479, 31.4504] },
      status: "verified",
      statusHistory: [
        { status: "pending", changedBy: citizen._id, note: "Submitted", changedAt: new Date() },
        { status: "verified", changedBy: admin._id, note: "Verified", changedAt: new Date() }
      ]
    });
    complaintIds.push(complaint._id);

    const invalidTeam = await request(`/complaints/${complaint._id}/assign-team`, options("PATCH", adminToken, { teamId: "not-an-object-id" }));
    assert(invalidTeam.status === 400, "Invalid team ID was accepted");

    const missingTeam = await request(`/complaints/${complaint._id}/assign-team`, options("PATCH", adminToken, { teamId: new mongoose.Types.ObjectId().toString() }));
    assert(missingTeam.status === 404, "Missing team was accepted");

    const inactiveAssign = await request(`/complaints/${complaint._id}/assign-team`, options("PATCH", adminToken, { teamId: inactiveTeam._id.toString() }));
    assert(inactiveAssign.status === 409, "Inactive team received an assignment");

    const assigned = await request(`/complaints/${complaint._id}/assign-team`, options("PATCH", adminToken, { teamId: team._id.toString() }));
    assert(assigned.status === 200, `Team assignment failed: ${assigned.body.message || assigned.status}`);
    assert(assigned.body.complaint.assignedTeam === team._id.toString(), "Complaint did not store assignedTeam");
    assert(assigned.body.complaint.assignedTo === null, "Team assignment unexpectedly assigned an individual staff");
    assert(assigned.body.assignment.assignmentType === "team", "Assignment type was not team");
    assert(assigned.body.assignment.staff === null, "Team assignment had an initial staff owner");

    let assignment = await Assignment.findOne({ complaint: complaint._id }).sort({ assignedAt: -1 });
    assert(assignment.team.toString() === team._id.toString(), "Assignment team reference missing");

    const outsiderClaim = await request(`/complaints/${complaint._id}/assignment/claim`, options("PATCH", outsiderToken));
    assert(outsiderClaim.status === 403, "Non-member claimed team assignment");

    const claims = await Promise.all([
      request(`/complaints/${complaint._id}/assignment/claim`, options("PATCH", staffAToken)),
      request(`/complaints/${complaint._id}/assignment/claim`, options("PATCH", staffBToken))
    ]);
    assert(claims.filter(item => item.status === 200).length === 1, "Concurrent team claims did not produce exactly one winner");
    assert(claims.filter(item => item.status === 409).length === 1, "Concurrent loser did not receive a conflict");

    const winningClaim = claims.find(item => item.status === 200);
    const responsibleId = winningClaim.body.assignment.claimedBy;
    const responsibleToken = responsibleId === staffA._id.toString() ? staffAToken : staffBToken;
    const nonResponsibleToken = responsibleId === staffA._id.toString() ? staffBToken : staffAToken;
    const responsibleUser = responsibleId === staffA._id.toString() ? staffA : staffB;

    assignment = await Assignment.findById(assignment._id);
    assert(assignment.staff.toString() === responsibleId, "Claim did not set responsible staff");
    assert(assignment.claimedBy.toString() === responsibleId, "ClaimedBy was not set");
    assert(assignment.history.some(item => item.action === "team_assignment_claimed"), "Claim history missing");

    const teamTasks = await request("/complaints/assigned", options("GET", staffAToken));
    assert(teamTasks.status === 200, "Team member could not list team assignment");

    const teamComplaints = await request(`/teams/${team._id}/complaints`, options("GET", adminToken));
    assert(teamComplaints.status === 200 && teamComplaints.body.complaints.some(item => item._id === complaint._id.toString()), "Team complaint listing missed assignment");

    const workload = await request(`/teams/${team._id}/workload`, options("GET", adminToken));
    assert(workload.status === 200 && workload.body.workload.totalAssigned >= 1, "Team workload missed team assignment");

    const accepted = await request(`/complaints/${complaint._id}/assignment/accept`, options("PATCH", responsibleToken));
    assert(accepted.status === 200, `Responsible staff could not accept: ${accepted.body.message || accepted.status}`);

    const wrongAccept = await request(`/complaints/${complaint._id}/assignment/accept`, options("PATCH", nonResponsibleToken));
    assert(wrongAccept.status === 403, "Non-responsible staff accepted team assignment");

    const started = await request(`/complaints/${complaint._id}/status`, options("PATCH", responsibleToken, { status: "in_progress", note: "Team claimant started" }));
    assert(started.status === 200, "Responsible staff could not start team collection");

    const wrongStart = await request(`/complaints/${complaint._id}/status`, options("PATCH", nonResponsibleToken, { status: "resolved", note: "Unauthorized" }));
    assert(wrongStart.status === 403, "Non-responsible staff changed team collection status");

    const image = await pngBuffer();
    for (const kind of ["before", "after"]) {
      const form = new FormData();
      form.append("image", new Blob([image], { type: "image/png" }), `${kind}.png`);
      const uploaded = await fetch(`${baseUrl}/complaints/${complaint._id}/collection-photos/${kind}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${responsibleToken}` },
        body: form
      });
      assert(uploaded.status === 201, `${kind} team photo upload failed`);
    }

    const stored = await Complaint.findById(complaint._id);
    assert(stored.collectionPhotos.length === 2, "Team photo metadata missing");

    const resolved = await request(`/complaints/${complaint._id}/status`, options("PATCH", responsibleToken, { status: "resolved", note: "Team collection resolved" }));
    assert(resolved.status === 200, `Team collection resolution failed: ${resolved.body.message || resolved.status}`);

    const approved = await request(`/complaints/${complaint._id}/verification`, options("PATCH", adminToken, { decision: "approve", reason: "Team evidence verified" }));
    assert(approved.status === 200, "Admin could not verify team assignment");
    assert(approved.body.assignment.status === "verified", "Team assignment was not marked verified");

    const reassignmentComplaint = await Complaint.create({
      citizen: citizen._id,
      title: `Phase9 Team Reassignment ${runId}`,
      description: "Temporary team reassignment verification complaint.",
      wasteType: "Household waste",
      location: { address: "Phase9 reassignment address", type: "Point", coordinates: [73.048, 31.451] },
      status: "verified",
      statusHistory: [
        { status: "pending", changedBy: citizen._id, note: "Submitted", changedAt: new Date() },
        { status: "verified", changedBy: admin._id, note: "Verified", changedAt: new Date() }
      ]
    });
    complaintIds.push(reassignmentComplaint._id);

    const teamAssigned = await request(`/complaints/${reassignmentComplaint._id}/assign-team`, options("PATCH", adminToken, { teamId: team._id.toString() }));
    assert(teamAssigned.status === 200, "Second team assignment failed");
    const individualAssigned = await request(`/complaints/${reassignmentComplaint._id}/assign`, options("PATCH", adminToken, { staffId: outsider._id.toString() }));
    assert(individualAssigned.status === 200, "Team-to-individual reassignment failed");
    const reassignmentAssignment = await Assignment.findOne({ complaint: reassignmentComplaint._id }).sort({ assignedAt: -1 });
    assert(reassignmentAssignment.assignmentType === "individual", "Reassignment did not create individual Assignment");
    const reassignmentComplaintStored = await Complaint.findById(reassignmentComplaint._id);
    assert(reassignmentComplaintStored.assignedTeam === null, "Complaint retained team assignment after reassignment");

    console.log("Phase 9 team assignment, atomic claim, authorization, photos, verification, reassignment and workload checks passed");
  } finally {
    if (complaintIds.length) {
      const complaints = await Complaint.find({ _id: { $in: complaintIds } }).select("collectionPhotos");
      for (const saved of complaints) {
        for (const photo of saved.collectionPhotos || []) {
          await removeTestImage(photo.storageName);
        }
      }
      await Complaint.deleteMany({ _id: { $in: complaintIds } });
      await Assignment.deleteMany({ complaint: { $in: complaintIds } });
    }
    await Team.deleteMany({ name: { $regex: "^Phase9 (Team|Inactive Team) " } });
    await User.deleteMany({ email: { $in: [adminEmail, staffAEmail, staffBEmail, outsiderEmail, citizenEmail] } });
    await mongoose.disconnect();
  }
}

async function removeTestImage(storageName) {
  const fs = require("fs/promises");
  const path = require("path");
  const filePath = path.resolve(__dirname, "..", "uploads", "complaints", storageName);
  await fs.unlink(filePath).catch(() => {});
}

main().catch(async error => {
  console.error(error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
