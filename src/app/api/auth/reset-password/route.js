import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

const schema = z.object({ identifier: z.string().trim().min(1), otp: z.string().regex(/^\d{6}$/), password: z.string().min(8) });

export async function POST(request) {
  try {
    await connectDB();
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ success: false, message: "Enter a valid 6-digit code and password of at least 8 characters" }, { status: 400 });
    const { identifier: rawIdentifier, password } = parsed.data;
    const otp = parsed.data.otp.replace(/\D/g, "");
    const identifier = rawIdentifier.trim();
    const digits = identifier.replace(/\D/g, "");
    const phoneVariants = [...new Set([identifier, digits, `+91${digits}`, `91${digits}`].filter(Boolean))];
    const lookup = identifier.includes("@")
      ? { email: identifier.toLowerCase() }
      : { $or: phoneVariants.map((phone) => ({ phone })) };
    const user = await User.collection.findOne(lookup);
    const isExpired = !user?.passwordOtpExpiresAt || new Date(user.passwordOtpExpiresAt).getTime() < Date.now();
    const isOtpValid = Boolean(user?.passwordOtpHash && !isExpired && await bcrypt.compare(otp, user.passwordOtpHash));
    if (!user || !isOtpValid) return NextResponse.json({ success: false, message: "Invalid or expired verification code. Please request a new OTP." }, { status: 400 });
    await User.collection.updateOne(
      { _id: user._id },
      { $set: { password: await bcrypt.hash(password, 12) }, $unset: { passwordOtpHash: "", passwordOtpExpiresAt: "" } }
    );
    return NextResponse.json({ success: true, message: "Password reset successful. You can sign in now." });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json({ success: false, message: "Unable to reset password" }, { status: 500 });
  }
}
