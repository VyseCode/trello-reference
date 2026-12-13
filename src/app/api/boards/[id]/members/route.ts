import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { addMemberSchema } from "@/lib/schemas";
import { addBoardMember } from "@/lib/services/boardService";

type Ctx = { params: Promise<{ id: string }> };
export async function POST(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id } = await ctx.params;
    const body = addMemberSchema.parse(await req.json());
    return ok(await addBoardMember(uid, id, body.email, body.role ?? "member"));
  } catch (e) { return errorResponse(e); }
}
