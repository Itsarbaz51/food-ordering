import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },

    // Null for non-order payments (e.g. subscription payments).
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
      index: true,
    },

    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
    },

    amount: {
      type: Number,
      required: true,
      min: 0,
    },

    subscriptionMonths: {
      type: Number,
      min: 1,
      max: 3,
      default: null,
    },
    subscriptionPlan: {
      type: String,
      enum: ["daily", "monthly", "yearly"],
      default: null,
    },
    subscriptionDurationDays: {
      type: Number,
      min: 1,
      max: 3650,
      default: null,
    },

    currency: {
      type: String,
      default: "INR",
    },

    // Same values as Order.paymentMethod, to stay consistent.
    method: {
      type: String,
      enum: ["cod", "online"],
      required: true,
    },

    // Same values as Order.paymentStatus, to stay consistent.
    status: {
      type: String,
      enum: ["pending", "paid", "failed", "cancelled", "refunded"],
      default: "pending",
    },

    // Gateway/provider transaction id (null for COD).
    transactionId: {
      type: String,
      default: undefined,
      trim: true,
    },

    providerOrderId: {
      type: String,
      default: "",
      trim: true,
    },

    receiverUpiId: {
      type: String,
      default: "",
      trim: true,
    },

    receiverName: {
      type: String,
      default: "",
      trim: true,
    },

    manualReference: {
      type: String,
      default: "",
      trim: true,
    },

    provider: {
      type: String,
      trim: true,
      default: "",
    },

    failureReason: {
      type: String,
      trim: true,
      default: "",
    },

    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    refundReason: {
      type: String,
      trim: true,
      default: "",
    },

    paidAt: {
      type: Date,
      default: null,
    },

    refundedAt: {
      type: Date,
      default: null,
    },

    // User (cashier/owner) who collected or recorded the payment.
    collectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

paymentSchema.index({ restaurantId: 1, createdAt: -1 });
paymentSchema.index({ restaurantId: 1, status: 1 });
paymentSchema.index({ providerOrderId: 1 }, { sparse: true });

export default mongoose.models.Payment ||
  mongoose.model("Payment", paymentSchema);
