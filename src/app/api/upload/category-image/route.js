import { NextResponse } from "next/server";
import imagekit from "@/lib/imagekit";
import { getAuthUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";


export async function POST(request) {
    try {
        const auth = await getAuthUser({ requireActiveSubscription: true });

        if (!auth?.userId) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        await connectDB();

        const user = await User.findById(auth.userId);

        if (!user || !user.isActive || !["owner", "manager"].includes(user.role)) {
            return NextResponse.json(
                { success: false, message: "Only active restaurant owners can upload images" },
                { status: 403 }
            );
        }

        const formData = await request.formData();
        const files = formData.getAll("files").filter((file) => file && typeof file !== "string");

        if (files.length !== 1) {
            return NextResponse.json(
                { success: false, message: "Categories require exactly 1 image" },
                { status: 400 }
            );
        }

        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

        const file = files[0];
        if (!allowedTypes.includes(file.type)) {
            return NextResponse.json(
                { success: false, message: "Only JPG, PNG and WEBP images are allowed" },
                { status: 400 }
            );
        }

        if (file.size > 5 * 1024 * 1024) {
            return NextResponse.json(
                { success: false, message: "Image must be under 5MB" },
                { status: 400 }
            );
        }

        const buffer = Buffer.from(await file.arrayBuffer());

        const uploadedImage = await imagekit.upload({
            file: buffer.toString("base64"),
            fileName: `category-${Date.now()}`,
            folder: `/restaurant-saas/${user.restaurantId}/categories`,
            useUniqueFileName: true,
        });

        return NextResponse.json({
            success: true,
            message: "Category image uploaded successfully",
            data: { images: [{ url: uploadedImage.url, fileId: uploadedImage.fileId }] },
        });
    } catch (error) {
        console.error("Category image upload error:", error);

        return NextResponse.json(
            { success: false, message: "Image upload failed" },
            { status: 500 }
        );
    }
}
