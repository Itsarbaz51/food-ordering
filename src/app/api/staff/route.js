import { NextResponse } from "next/server";
import Staff from "@/models/Staff";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { getRestaurantUser } from "@/lib/restaurant-access";
import { createStaffSchema } from "@/validations/staff.validation";
import { writeAudit } from "@/lib/audit";
import { sendStaffWelcomeEmail } from "@/lib/mailer";

export async function GET() {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const staff = await Staff.find({ restaurantId: user.restaurantId }).sort({ isActive: -1, name: 1 }).lean();
    return NextResponse.json({ success: true, data: staff });
  } catch (error) {
    console.error("Get staff error:", error);
    return NextResponse.json({ success: false, message: "Unable to fetch staff" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { user, status } = await getRestaurantUser(["owner", "manager"]);
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const validation = createStaffSchema.safeParse(await request.json());
    if (!validation.success) return NextResponse.json({ success: false, message: "Invalid staff details", errors: validation.error.flatten() }, { status: 400 });
    const { password, permissions, ...staffData } = validation.data;
    let loginUser = null;
    if (staffData.email) {
      if (!staffData.email) return NextResponse.json({ success: false, message: "Email is required for login" }, { status: 400 });
      const existing = await User.findOne({ email: staffData.email.toLowerCase() });
      if (existing) return NextResponse.json({ success: false, message: "Email is already in use" }, { status: 409 });
      const loginPassword = password || randomBytes(9).toString("base64url");
      loginUser = await User.create({ name: staffData.name, email: staffData.email, phone: staffData.phone, password: await bcrypt.hash(loginPassword, 12), role: staffData.role, restaurantId: user.restaurantId, permissions });
      await sendStaffWelcomeEmail({ staff: loginUser, password: loginPassword, restaurantName: user.restaurantId?.toString() || "your restaurant" });
    }
    const staff = await Staff.create({ ...staffData, permissions, hasLogin: Boolean(loginUser), userId: loginUser?._id || null, restaurantId: user.restaurantId });
    await writeAudit({ user, action: "staff.created", resource: "staff", resourceId: staff._id, metadata: { role: staff.role, hasLogin: Boolean(loginUser) }, request });
    return NextResponse.json({ success: true, data: staff }, { status: 201 });
  } catch (error) {
    console.error("Create staff error:", error);
    return NextResponse.json({ success: false, message: "Unable to create staff member" }, { status: 500 });
  }
}
