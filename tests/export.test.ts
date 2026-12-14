import { test } from "node:test";
import assert from "node:assert/strict";
import { exportQuerySchema } from "../src/lib/schemas";
import { csvEscape, toCsv, cardToCsvRow, slugifyBoardTitle, CSV_HEADERS } from "../src/lib/services/exportService";
import { serializeCard } from "../src/lib/services/serialize";

const OID = "507f1f77bcf86cd799439011";

test("exportQuerySchema defaults to json and rejects unknown formats/extras", () => {
  assert.deepEqual(exportQuerySchema.parse({}), { format: "json" });
  assert.deepEqual(exportQuerySchema.parse({ format: "csv" }), { format: "csv" });
  assert.throws(() => exportQuerySchema.parse({ format: "xml" }));
  assert.throws(() => exportQuerySchema.parse({ format: "json", extra: "1" }));
});

test("csvEscape quotes only when needed and doubles embedded quotes", () => {
  assert.equal(csvEscape("plain"), "plain");
  assert.equal(csvEscape("has,comma"), '"has,comma"');
  assert.equal(csvEscape('say "hi"'), '"say ""hi"""');
  assert.equal(csvEscape("line\nbreak"), '"line\nbreak"');
  assert.equal(csvEscape(""), "");
});

test("toCsv emits header row, CRLF line endings, and trailing CRLF", () => {
  const out = toCsv([["a", "b"], ["c,d", 'e"f']]);
  assert.equal(out, `${CSV_HEADERS.join(",")}\r\na,b\r\n"c,d","e""f"\r\n`);
  assert.equal(toCsv([]), `${CSV_HEADERS.join(",")}\r\n`);
});

test("cardToCsvRow maps labels/members/checklist progress/counts", () => {
  const card = serializeCard({
    _id: OID, boardId: OID, listId: OID, title: 'Fix, "quoted" title', description: "", position: 1000,
    labelIds: ["lbl-red", "lbl-blue"], memberIds: [OID], dueDate: new Date("2026-01-02T00:00:00.000Z"),
    dueComplete: true, cover: "",
    attachments: [{ id: "a1", name: "n", url: "https://example.test/x" }],
    checklists: [{ id: "c1", title: "Steps", items: [
      { id: "i1", text: "one", done: true, position: 1000 },
      { id: "i2", text: "two", done: false, position: 2000 },
    ] }],
    comments: [{ id: "m1", authorId: OID, body: "hi", createdAt: new Date() }],
    activity: [], archived: false, createdAt: new Date(), updatedAt: new Date(),
  } as never);
  const row = cardToCsvRow(card, "To Do", new Map([["lbl-red", "Urgent"], ["lbl-blue", "Design"]]), new Map([[OID, "Ava Chen"]]));
  assert.deepEqual(row, [
    'Fix, "quoted" title', "To Do", "Urgent; Design", "Ava Chen",
    "2026-01-02T00:00:00.000Z", "true", "1/2", "1", "1", "false",
  ]);
  const csv = toCsv([row]);
  assert.ok(csv.includes('"Fix, ""quoted"" title"'));
});

test("cardToCsvRow leaves checklist progress blank when there are no items", () => {
  const card = serializeCard({
    _id: OID, boardId: OID, listId: OID, title: "Bare", description: "", position: 1000,
    labelIds: [], memberIds: [], dueDate: null, dueComplete: false, cover: "",
    attachments: [], checklists: [], comments: [], activity: [], archived: false,
    createdAt: new Date(), updatedAt: new Date(),
  } as never);
  const row = cardToCsvRow(card, "Backlog", new Map(), new Map());
  assert.equal(row[4], "");
  assert.equal(row[5], "false");
  assert.equal(row[6], "");
  assert.equal(row[9], "false");
});

test("slugifyBoardTitle produces safe download filenames", () => {
  assert.equal(slugifyBoardTitle("Northwind Product Launch"), "northwind-product-launch");
  assert.equal(slugifyBoardTitle("Ava — Life Admin"), "ava-life-admin");
  assert.equal(slugifyBoardTitle("!!!"), "board");
});
