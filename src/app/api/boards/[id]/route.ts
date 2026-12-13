import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { patchBoardSchema } from "@/lib/schemas";
import { deleteBoard, patchBoard } from "@/lib/services/boardService";
import { getBoardDetail } from "@/lib/services/listCardService";
import { serializeBoard } from "@/lib/services/serialize";

type Ctx = { params: Promise<{ id: string }> };
export async function GET(_req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id } = await ctx.params;
    const detail = await getBoardDetail(uid, id);
    return ok({ board: serializeBoard(detail.board as never, uid), lists: detail.lists });
  } catch (e) { return errorResponse(e); }
}
export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id } = await ctx.params;
    const body = patchBoardSchema.parse(await req.json());
    return ok(await patchBoard(uid, id, body));
  } catch (e) { return errorResponse(e); }
}
export async function DELETE(_req: Request, ctx: Ctx) {
  try { const uid = await requireUserId(); const { id } = await ctx.params; return ok(await deleteBoard(uid, id)); }
  catch (e) { return errorResponse(e); }
}
