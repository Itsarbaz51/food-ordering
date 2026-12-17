import AuditLog from "@/models/AuditLog";

export async function writeAudit({ user, action, resource = "", resourceId = "", metadata = {}, request }) {
  try {
    await AuditLog.create({
      restaurantId: user?.restaurantId || null,
      actorId: user?.userId || user?._id || null,
      actorName: user?.name || "",
      action,
      resource,
      resourceId: resourceId?.toString() || "",
      metadata,
      ip: request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "",
    });
  } catch (error) {
    console.error("Audit log error:", error);
  }
}
