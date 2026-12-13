import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { moveCardSchema } from "@/lib/schemas";
import { moveCard } from "@/lib/services/listCardService";

type Ctx = { params: Promise<{ id: string }> };
export async function POST(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id } = await ctx.params;
    const body = moveCardSchema.parse(await req.json());
    return ok(await moveCard(uid, id, body));
  } catch (e) { return errorResponse(e); }
}
