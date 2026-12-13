import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { boardActivity } from "@/lib/services/listCardService";
import { clampLimit, decodeCursor } from "@/lib/pagination";

type Ctx = { params: Promise<{ id: string }> };
export async function GET(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id } = await ctx.params;
    const url = new URL(req.url);
    const limit = clampLimit(url.searchParams.get("limit"), 20, 50);
    const cursor = decodeCursor(url.searchParams.get("cursor"));
    const r = await boardActivity(uid, id, limit, cursor);
    return ok(r.items, 200, { nextCursor: r.nextCursor });
  } catch (e) { return errorResponse(e); }
}
