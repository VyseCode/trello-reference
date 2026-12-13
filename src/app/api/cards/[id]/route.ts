import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { patchCardSchema } from "@/lib/schemas";
import { deleteCard, getCard, patchCard } from "@/lib/services/listCardService";

type Ctx = { params: Promise<{ id: string }> };
export async function GET(_req: Request, ctx: Ctx) {
  try { const uid = await requireUserId(); const { id } = await ctx.params; return ok(await getCard(uid, id)); }
  catch (e) { return errorResponse(e); }
}
export async function PATCH(req: Request, ctx: Ctx) {
  try { const uid = await requireUserId(); const { id } = await ctx.params; const body = patchCardSchema.parse(await req.json()); return ok(await patchCard(uid, id, body as Record<string, unknown>)); }
  catch (e) { return errorResponse(e); }
}
export async function DELETE(_req: Request, ctx: Ctx) {
  try { const uid = await requireUserId(); const { id } = await ctx.params; return ok(await deleteCard(uid, id)); }
  catch (e) { return errorResponse(e); }
}
