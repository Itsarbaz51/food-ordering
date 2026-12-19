
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { resolveMx } from "node:dns/promises";

import {
  isDisposableEmail,
  preload,
  isListLoaded,
} from "@visulima/disposable-email-domains";

import { z } from "zod";

import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Restaurant from "@/models/Restaurant";
import { sendEmailVerificationEmail } from "@/lib/mailer";


// ------------------------------------
// PHONE VALIDATION
// ------------------------------------

function hasSuspiciousPhonePattern(phone) {
  const digits = phone.split("").map(Number);

  // All digits identical
  if (/^(\d)\1{9}$/.test(phone)) {
    return true;
  }

  // Collapse adjacent repeated digits.
  // Example: 1122334455 -> 12345
  const compressed = digits.filter(
    (digit, index) => index === 0 || digit !== digits[index - 1]
  );

  // Detect ascending / descending sequences
  let ascending = 1;
  let descending = 1;

  for (let i = 1; i < compressed.length; i++) {
    ascending =
      compressed[i] === compressed[i - 1] + 1
        ? ascending + 1
        : 1;

    descending =
      compressed[i] === compressed[i - 1] - 1
        ? descending + 1
        : 1;

    // Reject sequences of 5 or more digits
    if (ascending >= 5 || descending >= 5) {
      return true;
    }
  }

  return false;
}

const phoneSchema = z
  .string()
  .trim()
  .regex(
    /^[6-9]\d{9}$/,
    "Enter a valid 10-digit Indian mobile number"
  )
  .refine(
    (phone) => !hasSuspiciousPhonePattern(phone),
    "Fake or sequential mobile numbers are not allowed"
  );

// ------------------------------------
// REGISTER SCHEMA
// ------------------------------------

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(60),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address")
    .max(254),

  phone: phoneSchema,

  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Add an uppercase letter")
    .regex(/[a-z]/, "Add a lowercase letter")
    .regex(/[0-9]/, "Add a number")
    .regex(/[^A-Za-z0-9]/, "Add a special character"),

  restaurantName: z
    .string()
    .trim()
    .min(2, "Restaurant name must contain at least 2 characters")
    .max(100),
});

// ------------------------------------
// DISPOSABLE EMAIL CHECK
// ------------------------------------

async function checkDisposableEmail(email) {
  await preload();

  // Fail closed if the domain database did not load
  if (!isListLoaded()) {
    throw new Error("Disposable email database unavailable");
  }

  return isDisposableEmail(email);
}

// ------------------------------------
// EMAIL MX CHECK
// ------------------------------------

async function hasValidMailServer(email) {
  const domain = email.split("@")[1];

  if (!domain) return false;

  try {
    const records = await resolveMx(domain);

    return records.length > 0;
  } catch {
    return false;
  }
}

// ------------------------------------
// REGISTER API
// ------------------------------------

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
          errors: validation.error.flatten().fieldErrors,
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

    const normalizedEmail = email.toLowerCase().trim();

    // ------------------------------------
    // DISPOSABLE EMAIL CHECK
    // ------------------------------------

    let disposable;

    try {
      disposable = await checkDisposableEmail(normalizedEmail);
    } catch (error) {
      console.error("Disposable email check error:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Email security service is temporarily unavailable. Please try again.",
        },
        { status: 503 }
      );
    }

    if (disposable) {
      return NextResponse.json(
        {
          success: false,
          message: "Temporary or disposable email addresses are not allowed. Please use your regular email.",
        },
        { status: 400 }
      );
    }

    // ------------------------------------
    // EMAIL MX CHECK
    // ------------------------------------

    const validMailServer = await hasValidMailServer(
      normalizedEmail
    );

    if (!validMailServer) {
      return NextResponse.json(
        {
          success: false,
          message: "This email domain cannot receive emails. Please use a valid email address.",
        },
        { status: 400 }
      );
    }

    // ------------------------------------
    // DUPLICATE USER CHECK
    // ------------------------------------

    const existingUser = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { phone },
      ],
    }).select("email phone");

    if (existingUser) {
      if (existingUser.email === normalizedEmail) {
        return NextResponse.json(
          {
            success: false,
            message: "Email already registered",
          },
          { status: 409 }
        );
      }

      if (existingUser.phone === phone) {
        return NextResponse.json(
          {
            success: false,
            message: "Phone number already registered",
          },
          { status: 409 }
        );
      }
    }

    // ------------------------------------
    // HASH PASSWORD
    // ------------------------------------

    const hashedPassword = await bcrypt.hash(password, 12);

    // ------------------------------------
    // GENERATE EMAIL VERIFICATION TOKEN
    // ------------------------------------

    const verificationToken = crypto
      .randomBytes(32)
      .toString("hex");

    const verificationTokenHash = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    // ------------------------------------
    // CREATE USER
    // ------------------------------------

    const user = await User.create({
      name,
      email: normalizedEmail,
      phone,
      password: hashedPassword,
      role: "owner",

      emailVerified: false,

      emailVerificationTokenHash: verificationTokenHash,

      emailVerificationExpiresAt: new Date(
        Date.now() + 5 * 60 * 1000
      ),
    });

    let restaurant;

    try {
      // ------------------------------------
      // CREATE RESTAURANT
      // ------------------------------------

      const slug = `${restaurantName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}-${user._id
          .toString()
          .slice(-6)}`;

      restaurant = await Restaurant.create({
        ownerId: user._id,
        name: restaurantName,
        slug,
        subscriptionStatus: "expired",
      });

      user.restaurantId = restaurant._id;

      await user.save();

      // ------------------------------------
      // SEND VERIFICATION EMAIL
      // ------------------------------------

      const emailResult = await sendEmailVerificationEmail({
        user,
        token: verificationToken,
      });

      if (!emailResult?.sent) {
        return NextResponse.json(
          {
            success: false,
            message: "Your account is pending email verification, but the verification email could not be sent. Please request a new verification email.",
            requiresEmailVerification: true,
          },
          { status: 503 }
        );
      }

      // ------------------------------------
      // SUCCESS
      // ------------------------------------

      return NextResponse.json(
        {
          success: true,
          message: "Registration successful. Please verify your email.",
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
      console.error("Registration processing error:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Registration could not be completed. Please try again.",
        },
        { status: 500 }
      );
    }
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
