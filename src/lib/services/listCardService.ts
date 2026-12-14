import { Board, List, Card } from "../models";
import { connectDB } from "../db";
import { forbidden, notFound, badRequest } from "../errors";
import { serializeCard, serializeList } from "./serialize";
import { canEditBoard, canViewBoard } from "./permissions";
import { publish } from "../events";
import { randomUUID } from "crypto";

async function loadBoard(userId: string, boardId: string) {
  const board = await Board.findById(boardId).exec();
  if (!board || board.archived) throw notFound("Board not found");
  if (!canViewBoard(board.toObject() as never, userId)) throw notFound("Board not found");
  return board;
}
function requireEdit(board: { toObject: () => never }, userId: string) {
  if (!canEditBoard(board.toObject(), userId)) throw forbidden("Viewers cannot modify");
}

export async function listLists(userId: string, boardId: string) {
  await connectDB();
  await loadBoard(userId, boardId);
  const lists = await List.find({ boardId, archived: false }).sort({ position: 1, _id: 1 }).lean().exec();
  return lists.map((l) => serializeList(l as never));
}

export async function createList(userId: string, boardId: string, title: string) {
  await connectDB();
  const board = await loadBoard(userId, boardId);
  requireEdit(board as never, userId);
  const last = await List.findOne({ boardId }).sort({ position: -1 }).select("position").lean().exec();
  const position = last ? (last as { position: number }).position + 1000 : 1000;
  const list = await List.create({ boardId, title, position });
  publish({ type: "list.created", entity: "list", entityId: String(list._id), actorId: userId });
  return serializeList(list.toObject() as never);
}

export async function patchList(userId: string, listId: string, patch: { title?: string; position?: number; archived?: boolean }) {
  await connectDB();
  const list = await List.findById(listId).exec();
  if (!list) throw notFound("List not found");
  const board = await loadBoard(userId, String(list.boardId));
  requireEdit(board as never, userId);
  if (patch.title !== undefined) list.title = patch.title;
  if (patch.position !== undefined) list.position = patch.position;
  if (patch.archived !== undefined) list.archived = patch.archived;
  await list.save();
  publish({ type: "list.updated", entity: "list", entityId: listId, actorId: userId });
  return serializeList(list.toObject() as never);
}

export async function deleteList(userId: string, listId: string) {
  await connectDB();
  const list = await List.findById(listId).exec();
  if (!list) throw notFound("List not found");
  const board = await loadBoard(userId, String(list.boardId));
  requireEdit(board as never, userId);
  await Card.deleteMany({ listId }).exec();
  await List.deleteOne({ _id: listId }).exec();
  return { deleted: true };
}

export async function listCards(userId: string, listId: string) {
  await connectDB();
  const list = await List.findById(listId).lean().exec();
  if (!list) throw notFound("List not found");
  await loadBoard(userId, String((list as { boardId: unknown }).boardId));
  const cards = await Card.find({ listId, archived: false }).sort({ position: 1, _id: 1 }).lean().exec();
  return cards.map((c) => serializeCard(c as never));
}

export async function getBoardDetail(userId: string, boardId: string) {
  await connectDB();
  const board = await loadBoard(userId, boardId);
  const lists = await List.find({ boardId, archived: false }).sort({ position: 1, _id: 1 }).lean().exec();
  const listIds = lists.map((l) => String(l._id));
  const cards = listIds.length
    ? await Card.find({ boardId, listId: { $in: listIds }, archived: false }).sort({ position: 1, _id: 1 }).lean().exec()
    : [];
  const byList = new Map<string, ReturnType<typeof serializeCard>[]>();
  for (const c of cards) {
    const s = serializeCard(c as never);
    const arr = byList.get(s.listId) ?? [];
    arr.push(s);
    byList.set(s.listId, arr);
  }
  return {
    board: board.toObject(),
    lists: lists.map((l) => ({ ...serializeList(l as never), cards: byList.get(String(l._id)) ?? [] })),
  };
}

function pushActivity(card: InstanceType<typeof Card>, actorId: string, type: string, message: string) {
  card.activity.push({ id: randomUUID(), actorId: actorId as never, type, message, createdAt: new Date() } as never);
  if (card.activity.length > 100) card.activity = card.activity.slice(-100) as never;
}

