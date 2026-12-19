import { NextResponse } from "next/server";
import Restaurant from "@/models/Restaurant";
import User from "@/models/User";
import Subscription from "@/models/Subscription";
import bcrypt from "bcryptjs";
import { getSuperAdmin } from "@/lib/admin-access";
import { sendRestaurantWelcomeEmail } from "@/lib/mailer";

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function GET() {
  try {
    const { user, status } = await getSuperAdmin();
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const restaurants = await Restaurant.find().populate("ownerId", "name email phone isActive").sort({ createdAt: -1 }).lean();
    return NextResponse.json({ success: true, data: restaurants });
  } catch (error) {
    console.error("Admin restaurants error:", error);
    return NextResponse.json({ success: false, message: "Unable to load restaurants" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { user, status } = await getSuperAdmin();
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const body = await request.json();
    const name = String(body.name || "").trim();
    const restaurantName = String(body.restaurantName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");
    if (name.length < 2 || restaurantName.length < 2 || !email || password.length < 8) return NextResponse.json({ success: false, message: "Name, restaurant name, email and 8-character password are required" }, { status: 400 });
    if (await User.exists({ email })) return NextResponse.json({ success: false, message: "Email already registered" }, { status: 409 });
    const owner = await User.create({ name, email, phone, password: await bcrypt.hash(password, 12), role: "owner" });
    const restaurant = await Restaurant.create({ ownerId: owner._id, name: restaurantName, slug: `${slugify(restaurantName)}-${owner._id.toString().slice(-6)}`, subscriptionStatus: "trial" });
    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + 14);
    await Subscription.create({ restaurantId: restaurant._id, plan: "trial", status: "trial", amount: 0, durationDays: 14, startDate: new Date(), endDate: trialEndsAt, trialEndsAt });
    owner.restaurantId = restaurant._id;
    await owner.save();
    let welcomeEmail = { sent: false, reason: "Not sent" };
    try {
      welcomeEmail = await sendRestaurantWelcomeEmail({ owner, restaurant, password });
    } catch (mailError) {
      console.error("Restaurant welcome email error:", mailError);
      welcomeEmail = { sent: false, reason: "Unable to send welcome email" };
    }
    return NextResponse.json({ success: true, data: restaurant, welcomeEmail }, { status: 201 });
  } catch (error) {
    console.error("Admin create restaurant error:", error);
    return NextResponse.json({ success: false, message: "Unable to create restaurant" }, { status: 500 });
  }
}
