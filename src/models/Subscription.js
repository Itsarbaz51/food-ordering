import mongoose from "mongoose";

const subscriptionSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },

    plan: {
      type: String,
      enum: ["trial", "daily", "monthly", "yearly"],
      default: "trial",
    },

    // Same values as Restaurant.subscriptionStatus, to stay consistent.
    // Public APIs only allow "trial" and "active" restaurants.
    status: {
      type: String,
      enum: ["trial", "active", "expired", "cancelled"],
      default: "trial",
    },

    amount: {
      type: Number,
      default: 0,
      min: 0,
    },

    durationDays: {
      type: Number,
      min: 1,
      max: 3650,
      default: null,
    },

    currency: {
      type: String,
      default: "INR",
    },

    startDate: {
      type: Date,
      default: Date.now,
    },

    endDate: {
      type: Date,
      required: true,
    },

    trialEndsAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    cancelReason: {
      type: String,
      trim: true,
      default: "",
    },
    expiryReminderKeys: { type: [String], default: [] },

    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },

    paymentMethod: {
      type: String,
      enum: ["cod", "online"],
      default: "online",
    },
  },
  { timestamps: true }
);

subscriptionSchema.index({ restaurantId: 1, createdAt: -1 });
subscriptionSchema.index({ status: 1, endDate: 1 });

export default mongoose.models.Subscription ||
  mongoose.model("Subscription", subscriptionSchema);