export async function createCard(userId: string, listId: string, input: { title: string; description?: string }) {
  await connectDB();
  const list = await List.findById(listId).exec();
  if (!list) throw notFound("List not found");
  const board = await loadBoard(userId, String(list.boardId));
  requireEdit(board as never, userId);
  const last = await Card.findOne({ listId, archived: false }).sort({ position: -1 }).select("position").lean().exec();
  const position = last ? (last as { position: number }).position + 1000 : 1000;
  const card = await Card.create({
    boardId: list.boardId,
    listId,
    title: input.title,
    description: input.description ?? "",
    position,
    activity: [{ id: randomUUID(), actorId: userId, type: "card.created", message: `created this card`, createdAt: new Date() }],
  });
  publish({ type: "card.created", entity: "card", entityId: String(card._id), actorId: userId });
  return serializeCard(card.toObject() as never);
}

export async function loadCardVisible(userId: string, cardId: string) {
  await connectDB();
  const card = await Card.findById(cardId).exec();
  if (!card) throw notFound("Card not found");
  const board = await loadBoard(userId, String(card.boardId));
  return { card, board };
}

export async function getCard(userId: string, cardId: string) {
  const { card } = await loadCardVisible(userId, cardId);
  return serializeCard(card.toObject() as never);
}

export async function patchCard(userId: string, cardId: string, patch: Record<string, unknown>) {
  await connectDB();
  const { card, board } = await loadCardVisible(userId, cardId);
  requireEdit(board as never, userId);
  if (patch.title !== undefined) card.title = patch.title as string;
  if (patch.description !== undefined) card.description = patch.description as string;
  if (patch.labelIds !== undefined) {
    const valid = new Set(((board.labels ?? []) as { id: string }[]).map((l) => l.id));
    const ids = (patch.labelIds as string[]).filter((id) => valid.has(id));
    card.labelIds = ids as never;
    pushActivity(card, userId, "card.labels", "updated labels");
  }
  if (patch.memberIds !== undefined) {
    const memberSet = new Set<string>([String(board.ownerId), ...((board.members ?? []) as { userId: unknown }[]).map((m) => String(m.userId))]);
    const ids = (patch.memberIds as string[]).filter((id) => memberSet.has(id));
    card.memberIds = ids as never;
    pushActivity(card, userId, "card.members", "updated members");
  }
  if (patch.watcherIds !== undefined) {
    const memberSet = new Set<string>([String(board.ownerId), ...((board.members ?? []) as { userId: unknown }[]).map((m) => String(m.userId))]);
    const ids = [...new Set(patch.watcherIds as string[])].filter((id) => memberSet.has(id));
    card.watcherIds = ids as never;
    pushActivity(card, userId, "card.watchers", "updated watchers");
  }
  if (patch.dueDate !== undefined) {
    card.dueDate = patch.dueDate ? new Date(patch.dueDate as string) : null;
    pushActivity(card, userId, "card.due", patch.dueDate ? "set due date" : "removed due date");
  }
  if (patch.dueComplete !== undefined) card.dueComplete = patch.dueComplete as boolean;
  if (patch.cover !== undefined) card.cover = patch.cover as never;
  if (patch.archived !== undefined) {
    card.archived = patch.archived as boolean;
    pushActivity(card, userId, patch.archived ? "card.archived" : "card.restored", patch.archived ? "archived this card" : "restored this card");
  }
  if (patch.position !== undefined) card.position = patch.position as number;
  await card.save();
  publish({ type: "card.updated", entity: "card", entityId: cardId, actorId: userId });
  return serializeCard(card.toObject() as never);
}

/**
 * Watch/unwatch toggle for the current user. Watching is a personal
 * subscription, not content editing: any board member (including viewers)
 * may watch/unwatch, while non-members still get 404 via loadCardVisible.
 * Idempotent — watching twice keeps a single entry and logs one activity row.
 */
