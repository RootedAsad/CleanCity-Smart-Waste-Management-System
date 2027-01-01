const express = require("express");
const {
  createComplaint,
  getMyComplaints,
  getComplaintById,
  getAllComplaints,
  assignComplaint,
  assignComplaintToTeam,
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
const {
  getAssignmentByComplaint,
  claimTeamAssignment,
  acceptAssignment,
  rejectAssignment,
  uploadCollectionPhoto,
  getCollectionPhoto,
  deleteCollectionPhoto,
  verifyCompletion
} = require("../controllers/assignmentController");

const router = express.Router();

router.post("/", protect, authorize("citizen"), createComplaint);
router.get("/my", protect, authorize("citizen"), getMyComplaints);
router.get("/assigned", protect, authorize("collection_staff"), getAssignedComplaints);
router.get("/analytics", protect, authorize("admin"), getComplaintAnalytics);
router.get("/all", protect, authorize("admin"), getAllComplaints);
router.get("/track/:id", trackComplaintPublic);
router.patch("/:id/assign", protect, authorize("admin"), assignComplaint);
router.patch("/:id/assign-team", protect, authorize("admin"), assignComplaintToTeam);
router.patch("/:id/status", protect, authorize("admin", "collection_staff"), updateComplaintStatus);
router.get("/:id/assignment", protect, authorize("admin", "collection_staff", "citizen"), getAssignmentByComplaint);
router.patch("/:id/assignment/claim", protect, authorize("collection_staff"), claimTeamAssignment);
router.patch("/:id/assignment/accept", protect, authorize("collection_staff"), acceptAssignment);
router.patch("/:id/assignment/reject", protect, authorize("collection_staff"), rejectAssignment);
router.post("/:id/collection-photos/:kind", protect, authorize("collection_staff"), complaintImageUpload, uploadCollectionPhoto);
router.get("/:id/collection-photos/:photoId", protect, authorize("admin", "collection_staff"), getCollectionPhoto);
router.delete("/:id/collection-photos/:photoId", protect, authorize("collection_staff"), deleteCollectionPhoto);
router.patch("/:id/verification", protect, authorize("admin"), verifyCompletion);
router.post("/:id/images", protect, authorize("citizen", "admin"), complaintImageUpload, attachComplaintImage);
router.get("/:id/images/:imageId", protect, getComplaintImage);
router.delete("/:id/images/:imageId", protect, deleteComplaintImage);
router.get("/:id", protect, getComplaintById);

module.exports = router;
