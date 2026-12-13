import { Board, Card } from "../models";
import { connectDB } from "../db";
import { escapeRegex } from "../pagination";
import { serializeBoard, serializeCard } from "./serialize";

export async function searchAll(userId: string, qRaw: string) {
  await connectDB();
  const q = qRaw.trim().slice(0, 100);
  if (q.length < 2) return { boards: [], cards: [] };
  const rx = new RegExp(escapeRegex(q), "i");
  const [boards, cards] = await Promise.all([
    Board.find({
      archived: false,
      title: rx,
      $or: [{ ownerId: userId }, { "members.userId": userId }],
    }).select("title description background workspaceId ownerId members starredBy labels archived createdAt updatedAt").limit(20).lean().exec(),
    Card.find({
      archived: false,
      title: rx,
    }).select("boardId listId title description position labelIds memberIds dueDate dueComplete cover attachments checklists comments activity archived createdAt updatedAt").limit(30).lean().exec(),
  ]);
  // Filter cards to boards user can see (batched)
  const boardIds = [...new Set(cards.map((c) => String(c.boardId)))];
  const visible = boardIds.length
    ? await Board.find({ _id: { $in: boardIds }, archived: false, $or: [{ ownerId: userId }, { "members.userId": userId }] }).select("_id").lean().exec()
    : [];
  const visibleSet = new Set(visible.map((b) => String(b._id)));
  const filteredCards = cards.filter((c) => visibleSet.has(String(c.boardId)));
  return {
    boards: boards.map((b) => serializeBoard(b as never, userId)),
    cards: filteredCards.map((c) => serializeCard(c as never)),
  };
}
