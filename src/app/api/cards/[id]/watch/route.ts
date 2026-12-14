import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { watchCardSchema } from "@/lib/schemas";
import { setCardWatching } from "@/lib/services/listCardService";

type Ctx = { params: Promise<{ id: string }> };
export async function POST(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id } = await ctx.params;
    const body = watchCardSchema.parse(await req.json());
    return ok(await setCardWatching(uid, id, body.watching));
  } catch (e) { return errorResponse(e); }
}
