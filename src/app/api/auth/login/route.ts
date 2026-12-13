import { errorResponse, ok } from "@/lib/errors";
import { loginSchema } from "@/lib/schemas";
import { loginUser } from "@/lib/services/authService";

export async function POST(req: Request) {
  try {
    const body = loginSchema.parse(await req.json());
    const user = await loginUser(body);
    return ok(user);
  } catch (e) { return errorResponse(e); }
}
