import { z } from "zod";

export const createTableSchema = z.object({
  tableName: z.string().trim().min(1).max(50),
  tableNumber: z.string().trim().min(1).max(20),
  capacity: z.coerce.number().int().min(1).max(100).default(4),
}).strict();

export const updateTableSchema = z.object({
  tableName: z.string().trim().min(1).max(50).optional(),
  tableNumber: z.string().trim().min(1).max(20).optional(),
  capacity: z.coerce.number().int().min(1).max(100).optional(),
  isActive: z.boolean().optional(),
  status: z.enum(["available", "occupied", "reserved"]).optional(),
}).strict().refine((data) => Object.keys(data).length > 0, {
  message: "At least one field is required",
});