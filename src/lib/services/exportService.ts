import { connectDB } from "../db";
import { Board, List, Card, User } from "../models";
import { notFound } from "../errors";
import { serializeBoard, serializeCard, serializeList } from "./serialize";
import { canViewBoard } from "./permissions";

export type ExportFormat = "json" | "csv";

export const EXPORT_FORMATS: ExportFormat[] = ["json", "csv"];

export const CSV_HEADERS = [
  "title", "list", "labels", "members", "dueDate", "dueComplete",
  "checklistProgress", "commentCount", "attachmentCount", "archived",
] as const;

/** RFC 4180 field escaping: quote when the value contains , " CR or LF; double embedded quotes. */
export function csvEscape(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsv(rows: string[][]): string {
  return [CSV_HEADERS.join(","), ...rows.map((r) => r.map(csvEscape).join(","))].join("\r\n") + "\r\n";
}

export function slugifyBoardTitle(title: string): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug || "board";
}

type ExportCard = ReturnType<typeof serializeCard>;

/** One CSV row per card, in board order (lists by position, cards by position). */
export function cardToCsvRow(card: ExportCard, listTitle: string, labelNames: Map<string, string>, memberNames: Map<string, string>): string[] {
  const labels = (card.labelIds as string[]).map((id) => labelNames.get(id) ?? id).join("; ");
  const members = (card.memberIds as string[]).map((id) => memberNames.get(id) ?? id).join("; ");
  const checklistTotal = card.checklists.reduce((a, c) => a + c.total, 0);
  const checklistDone = card.checklists.reduce((a, c) => a + c.done, 0);
  const progress = checklistTotal ? `${checklistDone}/${checklistTotal}` : "";
  return [
    String(card.title),
    listTitle,
    labels,
    members,
    card.dueDate ?? "",
    card.dueComplete ? "true" : "false",
    progress,
    String(card.comments.length),
    String(card.attachments.length),
    card.archived ? "true" : "false",
  ];
}

/**
 * Full board export behind the existing visibility checks: any board member
 * (including viewers) may export — it is a read operation. Non-members get
 * 404 (existence hiding), unauthenticated callers never reach here (401 in
 * the route). Archived lists/cards are excluded, matching GET /api/boards/:id.
 */
export async function exportBoard(userId: string, boardId: string, format: ExportFormat) {
  await connectDB();
  const board = await Board.findById(boardId).exec();
  if (!board || board.archived) throw notFound("Board not found");
  if (!canViewBoard(board.toObject() as never, userId)) throw notFound("Board not found");

  const lists = await List.find({ boardId, archived: false }).sort({ position: 1, _id: 1 }).lean().exec();
  const listIds = lists.map((l) => String(l._id));
  const cards = listIds.length
    ? await Card.find({ boardId, listId: { $in: listIds }, archived: false }).sort({ position: 1, _id: 1 }).lean().exec()
    : [];

  const serializedLists = lists.map((l) => serializeList(l as never));
  const serializedCards = cards.map((c) => serializeCard(c as never));
  const boardJson = serializeBoard(board.toObject() as never, userId);
  const filename = `${slugifyBoardTitle(String(boardJson.title))}-export.${format}`;

  if (format === "json") {
    const byList = new Map<string, ExportCard[]>();
    for (const c of serializedCards) {
      const arr = byList.get(c.listId) ?? [];
      arr.push(c);
      byList.set(c.listId, arr);
    }
    const payload = {
      board: boardJson,
      lists: serializedLists.map((l) => ({ ...l, cards: byList.get(l.id) ?? [] })),
      exportedAt: new Date().toISOString(),
    };
    return { filename, contentType: "application/json; charset=utf-8", body: JSON.stringify(payload, null, 2) };
  }

  const labelNames = new Map<string, string>(
    ((board.labels ?? []) as { id: string; name: string; color: string }[]).map((l) => [l.id, l.name || l.color]),
  );
  const memberIds = [...new Set(serializedCards.flatMap((c) => c.memberIds as string[]))];
  const memberNames = new Map<string, string>();
  if (memberIds.length) {
    const users = await User.find({ _id: { $in: memberIds } }).select("name").lean().exec();
    for (const u of users as unknown as { _id: unknown; name: string }[]) memberNames.set(String(u._id), u.name);
  }
  const listTitleById = new Map(serializedLists.map((l) => [String(l.id), String(l.title)]));
  const rows = serializedCards.map((c) => cardToCsvRow(c, listTitleById.get(c.listId) ?? "", labelNames, memberNames));
  return { filename, contentType: "text/csv; charset=utf-8", body: toCsv(rows) };
}
