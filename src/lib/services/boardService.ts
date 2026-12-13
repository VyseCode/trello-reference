import { Board, List, Card, Workspace, User, Template } from "../models";
import { connectDB } from "../db";
import { forbidden, notFound, badRequest } from "../errors";
import { serializeBoard } from "./serialize";
import { canAdminBoard, canDeleteBoard, canEditBoard, canViewBoard, canViewWorkspace } from "./permissions";
import { publish } from "../events";
import { randomUUID } from "crypto";

export async function loadBoardVisible(userId: string, boardId: string) {
  await connectDB();
  const board = await Board.findById(boardId).exec();
  if (!board || board.archived) throw notFound("Board not found");
  if (!canViewBoard(board.toObject() as never, userId)) throw notFound("Board not found");
  return board;
}

export async function listBoards(userId: string, opts: { workspaceId?: string | null; starredOnly?: boolean } = {}) {
  await connectDB();
  const filter: Record<string, unknown> = {
    archived: false,
    $or: [{ ownerId: userId }, { "members.userId": userId }],
  };
  if (opts.workspaceId) filter.workspaceId = opts.workspaceId;
  if (opts.starredOnly) filter.starredBy = userId;
  const docs = await Board.find(filter)
    .select("title description background workspaceId ownerId members starredBy labels archived createdAt updatedAt")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean()
    .exec();
  return docs.map((d) => serializeBoard(d as never, userId));
}

export async function getBoard(userId: string, boardId: string) {
  const board = await loadBoardVisible(userId, boardId);
  return serializeBoard(board.toObject() as never, userId);
}

export async function createBoard(
  userId: string,
  input: { title: string; description?: string; background?: string; workspaceId?: string | null; templateId?: string }
) {
  await connectDB();
  let background = input.background ?? "blue";
  const title = input.title;
  let templateLists: string[] = [];
  if (input.templateId) {
    const tpl = await Template.findById(input.templateId).lean().exec();
    if (!tpl) throw notFound("Template not found");
    background = (tpl as { background: string }).background;
    templateLists = ((tpl as { lists: string[] }).lists ?? []).slice();
    if (!input.background) background = (tpl as { background: string }).background;
  }
  if (input.workspaceId) {
    const ws = await Workspace.findById(input.workspaceId).lean().exec();
    if (!ws || !canViewWorkspace(ws as never, userId)) throw notFound("Workspace not found");
  }
  const board = await Board.create({
    title,
    description: input.description ?? "",
    background,
    workspaceId: input.workspaceId ?? null,
    ownerId: userId,
    members: [{ userId, role: "admin" }],
    labels: [
      { id: "lbl-green", name: "Done", color: "green" },
      { id: "lbl-yellow", name: "Review", color: "yellow" },
      { id: "lbl-red", name: "Urgent", color: "red" },
      { id: "lbl-blue", name: "Design", color: "blue" },
      { id: "lbl-purple", name: "Marketing", color: "purple" },
    ],
  });
  const listTitles = templateLists.length ? templateLists : ["To Do", "In Progress", "Done"];
  for (let i = 0; i < listTitles.length; i++) {
    await List.create({ boardId: board._id, title: listTitles[i], position: (i + 1) * 1000 });
  }
  publish({ type: "board.created", entity: "board", entityId: String(board._id), actorId: userId });
  return serializeBoard(board.toObject() as never, userId);
}

export async function patchBoard(
  userId: string,
  boardId: string,
  patch: { title?: string; description?: string; background?: string; archived?: boolean; starred?: boolean }
) {
  await connectDB();
  const board = await Board.findById(boardId).exec();
  if (!board) throw notFound("Board not found");
  const plain = board.toObject() as never;
  if (!canViewBoard(plain, userId)) throw notFound("Board not found");
  if (patch.starred !== undefined) {
    const arr = (board.starredBy ?? []).map(String);
    const idx = arr.indexOf(userId);
    if (patch.starred && idx === -1) board.starredBy.push(userId as never);
    if (!patch.starred && idx !== -1) board.starredBy.splice(idx, 1);
    await board.save();
    return serializeBoard(board.toObject() as never, userId);
  }
  if (!canEditBoard(plain, userId)) throw forbidden();
  if (patch.archived !== undefined && !canAdminBoard(plain, userId)) throw forbidden();
  if (patch.title !== undefined) board.title = patch.title;
  if (patch.description !== undefined) board.description = patch.description;
  if (patch.background !== undefined) board.background = patch.background as never;
  if (patch.archived !== undefined) board.archived = patch.archived;
  await board.save();
  publish({ type: "board.updated", entity: "board", entityId: boardId, actorId: userId });
  return serializeBoard(board.toObject() as never, userId);
}

