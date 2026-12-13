import { test } from "node:test";
import assert from "node:assert/strict";
import {
  registerSchema, loginSchema, createBoardSchema, patchBoardSchema, patchCardSchema,
  moveCardSchema, createListSchema, createCardSchema, patchProfileSchema, createCommentSchema,
} from "../src/lib/schemas";
import { clampLimit, clampPage, escapeRegex, encodeCursor, decodeCursor } from "../src/lib/pagination";
import { dueState } from "../src/lib/boardStyles";

test("register schema accepts valid and normalizes email", () => {
  const r = registerSchema.parse({ name: " Ava Chen ", email: " AVA@Example.Test ", password: "Demo1234!" });
  assert.equal(r.email, "ava@example.test");
  assert.equal(r.name, "Ava Chen");
});

test("register schema rejects weak password and unknown fields", () => {
  assert.throws(() => registerSchema.parse({ name: "A", email: "a@b.test", password: "short" }));
  assert.throws(() => registerSchema.parse({ name: "A", email: "a@b.test", password: "Demo1234!", role: "admin" }));
});

test("login schema rejects bad email", () => {
  assert.throws(() => loginSchema.parse({ email: "nope", password: "x" }));
});

test("createBoard schema validates background enum", () => {
  assert.ok(createBoardSchema.parse({ title: "Launch" }));
  assert.throws(() => createBoardSchema.parse({ title: "Launch", background: "neon" }));
  assert.throws(() => createBoardSchema.parse({ title: "Launch", ownerId: "x" }));
});

test("patch schemas lock identity fields and reject empty patch", () => {
  assert.throws(() => patchBoardSchema.parse({}));
  assert.throws(() => patchBoardSchema.parse({ ownerId: "507f1f77bcf86cd799439011" }));
  assert.throws(() => patchCardSchema.parse({ boardId: "507f1f77bcf86cd799439011" }));
  assert.ok(patchCardSchema.parse({ title: "New title" }));
  assert.ok(patchCardSchema.parse({ dueDate: null }));
});

test("move schema requires valid listId", () => {
  assert.ok(moveCardSchema.parse({ listId: "507f1f77bcf86cd799439011" }));
  assert.throws(() => moveCardSchema.parse({ listId: "nope" }));
});

test("list/card/comment/profile schemas enforce bounds", () => {
  assert.ok(createListSchema.parse({ title: "To Do" }));
  assert.throws(() => createListSchema.parse({ title: "  " }));
  assert.ok(createCardSchema.parse({ title: "Card" }));
  assert.throws(() => createCommentSchema.parse({ body: "   " }));
  assert.throws(() => patchProfileSchema.parse({}));
  assert.ok(patchProfileSchema.parse({ bio: "hello" }));
});

test("pagination clamps", () => {
  assert.equal(clampLimit("9999"), 100);
  assert.equal(clampLimit("0"), 1);
  assert.equal(clampLimit(null), 20);
  assert.equal(clampLimit("abc"), 20);
  assert.equal(clampPage("99999"), 10000);
  assert.equal(clampPage(null), 1);
});

test("escapeRegex neutralizes wildcards", () => {
  assert.equal(escapeRegex(".*"), "\\.\\*");
  assert.equal(escapeRegex("a+b?"), "a\\+b\\?");
  const rx = new RegExp(escapeRegex(".*"), "i");
  assert.equal(rx.test("anything"), false);
  assert.equal(rx.test("literal .* here"), true);
});

test("cursor round-trip and tamper rejection", () => {
  const c = encodeCursor(new Date("2026-01-01T00:00:00.000Z"), "507f1f77bcf86cd799439011");
  const d = decodeCursor(c);
  assert.equal(d?.id, "507f1f77bcf86cd799439011");
  assert.equal(decodeCursor("not-a-cursor"), null);
  assert.equal(decodeCursor(null), null);
});

test("dueState covers none/done/overdue/due-soon/upcoming", () => {
  assert.equal(dueState({}), "none");
  assert.equal(dueState({ dueDate: new Date(Date.now() - 1000).toISOString(), dueComplete: true }), "done");
  assert.equal(dueState({ dueDate: new Date(Date.now() - 1000).toISOString() }), "overdue");
  assert.equal(dueState({ dueDate: new Date(Date.now() + 60 * 60 * 1000).toISOString() }), "due-soon");
  assert.equal(dueState({ dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() }), "upcoming");
});
