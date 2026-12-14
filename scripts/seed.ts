import { readFileSync, existsSync } from "fs";
import { join } from "path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "../src/lib/db";
import { User, Workspace, Board, List, Card, Template } from "../src/lib/models";

// tsx does not load .env.local automatically — load it for the seed guard + connectDB.
for (const f of [".env.local", ".env"]) {
  const p = join(process.cwd(), f);
  if (!existsSync(p)) continue;
  for (const line of readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
  }
}

const DEMO_PW = "Demo1234!";

function mulberry32(seed: number) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(42);
void rand;
function daysFromNow(days: number) { return new Date(Date.now() + days * 24 * 60 * 60 * 1000); }

const USERS = [
  { key: "ava", name: "Ava Chen", email: "ava@northwind.example.test", color: "#0079BF", bio: "Product lead at Northwind Studio." },
  { key: "ben", name: "Ben Okafor", email: "ben@northwind.example.test", color: "#519839", bio: "Full-stack engineer. Coffee first." },
  { key: "cleo", name: "Cleo Martins", email: "cleo@northwind.example.test", color: "#89609E", bio: "Brand designer." },
  { key: "dev", name: "Dev Patel", email: "dev@northwind.example.test", color: "#D29034", bio: "Frontend engineer." },
  { key: "esme", name: "Esme Laurent", email: "esme@northwind.example.test", color: "#CD5A91", bio: "Marketing manager." },
  { key: "finn", name: "Finn Doyle", email: "finn@northwind.example.test", color: "#00AECC", bio: "QA and release wrangler." },
  { key: "gia", name: "Gia Rossi", email: "gia@northwind.example.test", color: "#B04632", bio: "Illustrator and motion designer." },
  { key: "hugo", name: "Hugo Lindqvist", email: "hugo@northwind.example.test", color: "#4BBF6B", bio: "Data analyst." },
  { key: "iris", name: "Iris Novak", email: "iris@northwind.example.test", color: "#172B4D", bio: "Support lead." },
  { key: "jonas", name: "Jonas Weber", email: "jonas@northwind.example.test", color: "#838C91", bio: "Backend engineer." },
  { key: "kira", name: "Kira Tanaka", email: "kira@northwind.example.test", color: "#0079BF", bio: "UX researcher." },
  { key: "leo", name: "Leo Fischer", email: "leo@northwind.example.test", color: "#519839", bio: "Ops and finance." },
];

async function upsert(model: mongoose.Model<never>, seedKey: string, doc: Record<string, unknown>) {
  // $set (not $setOnInsert) so re-seeding converges existing docs to the definition;
  // still idempotent: same seedKey, no duplicates, identical counts on re-run.
  await (model as unknown as mongoose.Model<Record<string, unknown>>)
    .updateOne({ seedKey }, { $set: { ...doc, seedKey } }, { upsert: true })
    .exec();
  const found = await model.findOne({ seedKey }).lean().exec();
  return found as unknown as { _id: mongoose.Types.ObjectId } & Record<string, unknown>;
}

