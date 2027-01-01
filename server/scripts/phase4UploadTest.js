require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const Complaint = require("../models/Complaint");
const { removeStoredImage } = require("../utils/imageStorage");

const baseUrl = "http://localhost:5000/api";
const runId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const citizenEmail = `phase4-citizen-${runId}@example.test`;
const staffEmail = `phase4-staff-${runId}@example.test`;
const password = `Test-${runId}-Password123`;
const wrongCitizenEmail = `phase4-wrong-${runId}@example.test`;
const adminEmail = `phase4-admin-${runId}@example.test`;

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

async function request(path, requestOptions) {
  const response = await fetch(`${baseUrl}${path}`, requestOptions);
  const body = await response.arrayBuffer().catch(() => new ArrayBuffer(0));
  const text = Buffer.from(body).toString("utf8");
  let parsed = {};
  try { parsed = text ? JSON.parse(text) : {}; } catch {}
  return { status: response.status, body: parsed, response };
}

async function login(email) {
  const result = await request("/auth/login", jsonOptions("POST", null, { email, password }));
  if (result.status !== 200 || !result.body.token) throw new Error(`Login failed: ${email}`);
  return result.body.token;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  let citizen;
  let staff;
  let complaintId;
  let imageStorageNames = [];
  let wrongCitizen;
  let admin;

  try {
    citizen = await User.create({ name: "Phase4 Citizen", email: citizenEmail, password, role: "citizen" });
    staff = await User.create({ name: "Phase4 Staff", email: staffEmail, password, role: "collection_staff" });
    admin = await User.create({ name: "Phase4 Admin", email: adminEmail, password, role: "admin" });
    const citizenToken = await login(citizenEmail);
    const staffToken = await login(staffEmail);
    const adminToken = await login(adminEmail);

    const created = await request("/complaints/", jsonOptions("POST", citizenToken, {
      title: `Phase4 upload test ${runId}`,
      description: "Temporary complaint for Phase 4 upload verification.",
      wasteType: "Recyclables",
      location: { address: "Temporary Phase4 test location", type: "Point", coordinates: [73.0479, 31.4504] }
    }));
    assert(created.status === 201, "Complaint creation failed");
    complaintId = created.body.complaint._id;

    const png = await sharpTestPng();
    const form = new FormData();
    form.append("image", new Blob([png], { type: "image/png" }), "waste-test.png");
    const upload = await fetch(`${baseUrl}/complaints/${complaintId}/images`, {
      method: "POST",
      headers: { Authorization: `Bearer ${citizenToken}` },
      body: form
    });
    const uploadBody = await upload.json();
    assert(upload.status === 201, `Image upload failed: ${uploadBody.message || upload.status}`);
    const attached = await Complaint.findById(complaintId);
    assert(attached.images.length === 1, "Image metadata was not persisted");
    imageStorageNames.push(attached.images[0].storageName);

    const citizenImage = await fetch(`${baseUrl}/complaints/${complaintId}/images/${attached.images[0]._id}`, {
      headers: { Authorization: `Bearer ${citizenToken}` }
    });
    assert(citizenImage.status === 200, "Citizen image retrieval failed");
    assert(citizenImage.headers.get("content-type")?.startsWith("image/"), "Image MIME response missing");

    const unauthenticated = await fetch(`${baseUrl}/complaints/${complaintId}/images/${attached.images[0]._id}`);
    assert(unauthenticated.status === 401, "Unauthenticated image access was not rejected");

    wrongCitizen = await User.create({ name: "Phase4 Wrong Citizen", email: wrongCitizenEmail, password, role: "citizen" });
    const wrongCitizenToken = await login(wrongCitizenEmail);
    const forbidden = await fetch(`${baseUrl}/complaints/${complaintId}/images/${attached.images[0]._id}`, {
      headers: { Authorization: `Bearer ${wrongCitizenToken}` }
    });
    assert(forbidden.status === 403, "Cross-citizen image access was not rejected");

    const invalidMime = new Blob(["not an image"], { type: "text/plain" });
    const invalidForm = new FormData();
    invalidForm.append("image", invalidMime, "fake.txt");
    const invalidUpload = await fetch(`${baseUrl}/complaints/${complaintId}/images`, {
      method: "POST",
      headers: { Authorization: `Bearer ${citizenToken}` },
      body: invalidForm
    });
    assert(invalidUpload.status === 400, "Invalid MIME upload was not rejected");

    const corruptedForm = new FormData();
    corruptedForm.append("image", new Blob([Buffer.from("not a real png")], { type: "image/png" }), "corrupt.png");
    const corruptedUpload = await fetch(`${baseUrl}/complaints/${complaintId}/images`, {
      method: "POST",
      headers: { Authorization: `Bearer ${citizenToken}` },
      body: corruptedForm
    });
    assert(corruptedUpload.status === 400, "Corrupted image upload was not rejected");

    const assigned = await request(`/complaints/${complaintId}/assign`, jsonOptions("PATCH", adminToken, { staffId: staff._id.toString() }));
    assert(assigned.status === 200, "Complaint assignment failed");
    const staffImage = await fetch(`${baseUrl}/complaints/${complaintId}/images/${attached.images[0]._id}`, {
      headers: { Authorization: `Bearer ${staffToken}` }
    });
    assert(staffImage.status === 200, "Assigned staff image retrieval failed");

    const deleted = await fetch(`${baseUrl}/complaints/${complaintId}/images/${attached.images[0]._id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${citizenToken}` }
    });
    assert(deleted.status === 200, "Citizen image removal failed");
    const deletedComplaint = await Complaint.findById(complaintId);
    assert(deletedComplaint.images.length === 0, "Image metadata removal failed");

    console.log("Phase 4 upload, validation, ownership, staff access, and cleanup checks passed");
  } finally {
    for (const storageName of imageStorageNames) await removeStoredImage(storageName);
    if (complaintId) await Complaint.deleteOne({ _id: complaintId });
    await User.deleteMany({ email: { $in: [citizenEmail, staffEmail, wrongCitizenEmail, adminEmail] } });
    await mongoose.disconnect();
  }
}

async function sharpTestPng() {
  const sharp = require("sharp");
  return sharp({
    create: {
      width: 40,
      height: 40,
      channels: 4,
      background: { r: 30, g: 120, b: 60, alpha: 1 }
    }
  }).png().toBuffer();
}

main().catch(async error => {
  console.error(error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
