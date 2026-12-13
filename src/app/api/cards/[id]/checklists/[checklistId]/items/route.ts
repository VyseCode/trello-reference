import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { createChecklistItemSchema } from "@/lib/schemas";
import { addChecklistItem } from "@/lib/services/listCardService";

type Ctx = { params: Promise<{ id: string; checklistId: string }> };
export async function POST(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id, checklistId } = await ctx.params;
    const body = createChecklistItemSchema.parse(await req.json());
    return ok(await addChecklistItem(uid, id, checklistId, body.text), 201);
  } catch (e) { return errorResponse(e); }
}
