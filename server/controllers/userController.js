const mongoose = require("mongoose");
const User = require("../models/User");

function isValidObjectId(value) {
  return typeof value === "string"
    && /^[a-f\d]{24}$/i.test(value)
    && mongoose.Types.ObjectId.isValid(value);
}

function getPagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10));

  return {
    page,
    limit,
    skip: (page - 1) * limit
  };
}

function publicProfile(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || "",
    area: user.area || "",
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

// Get logged-in user's profile
async function getProfile(req, res, next) {
  try {
    return res.json({
      success: true,
      user: publicProfile(req.user)
    });
  } catch (error) {
    next(error);
  }
}

// Update logged-in user's profile
async function updateProfile(req, res, next) {
  try {
    const allowed = {};

    if (typeof req.body?.name === "string") {
      allowed.name = req.body.name.trim();
    }

    if (typeof req.body?.phone === "string") {
      allowed.phone = req.body.phone.trim();
    }

    if (typeof req.body?.area === "string") {
      allowed.area = req.body.area.trim();
    }

    if (
      allowed.name !== undefined &&
      (allowed.name.length < 2 || allowed.name.length > 80)
    ) {
      return res.status(400).json({
        success: false,
        message: "Name must be between 2 and 80 characters"
      });
    }

    if (
      allowed.phone !== undefined &&
      allowed.phone.length > 30
    ) {
      return res.status(400).json({
        success: false,
        message: "Phone cannot exceed 30 characters"
      });
    }

    if (
      allowed.area !== undefined &&
      allowed.area.length > 120
    ) {
      return res.status(400).json({
        success: false,
        message: "Area cannot exceed 120 characters"
      });
    }

    const user = await User.findById(req.user._id);

    Object.assign(user, allowed);

    await user.save();

    return res.json({
      success: true,
      message: "Profile updated",
      user: publicProfile(user)
    });
  } catch (error) {
    next(error);
  }
}

// Get all users (Admin only)
async function getUsers(req, res, next) {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access required"
      });
    }

    const { page, limit, skip } = getPagination(req.query);

    const filter = {};

    if (req.query.role) {
      if (
        !["citizen", "admin", "collection_staff"].includes(req.query.role)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid role filter"
        });
      }

      filter.role = req.query.role;
    }

    if (req.query.search) {
      const search = String(req.query.search).trim();

      if (search) {
        filter.$or = [
          { name: { $regex: search, $options: "i" } },
          { email: { $regex: search, $options: "i" } }
        ];
      }
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("name email role isActive phone area createdAt updatedAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      User.countDocuments(filter)
    ]);

    return res.json({
      success: true,
      users,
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

// Create collection staff account (Admin only)
async function createStaff(req, res, next) {
  try {
    const { name, email, password, phone, area } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required"
      });
    }

    const cleanName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 80) {
      return res.status(400).json({
        success: false,
        message: "Name must be between 2 and 80 characters"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters"
      });
    }

    if (phone !== undefined && typeof phone !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid phone number"
      });
    }

    if (area !== undefined && typeof area !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid area"
      });
    }

    if (phone && phone.trim().length > 30) {
      return res.status(400).json({
        success: false,
        message: "Phone cannot exceed 30 characters"
      });
    }

    if (area && area.trim().length > 120) {
      return res.status(400).json({
        success: false,
        message: "Area cannot exceed 120 characters"
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered"
      });
    }

    const staff = await User.create({
      name: cleanName,
      email: normalizedEmail,
      password,
      phone: phone?.trim() || "",
      area: area?.trim() || "",
      role: "collection_staff"
    });

    return res.status(201).json({
      success: true,
      message: "Staff account created successfully",
      user: publicProfile(staff)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered"
      });
    }

    next(error);
  }
}

// Activate or deactivate user (Admin only)
async function updateUserStatus(req, res, next) {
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
        message: "Invalid user ID"
      });
    }

    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot deactivate or activate your own account"
      });
    }

    if (typeof req.body?.isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be a boolean"
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    user.isActive = req.body.isActive;

    await user.save();

    return res.json({
      success: true,
      message: "User status updated",
      user: publicProfile(user)
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  getUsers,
  updateUserStatus,
  createStaff
};