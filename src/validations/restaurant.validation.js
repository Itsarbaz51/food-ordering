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
        latitude: z.number().min(-90).max(90).nullable().optional(),
        longitude: z.number().min(-180).max(180).nullable().optional(),
        radiusMeters: z.number().int().min(0).max(100000),
    }).strict().superRefine((location, context) => {
        if (location.radiusMeters > 0 && (!Number.isFinite(location.latitude) || !Number.isFinite(location.longitude))) {
            context.addIssue({ code: z.ZodIssueCode.custom, message: "Latitude and longitude are required when customer radius is greater than 0" });
        }
    }).optional(),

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
