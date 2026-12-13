import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { createBoardSchema } from "@/lib/schemas";
import { createBoard, listBoards } from "@/lib/services/boardService";

export async function GET(req: Request) {
  try {
    const uid = await requireUserId();
    const url = new URL(req.url);
    const ws = url.searchParams.get("workspaceId");
    const starred = url.searchParams.get("starred") === "1";
    return ok(await listBoards(uid, { workspaceId: ws || undefined, starredOnly: starred }));
  } catch (e) { return errorResponse(e); }
}
export async function POST(req: Request) {
  try {
    const uid = await requireUserId();
    const body = createBoardSchema.parse(await req.json());
    return ok(await createBoard(uid, body), 201);
  } catch (e) { return errorResponse(e); }
}
