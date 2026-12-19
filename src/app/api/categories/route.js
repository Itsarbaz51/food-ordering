import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import User from "@/models/User";
import Category from "@/models/Category";
import { createCategorySchema } from "@/lib/category.validation";


function createSlug(value) {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

export async function GET(request) {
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

        const { searchParams } = new URL(request.url);
        const status = searchParams.get("status");

        const filter = { restaurantId: user.restaurantId };

        if (status === "active") filter.isActive = true;
        if (status === "inactive") filter.isActive = false;

        const categories = await Category.find(filter)
            .sort({ sortOrder: 1, name: 1 })
            .lean();

        return NextResponse.json({
            success: true,
            data: categories,
        });
    } catch (error) {
        console.error("Get categories error:", error);

        return NextResponse.json(
            { success: false, message: "Failed to fetch categories" },
            { status: 500 }
        );
    }
}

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

        const body = await request.json();
        const validation = createCategorySchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Validation failed",
                    errors: validation.error.flatten(),
                },
                { status: 400 }
            );
        }

        const data = validation.data;
        const slug = createSlug(data.name);

        const existingCategory = await Category.findOne({
            restaurantId: user.restaurantId,
            slug,
        });

        if (existingCategory) {
            return NextResponse.json(
                { success: false, message: "Category already exists" },
                { status: 409 }
            );
        }

        const category = await Category.create({
            ...data,
            images: data.images.map(({ url, fileId }) => ({ url, fileId })),
            image: data.images[0].url,
            slug,
            restaurantId: user.restaurantId,
        });

        return NextResponse.json(
            {
                success: true,
                message: "Category created successfully",
                data: category,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Create category error:", error);

        if (error.code === 11000) {
            return NextResponse.json(
                { success: false, message: "Category already exists" },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { success: false, message: "Failed to create category" },
            { status: 500 }
        );
    }
}
