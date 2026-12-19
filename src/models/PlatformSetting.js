import mongoose from "mongoose";

const platformSettingSchema = new mongoose.Schema({
  key: { type: String, unique: true, required: true },
  subscriptionBaseAmount: { type: Number, default: 0, min: 0 },
  subscriptionPlans: {
    type: [{
      plan: { type: String, trim: true, minlength: 2, maxlength: 40, required: true },
      amount: { type: Number, min: 0, required: true },
      durationDays: { type: Number, min: 1, max: 3650, default: 1 },
      isActive: { type: Boolean, default: true },
      isPopular: { type: Boolean, default: false },
      onlyNewUsers: { type: Boolean, default: false },
    }],
    default: [],
  },
  subscriptionTaxPercent: { type: Number, default: 2, min: 0, max: 100 },
  subscriptionGstPercent: { type: Number, default: 18, min: 0, max: 100 },
}, { timestamps: true });

// Rebuild the model when Next.js hot-reloads this schema; otherwise Mongoose
// can keep an older enum-constrained model in memory during development.
if (mongoose.models.PlatformSetting) delete mongoose.models.PlatformSetting;
export default mongoose.model("PlatformSetting", platformSettingSchema);
