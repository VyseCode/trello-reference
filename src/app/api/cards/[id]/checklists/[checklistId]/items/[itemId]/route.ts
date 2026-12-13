import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { patchChecklistItemSchema } from "@/lib/schemas";
import { deleteChecklistItem, patchChecklistItem } from "@/lib/services/listCardService";

type Ctx = { params: Promise<{ id: string; checklistId: string; itemId: string }> };
export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id, checklistId, itemId } = await ctx.params;
    const body = patchChecklistItemSchema.parse(await req.json());
    return ok(await patchChecklistItem(uid, id, checklistId, itemId, body));
  } catch (e) { return errorResponse(e); }
}
export async function DELETE(_req: Request, ctx: Ctx) {
  try { const uid = await requireUserId(); const { id, checklistId, itemId } = await ctx.params; return ok(await deleteChecklistItem(uid, id, checklistId, itemId)); }
  catch (e) { return errorResponse(e); }
}
