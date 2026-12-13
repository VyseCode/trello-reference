import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { createChecklistSchema } from "@/lib/schemas";
import { addChecklist } from "@/lib/services/listCardService";

type Ctx = { params: Promise<{ id: string }> };
export async function POST(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id } = await ctx.params;
    const body = createChecklistSchema.parse(await req.json().catch(() => ({})));
    return ok(await addChecklist(uid, id, body.title ?? "Checklist"), 201);
  } catch (e) { return errorResponse(e); }
}
