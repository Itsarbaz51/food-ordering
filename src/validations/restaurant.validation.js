import { z } from "zod";

export const restaurantUpdateSchema = z.object({
    name: z.string().trim().min(2).max(100).optional(),

    description: z.string().max(500).optional(),

    logo: z.string().url().or(z.literal("")).optional(),

    coverImage: z.string().url().or(z.literal("")).optional(),

    contact: z.object({
        phone: z.string().trim().optional(),
        email: z.string().email().or(z.literal("")).optional(),
    }).partial().optional(),

    address: z.object({
        street: z.string().trim().optional(),
        city: z.string().trim().optional(),
        state: z.string().trim().optional(),
        pincode: z.string().trim().optional(),
    }).partial().optional(),

    location: z.object({
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        radiusMeters: z.number().int().min(1).max(100000),
    }).strict().optional(),

    currency: z.enum(["INR"]).optional(),

    taxPercentage: z.number().min(0).max(100).optional(),

    paymentDetails: z.object({
        upiId: z.string().trim().regex(/^[\w.-]+@[\w.-]+$/).or(z.literal("")).optional(),
        payeeName: z.string().trim().max(100).optional(),
        upiEnabled: z.boolean().optional(),
    }).partial().optional(),

    isActive: z.boolean().optional(),
}).strict().refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field is required" }
);
