require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const Team = require("../models/Team");
const Complaint = require("../models/Complaint");
const Assignment = require("../models/Assignment");

const baseUrl = "http://127.0.0.1:5000/api";
const runId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const password = `Test-${runId}-Password123`;
const adminEmail = `phase8-admin-${runId}@example.test`;
const staffEmail = `phase8-staff-${runId}@example.test`;
const inactiveStaffEmail = `phase8-inactive-${runId}@example.test`;
const citizenEmail = `phase8-citizen-${runId}@example.test`;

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

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  let admin;
  let staff;
  let inactiveStaff;
  let citizen;
  let teamId;
  let secondTeamId;
  const complaintIds = [];

  try {
    admin = await User.create({ name: "Phase8 Admin", email: adminEmail, password, role: "admin" });
    staff = await User.create({ name: "Phase8 Staff", email: staffEmail, password, role: "collection_staff", isActive: true });
    inactiveStaff = await User.create({ name: "Phase8 Inactive Staff", email: inactiveStaffEmail, password, role: "collection_staff", isActive: false });
    citizen = await User.create({ name: "Phase8 Citizen", email: citizenEmail, password, role: "citizen" });

    const adminToken = await login(adminEmail);
    const staffToken = await login(staffEmail);
    const citizenToken = await login(citizenEmail);

    const citizenCreate = await request("/teams/", options("POST", citizenToken, {
      name: "Unauthorized Team",
      area: "Test Area"
    }));
    assert(citizenCreate.status === 403, "Citizen created a team");

    const created = await request("/teams/", options("POST", adminToken, {
      name: `Phase8 Team ${runId}`,
      description: "Temporary team for Phase 8 API testing",
      area: "Test Area",
      isActive: true
    }));
    assert(created.status === 201, `Team creation failed: ${created.body.message || created.status}`);
    teamId = created.body.team._id;

    const listed = await request("/teams/", options("GET", adminToken));
    assert(listed.status === 200 && listed.body.teams.some(team => team._id === teamId), "Created team was not listed");

    const updated = await request(`/teams/${teamId}`, options("PATCH", adminToken, {
      name: `Phase8 Team Updated ${runId}`,
      description: "Updated temporary description",
      area: "Updated Test Area"
    }));
    assert(updated.status === 200, `Team update failed: ${updated.body.message || updated.status}`);

    const addMember = await request(`/teams/${teamId}/members`, options("POST", adminToken, { staffId: staff._id.toString() }));
    assert(addMember.status === 200, `Active staff could not join team: ${addMember.body.message || addMember.status}`);

    const duplicateMember = await request(`/teams/${teamId}/members`, options("POST", adminToken, { staffId: staff._id.toString() }));
    assert(duplicateMember.status === 409, "Duplicate team member was accepted");

    const inactiveMember = await request(`/teams/${teamId}/members`, options("POST", adminToken, { staffId: inactiveStaff._id.toString() }));
    assert(inactiveMember.status === 409, "Inactive staff joined team");

    const secondTeam = await request("/teams/", options("POST", adminToken, {
      name: `Phase8 Second Team ${runId}`,
      area: "Second Test Area"
    }));
    assert(secondTeam.status === 201, "Second team creation failed");
    secondTeamId = secondTeam.body.team._id;

    const conflictingMember = await request(`/teams/${secondTeamId}/members`, options("POST", adminToken, { staffId: staff._id.toString() }));
    assert(conflictingMember.status === 409, "Staff joined conflicting active teams");

    const invalidLeader = await request(`/teams/${teamId}/leader`, options("PATCH", adminToken, { leaderId: citizen._id.toString() }));
    assert(invalidLeader.status === 400, "Non-staff/non-member became team leader");

    const memberLeader = await request(`/teams/${teamId}/leader`, options("PATCH", adminToken, { leaderId: staff._id.toString() }));
    assert(memberLeader.status === 200, "Valid team member could not become leader");

    const staffTeam = await request("/teams/mine", options("GET", staffToken));
    assert(staffTeam.status === 200 && staffTeam.body.team._id === teamId, "Staff cannot view own team");

    const citizenTeam = await request("/teams/mine", options("GET", citizenToken));
    assert(citizenTeam.status === 403, "Citizen accessed staff-only team endpoint");

    const complaint = await Complaint.create({
      citizen: citizen._id,
      title: `Phase8 Assignment Compatibility ${runId}`,
      description: "Temporary complaint used to verify team assignment compatibility.",
      wasteType: "Recyclables",
      location: { address: "Temporary Phase8 team test location", type: "Point", coordinates: [73.0479, 31.4504] },
      status: "verified",
      statusHistory: [{ status: "pending", changedBy: citizen._id, note: "Submitted", changedAt: new Date() }, { status: "verified", changedBy: admin._id, note: "Verified", changedAt: new Date() }]
    });
    complaintIds.push(complaint._id);

    const assigned = await request(`/complaints/${complaint._id}/assign`, options("PATCH", adminToken, { staffId: staff._id.toString() }));
    assert(assigned.status === 200, `Individual assignment failed: ${assigned.body.message || assigned.status}`);

    const assignment = await Assignment.findOne({ complaint: complaint._id }).sort({ assignedAt: -1 });
    assert(assignment.team && assignment.team.toString() === teamId, "Individual assignment did not receive team reference");

    const workload = await request(`/teams/${teamId}/workload`, options("GET", adminToken));
    assert(workload.status === 200, "Team workload endpoint failed");
    assert(workload.body.workload.totalAssigned >= 1, "Team workload did not include assignment");

    const deleteActive = await request(`/teams/${teamId}`, options("DELETE", adminToken));
    assert(deleteActive.status === 409, "Team with active assignment was deleted");

    const removeActiveMember = await request(`/teams/${teamId}/members/${staff._id}`, options("DELETE", adminToken));
    assert(removeActiveMember.status === 409, "Team member removed while holding active assignment");

    await Assignment.deleteMany({ complaint: complaint._id });
    await Complaint.deleteMany({ _id: complaint._id });
    complaintIds.length = 0;

    const removeMember = await request(`/teams/${teamId}/members/${staff._id}`, options("DELETE", adminToken));
    assert(removeMember.status === 200, "Team member removal failed");

    const reAddMember = await request(`/teams/${teamId}/members`, options("POST", adminToken, { staffId: staff._id.toString() }));
    assert(reAddMember.status === 200, "Staff could not rejoin after removal");

    const reLeader = await request(`/teams/${teamId}/leader`, options("PATCH", adminToken, { leaderId: staff._id.toString() }));
    assert(reLeader.status === 200, "Leader could not be reassigned");

    const removeLeader = await request(`/teams/${teamId}/leader`, options("PATCH", adminToken, { leaderId: null }));
    assert(removeLeader.status === 200, "Team leader could not be removed");

    const deactivate = await request(`/teams/${teamId}`, options("PATCH", adminToken, { isActive: false }));
    assert(deactivate.status === 200 && deactivate.body.team.isActive === false, "Team deactivation failed");

    const addInactiveTeamMember = await request(`/teams/${teamId}/members`, options("POST", adminToken, { staffId: inactiveStaff._id.toString() }));
    assert(addInactiveTeamMember.status === 409, "Inactive team accepted a new member");

    const deleteInactive = await request(`/teams/${teamId}`, options("DELETE", adminToken));
    assert(deleteInactive.status === 200, "Inactive empty team could not be deleted");

    const deleteSecond = await request(`/teams/${secondTeamId}`, options("DELETE", adminToken));
    assert(deleteSecond.status === 200, "Second empty team could not be deleted");

    console.log("Phase 8 team CRUD, membership, leader, workload, authorization and Phase 9 compatibility checks passed");
  } finally {
    if (complaintIds.length) await Complaint.deleteMany({ _id: { $in: complaintIds } });
    await Assignment.deleteMany({ $or: [{ staff: staff?._id }, { complaint: { $in: complaintIds } }] });
    await Complaint.deleteMany({ title: { $regex: "^Phase8 Assignment Compatibility " } });
    await Team.deleteMany({ name: { $regex: "^Phase8 " } });
    await User.deleteMany({ email: { $in: [adminEmail, staffEmail, inactiveStaffEmail, citizenEmail] } });
    await mongoose.disconnect();
  }
}

main().catch(async error => {
  console.error(error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
