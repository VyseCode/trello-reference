import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { addAttachmentSchema } from "@/lib/schemas";
import { addAttachment } from "@/lib/services/listCardService";

type Ctx = { params: Promise<{ id: string }> };
export async function POST(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id } = await ctx.params;
    const body = addAttachmentSchema.parse(await req.json());
    return ok(await addAttachment(uid, id, body), 201);
  } catch (e) { return errorResponse(e); }
}
