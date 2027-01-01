require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const readline = require("readline");
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});
function ask(question) {
  return new Promise(resolve => rl.question(question, resolve));
}
async function main() {
  const { MONGODB_URI } = process.env;
  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from server/.env");
  }
  const name = (await ask("Staff name: ")).trim();
  const email = (await ask("Staff email: ")).trim().toLowerCase();
  const password = await ask("Staff password (minimum 12 characters): ");
  if (!name || !email || password.length < 12) {
    throw new Error("Name and email are required. Password must be at least 12 characters.");
  }
  await mongoose.connect(MONGODB_URI);
  const existing = await User.findOne({ email });
  if (existing) {
    throw new Error("This email already exists. Use a different email.");
  }
  const staff = await User.create({
    name,
    email,
    password,
    role: "collection_staff"
  });
  console.log(`Collection staff created successfully: ${staff.email}`);
  await mongoose.disconnect();
}
main()
  .catch(async error => {
    console.error(`Staff creation failed: ${error.message}`);
    try { await mongoose.disconnect(); } catch {}
    process.exitCode = 1;
  })
  .finally(() => rl.close());
