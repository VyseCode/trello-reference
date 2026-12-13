import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { listTemplates } from "@/lib/services/boardService";

export async function GET() {
  try { await requireUserId(); return ok(await listTemplates()); }
  catch (e) { return errorResponse(e); }
}
