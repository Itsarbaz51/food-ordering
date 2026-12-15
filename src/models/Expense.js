import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
    },

    category: {
      type: String,
      enum: [
        "ingredients",
        "rent",
        "salary",
        "utilities",
        "marketing",
        "maintenance",
        "other",
      ],
      default: "other",
    },

    amount: {
      type: Number,
      required: true,
      min: 0,
    },

    expenseDate: {
      type: Date,
      default: Date.now,
    },

    paymentMethod: {
      type: String,
      enum: ["cash", "upi", "card", "bank_transfer"],
      default: "cash",
    },

    vendor: {
      type: String,
      trim: true,
      default: "",
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    receiptUrl: {
      type: String,
      default: "",
    },

    // Set when category is "salary" (expense paid to a staff member).
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

expenseSchema.index({ restaurantId: 1, expenseDate: -1 });
expenseSchema.index({ restaurantId: 1, category: 1, expenseDate: -1 });

export default mongoose.models.Expense ||
  mongoose.model("Expense", expenseSchema);
