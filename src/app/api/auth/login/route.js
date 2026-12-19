import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Restaurant from "@/models/Restaurant";

import { generateToken, setAuthCookie } from "@/lib/auth";

import { z } from "zod";
import { writeAudit } from "@/lib/audit";
import { sendLoginWarningEmail } from "@/lib/mailer";

const loginSchema = z.object({
  identifier: z.string().trim().min(1).optional(),
  email: z.string().trim().optional(),
  password: z.string().min(1),
  portal: z.enum(["restaurant", "admin"]).optional(),
}).refine((data) => data.identifier || data.email, {
  message: "Email or phone is required",
  path: ["identifier"],
});

export async function POST(request) {
  try {
    await connectDB();

    const body = await request.json();
    const validation = loginSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, message: "Invalid login details" },
        { status: 400 }
      );
    }

    const identifier = (validation.data.identifier ?? validation.data.email).trim();
    const normalizedEmail = identifier.toLowerCase();
    const normalizedPhone = identifier.replace(/\D/g, "");
    const lookup = identifier.includes("@")
      ? { email: normalizedEmail }
      : { $or: [{ phone: identifier }, ...(normalizedPhone ? [{ phone: normalizedPhone }] : [])] };

    const user = await User.findOne(lookup).select("+password +loginFailedAttempts +loginLockedUntil");

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Invalid email/phone or password" },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { success: false, message: "Your account is disabled" },
        { status: 403 }
      );
    }

    if (user.loginLockedUntil && user.loginLockedUntil <= new Date()) {
      user.loginFailedAttempts = 0;
      user.loginLockedUntil = null;
      await user.save();
    }

    if (user.loginLockedUntil && user.loginLockedUntil > new Date()) {
      return NextResponse.json({ success: false, message: "Too many failed attempts. Try again after 30 sec." }, { status: 429 });
    }

    // Public restaurant owners must verify their signup email. Staff accounts
    // are created by an already-authenticated owner/manager and receive login
    // credentials through the staff welcome email, so they do not need this step.
    if (user.role === "owner" && !user.emailVerified) {
      return NextResponse.json(
        { success: false, message: "Please verify your email before signing in" },
        { status: 403 }
      );
    }

    if (user.role !== "super_admin" && user.restaurantId) {
      const restaurant = await Restaurant.findById(user.restaurantId).select("isActive").lean();
      if (!restaurant?.isActive) {
        return NextResponse.json(
          { success: false, message: "This restaurant account is deactivated. Contact the platform administrator." },
          { status: 403 }
        );
      }
    }

    const isPasswordValid = await bcrypt.compare(
      validation.data.password,
      user.password
    );

    if (!isPasswordValid) {
      user.loginFailedAttempts = (user.loginFailedAttempts || 0) + 1;
      if (user.loginFailedAttempts >= 5) {
      user.loginLockedUntil = new Date(Date.now() + 30 * 1000);
        if (user.loginFailedAttempts === 5) await sendLoginWarningEmail({ user, attempts: user.loginFailedAttempts, lockedUntil: user.loginLockedUntil });
      }
      await user.save();
      if (user.loginFailedAttempts >= 5) return NextResponse.json({ success: false, message: "Too many failed login attempts. Please try again after some time." }, { status: 429 });
      return NextResponse.json(
        { success: false, message: "Invalid email/phone or password" },
        { status: 401 }
      );
    }

    user.loginFailedAttempts = 0;
    user.loginLockedUntil = null;
    await user.save();

    if (validation.data.portal === "admin" && user.role !== "super_admin") {
      return NextResponse.json(
        { success: false, message: "This account does not have admin access" },
        { status: 403 }
      );
    }

    if (validation.data.portal === "restaurant" && user.role === "super_admin") {
      return NextResponse.json(
        { success: false, message: "Use the admin sign-in page for this account" },
        { status: 403 }
      );
    }

    const token = generateToken(user);

    await setAuthCookie(token);
    await writeAudit({ user, action: "auth.login", resource: "session", metadata: { portal: validation.data.portal || "restaurant" }, request });

    return NextResponse.json({
      success: true,
      message: "Login successful",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          restaurantId: user.restaurantId,
        },
      },
    });
  } catch (error) {
    console.error("Login Error:", error);

    return NextResponse.json(
      { success: false, message: "Login failed" },
      { status: 500 }
    );
  }
}
