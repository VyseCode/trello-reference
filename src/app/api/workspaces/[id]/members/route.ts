import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { addMemberSchema } from "@/lib/schemas";
import { addWorkspaceMember } from "@/lib/services/workspaceService";

type Ctx = { params: Promise<{ id: string }> };
export async function POST(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id } = await ctx.params;
    const body = addMemberSchema.parse(await req.json());
    return ok(await addWorkspaceMember(uid, id, body.email, body.role ?? "member"));
  } catch (e) { return errorResponse(e); }
}
