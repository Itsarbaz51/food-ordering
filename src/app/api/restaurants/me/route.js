import { NextResponse } from "next/server";

import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";

import User from "@/models/User";
import Restaurant from "@/models/Restaurant";

import { restaurantUpdateSchema } from "@/validations/restaurant.validation";
import { deleteImageKitFiles } from "@/lib/imagekit";

export async function GET() {
    try {
        const auth = await getAuthUser({ requireActiveSubscription: true });

        if (!auth) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        await connectDB();

        const user = await User.findById(auth.userId);

        if (!user || !user.isActive || user.role !== "owner") {
            return NextResponse.json(
                { success: false, message: "Access denied" },
                { status: 403 }
            );
        }

        const restaurant = await Restaurant.findOne({
            _id: user.restaurantId,
            ownerId: user._id,
        });

        if (!restaurant) {
            return NextResponse.json(
                { success: false, message: "Restaurant not found" },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: { restaurant },
        });
    } catch (error) {
        console.error("Restaurant GET Error:", error);

        return NextResponse.json(
            { success: false, message: "Failed to fetch restaurant" },
            { status: 500 }
        );
    }
}

export async function PATCH(request) {
    try {
        const auth = await getAuthUser({ requireActiveSubscription: true });

        if (!auth) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        await connectDB();

        const user = await User.findById(auth.userId);

        if (!user || !user.isActive || user.role !== "owner") {
            return NextResponse.json(
                { success: false, message: "Access denied" },
                { status: 403 }
            );
        }

        const body = await request.json();

        const validation = restaurantUpdateSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Invalid restaurant details",
                    errors: validation.error.flatten(),
                },
                { status: 400 }
            );
        }

        const restaurant = await Restaurant.findOne({
            _id: user.restaurantId,
            ownerId: user._id,
        });

        if (!restaurant) {
            return NextResponse.json(
                { success: false, message: "Restaurant not found" },
                { status: 404 }
            );
        }

        const updateData = validation.data;

        // Persist these fields directly so an older hot-reloaded Mongoose model
        // cannot strip newly added nested location paths.
        if (updateData.location) {
            await Restaurant.collection.updateOne(
                { _id: restaurant._id, ownerId: user._id },
                {
                    $set: {
                        "location.latitude": updateData.location.latitude,
                        "location.longitude": updateData.location.longitude,
                        "location.radiusMeters": updateData.location.radiusMeters,
                    },
                }
            );
        }

        if (updateData.heroSlides) {
            const nextIds = new Set(updateData.heroSlides.map((slide) => slide.fileId));
            const removed = (restaurant.heroSlides || []).filter((slide) => !nextIds.has(slide.fileId));
            if (removed.length) await deleteImageKitFiles(removed);
            await Restaurant.collection.updateOne(
                { _id: restaurant._id, ownerId: user._id },
                { $set: { heroSlides: updateData.heroSlides } }
            );
        }

        for (const [key, value] of Object.entries(updateData)) {
            if (key === "location") continue;
            if (
                ["contact", "address"].includes(key) &&
                value
            ) {
                restaurant[key] = {
                    ...restaurant[key]?.toObject?.(),
                    ...value,
                };
            } else {
                restaurant[key] = value;
            }
        }

        await restaurant.save();

        return NextResponse.json({
            success: true,
            message: "Restaurant updated successfully",
            data: {
                restaurant: {
                    ...restaurant.toObject(),
                    ...(updateData.location ? { location: updateData.location } : {}),
                },
            },
        });
    } catch (error) {
        console.error("Restaurant PATCH Error:", error);

        return NextResponse.json(
            { success: false, message: "Failed to update restaurant" },
            { status: 500 }
        );
    }
}
