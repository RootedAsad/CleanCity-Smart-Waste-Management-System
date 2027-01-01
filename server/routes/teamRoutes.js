const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  getTeams,
  getTeam,
  createTeam,
  updateTeam,
  deleteTeam,
  addMember,
  removeMember,
  updateLeader,
  getTeamWorkload,
  getTeamComplaints,
  getMyTeam
} = require("../controllers/teamController");

const router = express.Router();

router.get("/mine", protect, authorize("collection_staff"), getMyTeam);
router.get("/", protect, authorize("admin", "collection_staff"), getTeams);
router.post("/", protect, authorize("admin"), createTeam);
router.get("/:id", protect, authorize("admin", "collection_staff"), getTeam);
router.patch("/:id", protect, authorize("admin"), updateTeam);
router.delete("/:id", protect, authorize("admin"), deleteTeam);
router.post("/:id/members", protect, authorize("admin"), addMember);
router.delete("/:id/members/:staffId", protect, authorize("admin"), removeMember);
router.patch("/:id/leader", protect, authorize("admin"), updateLeader);
router.get("/:id/workload", protect, authorize("admin", "collection_staff"), getTeamWorkload);
router.get("/:id/complaints", protect, authorize("admin", "collection_staff"), getTeamComplaints);

module.exports = router;
