import { NextResponse } from "next/server";
import { z } from "zod";
import PlatformSetting from "@/models/PlatformSetting";
import { getSuperAdmin } from "@/lib/admin-access";

const schema = z.object({
  subscriptionBaseAmount: z.coerce.number().min(0).max(100000),
  subscriptionTaxPercent: z.coerce.number().min(0).max(100),
  subscriptionGstPercent: z.coerce.number().min(0).max(100),
}).strict();

export async function GET() {
  const { user, status } = await getSuperAdmin();
  if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
  const settings = await PlatformSetting.findOneAndUpdate({ key: "billing" }, { $setOnInsert: { key: "billing" } }, { upsert: true, new: true }).lean();
  return NextResponse.json({ success: true, data: settings });
}

export async function PATCH(request) {
  try {
    const { user, status } = await getSuperAdmin();
    if (!user) return NextResponse.json({ success: false, message: status === 401 ? "Unauthorized" : "Forbidden" }, { status });
    const validation = schema.safeParse(await request.json());
    if (!validation.success) return NextResponse.json({ success: false, message: "Invalid billing settings" }, { status: 400 });
    const settings = await PlatformSetting.findOneAndUpdate({ key: "billing" }, { $set: validation.data, $setOnInsert: { key: "billing" } }, { upsert: true, new: true, runValidators: true }).lean();
    return NextResponse.json({ success: true, data: settings });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message || "Unable to save billing settings" }, { status: 500 });
  }
}
