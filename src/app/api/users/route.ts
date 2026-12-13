import { errorResponse, ok } from "@/lib/errors";
import { requireUserId } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { publicUser } from "@/lib/serialize";
import { escapeRegex } from "@/lib/pagination";

export async function GET(req: Request) {
  try {
    await requireUserId();
    await connectDB();
    const url = new URL(req.url);
    const ids = url.searchParams.get("ids");
    const q = url.searchParams.get("q");
    if (ids) {
      const list = ids.split(",").filter((x) => /^[a-f\d]{24}$/i.test(x)).slice(0, 100);
      const docs = await User.find({ _id: { $in: list } }).select("name email bio avatarColor createdAt").lean().exec();
      return ok(docs.map((d) => publicUser(d as never)));
    }
    if (q && q.trim().length >= 2) {
      const rx = new RegExp(escapeRegex(q.trim().slice(0, 100)), "i");
      const docs = await User.find({ $or: [{ name: rx }, { email: rx }] }).select("name email bio avatarColor createdAt").limit(20).lean().exec();
      return ok(docs.map((d) => publicUser(d as never)));
    }
    const docs = await User.find({}).select("name email bio avatarColor createdAt").sort({ name: 1 }).limit(50).lean().exec();
    return ok(docs.map((d) => publicUser(d as never)));
  } catch (e) { return errorResponse(e); }
}
