import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import mongoose from "mongoose";

export async function GET() {
  try {
    await connectDB();
    const state = mongoose.connection.readyState;
    return NextResponse.json({ ok: true, data: { status: "ok", db: state === 1 ? "connected" : "connecting" } });
  } catch {
    return NextResponse.json({ ok: false, error: { code: "UNAVAILABLE", message: "Database unavailable" } }, { status: 503 });
  }
}
