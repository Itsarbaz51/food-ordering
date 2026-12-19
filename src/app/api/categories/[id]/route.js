import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import User from "@/models/User";
import Category from "@/models/Category";
import { deleteImageKitFiles } from "@/lib/imagekit";
import { updateCategorySchema } from "@/lib/category.validation";

function createSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function getOwner(auth) {
  if (!auth?.userId) return null;

  const user = await User.findById(auth.userId);

  if (!user || !user.isActive || !["owner", "manager"].includes(user.role)) {
    return null;
  }

  return user;
}

export async function PATCH(request, { params }) {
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

    const { id } = await params;
    const body = await request.json();
    const validation = updateCategorySchema.safeParse(body);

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
      _id: id,
      restaurantId: user.restaurantId,
    });

    if (!category) {
      return NextResponse.json(
        { success: false, message: "Category not found" },
        { status: 404 }
      );
    }

    if (data.name) {
      const slug = createSlug(data.name);

      const duplicate = await Category.findOne({
        restaurantId: user.restaurantId,
        slug,
        _id: { $ne: category._id },
      });

      if (duplicate) {
        return NextResponse.json(
          { success: false, message: "Another category already uses this name" },
          { status: 409 }
        );
      }

      data.slug = slug;
    }

    const previousImages = category.images?.length ? category.images : category.image ? [{ url: category.image }] : [];
    const nextImages = data.images?.map(({ url, fileId }) => ({ url, fileId }));
    Object.assign(category, data);
    if (nextImages) {
      category.images = nextImages;
      category.image = nextImages[0].url;
    }
    await category.save();

    if (data.images) await deleteImageKitFiles(previousImages);

    return NextResponse.json({
      success: true,
      message: "Category updated successfully",
      data: category,
    });
  } catch (error) {
    console.error("Update category error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update category" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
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

    const { id } = await params;

    const category = await Category.findOneAndUpdate(
      {
        _id: id,
        restaurantId: user.restaurantId,
      },
      { $set: { isActive: false } },
      { returnDocument: "after" }
    );

    if (!category) {
      return NextResponse.json(
        { success: false, message: "Category not found" },
        { status: 404 }
      );
    }

    await deleteImageKitFiles(category.images || []);
    category.images = [];
    category.image = "";
    await category.save();

    return NextResponse.json({
      success: true,
      message: "Category deactivated successfully",
      data: category,
    });
  } catch (error) {
    console.error("Delete category error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to deactivate category" },
      { status: 500 }
    );
  }
}
