import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { createCommentSchema } from "@/lib/schemas";
import { addComment } from "@/lib/services/listCardService";

type Ctx = { params: Promise<{ id: string }> };
export async function POST(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id } = await ctx.params;
    const body = createCommentSchema.parse(await req.json());
    return ok(await addComment(uid, id, body.body), 201);
  } catch (e) { return errorResponse(e); }
}
