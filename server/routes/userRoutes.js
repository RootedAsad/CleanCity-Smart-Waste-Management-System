const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  getProfile,
  updateProfile,
  getUsers,
  updateUserStatus
} = require("../controllers/userController");

const router = express.Router();

router.get("/profile", protect, getProfile);
router.patch("/profile", protect, updateProfile);
router.get("/", protect, authorize("admin"), getUsers);
router.patch("/:id/status", protect, authorize("admin"), updateUserStatus);

module.exports = router;
