import { z } from "zod";

const expenseFields = {
  title: z.string().trim().min(2).max(120),
  category: z.enum(["ingredients", "rent", "salary", "utilities", "marketing", "maintenance", "other"]).default("other"),
  amount: z.coerce.number().positive(),
  expenseDate: z.coerce.date().optional(),
  paymentMethod: z.enum(["cash", "upi", "card", "bank_transfer"]).default("cash"),
  vendor: z.string().trim().max(120).optional().default(""),
  description: z.string().trim().max(1000).optional().default(""),
  receiptUrl: z.string().url().optional().or(z.literal("")),
  staffId: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
};

export const createExpenseSchema = z.object(expenseFields).strict();
export const updateExpenseSchema = z.object(expenseFields).partial().strict().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required" }
);
