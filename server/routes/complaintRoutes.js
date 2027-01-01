const express = require("express");
const {
  createComplaint,
  getMyComplaints,
  getComplaintById,
  getAllComplaints,
  assignComplaint,
  updateComplaintStatus,
  getAssignedComplaints,
  getComplaintAnalytics,
  trackComplaintPublic,
  attachComplaintImage,
  getComplaintImage,
  deleteComplaintImage
} = require("../controllers/complaintController");
const { protect, authorize } = require("../middleware/authMiddleware");
const { complaintImageUpload } = require("../middleware/uploadMiddleware");

const router = express.Router();

router.post("/", protect, authorize("citizen"), createComplaint);
router.get("/my", protect, authorize("citizen"), getMyComplaints);
router.get("/assigned", protect, authorize("collection_staff"), getAssignedComplaints);
router.get("/analytics", protect, authorize("admin"), getComplaintAnalytics);
router.get("/all", protect, authorize("admin"), getAllComplaints);
router.get("/track/:id", trackComplaintPublic);
router.patch("/:id/assign", protect, authorize("admin"), assignComplaint);
router.patch("/:id/status", protect, authorize("admin", "collection_staff"), updateComplaintStatus);
router.post("/:id/images", protect, authorize("citizen", "admin"), complaintImageUpload, attachComplaintImage);
router.get("/:id/images/:imageId", protect, getComplaintImage);
router.delete("/:id/images/:imageId", protect, deleteComplaintImage);
router.get("/:id", protect, getComplaintById);

module.exports = router;
