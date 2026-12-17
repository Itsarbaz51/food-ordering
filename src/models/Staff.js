import mongoose from "mongoose";

const staffSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },

    // Optional login account (User with role manager/waiter/kitchen/cashier).
    // Null when the staff member has no dashboard login yet.
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
    },

    phone: {
      type: String,
      trim: true,
      default: "",
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: "",
    },

    role: {
      type: String,
      enum: ["manager", "waiter", "kitchen", "cashier"],
      default: "waiter",
    },
    permissions: {
      type: [String],
      default: [],
    },
    hasLogin: {
      type: Boolean,
      default: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

staffSchema.index({ restaurantId: 1, role: 1 });
staffSchema.index({ restaurantId: 1, isActive: 1 });
staffSchema.index(
  { userId: 1 },
  { unique: true, sparse: true }
);

export default mongoose.models.Staff ||
  mongoose.model("Staff", staffSchema);
