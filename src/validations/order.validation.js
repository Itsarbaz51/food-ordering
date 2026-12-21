import { z } from "zod";

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  customerPhone: z.string().trim().regex(
    /^[6-9]\d{9}$/,
    "Enter a valid 10-digit Indian mobile number"
  ),
  orderType: z.enum(["dine_in", "takeaway", "delivery"]).default("dine_in"),
  tableNumber: z.string().trim().min(1).max(20).optional(),
  qrToken: z.string().length(64).optional(),
  deliveryAddress: z.string().trim().max(300).optional().default(""),
  items: z.array(
    z.object({
      productId: z.string().min(1),
      quantity: z.coerce.number().int().min(1).max(50),
      notes: z.string().trim().max(200).optional().default(""),
    }).strict()
  ).min(1).max(50),
  specialInstructions: z.string().trim().max(500).optional().default(""),
  paymentMethod: z.enum(["cod", "online"]).default("cod"),
  customerLocation: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }).strict().optional(),
}).strict().superRefine((data, context) => {
  if (data.orderType === "dine_in" && !data.tableNumber) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["tableNumber"], message: "Table QR is required for dine-in orders" });
  }
  if (data.orderType === "dine_in" && !data.qrToken) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["qrToken"], message: "A valid table QR code is required" });
  }
  if (data.orderType === "delivery" && !data.deliveryAddress) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["deliveryAddress"], message: "Delivery address is required" });
  }
});
