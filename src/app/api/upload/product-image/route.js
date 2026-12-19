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
                { success: false, message: "Forbidden" },
                { status: 403 }
            );
        }

        const formData = await request.formData();
        const files = formData.getAll("files").filter((file) => file && typeof file !== "string");

        if (files.length < 1 || files.length > 5) {
            return NextResponse.json(
                { success: false, message: "Products allow maximum 5 images" },
                { status: 400 }
            );
        }

        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
        for (const file of files) {
            if (!allowedTypes.includes(file.type)) {
                return NextResponse.json({ success: false, message: "Only JPG, PNG and WEBP are allowed" }, { status: 400 });
            }
            if (file.size > 5 * 1024 * 1024) {
                return NextResponse.json({ success: false, message: "Each image must be under 5MB" }, { status: 400 });
            }
        }

        const uploadedImages = await Promise.all(files.map(async (file, index) => {
            const buffer = Buffer.from(await file.arrayBuffer());
            const uploadedImage = await imagekit.upload({
                file: buffer.toString("base64"),
                fileName: `product-${Date.now()}-${index}`,
                folder: `/restaurant-saas/${user.restaurantId}/products`,
                useUniqueFileName: true,
            });
            return { url: uploadedImage.url, fileId: uploadedImage.fileId };
        }));

        return NextResponse.json({
            success: true,
            message: "Product images uploaded successfully",
            data: { images: uploadedImages },
        });
    } catch (error) {
        console.error("Product image upload error:", error);

        return NextResponse.json(
            { success: false, message: "Image upload failed" },
            { status: 500 }
        );
    }
}
