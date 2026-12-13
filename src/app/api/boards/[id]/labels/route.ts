import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { createLabelSchema } from "@/lib/schemas";
import { createLabel } from "@/lib/services/boardService";

type Ctx = { params: Promise<{ id: string }> };
export async function POST(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id } = await ctx.params;
    const body = createLabelSchema.parse(await req.json());
    return ok(await createLabel(uid, id, body), 201);
  } catch (e) { return errorResponse(e); }
}
