require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const Complaint = require("../models/Complaint");

const baseUrl = "http://localhost:5000/api";
const runId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const citizenAEmail = `phase3-a-${runId}@example.test`;
const citizenBEmail = `phase3-b-${runId}@example.test`;
const staffEmail = `phase3-staff-${runId}@example.test`;
const password = `Test-${runId}-Password123`;
const testTitle = `Phase3 unique complaint ${runId}`;

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body };
}

function jsonOptions(method, token, payload) {
  return {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(payload !== undefined ? { body: JSON.stringify(payload) } : {})
  };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function login(email, loginPassword) {
  const result = await request("/auth/login", jsonOptions("POST", null, { email, password: loginPassword }));
  assert(result.status === 200 && result.body.token, `Login failed for ${email}`);
  return result.body.token;
}

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  const results = [];
  let citizenA;
  let citizenB;
  let staff;
  let complaintId;

  try {
    citizenA = await User.create({ name: "Phase3 Citizen A", email: citizenAEmail, password, role: "citizen" });
    citizenB = await User.create({ name: "Phase3 Citizen B", email: citizenBEmail, password, role: "citizen" });
    staff = await User.create({ name: "Phase3 Collection Staff", email: staffEmail, password, role: "collection_staff" });

    const citizenAToken = await login(citizenAEmail, password);
    const citizenBToken = await login(citizenBEmail, password);
    const staffToken = await login(staffEmail, password);
    const adminToken = await login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);

    const valid = await request("/complaints/", jsonOptions("POST", citizenAToken, {
      citizen: citizenB._id.toString(),
      title: testTitle,
      description: "Phase3 end-to-end complaint with a unique test description.",
      wasteType: "Household waste",
      location: { address: "Phase3 unique test location", type: "Point", coordinates: [73.0479, 31.4504] }
    }));
    assert(valid.status === 201, `Valid complaint creation returned ${valid.status}`);
    complaintId = valid.body.complaint._id;
    assert(valid.body.complaint.citizen === citizenA._id.toString(), "Complaint citizen was not taken from authenticated user");
    assert(valid.body.complaint.status === "pending", "Default status was not pending");
    assert(valid.body.complaint.priority === "medium", "Default priority was not medium");
    results.push("Valid citizen complaint created with authenticated ownership and defaults");

    const invalid = await request("/complaints/", jsonOptions("POST", citizenAToken, {
      title: "Bad test complaint",
      description: "Missing location and invalid waste type test.",
      wasteType: "Invalid type"
    }));
    assert(invalid.status === 400, `Missing-field validation returned ${invalid.status}`);

    const badWaste = await request("/complaints/", jsonOptions("POST", citizenAToken, {
      title: "Bad waste test",
      description: "Testing invalid waste type validation.",
      wasteType: "Moon waste",
      location: { address: "Phase3 test address", type: "Point", coordinates: [73, 31] }
    }));
    assert(badWaste.status === 400, `Invalid waste type returned ${badWaste.status}`);

    const badCoordinates = await request("/complaints/", jsonOptions("POST", citizenAToken, {
      title: "Bad coordinate test",
      description: "Testing invalid coordinate validation.",
      wasteType: "Recyclables",
      location: { address: "Phase3 test address", type: "Point", coordinates: [181, 31] }
    }));
    assert(badCoordinates.status === 400, `Invalid coordinates returned ${badCoordinates.status}`);
    results.push("Required fields, waste type, and coordinates validation passed");

    const missingToken = await request("/complaints/", jsonOptions("POST", null, {
      title: "No token test",
      description: "Testing missing authentication.",
      wasteType: "Recyclables",
      location: { address: "Phase3 test address", type: "Point", coordinates: [73, 31] }
    }));
    assert(missingToken.status === 401, `Missing token returned ${missingToken.status}`);

    const invalidToken = await request("/complaints/my", jsonOptions("GET", "not-a-valid-jwt"));
    assert(invalidToken.status === 401, `Invalid token returned ${invalidToken.status}`);

    const adminCreate = await request("/complaints/", jsonOptions("POST", adminToken, {
      title: "Admin creation test",
      description: "Testing citizen-only creation.",
      wasteType: "Recyclables",
      location: { address: "Phase3 test address", type: "Point", coordinates: [73, 31] }
    }));
    assert(adminCreate.status === 403, `Admin creation returned ${adminCreate.status}`);

    const staffCreate = await request("/complaints/", jsonOptions("POST", staffToken, {
      title: "Staff creation test",
      description: "Testing citizen-only creation.",
      wasteType: "Recyclables",
      location: { address: "Phase3 test address", type: "Point", coordinates: [73, 31] }
    }));
    assert(staffCreate.status === 403, `Staff creation returned ${staffCreate.status}`);
    results.push("Missing token and admin/staff creation restrictions passed");

    const own = await request("/complaints/my?page=1&limit=10", jsonOptions("GET", citizenAToken));
    assert(own.status === 200, `Citizen own listing returned ${own.status}`);
    assert(own.body.complaints.every(item => item.citizen.toString() === citizenA._id.toString()), "Citizen listing exposed another citizen");
    const other = await request("/complaints/my?page=1&limit=10", jsonOptions("GET", citizenBToken));
    assert(other.status === 200 && other.body.complaints.every(item => item.citizen.toString() === citizenB._id.toString()), "Citizen B isolation failed");
    assert(other.body.complaints.length === 0, "Citizen B should have an empty initial complaint list");
    const invalidPagination = await request("/complaints/my?page=-5&limit=9999", jsonOptions("GET", citizenAToken));
    assert(invalidPagination.status === 200, `Invalid pagination returned ${invalidPagination.status}`);
    assert(invalidPagination.body.pagination.page === 1, "Negative page was not safely normalized");
    assert(invalidPagination.body.pagination.limit === 100, "Oversized limit was not safely capped");
    results.push("Citizen ownership isolation and pagination listing passed");

    const ownDetail = await request(`/complaints/${complaintId}`, jsonOptions("GET", citizenAToken));
    assert(ownDetail.status === 200, `Own complaint detail returned ${ownDetail.status}`);
    const crossDetail = await request(`/complaints/${complaintId}`, jsonOptions("GET", citizenBToken));
    assert(crossDetail.status === 403, `Cross-citizen detail returned ${crossDetail.status}`);
    const adminDetail = await request(`/complaints/${complaintId}`, jsonOptions("GET", adminToken));
    assert(adminDetail.status === 200, `Admin detail returned ${adminDetail.status}`);
    const staffDetail = await request(`/complaints/${complaintId}`, jsonOptions("GET", staffToken));
    assert(staffDetail.status === 200, `Staff detail returned ${staffDetail.status}`);
    const badId = await request("/complaints/not-an-object-id", jsonOptions("GET", citizenAToken));
    assert(badId.status === 400, `Invalid ID returned ${badId.status}`);
    const missingId = await request("/complaints/507f1f77bcf86cd799439011", jsonOptions("GET", citizenAToken));
    assert(missingId.status === 404, `Missing ID returned ${missingId.status}`);
    results.push("Complaint detail access control and invalid/nonexistent ID responses passed");

    const adminAll = await request("/complaints/all?status=pending&wasteType=Household%20waste&page=1&limit=10", jsonOptions("GET", adminToken));
    assert(adminAll.status === 200, `Admin listing returned ${adminAll.status}`);
    const citizenAll = await request("/complaints/all", jsonOptions("GET", citizenAToken));
    assert(citizenAll.status === 403, `Citizen admin listing returned ${citizenAll.status}`);
    const staffAll = await request("/complaints/all", jsonOptions("GET", staffToken));
    assert(staffAll.status === 403, `Staff admin listing returned ${staffAll.status}`);
    const badFilter = await request("/complaints/all?status=not-valid", jsonOptions("GET", adminToken));
    assert(badFilter.status === 400, `Invalid status filter returned ${badFilter.status}`);
    results.push("Admin listing, role restrictions, filtering, and pagination passed");

    console.log(results.join("\n"));
  } finally {
    if (complaintId) await Complaint.deleteMany({ _id: complaintId, title: testTitle });
    await Complaint.deleteMany({ title: testTitle });
    await User.deleteMany({ email: { $in: [citizenAEmail, citizenBEmail, staffEmail] } });
    await mongoose.disconnect();
  }
}

main().catch(async error => {
  console.error(error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
