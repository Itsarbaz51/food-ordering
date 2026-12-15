import { NextResponse } from "next/server";
import imagekit from "@/lib/imagekit";
import { getAuthUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";


export async function POST(request) {
    try {
        const auth = await getAuthUser();

        if (!auth?.userId) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        await connectDB();

        const user = await User.findById(auth.userId);

        if (!user || !user.isActive || user.role !== "owner") {
            return NextResponse.json(
                { success: false, message: "Only active restaurant owners can upload images" },
                { status: 403 }
            );
        }

        const formData = await request.formData();
        const file = formData.get("file");

        if (!file || typeof file === "string") {
            return NextResponse.json(
                { success: false, message: "Image file is required" },
                { status: 400 }
            );
        }

        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

        if (!allowedTypes.includes(file.type)) {
            return NextResponse.json(
                { success: false, message: "Only JPG, PNG and WEBP images are allowed" },
                { status: 400 }
            );
        }

        if (file.size > 5 * 1024 * 1024) {
            return NextResponse.json(
                { success: false, message: "Image size must be under 5MB" },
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
            data: {
                url: uploadedImage.url,
                fileId: uploadedImage.fileId,
                name: uploadedImage.name,
            },
        });
    } catch (error) {
        console.error("Category image upload error:", error);

        return NextResponse.json(
            { success: false, message: "Image upload failed" },
            { status: 500 }
        );
    }
}