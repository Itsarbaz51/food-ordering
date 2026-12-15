import { z } from "zod";

const productFields = {
    categoryId: z.string().min(1, "Category is required"),
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(1000).optional().default(""),
    image: z.string().url().optional().or(z.literal("")),
    images: z.array(z.object({ url: z.string().url(), fileId: z.string().min(1) })).min(2).max(5),
    price: z.coerce.number().min(0),
    discountPrice: z.coerce.number().min(0).optional().nullable(),
    foodType: z.enum(["veg", "non_veg", "egg"]).default("veg"),
    isAvailable: z.boolean().default(true),
    preparationTime: z.coerce.number().int().min(0).max(300).default(15),
    isActive: z.boolean().default(true),
    sortOrder: z.coerce.number().int().min(0).default(0),
};

const productObject = (partial = false) =>
    (partial ? z.object(productFields).partial() : z.object(productFields))
        .strict()
        .refine(
    (data) =>
        data.discountPrice == null ||
        data.price == null ||
        data.discountPrice <= data.price,
    {
        message: "Discount price cannot be greater than regular price",
        path: ["discountPrice"],
    }
        );

export const createProductSchema = productObject();

export const updateProductSchema = productObject(true)
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field is required",
    });
