import mongoose from "mongoose";

const platformSettingSchema = new mongoose.Schema({
  key: { type: String, unique: true, required: true },
  subscriptionBaseAmount: { type: Number, default: 0, min: 0 },
  subscriptionPlans: {
    type: [{
      plan: { type: String, enum: ["daily", "monthly", "yearly"], required: true },
      amount: { type: Number, min: 0, required: true },
      durationDays: { type: Number, min: 1, max: 3650, default: 1 },
      isActive: { type: Boolean, default: true },
      isPopular: { type: Boolean, default: false },
    }],
    default: [],
  },
  subscriptionTaxPercent: { type: Number, default: 2, min: 0, max: 100 },
  subscriptionGstPercent: { type: Number, default: 18, min: 0, max: 100 },
}, { timestamps: true });

export default mongoose.models.PlatformSetting || mongoose.model("PlatformSetting", platformSettingSchema);
