import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        phone: {
            type: String,
            trim: true,
        },
        password: {
            type: String,
            required: true,
            select: false,
        },
        role: {
            type: String,
            enum: ["super_admin", "owner", "manager", "waiter", "kitchen", "cashier"],
            default: "owner",
        },
        permissions: {
            type: [String],
            default: [],
        },
        restaurantId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            default: null,
            index: true,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        passwordOtpHash: { type: String, select: false },
        passwordOtpExpiresAt: { type: Date, select: false },
    },
    { timestamps: true }
);

if (mongoose.models.User) {
    // Keep hot-reloaded development servers in sync when new reset fields are added.
    mongoose.models.User.schema.add({
        passwordOtpHash: { type: String, select: false },
        passwordOtpExpiresAt: { type: Date, select: false },
    });
}

export default mongoose.models.User || mongoose.model("User", userSchema);
