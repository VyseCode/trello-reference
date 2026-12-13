import { clearAuthCookie } from "@/lib/auth";
import { ok } from "@/lib/errors";

export async function POST() {
  await clearAuthCookie();
  return ok({ loggedOut: true });
}
