import { errorResponse } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { exportQuerySchema } from "@/lib/schemas";
import { exportBoard } from "@/lib/services/exportService";

type Ctx = { params: Promise<{ id: string }> };
export async function GET(req: Request, ctx: Ctx) {
  try {
    const uid = await requireUserId();
    const { id } = await ctx.params;
    const { format } = exportQuerySchema.parse(Object.fromEntries(new URL(req.url).searchParams));
    const { filename, contentType, body } = await exportBoard(uid, id, format);
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) { return errorResponse(e); }
}
