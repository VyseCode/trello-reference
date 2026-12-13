import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { patchWorkspaceSchema } from "@/lib/schemas";
import { deleteWorkspace, getWorkspace, patchWorkspace } from "@/lib/services/workspaceService";

type Ctx = { params: Promise<{ id: string }> };
export async function GET(_req: Request, ctx: Ctx) {
  try { const uid = await requireUserId(); const { id } = await ctx.params; return ok(await getWorkspace(uid, id)); }
  catch (e) { return errorResponse(e); }
}
export async function PATCH(req: Request, ctx: Ctx) {
  try { const uid = await requireUserId(); const { id } = await ctx.params; const body = patchWorkspaceSchema.parse(await req.json()); return ok(await patchWorkspace(uid, id, body)); }
  catch (e) { return errorResponse(e); }
}
export async function DELETE(_req: Request, ctx: Ctx) {
  try { const uid = await requireUserId(); const { id } = await ctx.params; return ok(await deleteWorkspace(uid, id)); }
  catch (e) { return errorResponse(e); }
}