export async function setCardWatching(userId: string, cardId: string, watching: boolean) {
  await connectDB();
  const { card } = await loadCardVisible(userId, cardId);
  const current = ((card.watcherIds ?? []) as unknown[]).map(String);
  const isWatching = current.includes(userId);
  if (watching && !isWatching) {
    card.watcherIds = [...current, userId] as never;
    pushActivity(card, userId, "card.watched", "started watching this card");
  } else if (!watching && isWatching) {
    card.watcherIds = current.filter((id) => id !== userId) as never;
    pushActivity(card, userId, "card.unwatched", "stopped watching this card");
  } else {
    return serializeCard(card.toObject() as never);
  }
  await card.save();
  publish({ type: watching ? "card.watched" : "card.unwatched", entity: "card", entityId: cardId, actorId: userId });
  return serializeCard(card.toObject() as never);
}

export async function deleteCard(userId: string, cardId: string) {
  await connectDB();
  const { board } = await loadCardVisible(userId, cardId);
  requireEdit(board as never, userId);
  await Card.deleteOne({ _id: cardId }).exec();
  return { deleted: true };
}

export async function moveCard(
  userId: string,
  cardId: string,
  input: { listId: string; position?: number; beforeCardId?: string | null; afterCardId?: string | null }
) {
  await connectDB();
  const { card, board } = await loadCardVisible(userId, cardId);
  requireEdit(board as never, userId);
  const targetList = await List.findById(input.listId).lean().exec();
  if (!targetList || String((targetList as { boardId: unknown }).boardId) !== String(card.boardId)) {
    throw badRequest("Target list not on this board");
  }
  let position = input.position;
  if (position === undefined) {
    const siblings = await Card.find({ listId: input.listId, archived: false, _id: { $ne: cardId } })
      .sort({ position: 1, _id: 1 })
      .select("position _id")
      .lean()
      .exec();
    const posOf = (id: string) => siblings.findIndex((s) => String(s._id) === id);
    if (input.beforeCardId) {
      const idx = posOf(input.beforeCardId);
      if (idx === 0) position = (siblings[0] as { position: number }).position - 1000;
      else if (idx > 0) position = ((siblings[idx - 1] as { position: number }).position + (siblings[idx] as { position: number }).position) / 2;
    } else if (input.afterCardId) {
      const idx = posOf(input.afterCardId);
      if (idx === siblings.length - 1) position = (siblings[idx] as { position: number }).position + 1000;
      else if (idx >= 0) position = ((siblings[idx] as { position: number }).position + (siblings[idx + 1] as { position: number }).position) / 2;
    }
    if (position === undefined) {
      const last = siblings[siblings.length - 1] as { position: number } | undefined;
      position = last ? last.position + 1000 : 1000;
    }
  }
  const fromList = String(card.listId);
  card.listId = input.listId as never;
  card.position = position;
  if (fromList !== input.listId) pushActivity(card, userId, "card.moved", "moved this card");
  await card.save();
  publish({ type: "card.moved", entity: "card", entityId: cardId, actorId: userId });
  return serializeCard(card.toObject() as never);
}

export async function addComment(userId: string, cardId: string, body: string) {
  await connectDB();
  const { card, board } = await loadCardVisible(userId, cardId);
  requireEdit(board as never, userId);
  const comment = { id: randomUUID(), authorId: userId, body, createdAt: new Date() };
  card.comments.push(comment as never);
  pushActivity(card, userId, "card.comment", "commented");
  await card.save();
  publish({ type: "card.commented", entity: "card", entityId: cardId, actorId: userId });
  return serializeCard(card.toObject() as never);
}

export async function deleteComment(userId: string, cardId: string, commentId: string) {
  await connectDB();
  const { card, board } = await loadCardVisible(userId, cardId);
  const idx = (card.comments ?? []).findIndex((c) => c.id === commentId);
  if (idx === -1) throw notFound("Comment not found");
  const comment = card.comments[idx];
  const isAuthor = String(comment.authorId) === userId;
  const isAdmin = String(board.ownerId) === userId || ((board.members ?? []) as { userId: unknown; role: string }[]).some((m) => String(m.userId) === userId && m.role === "admin");
  if (!isAuthor && !isAdmin) throw forbidden();
  card.comments.splice(idx, 1);
  await card.save();
  return serializeCard(card.toObject() as never);
}

