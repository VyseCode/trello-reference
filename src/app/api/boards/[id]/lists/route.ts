import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { createListSchema } from "@/lib/schemas";
import { createList, listLists } from "@/lib/services/listCardService";

type Ctx = { params: Promise<{ id: string }> };
export async function GET(_req: Request, ctx: Ctx) {
  try { const uid = await requireUserId(); const { id } = await ctx.params; return ok(await listLists(uid, id)); }
  catch (e) { return errorResponse(e); }
}
export async function POST(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id } = await ctx.params;
    const body = createListSchema.parse(await req.json());
    return ok(await createList(uid, id, body.title), 201);
  } catch (e) { return errorResponse(e); }
}
