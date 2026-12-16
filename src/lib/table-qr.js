import { createHmac, timingSafeEqual } from "node:crypto";

function digest(value) {
  return createHmac("sha256", process.env.JWT_SECRET || "change-me").update(value).digest("hex");
}

export function createTableQrToken(table) {
  return digest(`${table.restaurantId}:${table.tableNumber}:${table.qrSecret}`);
}

export function verifyTableQrToken(table, token) {
  if (!table?.qrSecret || typeof token !== "string" || token.length !== 64) return false;
  const expected = createTableQrToken(table);
  return timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}
