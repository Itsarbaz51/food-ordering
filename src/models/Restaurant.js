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
      default: "trial",
    },
  },
  { timestamps: true }
);

export default mongoose.models.Restaurant ||
  mongoose.model("Restaurant", restaurantSchema);
