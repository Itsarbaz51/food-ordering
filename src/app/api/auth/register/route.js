import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { connectDB } from "@/lib/db";

import User from "@/models/User";
import Restaurant from "@/models/Restaurant";
import Subscription from "@/models/Subscription";

import { z } from "zod";
import crypto from "node:crypto";
import { sendEmailVerificationEmail } from "@/lib/mailer";

const registerSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  phone: z.string().trim().min(10),
  password: z.string().min(8),
  restaurantName: z.string().trim().min(2),
});

export async function POST(request) {
  try {
    await connectDB();

    const body = await request.json();
    const validation = registerSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid registration details",
          errors: validation.error.flatten(),
        },
        { status: 400 }
      );
    }

    const {
      name,
      email,
      phone,
      password,
      restaurantName,
    } = validation.data;

    const normalizedEmail = email.toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          message: "Email already registered",
        },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const user = await User.create({
      name,
      email: normalizedEmail,
      phone,
      password: hashedPassword,
      role: "owner",
      emailVerified: false,
      emailVerificationTokenHash: crypto.createHash("sha256").update(verificationToken).digest("hex"),
      emailVerificationExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    const slug = `${restaurantName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}-${user._id.toString().slice(-6)}`;

    const restaurant = await Restaurant.create({
      ownerId: user._id,
      name: restaurantName,
      slug,
    });

    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + 14);
    await Subscription.create({
      restaurantId: restaurant._id,
      plan: "trial",
      status: "trial",
      amount: 0,
      startDate: new Date(),
      endDate: trialEndsAt,
      trialEndsAt,
    });

    user.restaurantId = restaurant._id;
    await user.save();

    const emailResult = await sendEmailVerificationEmail({ user, token: verificationToken });

    return NextResponse.json(
      {
        success: true,
        message: emailResult.sent ? "Please verify your email to complete registration." : "Your account is pending email verification, but the verification email could not be sent.",
        requiresEmailVerification: true,
        data: {
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
          },
          restaurant: {
            id: restaurant._id,
            name: restaurant.name,
            slug: restaurant.slug,
          },
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Registration failed",
      },
      { status: 500 }
    );
  }
}
