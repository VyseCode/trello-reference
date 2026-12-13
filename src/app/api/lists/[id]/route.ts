import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { patchListSchema } from "@/lib/schemas";
import { deleteList, patchList } from "@/lib/services/listCardService";

type Ctx = { params: Promise<{ id: string }> };
export async function PATCH(req: Request, ctx: Ctx) {
  try { const uid = await requireUserId(); const { id } = await ctx.params; const body = patchListSchema.parse(await req.json()); return ok(await patchList(uid, id, body)); }
  catch (e) { return errorResponse(e); }
}
export async function DELETE(_req: Request, ctx: Ctx) {
  try { const uid = await requireUserId(); const { id } = await ctx.params; return ok(await deleteList(uid, id)); }
  catch (e) { return errorResponse(e); }
}
