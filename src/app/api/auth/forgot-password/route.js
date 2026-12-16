import { NextResponse } from "next/server";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { sendPasswordOtpEmail } from "@/lib/mailer";

const schema = z.object({ identifier: z.string().trim().min(1) });

export async function POST(request) {
  try {
    await connectDB();
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ success: false, message: "Email or phone is required" }, { status: 400 });
    const identifier = parsed.data.identifier.trim();
    const digits = identifier.replace(/\D/g, "");
    const phoneVariants = [...new Set([identifier, digits, `+91${digits}`, `91${digits}`].filter(Boolean))];
    const lookup = identifier.includes("@")
      ? { email: identifier.toLowerCase() }
      : { $or: phoneVariants.map((phone) => ({ phone })) };
    const user = await User.findOne(lookup).select("+passwordOtpHash +passwordOtpExpiresAt");
    if (!user) return NextResponse.json({ success: false, message: "No account found with this email or phone" }, { status: 404 });
    const otp = String(crypto.randomInt(100000, 1000000));
    const passwordOtpHash = await bcrypt.hash(otp, 10);
    const passwordOtpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await User.collection.updateOne(
      { _id: user._id },
      { $set: { passwordOtpHash, passwordOtpExpiresAt } }
    );
    const delivery = await sendPasswordOtpEmail({ user, otp });
    if (!delivery.sent) return NextResponse.json({ success: false, message: delivery.reason || "Email service is not configured" }, { status: 503 });
    return NextResponse.json({ success: true, message: `Verification code sent to ${user.email}` });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json({ success: false, message: "Unable to send verification code" }, { status: 500 });
  }
}
