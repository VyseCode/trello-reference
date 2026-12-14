import { User } from "../models";
import { publicUser } from "../serialize";

type AnyDoc = Record<string, unknown> & { _id?: unknown };

export async function hydrateUsers(ids: string[]) {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return new Map<string, ReturnType<typeof publicUser>>();
  const docs = await User.find({ _id: { $in: uniq } })
    .select("name email bio avatarColor createdAt")
    .lean()
    .exec();
  const map = new Map<string, ReturnType<typeof publicUser>>();
  for (const d of docs as unknown as AnyDoc[]) {
    map.set(String(d._id), publicUser(d as never));
  }
  return map;
}

export function iso(v: unknown): string | null {
  if (!v) return null;
  return new Date(v as string).toISOString();
}

export function serializeBoard(b: AnyDoc, userId?: string) {
  const starredBy = (b.starredBy as unknown[] | undefined) ?? [];
  return {
    id: String(b._id),
    title: b.title,
    description: b.description ?? "",
    background: b.background ?? "blue",
    workspaceId: b.workspaceId ? String(b.workspaceId) : null,
    ownerId: String(b.ownerId),
    members: ((b.members as AnyDoc[]) ?? []).map((m) => ({ userId: String(m.userId), role: m.role })),
    starred: userId ? starredBy.some((x) => String(x) === userId) : false,
    labels: (b.labels as AnyDoc[]) ?? [],
    archived: !!b.archived,
    createdAt: iso(b.createdAt),
    updatedAt: iso(b.updatedAt),
  };
}

export function serializeWorkspace(w: AnyDoc) {
  return {
    id: String(w._id),
    name: w.name,
    description: w.description ?? "",
    ownerId: String(w.ownerId),
    members: ((w.members as AnyDoc[]) ?? []).map((m) => ({ userId: String(m.userId), role: m.role })),
    createdAt: iso(w.createdAt),
    updatedAt: iso(w.updatedAt),
  };
}

export function serializeList(l: AnyDoc) {
  return {
    id: String(l._id),
    boardId: String(l.boardId),
    title: l.title,
    position: l.position,
    archived: !!l.archived,
    createdAt: iso(l.createdAt),
    updatedAt: iso(l.updatedAt),
  };
}

export function serializeCard(c: AnyDoc) {
  const checklists = ((c.checklists as AnyDoc[]) ?? []).map((cl) => {
    const items = ((cl.items as AnyDoc[]) ?? []).map((it) => ({
      id: it.id, text: it.text, done: !!it.done, position: it.position ?? 0,
    }));
    const done = items.filter((i) => i.done).length;
    return { id: cl.id, title: cl.title, items, total: items.length, done, progress: items.length ? Math.round((done / items.length) * 100) : 0 };
  });
  return {
    id: String(c._id),
    boardId: String(c.boardId),
    listId: String(c.listId),
    title: c.title,
    description: c.description ?? "",
    position: c.position,
    labelIds: (c.labelIds as string[]) ?? [],
    memberIds: ((c.memberIds as unknown[]) ?? []).map(String),
    watcherIds: ((c.watcherIds as unknown[]) ?? []).map(String),
    dueDate: iso(c.dueDate),
    dueComplete: !!c.dueComplete,
    cover: c.cover ?? "",
    attachments: (c.attachments as AnyDoc[]) ?? [],
    checklists,
    comments: ((c.comments as AnyDoc[]) ?? []).map((cm) => ({
      id: cm.id, authorId: String(cm.authorId), body: cm.body, createdAt: iso(cm.createdAt),
    })),
    activity: ((c.activity as AnyDoc[]) ?? []).map((a) => ({
      id: a.id, actorId: String(a.actorId), type: a.type, message: a.message, createdAt: iso(a.createdAt),
    })),
    archived: !!c.archived,
    createdAt: iso(c.createdAt),
    updatedAt: iso(c.updatedAt),
  };
}
