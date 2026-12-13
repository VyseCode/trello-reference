import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { deleteComment } from "@/lib/services/listCardService";

type Ctx = { params: Promise<{ id: string; commentId: string }> };
export async function DELETE(_req: Request, ctx: Ctx) {
  try { const uid = await requireUserId(); const { id, commentId } = await ctx.params; return ok(await deleteComment(uid, id, commentId)); }
  catch (e) { return errorResponse(e); }
}
