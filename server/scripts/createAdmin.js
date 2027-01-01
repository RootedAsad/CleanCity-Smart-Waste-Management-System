require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");

async function main() {
  const { MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!MONGODB_URI || !ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error("Set MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in server/.env first");
  }
  if (ADMIN_PASSWORD.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters");
  }

  await mongoose.connect(MONGODB_URI);
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });

  if (existing) {
    throw new Error("A user with ADMIN_EMAIL already exists. Use a new email or manage the account securely.");
  }

  const admin = await User.create({
    name: ADMIN_NAME.trim(),
    email,
    password: ADMIN_PASSWORD,
    role: "admin"
  });

  console.log(`Admin created successfully: ${admin.email}`);
  await mongoose.disconnect();
}

main().catch(async error => {
  console.error(`Admin creation failed: ${error.message}`);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});
