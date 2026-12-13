import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { searchAll } from "@/lib/services/searchService";

export async function GET(req: Request) {
  try {
    const uid = await requireUserId();
    const q = new URL(req.url).searchParams.get("q") ?? "";
    if (q.trim().length < 2) return ok({ boards: [], cards: [] });
    return ok(await searchAll(uid, q));
  } catch (e) { return errorResponse(e); }
}
