import { z } from "zod";

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  customerPhone: z.string().trim().regex(
    /^[6-9]\d{9}$/,
    "Enter a valid 10-digit Indian mobile number"
  ),
  items: z.array(
    z.object({
      productId: z.string().min(1),
      quantity: z.coerce.number().int().min(1).max(50),
      notes: z.string().trim().max(200).optional().default(""),
    }).strict()
  ).min(1).max(50),
  specialInstructions: z.string().trim().max(500).optional().default(""),
  paymentMethod: z.enum(["cod", "online"]).default("cod"),
}).strict();
