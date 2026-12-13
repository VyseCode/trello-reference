import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { patchProfileSchema } from "@/lib/schemas";
import { updateProfile } from "@/lib/services/authService";

export async function PATCH(req: Request) {
  try {
    const userId = await requireUserId();
    const body = patchProfileSchema.parse(await req.json());
    const user = await updateProfile(userId, body);
    return ok(user);
  } catch (e) { return errorResponse(e); }
}
