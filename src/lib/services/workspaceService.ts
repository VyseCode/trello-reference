import { Workspace, User } from "../models";
import { connectDB } from "../db";
import { forbidden, notFound, badRequest } from "../errors";
import { serializeWorkspace } from "./serialize";
import { canAdminWorkspace, canViewWorkspace } from "./permissions";
import { publish } from "../events";

export async function listWorkspaces(userId: string) {
  await connectDB();
  const docs = await Workspace.find({
    $or: [{ ownerId: userId }, { "members.userId": userId }],
  })
    .select("name description ownerId members createdAt updatedAt")
    .sort({ createdAt: 1 })
    .lean()
    .exec();
  return docs.map((d) => serializeWorkspace(d as never));
}

export async function getWorkspace(userId: string, id: string) {
  await connectDB();
  const ws = await Workspace.findById(id).lean().exec();
  if (!ws || !canViewWorkspace(ws as never, userId)) throw notFound("Workspace not found");
  return serializeWorkspace(ws as never);
}

export async function createWorkspace(userId: string, input: { name: string; description?: string }) {
  await connectDB();
  const ws = await Workspace.create({
    name: input.name,
    description: input.description ?? "",
    ownerId: userId,
    members: [{ userId, role: "owner" }],
  });
  publish({ type: "workspace.created", entity: "workspace", entityId: String(ws._id), actorId: userId });
  return serializeWorkspace(ws.toObject() as never);
}

export async function patchWorkspace(userId: string, id: string, patch: { name?: string; description?: string }) {
  await connectDB();
  const ws = await Workspace.findById(id).exec();
  if (!ws || !canViewWorkspace(ws.toObject() as never, userId)) throw notFound("Workspace not found");
  if (!canAdminWorkspace(ws.toObject() as never, userId)) throw forbidden();
  Object.assign(ws, patch);
  await ws.save();
  return serializeWorkspace(ws.toObject() as never);
}

export async function addWorkspaceMember(userId: string, id: string, email: string, role: string) {
  await connectDB();
  const ws = await Workspace.findById(id).exec();
  if (!ws || !canViewWorkspace(ws.toObject() as never, userId)) throw notFound("Workspace not found");
  if (!canAdminWorkspace(ws.toObject() as never, userId)) throw forbidden();
  const target = await User.findOne({ email }).select("_id").lean().exec();
  if (!target) throw badRequest("User not found by email");
  const tid = String(target._id);
  const existing = (ws.members ?? []).find((m) => String(m.userId) === tid);
  const r = role === "owner" ? "admin" : role === "viewer" ? "member" : role;
  if (existing) existing.role = r as never;
  else ws.members.push({ userId: tid as never, role: r as never });
  await ws.save();
  publish({ type: "workspace.member_added", entity: "workspace", entityId: id, actorId: userId });
  return serializeWorkspace(ws.toObject() as never);
}

export async function deleteWorkspace(userId: string, id: string) {
  await connectDB();
  const ws = await Workspace.findById(id).exec();
  if (!ws || !canViewWorkspace(ws.toObject() as never, userId)) throw notFound("Workspace not found");
  if (String(ws.ownerId) !== userId) throw forbidden();
  await Workspace.deleteOne({ _id: id }).exec();
  return { deleted: true };
}
