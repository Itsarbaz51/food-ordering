import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import User from "@/models/User";
import Category from "@/models/Category";
import Product from "@/models/Product";
import { createProductSchema } from "@/validations/product.validation";

async function getOwner(auth) {
  if (!auth?.userId) return null;

  const user = await User.findById(auth.userId);

  if (!user || !user.isActive || !["owner", "manager"].includes(user.role)) {
    return null;
  }

  return user;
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

    const user = await getOwner(auth);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Forbidden" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);

    const filter = {
      restaurantId: user.restaurantId,
    };

    const categoryId = searchParams.get("categoryId");
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const availability = searchParams.get("availability");

    if (categoryId) filter.categoryId = categoryId;
    if (status === "active") filter.isActive = true;
    if (status === "inactive") filter.isActive = false;

    if (availability === "available") filter.isAvailable = true;
    if (availability === "unavailable") filter.isAvailable = false;

    if (search) {
      filter.name = { $regex: search, $options: "i" };
    }

    const products = await Product.find(filter)
      .populate("categoryId", "name slug")
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      data: products,
    });
  } catch (error) {
    console.error("Get products error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch products" },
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

    const user = await getOwner(auth);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Forbidden" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validation = createProductSchema.safeParse(body);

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

    const category = await Category.findOne({
      _id: data.categoryId,
      restaurantId: user.restaurantId,
      isActive: true,
    });

    if (!category) {
      return NextResponse.json(
        { success: false, message: "Invalid or inactive category" },
        { status: 400 }
      );
    }

    const product = await Product.create({
      ...data,
      images: data.images.map(({ url, fileId }) => ({ url, fileId })),
      image: data.images[0].url,
      restaurantId: user.restaurantId,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Product created successfully",
        data: product,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create product error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to create product" },
      { status: 500 }
    );
  }
}
