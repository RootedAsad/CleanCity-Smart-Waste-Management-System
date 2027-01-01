const mongoose = require("mongoose");

const teamSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Team name is required"],
    trim: true,
    minlength: [2, "Team name must be at least 2 characters"],
    maxlength: [100, "Team name cannot exceed 100 characters"]
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, "Team description cannot exceed 1000 characters"],
    default: ""
  },
  area: {
    type: String,
    required: [true, "Operational area is required"],
    trim: true,
    maxlength: [120, "Operational area cannot exceed 120 characters"]
  },
  leader: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
}, { timestamps: true });

teamSchema.index({ name: 1 }, { unique: true });
teamSchema.index({ isActive: 1, area: 1 });
teamSchema.index({ members: 1, isActive: 1 });
teamSchema.index({ leader: 1 });

module.exports = mongoose.model("Team", teamSchema);
