const express = require("express");
const { reverseGeocode } = require("../controllers/locationController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/reverse-geocode", protect, authorize("citizen"), reverseGeocode);

module.exports = router;
