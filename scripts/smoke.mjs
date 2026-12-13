const BASE = process.env.BASE_URL ?? "http://127.0.0.1:4002";
let cookie = "";
let passed = 0;

function assert(cond, label, extra = "") {
  if (!cond) {
    console.error(`FAIL: ${label} ${extra}`);
    process.exit(1);
  }
  passed++;
  console.log(`ok ${passed} - ${label}`);
}

async function req(method, path, body, useCookie = true) {
  const headers = { "Content-Type": "application/json" };
  if (useCookie && cookie) headers.Cookie = cookie;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) {
    const m = setCookie.match(/boardly_token=[^;]+/);
    if (m) cookie = m[0];
  }
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* noop */ }
  return { status: res.status, json, text, headers: res.headers };
}

const uniq = Date.now().toString(36);
const email = `smoke-${uniq}@example.test`;

async function main() {
  // health
  let r = await req("GET", "/api/health", null, false);
  assert(r.status === 200 && r.json?.ok === true, "health 200", `got ${r.status}`);

  // me unauthenticated -> 200 null (skill: GET /me returns {user:null} 200; our envelope data:null)
  r = await req("GET", "/api/auth/me", null, false);
  assert(r.status === 200 && r.json?.data === null, "me unauthenticated 200 null", `got ${r.status} ${r.text}`);

  // register weak password 400
  r = await req("POST", "/api/auth/register", { name: "Smoke", email, password: "short" }, false);
  assert(r.status === 400, "register weak password 400", `got ${r.status}`);

  // register 201
  r = await req("POST", "/api/auth/register", { name: "Smoke Tester", email, password: "Demo1234!" }, false);
  assert(r.status === 201 && r.json?.data?.email === email, "register 201", `got ${r.status} ${r.text}`);
  assert(!r.text.includes("passwordHash"), "register response leaks no passwordHash");

  // duplicate 409
  r = await req("POST", "/api/auth/register", { name: "Smoke Tester", email, password: "Demo1234!" }, false);
  assert(r.status === 409, "duplicate register 409", `got ${r.status}`);

  // me authenticated
  r = await req("GET", "/api/auth/me");
  assert(r.status === 200 && r.json?.data?.email === email, "me authenticated", `got ${r.status}`);
  void r.json.data.id;

  // wrong password login 401 (fresh, no cookie)
  const savedCookie = cookie;
  cookie = "";
  r = await req("POST", "/api/auth/login", { email, password: "WrongPass1!" }, false);
  assert(r.status === 401, "wrong password 401", `got ${r.status}`);
  cookie = savedCookie;

  // workspace create
  r = await req("POST", "/api/workspaces", { name: `Smoke WS ${uniq}` });
  assert(r.status === 201, "create workspace 201", `got ${r.status} ${r.text}`);
  const wsId = r.json.data.id;

  // board create
  r = await req("POST", "/api/boards", { title: `Smoke Board ${uniq}`, background: "blue", workspaceId: wsId });
  assert(r.status === 201, "create board 201", `got ${r.status} ${r.text}`);
  const board = r.json.data;
  const boardId = board.id;

  // board detail has default lists
  r = await req("GET", `/api/boards/${boardId}`);
  assert(r.status === 200 && r.json.data.lists.length >= 3, "board detail lists", `got ${r.status}`);
  const lists = r.json.data.lists;
  const listA = lists[0].id;
  const listB = lists[1].id;

  // create list
  r = await req("POST", `/api/boards/${boardId}/lists`, { title: "Smoke List" });
  assert(r.status === 201, "create list 201", `got ${r.status} ${r.text}`);
  void r.json.data.id;

  // create card
  r = await req("POST", `/api/lists/${listA}/cards`, { title: "Smoke Card Alpha" });
  assert(r.status === 201, "create card 201", `got ${r.status} ${r.text}`);
  const cardId = r.json.data.id;
  const cardPos = r.json.data.position;

  // second card for ordering
  r = await req("POST", `/api/lists/${listA}/cards`, { title: "Smoke Card Beta" });
  assert(r.status === 201, "create second card", `got ${r.status}`);
  const card2Id = r.json.data.id;

  // move card to list B (persisted)
  r = await req("POST", `/api/cards/${cardId}/move`, { listId: listB });
  assert(r.status === 200 && r.json.data.listId === listB, "move card to another list", `got ${r.status} ${r.text}`);

  // move card2 before card in list B ordering via beforeCardId
  r = await req("POST", `/api/cards/${card2Id}/move`, { listId: listB, beforeCardId: cardId });
  assert(r.status === 200, "move card before another", `got ${r.status} ${r.text}`);
  assert(r.json.data.position < 1000 || r.json.data.position !== cardPos, "move computes new position");

  // verify persistence via board detail
  r = await req("GET", `/api/boards/${boardId}`);
  const listBNow = r.json.data.lists.find((l) => l.id === listB);
  const idsInB = (listBNow.cards ?? []).map((c) => c.id);
  assert(idsInB.includes(cardId) && idsInB.includes(card2Id), "move persisted in board detail", JSON.stringify(idsInB));
  assert(idsInB.indexOf(card2Id) < idsInB.indexOf(cardId), "reorder persisted (card2 before card)");

  // patch card: due date + labels + cover
  r = await req("PATCH", `/api/cards/${cardId}`, { dueDate: new Date(Date.now() + 2 * 864e5).toISOString(), cover: "green" });
  assert(r.status === 200 && r.json.data.cover === "green" && r.json.data.dueDate, "patch due+cover", `got ${r.status} ${r.text}`);

  // locked field patch 400
  r = await req("PATCH", `/api/cards/${cardId}`, { boardId: "507f1f77bcf86cd799439011" });
  assert(r.status === 400, "locked-field PATCH 400", `got ${r.status}`);

  // label: create label then assign
  r = await req("POST", `/api/boards/${boardId}/labels`, { name: "SmokeLabel", color: "red" });
  assert(r.status === 201, "create label 201", `got ${r.status} ${r.text}`);
  const newLabel = r.json.data.labels.find((l) => l.name === "SmokeLabel");
  assert(!!newLabel, "label present on board");
  r = await req("PATCH", `/api/cards/${cardId}`, { labelIds: [newLabel.id] });
  assert(r.status === 200 && r.json.data.labelIds.includes(newLabel.id), "assign label", `got ${r.status}`);

  // checklist flow
  r = await req("POST", `/api/cards/${cardId}/checklists`, { title: "Smoke Checklist" });
  assert(r.status === 201, "create checklist 201", `got ${r.status} ${r.text}`);
  const cl = r.json.data.checklists.find((c) => c.title === "Smoke Checklist");
  assert(!!cl, "checklist present");
  r = await req("POST", `/api/cards/${cardId}/checklists/${cl.id}/items`, { text: "Smoke item one" });
  assert(r.status === 201, "add checklist item 201", `got ${r.status} ${r.text}`);
  const item = r.json.data.checklists.find((c) => c.id === cl.id).items[0];
  r = await req("PATCH", `/api/cards/${cardId}/checklists/${cl.id}/items/${item.id}`, { done: true });
  assert(r.status === 200, "toggle checklist item", `got ${r.status}`);
  const toggled = r.json.data.checklists.find((c) => c.id === cl.id).items.find((i) => i.id === item.id);
  assert(toggled.done === true, "checklist item done persisted");

  // comment
  r = await req("POST", `/api/cards/${cardId}/comments`, { body: "Smoke comment hello" });
  assert(r.status === 201 && r.json.data.comments.some((c) => c.body === "Smoke comment hello"), "add comment", `got ${r.status} ${r.text}`);

  // attachment
  r = await req("POST", `/api/cards/${cardId}/attachments`, { name: "Spec", url: "https://example.test/spec" });
  assert(r.status === 201 && r.json.data.attachments.length >= 1, "add attachment", `got ${r.status}`);

  // search
  r = await req("GET", `/api/search?q=${encodeURIComponent("Smoke Card Alpha")}`);
  assert(r.status === 200 && r.json.data.cards.some((c) => c.id === cardId), "search finds card", `got ${r.status} ${r.text}`);
  r = await req("GET", `/api/search?q=${encodeURIComponent(".*")}`);
  assert(r.status === 200 && r.json.data.cards.length === 0, "search escapeRegex .* finds nothing", `got ${r.status} ${r.text}`);

  // star board
  r = await req("PATCH", `/api/boards/${boardId}`, { starred: true });
  assert(r.status === 200 && r.json.data.starred === true, "star board", `got ${r.status}`);

  // unauthenticated mutation 401
  const c2 = cookie; cookie = "";
  r = await req("POST", "/api/boards", { title: "Nope" }, false);
  assert(r.status === 401, "unauthenticated create board 401", `got ${r.status}`);
  cookie = c2;

  // nonexistent board 404 (hiding)
  r = await req("GET", "/api/boards/507f1f77bcf86cd799439011");
  assert(r.status === 404, "nonexistent board 404", `got ${r.status}`);

  // profile patch
  r = await req("PATCH", "/api/users/me", { bio: "Smoke bio" });
  assert(r.status === 200 && r.json.data.bio === "Smoke bio", "patch profile", `got ${r.status}`);

  // templates
  r = await req("GET", "/api/templates");
  assert(r.status === 200 && Array.isArray(r.json.data) && r.json.data.length >= 1, "templates list", `got ${r.status}`);

  // board from template
  const tplId = r.json.data[0].id;
  r = await req("POST", "/api/boards", { title: `From Template ${uniq}`, templateId: tplId });
  assert(r.status === 201, "create board from template", `got ${r.status} ${r.text}`);
  const tplBoardId = r.json.data.id;
  r = await req("GET", `/api/boards/${tplBoardId}`);
  assert(r.status === 200 && r.json.data.lists.length >= 3, "template board has lists", `got ${r.status}`);

  // logout then reuse -> me null / mutation 401
  r = await req("POST", "/api/auth/logout", {});
  assert(r.status === 200, "logout 200", `got ${r.status}`);
  cookie = "";
  r = await req("GET", "/api/auth/me", null, false);
  assert(r.status === 200 && r.json.data === null, "me after logout null", `got ${r.status}`);
  r = await req("GET", "/api/boards", null, false);
  assert(r.status === 401, "boards after logout 401", `got ${r.status}`);

  console.log(`\nSMOKE PASSED: ${passed} assertions`);
}

main().catch((e) => { console.error(e); process.exit(1); });
