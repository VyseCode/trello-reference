import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { z } from "zod";
import { patchBoardMember, removeBoardMember } from "@/lib/services/boardService";

type Ctx = { params: Promise<{ id: string; userId: string }> };
const schema = z.object({ role: z.enum(["admin", "member", "viewer"]) }).strict();
export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id, userId } = await ctx.params;
    const body = schema.parse(await req.json());
    return ok(await patchBoardMember(uid, id, userId, body.role));
  } catch (e) { return errorResponse(e); }
}
export async function DELETE(_req: Request, ctx: Ctx) {
  try { const uid = await requireUserId(); const { id, userId } = await ctx.params; return ok(await removeBoardMember(uid, id, userId)); }
  catch (e) { return errorResponse(e); }
}
