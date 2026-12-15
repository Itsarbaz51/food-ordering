import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { connectDB } from "@/lib/db";
import User from "@/models/User";

import { generateToken, setAuthCookie } from "@/lib/auth";

import { z } from "zod";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
  portal: z.enum(["restaurant", "admin"]).optional(),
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

    const email = validation.data.email.toLowerCase();

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { success: false, message: "Your account is disabled" },
        { status: 403 }
      );
    }

    const isPasswordValid = await bcrypt.compare(
      validation.data.password,
      user.password
    );

    if (!isPasswordValid) {
      return NextResponse.json(
        { success: false, message: "Invalid email or password" },
        { status: 401 }
      );
    }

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
