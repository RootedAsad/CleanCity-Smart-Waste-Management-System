const mongoose = require("mongoose");

const locationSchema = new mongoose.Schema({
  address: {
    type: String,
    required: [true, "Location address is required"],
    trim: true,
    minlength: [5, "Location address must be at least 5 characters"],
    maxlength: [255, "Location address cannot exceed 255 characters"]
  },
  type: {
    type: String,
    enum: {
      values: ["Point"],
      message: "Location type must be Point"
    },
    required: [true, "Location type is required"],
    default: "Point"
  },
  coordinates: {
    type: [Number],
    required: [true, "Location coordinates are required"],
    validate: {
      validator: function (coordinates) {
        if (!Array.isArray(coordinates) || coordinates.length !== 2) return false;

        const [longitude, latitude] = coordinates;
        return Number.isFinite(longitude)
          && Number.isFinite(latitude)
          && longitude >= -180
          && longitude <= 180
          && latitude >= -90
          && latitude <= 90;
      },
      message: "Coordinates must be [longitude, latitude] within valid longitude and latitude ranges"
    }
  }
}, { _id: false });

const complaintSchema = new mongoose.Schema({
  citizen: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: [true, "Citizen is required"]
  },
  title: {
    type: String,
    required: [true, "Title is required"],
    trim: true,
    minlength: [5, "Title must be at least 5 characters"],
    maxlength: [120, "Title cannot exceed 120 characters"]
  },
  description: {
    type: String,
    required: [true, "Description is required"],
    trim: true,
    minlength: [10, "Description must be at least 10 characters"],
    maxlength: [2000, "Description cannot exceed 2000 characters"]
  },
  wasteType: {
    type: String,
    required: [true, "Waste type is required"],
    enum: {
      values: [
        "Household waste",
        "Recyclables",
        "Organic waste",
        "Construction debris",
        "Hazardous waste",
        "Illegal dumping"
      ],
      message: "Invalid waste type"
    }
  },
  image: {
    type: String,
    trim: true
  },
  images: [{
    storageName: {
      type: String,
      required: true,
      trim: true
    },
    url: {
      type: String,
      required: true,
      trim: true
    },
    mimeType: {
      type: String,
      enum: ["image/jpeg", "image/png", "image/webp"],
      required: true
    },
    size: {
      type: Number,
      required: true,
      min: 1
    },
    width: Number,
    height: Number,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  location: {
    type: locationSchema,
    required: [true, "Location is required"]
  },
  status: {
    type: String,
    enum: ["pending", "verified", "assigned", "in_progress", "resolved", "rejected"],
    default: "pending"
  },
  priority: {
    type: String,
    enum: ["low", "medium", "high"],
    default: "medium"
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },
  assignedTeam: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Team",
    default: null
  },
  resolvedAt: {
    type: Date,
    default: null
  },
  collectionVerification: {
    status: {
      type: String,
      enum: ["not_required", "pending", "approved", "rejected"],
      default: "not_required"
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    verifiedAt: {
      type: Date,
      default: null
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    }
  },
  collectionPhotos: [{
    kind: {
      type: String,
      enum: ["before", "after"],
      required: true
    },
    storageName: {
      type: String,
      required: true,
      trim: true
    },
    url: {
      type: String,
      required: true,
      trim: true
    },
    mimeType: {
      type: String,
      enum: ["image/jpeg", "image/png", "image/webp"],
      required: true
    },
    size: {
      type: Number,
      required: true,
      min: 1
    },
    width: Number,
    height: Number,
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  statusHistory: [{
    status: {
      type: String,
      enum: ["pending", "verified", "assigned", "in_progress", "resolved", "rejected"],
      required: true
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    changedAt: {
      type: Date,
      default: Date.now
    }
  }]
}, { timestamps: true });

complaintSchema.index({ citizen: 1, status: 1 });
complaintSchema.index({ status: 1, createdAt: -1 });
complaintSchema.index({ "location.coordinates": "2dsphere" });
complaintSchema.index({ assignedTo: 1, status: 1 });
complaintSchema.index({ assignedTeam: 1, status: 1 });

module.exports = mongoose.model("Complaint", complaintSchema);
