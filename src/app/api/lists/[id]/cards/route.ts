import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { createCardSchema } from "@/lib/schemas";
import { createCard, listCards } from "@/lib/services/listCardService";

type Ctx = { params: Promise<{ id: string }> };
export async function GET(_req: Request, ctx: Ctx) {
  try { const uid = await requireUserId(); const { id } = await ctx.params; return ok(await listCards(uid, id)); }
  catch (e) { return errorResponse(e); }
}
export async function POST(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id } = await ctx.params;
    const body = createCardSchema.parse(await req.json());
    return ok(await createCard(uid, id, body), 201);
  } catch (e) { return errorResponse(e); }
}
