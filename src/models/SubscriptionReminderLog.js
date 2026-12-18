import mongoose from "mongoose";

const schema = new mongoose.Schema({
  subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "Subscription", required: true, index: true },
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
  ownerEmail: { type: String, required: true, lowercase: true, trim: true },
  daysLeft: { type: Number, required: true },
  reminderKey: { type: String, required: true },
  status: { type: String, enum: ["sent", "failed"], required: true },
  error: { type: String, default: "" },
  sentAt: { type: Date, default: Date.now },
}, { timestamps: true });

schema.index({ subscriptionId: 1, reminderKey: 1 });
export default mongoose.models.SubscriptionReminderLog || mongoose.model("SubscriptionReminderLog", schema);