async function main() {
  const uri = process.env.MONGODB_URI ?? "";
  const dbName = uri.split("/").pop()?.split("?")[0] ?? "";
  if (!dbName.endsWith("_ref") || process.env.NODE_ENV === "production") {
    throw new Error(`Refusing to seed unexpected database: ${dbName}`);
  }
  await connectDB();
  const hash = await bcrypt.hash(DEMO_PW, 12);

  const userIds: Record<string, string> = {};
  for (const u of USERS) {
    const doc = await upsert(User as never, `user-${u.key}`, {
      name: u.name, email: u.email, passwordHash: hash, bio: u.bio, avatarColor: u.color,
    });
    userIds[u.key] = String(doc._id);
  }

  const wsNorth = await upsert(Workspace as never, "ws-northwind", {
    name: "Northwind Studio",
    description: "Product, design and marketing for the Northwind launch.",
    ownerId: userIds.ava,
    members: [
      { userId: userIds.ava, role: "owner" },
      { userId: userIds.ben, role: "admin" },
      { userId: userIds.cleo, role: "member" },
      { userId: userIds.dev, role: "member" },
      { userId: userIds.esme, role: "member" },
      { userId: userIds.finn, role: "member" },
      { userId: userIds.gia, role: "member" },
      { userId: userIds.hugo, role: "member" },
      { userId: userIds.kira, role: "member" },
    ],
  });
  const wsPersonal = await upsert(Workspace as never, "ws-ava-personal", {
    name: "Ava Personal",
    description: "Ava's personal projects and errands.",
    ownerId: userIds.ava,
    members: [{ userId: userIds.ava, role: "owner" }],
  });

  const defaultLabels = [
    { id: "lbl-green", name: "Done", color: "green" },
    { id: "lbl-yellow", name: "Review", color: "yellow" },
    { id: "lbl-red", name: "Urgent", color: "red" },
    { id: "lbl-blue", name: "Design", color: "blue" },
    { id: "lbl-purple", name: "Marketing", color: "purple" },
    { id: "lbl-orange", name: "Blocked", color: "orange" },
  ];

  const boardLaunch = await upsert(Board as never, "board-launch", {
    title: "Northwind Product Launch",
    description: "Everything needed to ship the Northwind app v1: engineering, design, marketing and launch ops.",
    background: "grad-ocean",
    workspaceId: wsNorth._id,
    ownerId: userIds.ava,
    members: [
      { userId: userIds.ava, role: "admin" },
      { userId: userIds.ben, role: "admin" },
      { userId: userIds.cleo, role: "member" },
      { userId: userIds.dev, role: "member" },
      { userId: userIds.esme, role: "member" },
      { userId: userIds.finn, role: "member" },
      { userId: userIds.kira, role: "member" },
    ],
    starredBy: [userIds.ava, userIds.ben],
    labels: defaultLabels,
  });
  const boardDesign = await upsert(Board as never, "board-design", {
    title: "Design System Refresh",
    description: "Tokens, components and brand refresh for Boardly-style product surfaces.",
    background: "purple",
    workspaceId: wsNorth._id,
    ownerId: userIds.ava,
    members: [
      { userId: userIds.ava, role: "admin" },
      { userId: userIds.cleo, role: "viewer" },
      { userId: userIds.gia, role: "member" },
      { userId: userIds.dev, role: "member" },
      { userId: userIds.kira, role: "viewer" },
    ],
    starredBy: [userIds.cleo],
    labels: defaultLabels,
  });
  const boardPersonal = await upsert(Board as never, "board-personal", {
    title: "Ava — Life Admin",
    description: "Personal errands, home projects and reading list.",
    background: "green",
    workspaceId: wsPersonal._id,
    ownerId: userIds.ava,
    members: [{ userId: userIds.ava, role: "admin" }],
    starredBy: [userIds.ava],
    labels: defaultLabels,
  });
  const boardMarketing = await upsert(Board as never, "board-marketing", {
    title: "Launch Marketing",
    description: "Campaigns, content calendar and press for the Northwind launch.",
    background: "grad-sunset",
    workspaceId: wsNorth._id,
    ownerId: userIds.esme,
    members: [
      { userId: userIds.esme, role: "admin" },
      { userId: userIds.ava, role: "member" },
      { userId: userIds.ben, role: "member" },
      { userId: userIds.hugo, role: "member" },
      { userId: userIds.iris, role: "member" },
    ],
    starredBy: [],
    labels: defaultLabels,
  });

  const templates = [
    { key: "tpl-kanban", name: "Kanban Sprint", description: "Classic To Do / Doing / Done flow.", background: "blue", lists: ["Backlog", "To Do", "In Progress", "Review", "Done"] },
    { key: "tpl-launch", name: "Product Launch", description: "Plan, build and announce a launch.", background: "grad-ocean", lists: ["Ideas", "Planning", "In Progress", "Launch Week", "Shipped"] },
    { key: "tpl-personal", name: "Personal Home", description: "Home projects and errands.", background: "green", lists: ["Inbox", "This Week", "Later", "Done"] },
  ];
  for (const t of templates) {
    await upsert(Template as never, t.key, { name: t.name, description: t.description, background: t.background, lists: t.lists });
  }

  type CardSeed = {
    title: string; desc?: string; labels?: string[]; members?: string[]; watchers?: string[]; dueDays?: number; dueDone?: boolean;
    cover?: string; checklist?: { title: string; items: [string, boolean][] };
    comments?: [string, string][]; attachments?: [string, string][];
  };
  type BoardSeed = { board: { _id: mongoose.Types.ObjectId }; key: string; lists: { title: string; cards: CardSeed[] }[] };

  const boardsSeed: BoardSeed[] = [
    {
      board: boardLaunch as never, key: "launch",
      lists: [
        { title: "Backlog", cards: [
          { title: "Investigate offline sync conflicts", desc: "Reproduce the duplicate-card bug when two devices edit offline. Check the sync queue ordering.", labels: ["lbl-red"], members: ["ben", "jonas"], dueDays: -2 },
          { title: "Draft pricing page copy", desc: "Three tiers, annual/monthly toggle. Legal to review claims.", labels: ["lbl-purple"], members: ["esme"], dueDays: 9 },
          { title: "Accessibility audit for board view", desc: "Keyboard drag alternative, focus rings on cards, contrast on list headers.", labels: ["lbl-blue"], members: ["kira", "dev"], dueDays: 14 },
        ]},
        { title: "To Do", cards: [
          { title: "Finalize onboarding email sequence", desc: "Welcome, first board, invite teammate, tips. Send via simulated outbox.", labels: ["lbl-purple"], members: ["esme", "ava"], dueDays: 3, checklist: { title: "Emails", items: [["Welcome email drafted", true], ["First-board tip email", false], ["Invite teammate email", false]] } },
          { title: "Set up error tracking dashboard", desc: "Group by release, alert on spike. Link the dashboard in the runbook.", labels: [], members: ["ben"], dueDays: 6 },
          { title: "Write launch-day runbook", desc: "Who watches what, rollback steps, comms templates.", labels: ["lbl-yellow"], members: ["ava", "finn"], dueDays: 1, checklist: { title: "Runbook sections", items: [["Monitoring checklist", false], ["Rollback steps", false], ["Comms templates", false]] } },
        ]},
        { title: "In Progress", cards: [
          { title: "Ship drag-and-drop between lists", desc: "HTML5 drag events, persisted fractional positions, optimistic UI with server reconciliation.", labels: ["lbl-green"], members: ["ben", "dev"], watchers: ["ava", "kira"], dueDays: 0, cover: "blue", checklist: { title: "Drag & drop", items: [["Drag between lists", true], ["Reorder within list", true], ["Persist order to API", true], ["Keyboard alternative", false]] }, comments: [["ben", "Fractional positions are in — midpoint calc on the server."], ["ava", "Nice. Please add a smoke assertion for move persistence."]] },
          { title: "Design empty states for new users", desc: "No boards, no cards, search miss. Keep voice consistent with the rest of the product.", labels: ["lbl-blue"], members: ["cleo", "gia"], dueDays: 4, attachments: [["Empty-state mockups", "https://example.test/design/empty-states"]] },
          { title: "Migrate billing webhooks to v2", desc: "Verify signatures over raw body, replay window, idempotency keys.", labels: ["lbl-red", "lbl-yellow"], members: ["jonas", "ben"], watchers: ["ava"], dueDays: -1, checklist: { title: "Migration", items: [["Raw-body verification", true], ["Replay protection", true], ["Backfill old events", false]] } },
        ]},
        { title: "Review", cards: [
          { title: "Review search relevance ranking", desc: "Boards before cards, exact title matches first. Test with the seeded corpus.", labels: ["lbl-yellow"], members: ["hugo", "ava"], dueDays: 2 },
          { title: "Approve launch announcement blog post", desc: "Final pass on claims and screenshots. Legal sign-off needed.", labels: ["lbl-purple"], members: ["esme", "ava"], dueDays: -3, dueDone: false },
        ]},
        { title: "Done", cards: [
          { title: "Set up CI gate: lint, typecheck, tests, build", desc: "Full gate must pass before merge. Seed twice to prove idempotence.", labels: ["lbl-green"], members: ["ben"], dueDays: -6, dueDone: true, checklist: { title: "Gate", items: [["Lint", true], ["Typecheck", true], ["Unit tests", true], ["Production build", true], ["Seed x2", true]] } },
          { title: "Brand palette tokens in globals.css", desc: "Semantic tokens only — no raw hex in components.", labels: ["lbl-green", "lbl-blue"], members: ["cleo"], dueDays: -9, dueDone: true, cover: "purple" },
        ]},
      ],
    },
    {
      board: boardDesign as never, key: "design",
      lists: [
        { title: "Inbox", cards: [
          { title: "Collect competitor board screenshots", desc: "Reference only — recreate the visual language, never copy assets.", labels: ["lbl-blue"], members: ["gia"], dueDays: 7 },
          { title: "Audit icon stroke weights", desc: "24px grid, 2px stroke, rounded caps. Replace one-offs.", labels: [], members: ["cleo"], dueDays: 11 },
        ]},
        { title: "In Progress", cards: [
          { title: "Tokenize board background presets", desc: "Solid colors + gradients behind one preset map in lib.", labels: ["lbl-blue"], members: ["cleo", "dev"], dueDays: 2, checklist: { title: "Presets", items: [["Solid colors", true], ["Gradients", true], ["Preview in create modal", false]] } },
          { title: "Card cover treatments", desc: "Half-cover vs full-cover. Test with long titles.", labels: ["lbl-blue"], members: ["gia"], dueDays: 5, cover: "pink" },
        ]},
        { title: "Review", cards: [
          { title: "Review modal density at 768px", desc: "Sidebar actions stack below content on tablet widths.", labels: ["lbl-yellow"], members: ["kira", "cleo"], watchers: ["cleo"], dueDays: 1 },
        ]},
        { title: "Done", cards: [
          { title: "Avatar initials fallback with deterministic hue", desc: "Seeded users carry explicit colors; fallback derives from name.", labels: ["lbl-green"], members: ["dev"], dueDays: -4, dueDone: true },
        ]},
      ],
    },
    {
      board: boardPersonal as never, key: "personal",
      lists: [
        { title: "Inbox", cards: [
          { title: "Book dentist appointment", desc: "Ask about the chipped molar. Morning slots preferred.", labels: [], members: ["ava"], dueDays: 8 },
          { title: "Renew passport", desc: "Check expiry — needs 6 months validity for the spring trip.", labels: ["lbl-red"], members: ["ava"], dueDays: -5 },
        ]},
        { title: "This Week", cards: [
          { title: "Repaint hallway", desc: "Two coats, warm white. Tape edges first.", labels: [], members: ["ava"], dueDays: 3, checklist: { title: "Hallway", items: [["Buy paint + tape", true], ["Sand skirting", false], ["First coat", false], ["Second coat", false]] } },
          { title: "Call plumber about kitchen tap", desc: "Slow drip since Tuesday. Photo attached for the quote.", labels: ["lbl-orange"], members: ["ava"], dueDays: 0, attachments: [["Tap photo", "https://example.test/photos/tap.jpg"]] },
        ]},
        { title: "Later", cards: [
          { title: "Plan spring trip itinerary", desc: "Trains vs flights, three nights minimum in each city.", labels: [], members: ["ava"], dueDays: 30 },
        ]},
        { title: "Done", cards: [
          { title: "Service the bike", desc: "Chain, brakes, gears. Shop on Mill Road.", labels: ["lbl-green"], members: ["ava"], dueDays: -7, dueDone: true },
        ]},
      ],
    },
    {
      board: boardMarketing as never, key: "marketing",
      lists: [
        { title: "Ideas", cards: [
          { title: "Founder story thread for launch week", desc: "Draft in Ava's voice, schedule across launch days.", labels: ["lbl-purple"], members: ["esme"], dueDays: 10 },
        ]},
        { title: "In Progress", cards: [
          { title: "Press kit: screenshots + fact sheet", desc: "Fictional product screenshots only. One-pager PDF link.", labels: ["lbl-purple"], members: ["esme", "iris"], dueDays: 4, attachments: [["Press kit folder", "https://example.test/press/kit"]] },
          { title: "Customer quote outreach", desc: "Ask three beta users for a quotable line.", labels: [], members: ["iris", "esme"], dueDays: 6 },
        ]},
        { title: "Done", cards: [
          { title: "Launch teaser landing page copy", desc: "Headline, three feature bullets, email capture.", labels: ["lbl-green"], members: ["esme"], dueDays: -3, dueDone: true },
        ]},
      ],
    },
  ];

  let cardCount = 0;
  for (const bs of boardsSeed) {
    let li = 0;
    for (const listSeed of bs.lists) {
      li++;
      const listDoc = await upsert(List as never, `list-${bs.key}-${li}`, {
        boardId: bs.board._id, title: listSeed.title, position: li * 1000,
      });
      let ci = 0;
      for (const cs of listSeed.cards) {
        ci++;
        cardCount++;
        const comments = (cs.comments ?? []).map(([who, body], idx) => ({
          id: `seed-cmt-${bs.key}-${li}-${ci}-${idx}`,
          authorId: userIds[who], body, createdAt: daysFromNow(-idx - 1),
        }));
        const checklists = cs.checklist ? [{
          id: `seed-cl-${bs.key}-${li}-${ci}`,
          title: cs.checklist.title,
          items: cs.checklist.items.map(([text, done], idx) => ({ id: `seed-it-${bs.key}-${li}-${ci}-${idx}`, text, done, position: (idx + 1) * 1000 })),
        }] : [];
        const attachments = (cs.attachments ?? []).map(([name, url], idx) => ({ id: `seed-att-${bs.key}-${li}-${ci}-${idx}`, name, url }));
        await upsert(Card as never, `card-${bs.key}-${li}-${ci}`, {
          boardId: bs.board._id,
          listId: listDoc._id,
          title: cs.title,
          description: cs.desc ?? "",
          position: ci * 1000,
          labelIds: cs.labels ?? [],
          memberIds: (cs.members ?? []).map((m) => userIds[m]).filter(Boolean),
          watcherIds: (cs.watchers ?? []).map((m) => userIds[m]).filter(Boolean),
          dueDate: cs.dueDays !== undefined ? daysFromNow(cs.dueDays) : null,
          dueComplete: !!cs.dueDone,
          cover: cs.cover ?? "",
          attachments,
          checklists,
          comments,
          activity: [
            { id: `seed-act-${bs.key}-${li}-${ci}-0`, actorId: userIds.ava, type: "card.created", message: "created this card", createdAt: daysFromNow(-10) },
            ...(comments.length ? [{ id: `seed-act-${bs.key}-${li}-${ci}-1`, actorId: comments[0].authorId, type: "card.comment", message: "commented", createdAt: daysFromNow(-1) }] : []),
          ],
        });
      }
    }
  }

  const counts: Record<string, number> = {};
  for (const [name, model] of [["users", User], ["workspaces", Workspace], ["boards", Board], ["lists", List], ["cards", Card], ["templates", Template]] as const) {
    counts[name] = await (model as never as mongoose.Model<never>).countDocuments({}).exec();
  }
  console.log("Seed complete (idempotent upsert by seedKey):");
  for (const [k, v] of Object.entries(counts)) console.log(`  ${k}: ${v}`);
  console.log(`  cards seeded this run definition: ${cardCount}`);
  console.log(`Demo password for all seeded users: ${DEMO_PW}`);
  console.log("Demo accounts: ava@northwind.example.test (owner), ben@northwind.example.test (member), cleo@northwind.example.test (viewer on Design board)");
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  try { await mongoose.disconnect(); } catch { /* noop */ }
  process.exit(1);
});