export async function deleteBoard(userId: string, boardId: string) {
  await connectDB();
  const board = await Board.findById(boardId).exec();
  if (!board) throw notFound("Board not found");
  const plain = board.toObject() as never;
  if (!canViewBoard(plain, userId)) throw notFound("Board not found");
  if (!canDeleteBoard(plain, userId)) throw forbidden();
  await Card.deleteMany({ boardId }).exec();
  await List.deleteMany({ boardId }).exec();
  await Board.deleteOne({ _id: boardId }).exec();
  publish({ type: "board.deleted", entity: "board", entityId: boardId, actorId: userId });
  return { deleted: true };
}

export async function addBoardMember(userId: string, boardId: string, email: string, role: string) {
  await connectDB();
  const board = await Board.findById(boardId).exec();
  if (!board) throw notFound("Board not found");
  const plain = board.toObject() as never;
  if (!canViewBoard(plain, userId)) throw notFound("Board not found");
  if (!canAdminBoard(plain, userId)) throw forbidden();
  const target = await User.findOne({ email }).select("_id").lean().exec();
  if (!target) throw badRequest("User not found by email");
  const tid = String(target._id);
  const r = role === "owner" ? "admin" : role;
  const existing = (board.members ?? []).find((m) => String(m.userId) === tid);
  if (existing) existing.role = r as never;
  else board.members.push({ userId: tid as never, role: r as never });
  await board.save();
  return serializeBoard(board.toObject() as never, userId);
}

export async function patchBoardMember(userId: string, boardId: string, memberUserId: string, role: string) {
  await connectDB();
  const board = await Board.findById(boardId).exec();
  if (!board) throw notFound("Board not found");
  const plain = board.toObject() as never;
  if (!canViewBoard(plain, userId)) throw notFound("Board not found");
  if (!canAdminBoard(plain, userId)) throw forbidden();
  const m = (board.members ?? []).find((x) => String(x.userId) === memberUserId);
  if (!m) throw notFound("Member not found");
  m.role = (role === "owner" ? "admin" : role) as never;
  await board.save();
  return serializeBoard(board.toObject() as never, userId);
}

export async function removeBoardMember(userId: string, boardId: string, memberUserId: string) {
  await connectDB();
  const board = await Board.findById(boardId).exec();
  if (!board) throw notFound("Board not found");
  const plain = board.toObject() as never;
  if (!canViewBoard(plain, userId)) throw notFound("Board not found");
  if (!canAdminBoard(plain, userId)) throw forbidden();
  if (String(board.ownerId) === memberUserId) throw badRequest("Cannot remove owner");
  board.members = (board.members ?? []).filter((m) => String(m.userId) !== memberUserId) as never;
  await board.save();
  return serializeBoard(board.toObject() as never, userId);
}

export async function createLabel(userId: string, boardId: string, input: { name?: string; color: string }) {
  await connectDB();
  const board = await Board.findById(boardId).exec();
  if (!board) throw notFound("Board not found");
  const plain = board.toObject() as never;
  if (!canViewBoard(plain, userId)) throw notFound("Board not found");
  if (!canEditBoard(plain, userId)) throw forbidden();
  const label = { id: `lbl-${randomUUID().slice(0, 8)}`, name: input.name ?? "", color: input.color };
  board.labels.push(label as never);
  await board.save();
  return serializeBoard(board.toObject() as never, userId);
}

export async function listTemplates() {
  await connectDB();
  const docs = await Template.find({}).select("name description background lists createdAt").sort({ createdAt: 1 }).limit(50).lean().exec();
  return docs.map((d) => ({
    id: String(d._id), name: d.name, description: d.description ?? "", background: d.background, lists: d.lists ?? [],
  }));
}
