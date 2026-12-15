import { z } from "zod";

const staffFields = {
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^$|^[6-9]\d{9}$/).optional().default(""),
  email: z.string().trim().email().or(z.literal("")).optional().default(""),
  role: z.enum(["manager", "waiter", "kitchen", "cashier"]).default("waiter"),
  isActive: z.boolean().default(true),
};

export const createStaffSchema = z.object(staffFields).strict();
export const updateStaffSchema = z.object(staffFields).partial().strict().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required" }
);
