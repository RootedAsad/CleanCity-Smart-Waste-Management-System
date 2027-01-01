const express = require("express");
const {
  register,
  login,
  getMe,
  adminCheck,
  staffCheck
} = require("../controllers/authController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.get("/admin-check", protect, authorize("admin"), adminCheck);
router.get("/staff-check", protect, authorize("collection_staff", "admin"), staffCheck);

module.exports = router;
