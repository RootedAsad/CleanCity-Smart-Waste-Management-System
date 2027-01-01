require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const Complaint = require("../models/Complaint");

const baseUrl = "http://localhost:5000/api";
const runId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const citizenEmail = `conversion-citizen-${runId}@example.test`;
const staffEmail = `conversion-staff-${runId}@example.test`;
const password = `Test-${runId}-Password123`;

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

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function login(email, loginPassword) {
  const result = await request("/auth/login", options("POST", null, { email, password: loginPassword }));
  assert(result.status === 200 && result.body.token, `Login failed for ${email}`);
  return result.body.token;
}

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  let citizen;
  let staff;
  let complaintId;
  try {
    citizen = await User.create({ name: "Phase Conversion Citizen", email: citizenEmail, password, role: "citizen" });
    staff = await User.create({ name: "Phase Conversion Staff", email: staffEmail, password, role: "collection_staff" });

    const citizenToken = await login(citizenEmail, password);
    const staffToken = await login(staffEmail, password);
    const adminToken = await login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);

    const profile = await request("/users/profile", options("GET", citizenToken));
    assert(profile.status === 200, "Citizen profile fetch failed");
    const profileUpdate = await request("/users/profile", options("PATCH", citizenToken, { name: "Updated Conversion Citizen", phone: "+92 300 1112222", area: "Test Area" }));
    assert(profileUpdate.status === 200, "Citizen profile update failed");
    assert(profileUpdate.body.user.phone === "+92 300 1112222", "Profile persistence failed");

    const created = await request("/complaints/", options("POST", citizenToken, {
      title: `Dummy removal test ${runId}`,
      description: "A temporary complaint used to verify assignment and status persistence.",
      wasteType: "Recyclables",
      location: { address: "Temporary test address", type: "Point", coordinates: [73.0479, 31.4504] }
    }));
    assert(created.status === 201, "Complaint creation failed");
    complaintId = created.body.complaint._id;
    assert(created.body.complaint.statusHistory[0].status === "pending", "Initial status history missing");

    const assigned = await request(`/complaints/${complaintId}/assign`, options("PATCH", adminToken, { staffId: staff._id.toString() }));
    assert(assigned.status === 200, "Admin assignment failed");
    assert(assigned.body.complaint.assignedTo === staff._id.toString(), "Assignment was not persisted");

    const staffTasks = await request("/complaints/assigned", options("GET", staffToken));
    assert(staffTasks.status === 200, "Staff assigned-task fetch failed");
    assert(staffTasks.body.complaints.some(item => item._id === complaintId), "Staff cannot see assigned complaint");

    const started = await request(`/complaints/${complaintId}/status`, options("PATCH", staffToken, { status: "in_progress", note: "Temporary test started" }));
    assert(started.status === 200, "Staff status transition failed");
    const resolved = await request(`/complaints/${complaintId}/status`, options("PATCH", staffToken, { status: "resolved", note: "Temporary test resolved" }));
    assert(resolved.status === 200, "Staff resolution transition failed");

    const tracked = await request(`/complaints/track/${complaintId}`, options("GET"));
    assert(tracked.status === 200, "Public tracking failed");
    assert(!tracked.body.complaint.citizen, "Public tracking exposed citizen field");
    assert(tracked.body.complaint.statusHistory.length >= 3, "Status history missing");

    const analytics = await request("/complaints/analytics", options("GET", adminToken));
    assert(analytics.status === 200, "Analytics fetch failed");
    assert(typeof analytics.body.analytics.total === "number", "Analytics response invalid");

    const staffUsers = await request("/users/?role=collection_staff", options("GET", adminToken));
    assert(staffUsers.status === 200, "Real staff user listing failed");
    assert(staffUsers.body.users.some(item => item._id === staff._id.toString()), "Staff user missing");

    console.log("Profile, assignment, status workflow, public tracking, users, and analytics checks passed");
  } finally {
    if (complaintId) await Complaint.deleteOne({ _id: complaintId, title: { $regex: "^Dummy removal test " } });
    await User.deleteMany({ email: { $in: [citizenEmail, staffEmail] } });
    await mongoose.disconnect();
  }
}

main().catch(async error => {
  console.error(error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
