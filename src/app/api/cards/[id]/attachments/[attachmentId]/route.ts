import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { deleteAttachment } from "@/lib/services/listCardService";

type Ctx = { params: Promise<{ id: string; attachmentId: string }> };
export async function DELETE(_req: Request, ctx: Ctx) {
  try { const uid = await requireUserId(); const { id, attachmentId } = await ctx.params; return ok(await deleteAttachment(uid, id, attachmentId)); }
  catch (e) { return errorResponse(e); }
}
