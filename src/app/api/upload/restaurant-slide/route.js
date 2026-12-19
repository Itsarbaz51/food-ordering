import { NextResponse } from "next/server";
import imagekit from "@/lib/imagekit";
import { getAuthUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Restaurant from "@/models/Restaurant";

export async function POST(request) {
  try {
    const auth = await getAuthUser({ requireActiveSubscription: true });
    await connectDB();
    const user = auth?.userId ? await User.findById(auth.userId) : null;
    if (!user || !user.isActive || user.role !== "owner") return NextResponse.json({ success: false, message: "Only restaurant owners can upload slides" }, { status: 403 });
    const restaurant = await Restaurant.findOne({ _id: user.restaurantId, ownerId: user._id }).select("heroSlides");
    if (!restaurant) return NextResponse.json({ success: false, message: "Restaurant not found" }, { status: 404 });
    const currentSlides = Array.isArray(restaurant.heroSlides) ? restaurant.heroSlides : [];
    const formData = await request.formData();
    const files = formData.getAll("files").filter((file) => file && typeof file !== "string");
    if (!files.length || currentSlides.length + files.length > 5) return NextResponse.json({ success: false, message: `You can upload only ${5 - currentSlides.length} more slide(s)` }, { status: 400 });
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    const slides = await Promise.all(files.map(async (file, index) => {
      if (!allowed.includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error("Only JPG, PNG or WEBP images under 5MB are allowed");
      const uploaded = await imagekit.upload({ file: Buffer.from(await file.arrayBuffer()).toString("base64"), fileName: `hero-slide-${Date.now()}-${index}`, folder: `/restaurant-saas/${user.restaurantId}/slides`, useUniqueFileName: true });
      return { url: uploaded.url, fileId: uploaded.fileId };
    }));
    return NextResponse.json({ success: true, data: { slides } });
  } catch (error) {
    console.error("Restaurant slide upload error:", error);
    return NextResponse.json({ success: false, message: error.message || "Slide upload failed" }, { status: 500 });
  }
}
