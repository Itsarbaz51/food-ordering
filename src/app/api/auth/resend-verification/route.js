import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { connectDB } from "@/lib/db";
import { sendEmailVerificationEmail } from "@/lib/mailer";
import User from "@/models/User";

export async function POST(request) {
  try {
    const { email } = await request.json();
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!normalizedEmail) return NextResponse.json({ success: false, message: "Email is required" }, { status: 400 });
    await connectDB();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user || user.emailVerified) return NextResponse.json({ success: true, message: "If the account needs verification, a new link has been sent." });
    const token = crypto.randomBytes(32).toString("hex");
    user.emailVerificationTokenHash = crypto.createHash("sha256").update(token).digest("hex");
    user.emailVerificationExpiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await user.save();
    const result = await sendEmailVerificationEmail({ user, token });
    if (!result.sent) return NextResponse.json({ success: false, message: "Unable to send verification email. Check SMTP settings." }, { status: 500 });
    return NextResponse.json({ success: true, message: "A new verification link has been sent." });
  } catch (error) {
    console.error("Resend verification error:", error);
    return NextResponse.json({ success: false, message: "Unable to resend verification email" }, { status: 500 });
  }
}
