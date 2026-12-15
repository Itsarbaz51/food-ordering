import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    { success: false, message: "Table QR ordering is currently disabled" },
    { status: 410 }
  );
}
