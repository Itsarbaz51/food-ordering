import { NextResponse } from "next/server";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import { getSuperAdmin } from "@/lib/admin-access";

export async function GET() {
  try {
    const { user, status } = await getSuperAdmin();
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const users = await User.find({ role: { $ne: "super_admin" } }).select("name email phone role restaurantId isActive createdAt").populate("restaurantId", "name slug").sort({ createdAt: -1 }).lean();
    return NextResponse.json({ success: true, data: users });
  } catch (error) {
    console.error("Admin users error:", error);
    return NextResponse.json({ success: false, message: "Unable to load users" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { user, status } = await getSuperAdmin();
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");
    const role = "owner";
    if (name.length < 2 || !email || password.length < 8) return NextResponse.json({ success: false, message: "Valid name, email and 8-character password are required" }, { status: 400 });
    if (await User.exists({ email })) return NextResponse.json({ success: false, message: "Email already registered" }, { status: 409 });
    const created = await User.create({ name, email, phone, password: await bcrypt.hash(password, 12), role, restaurantId: body.restaurantId || null });
    return NextResponse.json({ success: true, data: { id: created._id } }, { status: 201 });
  } catch (error) {
    console.error("Admin create user error:", error);
    return NextResponse.json({ success: false, message: "Unable to create user" }, { status: 500 });
  }
}
