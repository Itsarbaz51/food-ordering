import mongoose from "mongoose";
import { randomBytes } from "node:crypto";

const tableSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },

    tableName: {
      type: String,
      required: true,
      trim: true,
    },

    tableNumber: {
      type: String,
      required: true,
      trim: true,
    },

    capacity: {
      type: Number,
      default: 4,
      min: 1,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    qrSecret: {
      type: String,
      default: () => randomBytes(24).toString("hex"),
      select: false,
    },

    status: {
      type: String,
      enum: ["available", "occupied", "reserved"],
      default: "available",
    },
  },
  { timestamps: true }
);

tableSchema.index(
  { restaurantId: 1, tableNumber: 1 },
  { unique: true }
);

export default mongoose.models.Table ||
  mongoose.model("Table", tableSchema);
