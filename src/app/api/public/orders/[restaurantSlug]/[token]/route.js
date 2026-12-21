import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { randomBytes } from "crypto";

import { connectDB } from "@/lib/db";
import Restaurant from "@/models/Restaurant";
import Category from "@/models/Category";
import Product from "@/models/Product";
import Customer from "@/models/Customer";
import Order from "@/models/Order";
import Payment from "@/models/Payment";
import Table from "@/models/Table";

import { createOrderSchema } from "@/validations/order.validation";
import { verifyTableQrToken } from "@/lib/table-qr";
import { hasActiveRestaurantSubscription } from "@/lib/subscription-access";

export async function GET(request, { params }) {
    try {
        await connectDB();
        const { restaurantSlug, token } = await params;

        if (token !== "ready") {
            return NextResponse.json(
                { success: false, message: "Not found" },
                { status: 404 }
            );
        }

        const restaurant = await Restaurant.findOne({
            slug: restaurantSlug,
            isActive: true,
        }).select("name");

        if (!restaurant || !(await hasActiveRestaurantSubscription(restaurant._id))) {
            return NextResponse.json(
                { success: false, message: "Restaurant is unavailable" },
                { status: 404 }
            );
        }

        const orders = await Order.find({
            restaurantId: restaurant._id,
            orderStatus: "ready",
        })
            .select("orderNumber readyAt")
            .sort({ readyAt: 1, createdAt: 1 })
            .limit(50)
            .lean();

        return NextResponse.json({
            success: true,
            restaurantName: restaurant.name,
            orders,
        });
    } catch (error) {
        console.error("Public ready orders error:", error);
        return NextResponse.json(
            { success: false, message: "Unable to fetch ready orders" },
            { status: 500 }
        );
    }
}

function generateOrderNumber() {
    const date = new Date().toISOString().slice(2, 10).replaceAll("-", "");
    const random = randomBytes(3).toString("hex").toUpperCase();

    return `ORD-${date}-${random}`;
}

