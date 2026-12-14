import { test } from "node:test";
import assert from "node:assert/strict";
import { patchCardSchema, watchCardSchema } from "../src/lib/schemas";
import { serializeCard } from "../src/lib/services/serialize";

const OID = "507f1f77bcf86cd799439011";
const OID2 = "507f1f77bcf86cd799439012";

test("patchCardSchema accepts watcherIds (max 20, ObjectId shape)", () => {
  assert.deepEqual(patchCardSchema.parse({ watcherIds: [OID] }).watcherIds, [OID]);
  assert.deepEqual(patchCardSchema.parse({ watcherIds: [] }).watcherIds, []);
  assert.throws(() => patchCardSchema.parse({ watcherIds: ["nope"] }));
  assert.throws(() => patchCardSchema.parse({ watcherIds: Array(21).fill(OID) }));
});

test("watchCardSchema requires a boolean watching flag and rejects extras", () => {
  assert.deepEqual(watchCardSchema.parse({ watching: true }), { watching: true });
  assert.deepEqual(watchCardSchema.parse({ watching: false }), { watching: false });
  assert.throws(() => watchCardSchema.parse({}));
  assert.throws(() => watchCardSchema.parse({ watching: "yes" }));
  assert.throws(() => watchCardSchema.parse({ watching: true, userId: OID }));
});

test("serializeCard exposes watcherIds and defaults legacy cards to []", () => {
  const base = {
    _id: OID, boardId: OID, listId: OID2, title: "T", position: 1000,
    labelIds: [], memberIds: [OID], dueDate: null, dueComplete: false, cover: "",
    attachments: [], checklists: [], comments: [], activity: [], archived: false,
    createdAt: new Date(), updatedAt: new Date(),
  };
  assert.deepEqual(serializeCard(base as never).watcherIds, []);
  assert.deepEqual(serializeCard({ ...base, watcherIds: [OID, OID2] } as never).watcherIds, [OID, OID2]);
});
