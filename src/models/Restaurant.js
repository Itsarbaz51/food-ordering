import mongoose from "mongoose";

const restaurantSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: String,
    logo: String,
    coverImage: String,
    heroSlides: {
      type: [{ url: { type: String, required: true }, fileId: { type: String, required: true } }],
      default: [],
      validate: { validator: (value) => value.length <= 5, message: "Maximum 5 hero slides allowed" },
    },

    contact: {
      phone: String,
      email: String,
    },

    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
    },
    location: {
      latitude: { type: Number, min: -90, max: 90 },
      longitude: { type: Number, min: -180, max: 180 },
      radiusMeters: { type: Number, min: 1, max: 100000, default: 10 },
    },

    currency: {
      type: String,
      enum: ["INR"],
      default: "INR",
    },

    taxPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    paymentDetails: {
      upiId: { type: String, trim: true, lowercase: true, default: "" },
      payeeName: { type: String, trim: true, default: "" },
      upiEnabled: { type: Boolean, default: false },
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    subscriptionStatus: {
      type: String,
      enum: ["trial", "active", "expired", "cancelled"],
      default: "expired",
    },
  },
  { timestamps: true }
);

if (mongoose.models.Restaurant && !mongoose.models.Restaurant.schema.path("heroSlides")) {
  mongoose.models.Restaurant.schema.add({
    heroSlides: {
      type: [{ url: { type: String, required: true }, fileId: { type: String, required: true } }],
      default: [],
    },
  });
}

// Keep the new location fields available when Next.js hot-reloads this model.
if (mongoose.models.Restaurant && !mongoose.models.Restaurant.schema.path("location.latitude")) {
  mongoose.models.Restaurant.schema.add({
    location: {
      latitude: { type: Number, min: -90, max: 90 },
      longitude: { type: Number, min: -180, max: 180 },
      radiusMeters: { type: Number, min: 1, max: 100000, default: 10 },
    },
  });
}

export default mongoose.models.Restaurant || mongoose.model("Restaurant", restaurantSchema);
