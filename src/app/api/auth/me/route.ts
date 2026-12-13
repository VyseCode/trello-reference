import { getSessionUserId } from "@/lib/auth";
import { getMe } from "@/lib/services/authService";
import { NextResponse } from "next/server";

export async function GET() {
  const id = await getSessionUserId();
  const user = await getMe(id);
  return NextResponse.json({ ok: true, data: user });
}
