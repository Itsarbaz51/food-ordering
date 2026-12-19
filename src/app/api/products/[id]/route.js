import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import User from "@/models/User";
import Category from "@/models/Category";
import Product from "@/models/Product";
import { deleteImageKitFiles } from "@/lib/imagekit";
import { updateProductSchema } from "@/validations/product.validation";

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

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID" },
        { status: 400 }
      );
    }

    const validation = updateProductSchema.safeParse(await request.json());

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

    const product = await Product.findOne({
      _id: id,
      restaurantId: user.restaurantId,
    });

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found" },
        { status: 404 }
      );
    }

    if (data.categoryId) {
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
    }

    const finalPrice = data.price ?? product.price;
    const finalDiscountPrice =
      data.discountPrice !== undefined
        ? data.discountPrice
        : product.discountPrice;

    if (
      finalDiscountPrice != null &&
      finalDiscountPrice > finalPrice
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Discount price cannot be greater than regular price",
        },
        { status: 400 }
      );
    }

    const previousImages = product.images?.length ? product.images : product.image ? [{ url: product.image }] : [];
    const removedImages = data.images
      ? previousImages.filter((previousImage) => !previousImage.fileId || !data.images.some((nextImage) => nextImage.fileId === previousImage.fileId))
      : [];
    Object.assign(product, data);
    if (data.images) {
      product.images = data.images.map(({ url, fileId }) => ({ url, fileId }));
      product.image = data.images[0].url;
    }
    await product.save();

    if (data.images) await deleteImageKitFiles(removedImages);

    return NextResponse.json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    console.error("Update product error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update product" },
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

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID" },
        { status: 400 }
      );
    }

    const product = await Product.findOneAndUpdate(
      {
        _id: id,
        restaurantId: user.restaurantId,
      },
      { $set: { isActive: false, isAvailable: false } },
      { returnDocument: "after" }
    );

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found" },
        { status: 404 }
      );
    }

    await deleteImageKitFiles(product.images || []);
    product.images = [];
    product.image = "";
    await product.save();

    return NextResponse.json({
      success: true,
      message: "Product deactivated successfully",
      data: product,
    });
  } catch (error) {
    console.error("Delete product error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to deactivate product" },
      { status: 500 }
    );
  }
}
