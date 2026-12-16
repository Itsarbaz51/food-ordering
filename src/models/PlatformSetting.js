import mongoose from "mongoose";

const platformSettingSchema = new mongoose.Schema({
  key: { type: String, unique: true, required: true },
  subscriptionBaseAmount: { type: Number, default: 299, min: 0 },
  subscriptionTaxPercent: { type: Number, default: 2, min: 0, max: 100 },
  subscriptionGstPercent: { type: Number, default: 18, min: 0, max: 100 },
}, { timestamps: true });

export default mongoose.models.PlatformSetting || mongoose.model("PlatformSetting", platformSettingSchema);
