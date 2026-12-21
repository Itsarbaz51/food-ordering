import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Restaurant from "@/models/Restaurant";
import Category from "@/models/Category";
import Product from "@/models/Product";
import { hasActiveRestaurantSubscription } from "@/lib/subscription-access";

export async function GET(request, { params }) {
  try {
    await connectDB();

    const { token, restaurantSlug } = await params;

    if (token !== "web") {
      return NextResponse.json(
        { success: false, message: "Not found" },
        { status: 404 }
      );
    }

    const restaurant = await Restaurant.findOne({
      slug: restaurantSlug,
      isActive: true,
    })
      .select("name slug description logo coverImage contact address location currency taxPercentage paymentDetails")
      .lean();

    if (!restaurant || !(await hasActiveRestaurantSubscription(restaurant._id))) {
      return NextResponse.json(
        { success: false, message: "Restaurant is unavailable" },
        { status: 404 }
      );
    }

    const categories = await Category.find({
      restaurantId: restaurant._id,
      isActive: true,
    })
      .select("name slug description image sortOrder")
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    const products = await Product.find({
      restaurantId: restaurant._id,
      isActive: true,
      isAvailable: true,
      categoryId: { $in: categories.map((category) => category._id) },
    })
      .select("categoryId name description image images price discountPrice foodType preparationTime sortOrder")
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      data: {
        restaurant,
        table: null,
        categories,
        products,
      },
    });
  } catch (error) {
    console.error("Public menu error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to load menu" },
      { status: 500 }
    );
  }
}
