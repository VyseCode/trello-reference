import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { createWorkspaceSchema } from "@/lib/schemas";
import { createWorkspace, listWorkspaces } from "@/lib/services/workspaceService";

export async function GET() {
  try { const uid = await requireUserId(); return ok(await listWorkspaces(uid)); }
  catch (e) { return errorResponse(e); }
}
export async function POST(req: Request) {
  try {
    const uid = await requireUserId();
    const body = createWorkspaceSchema.parse(await req.json());
    return ok(await createWorkspace(uid, body), 201);
  } catch (e) { return errorResponse(e); }
}