function distanceInMeters(first, second) {
    const radians = (degrees) => degrees * Math.PI / 180;
    const latitudeDelta = radians(second.latitude - first.latitude);
    const longitudeDelta = radians(second.longitude - first.longitude);
    const value = Math.sin(latitudeDelta / 2) ** 2
        + Math.cos(radians(first.latitude)) * Math.cos(radians(second.latitude)) * Math.sin(longitudeDelta / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

export async function POST(request, { params }) {
    try {
        await connectDB();

        const { restaurantSlug, token } = await params;

        if (token !== "web") {
            return NextResponse.json(
                { success: false, message: "Not found" },
                { status: 404 }
            );
        }

        const validation = createOrderSchema.safeParse(await request.json());

        if (!validation.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Invalid order details",
                    errors: validation.error.flatten(),
                },
                { status: 400 }
            );
        }

        const data = validation.data;

        const restaurant = await Restaurant.findOne({
            slug: restaurantSlug,
            isActive: true,
        });

        if (!restaurant || !(await hasActiveRestaurantSubscription(restaurant._id))) {
            return NextResponse.json(
                { success: false, message: "Restaurant is unavailable" },
                { status: 404 }
            );
        }

        const restaurantLocation = restaurant.location;
        const hasRestaurantLocation = Number.isFinite(restaurantLocation?.latitude) && Number.isFinite(restaurantLocation?.longitude);
        const radiusMeters = Number(restaurantLocation?.radiusMeters || 0);
        if (radiusMeters > 0 && !hasRestaurantLocation) {
            return NextResponse.json({ success: false, message: "This restaurant's location radius is not configured correctly." }, { status: 400 });
        }
        if (radiusMeters > 0) {
            if (!data.customerLocation) {
                return NextResponse.json({ success: false, message: "Allow location access to check whether you are within this restaurant's service radius." }, { status: 400 });
            }
            const distance = distanceInMeters(restaurantLocation, data.customerLocation);
            if (distance > radiusMeters) {
                return NextResponse.json({ success: false, message: `You are about ${Math.ceil(distance)} m away. Orders are accepted within ${radiusMeters} m of this restaurant.` }, { status: 403 });
            }
        }

        const table = data.orderType === "dine_in"
            ? await Table.findOne({ restaurantId: restaurant._id, tableNumber: data.tableNumber, isActive: true }).select("_id restaurantId tableNumber +qrSecret").lean()
            : null;

        if (data.orderType === "dine_in" && !table) {
            return NextResponse.json({ success: false, message: "Scan a valid active table QR code" }, { status: 400 });
        }
        if (data.orderType === "dine_in" && !verifyTableQrToken(table, data.qrToken)) {
            return NextResponse.json({ success: false, message: "This table QR code is invalid or expired. Please scan the current QR code." }, { status: 400 });
        }

        if (
            data.paymentMethod === "online" &&
            (!restaurant.paymentDetails?.upiEnabled ||
                !restaurant.paymentDetails?.upiId ||
                !restaurant.paymentDetails?.payeeName)
        ) {
            return NextResponse.json(
                { success: false, message: "This restaurant has not enabled UPI payments" },
                { status: 400 }
            );
        }

        // Combine duplicate product IDs before calculating totals.
        const quantityMap = new Map();

        for (const item of data.items) {
            if (!mongoose.isValidObjectId(item.productId)) {
                return NextResponse.json(
                    { success: false, message: "Invalid product ID" },
                    { status: 400 }
                );
            }

            const current = quantityMap.get(item.productId) || {
                quantity: 0,
                notes: item.notes,
            };

            current.quantity += item.quantity;

            if (current.quantity > 50) {
                return NextResponse.json(
                    { success: false, message: "Maximum 50 units allowed per product" },
                    { status: 400 }
                );
            }

            quantityMap.set(item.productId, current);
        }

        const productIds = [...quantityMap.keys()];

        // Only products belonging to this restaurant and active categories.
        const products = await Product.find({
            _id: { $in: productIds },
            restaurantId: restaurant._id,
            isActive: true,
            isAvailable: true,
        }).lean();

        if (products.length !== productIds.length) {
            return NextResponse.json(
                {
                    success: false,
                    message: "One or more products are unavailable. Please refresh your cart.",
                },
                { status: 400 }
            );
        }

        const categoryIds = [...new Set(
            products.map((product) => String(product.categoryId))
        )];

        const activeCategories = await Category.find({
            _id: { $in: categoryIds },
            restaurantId: restaurant._id,
            isActive: true,
        }).select("_id").lean();

        if (activeCategories.length !== categoryIds.length) {
            return NextResponse.json(
                {
                    success: false,
                    message: "One or more product categories are unavailable",
                },
                { status: 400 }
            );
        }

        // Calculate prices exclusively from database records.
        let subtotal = 0;
        let estimatedPreparationTime = 0;

        const orderItems = products.map((product) => {
            const cartItem = quantityMap.get(String(product._id));
            const unitPrice = product.discountPrice ?? product.price;
            const itemTotal = unitPrice * cartItem.quantity;

            subtotal += itemTotal;
            estimatedPreparationTime = Math.max(
                estimatedPreparationTime,
                product.preparationTime || 0
            );

            return {
                productId: product._id,
                name: product.name,
                price: unitPrice,
                quantity: cartItem.quantity,
                image: product.image || "",
                notes: cartItem.notes,
                total: itemTotal,
            };
        });

        subtotal = Math.round(subtotal * 100) / 100;

        // Restaurant orders are charged only for the menu total. Platform tax
        // and GST apply to restaurant subscriptions, not customer food orders.
        const taxAmount = 0;
        const totalAmount = subtotal;

        // Create or update the restaurant's customer record.
        const customer = await Customer.findOneAndUpdate(
            {
                restaurantId: restaurant._id,
                phone: data.customerPhone,
            },
            {
                $set: {
                    name: data.customerName,
                    isActive: true,
                },
                $setOnInsert: {
                    restaurantId: restaurant._id,
                    phone: data.customerPhone,
                },
            },
            {
                returnDocument: "after",
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: false,
            }
        );

        const order = await Order.create({
            restaurantId: restaurant._id,
            customerId: customer._id,
            tableId: table?._id || null,
            orderType: data.orderType,
            deliveryAddress: data.deliveryAddress,

            orderNumber: generateOrderNumber(),
            trackingToken: randomBytes(24).toString("hex"),

            customerName: data.customerName,
            customerPhone: data.customerPhone,

            items: orderItems,

            subtotal,
            taxAmount,
            discountAmount: 0,
            totalAmount,

            paymentMethod: data.paymentMethod,
            paymentStatus: "pending",
            orderStatus: "pending",

            estimatedPreparationTime,
            specialInstructions: data.specialInstructions,
        });

        await Payment.create({
            restaurantId: restaurant._id,
            orderId: order._id,
            customerId: customer._id,
            amount: totalAmount,
            currency: restaurant.currency || "INR",
            method: data.paymentMethod,
            status: "pending",
            receiverUpiId: data.paymentMethod === "online" ? restaurant.paymentDetails.upiId : "",
            receiverName: data.paymentMethod === "online" ? restaurant.paymentDetails.payeeName : "",
            notes: data.paymentMethod === "online" ? "UPI transfer awaiting restaurant confirmation" : "Payment collected at restaurant",
        });

        await Customer.updateOne(
            { _id: customer._id, restaurantId: restaurant._id },
            { $inc: { totalOrders: 1, totalSpent: totalAmount } }
        );

        return NextResponse.json(
            {
                success: true,
                message: "Order placed successfully",
                data: {
                    orderId: order._id,
                    orderNumber: order.orderNumber,
                    orderStatus: order.orderStatus,
                    paymentStatus: order.paymentStatus,
                    paymentMethod: order.paymentMethod,
                    items: order.items,
                    subtotal: order.subtotal,
                    taxAmount: order.taxAmount,
                    totalAmount: order.totalAmount,
                    estimatedPreparationTime: order.estimatedPreparationTime,
                    trackingToken: order.trackingToken,
                    tableName: "Pickup",
                    restaurantName: restaurant.name,
                },
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Create public order error:", error);

        if (error.code === 11000) {
            return NextResponse.json(
                { success: false, message: "Order number conflict. Please retry." },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { success: false, message: "Unable to place order. Please try again." },
            { status: 500 }
        );
    }
}