export async function addChecklist(userId: string, cardId: string, title: string) {
  await connectDB();
  const { card, board } = await loadCardVisible(userId, cardId);
  requireEdit(board as never, userId);
  card.checklists.push({ id: randomUUID(), title: title || "Checklist", items: [] } as never);
  pushActivity(card, userId, "card.checklist", "added a checklist");
  await card.save();
  return serializeCard(card.toObject() as never);
}

export async function addChecklistItem(userId: string, cardId: string, checklistId: string, text: string) {
  await connectDB();
  const { card, board } = await loadCardVisible(userId, cardId);
  requireEdit(board as never, userId);
  const cl = (card.checklists ?? []).find((c) => c.id === checklistId);
  if (!cl) throw notFound("Checklist not found");
  const position = cl.items.length ? Math.max(...cl.items.map((i) => i.position ?? 0)) + 1000 : 1000;
  cl.items.push({ id: randomUUID(), text, done: false, position } as never);
  await card.save();
  return serializeCard(card.toObject() as never);
}

export async function patchChecklistItem(userId: string, cardId: string, checklistId: string, itemId: string, patch: { text?: string; done?: boolean }) {
  await connectDB();
  const { card, board } = await loadCardVisible(userId, cardId);
  requireEdit(board as never, userId);
  const cl = (card.checklists ?? []).find((c) => c.id === checklistId);
  if (!cl) throw notFound("Checklist not found");
  const item = cl.items.find((i) => i.id === itemId);
  if (!item) throw notFound("Item not found");
  if (patch.text !== undefined) item.text = patch.text;
  if (patch.done !== undefined) item.done = patch.done;
  await card.save();
  return serializeCard(card.toObject() as never);
}

export async function deleteChecklistItem(userId: string, cardId: string, checklistId: string, itemId: string) {
  await connectDB();
  const { card, board } = await loadCardVisible(userId, cardId);
  requireEdit(board as never, userId);
  const cl = (card.checklists ?? []).find((c) => c.id === checklistId);
  if (!cl) throw notFound("Checklist not found");
  cl.items = cl.items.filter((i) => i.id !== itemId) as never;
  await card.save();
  return serializeCard(card.toObject() as never);
}

export async function addAttachment(userId: string, cardId: string, input: { name: string; url: string }) {
  await connectDB();
  const { card, board } = await loadCardVisible(userId, cardId);
  requireEdit(board as never, userId);
  card.attachments.push({ id: randomUUID(), name: input.name, url: input.url } as never);
  pushActivity(card, userId, "card.attachment", "added an attachment");
  await card.save();
  return serializeCard(card.toObject() as never);
}

export async function deleteAttachment(userId: string, cardId: string, attachmentId: string) {
  await connectDB();
  const { card, board } = await loadCardVisible(userId, cardId);
  requireEdit(board as never, userId);
  card.attachments = card.attachments.filter((a) => a.id !== attachmentId) as never;
  await card.save();
  return serializeCard(card.toObject() as never);
}

export async function boardActivity(userId: string, boardId: string, limit: number, cursor: { createdAt: Date; id: string } | null) {
  await connectDB();
  await loadBoard(userId, boardId);
  const filter: Record<string, unknown> = { boardId, archived: false };
  if (cursor) {
    filter.$or = [{ updatedAt: { $lt: cursor.createdAt } }, { updatedAt: cursor.createdAt, _id: { $lt: cursor.id } }];
  }
  const cards = await Card.find(filter).sort({ updatedAt: -1, _id: -1 }).limit(limit + 1).lean().exec();
  const hasMore = cards.length > limit;
  const page = hasMore ? cards.slice(0, limit) : cards;
  const items = page.map((c) => serializeCard(c as never));
  const last = page[page.length - 1] as { updatedAt?: Date; _id: unknown } | undefined;
  return { items, nextCursor: hasMore && last ? Buffer.from(JSON.stringify({ c: new Date(last.updatedAt as Date).toISOString(), i: String(last._id) })).toString("base64url") : null };
}
