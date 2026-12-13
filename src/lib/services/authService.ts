import { User } from "../models";
import { connectDB } from "../db";
import { hashPassword, verifyPassword, setAuthCookie } from "../auth";
import { badRequest, conflict, unauthorized } from "../errors";
import { publicUser } from "../serialize";
import { publish } from "../events";

export async function registerUser(input: { name: string; email: string; password: string }) {
  await connectDB();
  const existing = await User.findOne({ email: input.email }).select("_id").lean().exec();
  if (existing) throw conflict("Email already registered");
  const passwordHash = await hashPassword(input.password);
  const user = await User.create({ name: input.name, email: input.email, passwordHash });
  await setAuthCookie(String(user._id));
  publish({ type: "user.registered", entity: "user", entityId: String(user._id), actorId: String(user._id) });
  return publicUser(user.toObject() as never);
}

export async function loginUser(input: { email: string; password: string }) {
  await connectDB();
  const user = await User.findOne({ email: input.email }).select("+passwordHash").lean().exec();
  if (!user) throw unauthorized("Invalid credentials");
  const ok = await verifyPassword(input.password, (user as { passwordHash: string }).passwordHash);
  if (!ok) throw unauthorized("Invalid credentials");
  await setAuthCookie(String(user._id));
  return publicUser(user as never);
}

export async function getMe(userId: string | null) {
  if (!userId) return null;
  await connectDB();
  const user = await User.findById(userId).select("name email bio avatarColor createdAt").lean().exec();
  if (!user) return null;
  return publicUser(user as never);
}

export async function updateProfile(userId: string, patch: { name?: string; bio?: string; avatarColor?: string }) {
  await connectDB();
  const user = await User.findByIdAndUpdate(userId, { $set: patch }, { new: true })
    .select("name email bio avatarColor createdAt")
    .lean()
    .exec();
  if (!user) throw unauthorized();
  return publicUser(user as never);
}

export async function changePassword(userId: string, current: string, next: string) {
  await connectDB();
  const user = await User.findById(userId).select("+passwordHash").lean().exec();
  if (!user) throw unauthorized();
  const ok = await verifyPassword(current, (user as { passwordHash: string }).passwordHash);
  if (!ok) throw unauthorized("Current password incorrect");
  if (current === next) throw badRequest("New password must differ");
  const passwordHash = await hashPassword(next);
  await User.updateOne({ _id: userId }, { $set: { passwordHash } }).exec();
  return { changed: true };
}

export async function searchUsers(q: string, limit = 10) {
  await connectDB();
  const docs = await User.find({ name: { $regex: q, $options: "i" } })
    .select("name email bio avatarColor createdAt")
    .limit(limit)
    .lean()
    .exec();
  return docs.map((d) => publicUser(d as never));
}
