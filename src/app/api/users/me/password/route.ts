import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { changePasswordSchema } from "@/lib/schemas";
import { changePassword } from "@/lib/services/authService";

export async function POST(req: Request) {
  try {
    const userId = await requireUserId();
    const body = changePasswordSchema.parse(await req.json());
    const r = await changePassword(userId, body.currentPassword, body.newPassword);
    return ok(r);
  } catch (e) { return errorResponse(e); }
}
