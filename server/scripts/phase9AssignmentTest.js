require("dotenv").config();
const mongoose = require("mongoose");
const sharp = require("sharp");
const User = require("../models/User");
const Complaint = require("../models/Complaint");
const Assignment = require("../models/Assignment");

const baseUrl = "http://localhost:5000/api";
const runId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const password = `Test-${runId}-Password123`;
const citizenEmail = `phase9-citizen-${runId}@example.test`;
const staffEmail = `phase9-staff-${runId}@example.test`;
const otherStaffEmail = `phase9-other-${runId}@example.test`;
const adminEmail = `phase9-admin-${runId}@example.test`;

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

async function request(path, options) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body };
}

async function login(email, loginPassword) {
  const result = await request("/auth/login", jsonOptions("POST", null, {
    email,
    password: loginPassword
  }));
  if (result.status !== 200 || !result.body.token) {
    throw new Error(`Login failed for ${email}: ${result.body.message || result.status}`);
  }
  return result.body.token;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function createComplaint(token, title) {
  const result = await request("/complaints/", jsonOptions("POST", token, {
    title,
    description: "Phase 9 temporary assignment and collection verification complaint.",
    wasteType: "Recyclables",
    location: {
      address: "Phase 9 temporary test address",
      type: "Point",
      coordinates: [73.0479, 31.4504]
    }
  }));
  assert(result.status === 201, `Complaint creation failed: ${result.body.message || result.status}`);
  return result.body.complaint;
}

async function testImage(buffer, mimeType, name) {
  const form = new FormData();
  form.append("image", new Blob([buffer], { type: mimeType }), name);
  return form;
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

  let citizen;
  let staff;
  let otherStaff;
  let admin;
  const complaintIds = [];

  try {
    citizen = await User.create({
      name: "Phase9 Citizen",
      email: citizenEmail,
      password,
      role: "citizen"
    });
    staff = await User.create({
      name: "Phase9 Staff",
      email: staffEmail,
      password,
      role: "collection_staff"
    });
    otherStaff = await User.create({
      name: "Phase9 Other Staff",
      email: otherStaffEmail,
      password,
      role: "collection_staff"
    });
    admin = await User.create({
      name: "Phase9 Admin",
      email: adminEmail,
      password,
      role: "admin"
    });

    const citizenToken = await login(citizenEmail, password);
    const staffToken = await login(staffEmail, password);
    const otherStaffToken = await login(otherStaffEmail, password);
    const adminToken = await login(adminEmail, password);

    const complaint = await createComplaint(citizenToken, `Phase9 verify approval ${runId}`);
    complaintIds.push(complaint._id);

    const verify = await request(
      `/complaints/${complaint._id}/status`,
      jsonOptions("PATCH", adminToken, { status: "verified", note: "Phase 9 test verified" })
    );
    assert(verify.status === 200, `Complaint verification failed: ${verify.body.message || verify.status}`);

    const assigned = await request(
      `/complaints/${complaint._id}/assign`,
      jsonOptions("PATCH", adminToken, { staffId: staff._id.toString() })
    );
    assert(assigned.status === 200, `Assignment failed: ${assigned.body.message || assigned.status}`);
    assert(assigned.body.assignment?.status === "pending", "Dedicated assignment record was not created");

    const wrongAccept = await request(
      `/complaints/${complaint._id}/assignment/accept`,
      jsonOptions("PATCH", otherStaffToken)
    );
    assert(wrongAccept.status === 403, "Wrong staff accepted another staff member's assignment");

    const accepted = await request(
      `/complaints/${complaint._id}/assignment/accept`,
      jsonOptions("PATCH", staffToken)
    );
    assert(accepted.status === 200, `Assignment acceptance failed: ${accepted.body.message || accepted.status}`);

    const started = await request(
      `/complaints/${complaint._id}/status`,
      jsonOptions("PATCH", staffToken, { status: "in_progress", note: "Collection started" })
    );
    assert(started.status === 200, `Collection start failed: ${started.body.message || started.status}`);

    const image = await pngBuffer();
    const beforeForm = await testImage(image, "image/png", "before.png");
    const beforeUpload = await fetch(`${baseUrl}/complaints/${complaint._id}/collection-photos/before`, {
      method: "POST",
      headers: { Authorization: `Bearer ${staffToken}` },
      body: beforeForm
    });
    assert(beforeUpload.status === 201, "Before photo upload failed");

    const afterForm = await testImage(image, "image/png", "after.png");
    const afterUpload = await fetch(`${baseUrl}/complaints/${complaint._id}/collection-photos/after`, {
      method: "POST",
      headers: { Authorization: `Bearer ${staffToken}` },
      body: afterForm
    });
    assert(afterUpload.status === 201, "After photo upload failed");

    const stored = await Complaint.findById(complaint._id);
    assert(stored.collectionPhotos.length === 2, "Collection photo metadata was not stored");

    const citizenPhotoAccess = await fetch(
      `${baseUrl}/complaints/${complaint._id}/collection-photos/${stored.collectionPhotos[0]._id}`,
      { headers: { Authorization: `Bearer ${citizenToken}` } }
    );
    assert(citizenPhotoAccess.status === 403, "Citizen accessed collection photo");

    const wrongStaffPhotoAccess = await fetch(
      `${baseUrl}/complaints/${complaint._id}/collection-photos/${stored.collectionPhotos[0]._id}`,
      { headers: { Authorization: `Bearer ${otherStaffToken}` } }
    );
    assert(wrongStaffPhotoAccess.status === 403, "Wrong staff accessed collection photo");

    const resolved = await request(
      `/complaints/${complaint._id}/status`,
      jsonOptions("PATCH", staffToken, { status: "resolved", note: "Collection resolved" })
    );
    assert(resolved.status === 200, `Resolution failed: ${resolved.body.message || resolved.status}`);
    assert(resolved.body.complaint.resolvedAt, "resolvedAt was not set");
    assert(resolved.body.complaint.collectionVerification.status === "pending", "Verification did not enter pending state");

    const rejectedCompletion = await request(
      `/complaints/${complaint._id}/verification`,
      jsonOptions("PATCH", adminToken, { decision: "reject", reason: "Photo evidence is unclear" })
    );
    assert(rejectedCompletion.status === 200, `Completion rejection failed: ${rejectedCompletion.body.message || rejectedCompletion.status}`);
    assert(rejectedCompletion.body.complaint.status === "in_progress", "Rejected completion did not reopen collection");
    assert(rejectedCompletion.body.complaint.resolvedAt === null, "resolvedAt was not cleared after rejection");

    const resolvedAgain = await request(
      `/complaints/${complaint._id}/status`,
      jsonOptions("PATCH", staffToken, { status: "resolved", note: "Collection resolved again" })
    );
    assert(resolvedAgain.status === 200, `Re-resolution failed: ${resolvedAgain.body.message || resolvedAgain.status}`);

    const approvedCompletion = await request(
      `/complaints/${complaint._id}/verification`,
      jsonOptions("PATCH", adminToken, { decision: "approve", reason: "Evidence approved" })
    );
    assert(approvedCompletion.status === 200, `Completion approval failed: ${approvedCompletion.body.message || approvedCompletion.status}`);
    assert(approvedCompletion.body.complaint.status === "resolved", "Approved completion did not remain resolved");
    assert(approvedCompletion.body.assignment.status === "verified", "Assignment was not marked verified");

    const assignment = await Assignment.findOne({ complaint: complaint._id });
    assert(assignment.history.some(item => item.action === "assignment_created"), "Assignment creation history missing");
    assert(assignment.history.some(item => item.action === "assignment_accepted"), "Assignment acceptance history missing");
    assert(assignment.history.some(item => item.action === "collection_started"), "Collection start history missing");
    assert(assignment.history.some(item => item.action === "collection_resolved"), "Collection resolution history missing");
    assert(assignment.history.some(item => item.action === "completion_rejected"), "Completion rejection history missing");
    assert(assignment.history.some(item => item.action === "completion_approved"), "Completion approval history missing");

    const rejectComplaint = await createComplaint(citizenToken, `Phase9 reject assignment ${runId}`);
    complaintIds.push(rejectComplaint._id);

    const rejectVerify = await request(
      `/complaints/${rejectComplaint._id}/status`,
      jsonOptions("PATCH", adminToken, { status: "verified", note: "Phase 9 rejection test verified" })
    );
    assert(rejectVerify.status === 200, "Second complaint verification failed");

    const rejectAssign = await request(
      `/complaints/${rejectComplaint._id}/assign`,
      jsonOptions("PATCH", adminToken, { staffId: staff._id.toString() })
    );
    assert(rejectAssign.status === 200, "Second assignment failed");

    const missingReason = await request(
      `/complaints/${rejectComplaint._id}/assignment/reject`,
      jsonOptions("PATCH", staffToken, { reason: "" })
    );
    assert(missingReason.status === 400, "Missing rejection reason was accepted");

    const rejected = await request(
      `/complaints/${rejectComplaint._id}/assignment/reject`,
      jsonOptions("PATCH", staffToken, { reason: "Staff unavailable for this area" })
    );
    assert(rejected.status === 200, `Assignment rejection failed: ${rejected.body.message || rejected.status}`);
    assert(rejected.body.complaint.status === "rejected", "Rejected assignment did not reject complaint");

    const duplicateReject = await request(
      `/complaints/${rejectComplaint._id}/assignment/reject`,
      jsonOptions("PATCH", staffToken, { reason: "Duplicate rejection test" })
    );
    assert(duplicateReject.status === 409, "Duplicate assignment rejection was accepted");

    console.log("Phase 9 assignment, photo, verification, history and authorization checks passed");
  } finally {
    if (complaintIds.length) {
      const complaints = await Complaint.find({ _id: { $in: complaintIds } }).select("collectionPhotos");
      for (const complaint of complaints) {
        for (const photo of complaint.collectionPhotos) {
          await removeTestImage(photo.storageName);
        }
      }
      await Complaint.deleteMany({ _id: { $in: complaintIds } });
      await Assignment.deleteMany({ complaint: { $in: complaintIds } });
    }
    await User.deleteMany({ email: { $in: [citizenEmail, staffEmail, otherStaffEmail, adminEmail] } });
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
