import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { connectDB } from "@/lib/db";
import { generateToken, setAuthCookie } from "@/lib/auth";
import User from "@/models/User";

export async function POST(request) {
  try {
    const { token, email } = await request.json();
    if (typeof token !== "string" || !token) return NextResponse.json({ success: false, message: "Verification token is required" }, { status: 400 });
    await connectDB();
    const tokenHash = crypto.createHash("sha256").update(token.trim()).digest("hex");
    const user = await User.findOne({ emailVerificationTokenHash: tokenHash }).select("+emailVerificationTokenHash +emailVerificationExpiresAt");
    const expiresAt = user?.emailVerificationExpiresAt ? new Date(user.emailVerificationExpiresAt).getTime() : 0;
    if (!user || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
      const verifiedUser = typeof email === "string" ? await User.findOne({ email: email.trim().toLowerCase(), emailVerified: true }).select("emailVerified") : null;
      if (verifiedUser) return NextResponse.json({ success: true, alreadyVerified: true, message: "This email is already verified. Please sign in." });
      return NextResponse.json({ success: false, message: "This verification link is invalid or expired. Please request a new link." }, { status: 400 });
    }
    user.emailVerified = true;
    user.emailVerificationTokenHash = undefined;
    user.emailVerificationExpiresAt = undefined;
    await user.save();
    await setAuthCookie(generateToken(user));
    return NextResponse.json({ success: true, message: "Email verified successfully" });
  } catch (error) {
    console.error("Verify email error:", error);
    return NextResponse.json({ success: false, message: "Unable to verify email" }, { status: 500 });
  }
}
