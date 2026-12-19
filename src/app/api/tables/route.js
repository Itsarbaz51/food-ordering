import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import User from "@/models/User";
import Restaurant from "@/models/Restaurant";
import Table from "@/models/Table";
import { createTableSchema } from "@/validations/table.validation";
import { createTableQrToken } from "@/lib/table-qr";

async function getOwner(auth) {
    if (!auth?.userId) return null;

    const user = await User.findById(auth.userId);

    if (!user || !user.isActive || !["owner", "manager"].includes(user.role) || !user.restaurantId) {
        return null;
    }

    return user;
}

// GET: List restaurant tables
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
        const status = searchParams.get("status");

        const filter = { restaurantId: user.restaurantId };

        if (status === "active") filter.isActive = true;
        if (status === "inactive") filter.isActive = false;

        const legacyTables = await Table.find(filter).select("_id qrSecret").lean();
        await Promise.all(legacyTables.filter((table) => !table.qrSecret).map((table) => Table.updateOne({ _id: table._id }, { $set: { qrSecret: randomBytes(24).toString("hex") } })));
        const tables = await Table.find(filter).select("+qrSecret")
            .sort({ tableNumber: 1 })
            .lean();
        const safeTables = tables.map((table) => ({ ...table, qrToken: createTableQrToken(table), qrSecret: undefined }));
        const restaurant = await Restaurant.findById(user.restaurantId).select("name slug").lean();

        return NextResponse.json({
            success: true,
            data: safeTables,
            restaurant,
        });
    } catch (error) {
        console.error("Get tables error:", error);

        return NextResponse.json(
            { success: false, message: "Failed to fetch tables" },
            { status: 500 }
        );
    }
}

// POST: Create table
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

        const validation = createTableSchema.safeParse(await request.json());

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

        const existing = await Table.findOne({
            restaurantId: user.restaurantId,
            tableNumber: data.tableNumber,
        });

        if (existing) {
            return NextResponse.json(
                { success: false, message: "Table number already exists" },
                { status: 409 }
            );
        }

        const restaurant = await Restaurant.findById(user.restaurantId);

        if (!restaurant || !restaurant.isActive) {
            return NextResponse.json(
                { success: false, message: "Restaurant not found or inactive" },
                { status: 404 }
            );
        }

        const table = await Table.create({
            ...data,
            restaurantId: user.restaurantId,
            status: "available",
            isActive: true,
        });

        return NextResponse.json(
            {
                success: true,
                message: "Table created successfully",
                data: table,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Create table error:", error);

        if (error.code === 11000) {
            return NextResponse.json(
                { success: false, message: "Table number already exists" },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { success: false, message: "Failed to create table" },
            { status: 500 }
        );
    }
}
