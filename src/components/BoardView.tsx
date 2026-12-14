"use client";
import { useMemo, useRef, useState } from "react";
import { api } from "@/lib/api-client";
import { Avatar, Button, IconButton, Skeleton } from "./ui/primitives";
import { IconArchive, IconCheck, IconChevronDown, IconChevronRight, IconClock, IconComment, IconDots, IconDownload, IconEye, IconPaperclip, IconPlus, IconPrinter, IconStar, IconTag, IconTrash, IconX } from "./icons";
import { BOARD_BG_CSS, LABEL_CSS, dueState } from "@/lib/boardStyles";
import type { Board, CardT, ListT, PublicUser } from "./types";
import { CardModal } from "./CardModal";

const BG_OPTIONS = ["blue", "orange", "green", "red", "purple", "pink", "lime", "sky", "grey", "grad-sunset", "grad-ocean", "grad-forest", "grad-dusk", "grad-peach"];

export function BoardView({
  board, lists, usersById, currentUser, loading, onBack, onBoardChanged, onListsChanged, toast,
}: {
  board: Board | null;
  lists: ListT[];
  usersById: Map<string, PublicUser>;
  currentUser: PublicUser;
  loading: boolean;
  onBack: () => void;
  onBoardChanged: (b: Board) => void;
  onListsChanged: (lists: ListT[]) => void;
  toast: (msg: string, kind?: "ok" | "err") => void;
}) {
  const [openCardId, setOpenCardId] = useState<string | null>(null);
  const [newListTitle, setNewListTitle] = useState("");
  const [addingList, setAddingList] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState<Record<string, string>>({});
  const [addingCardFor, setAddingCardFor] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [listMenuFor, setListMenuFor] = useState<string | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [dragCardId, setDragCardId] = useState<string | null>(null);
  const [dragOverListId, setDragOverListId] = useState<string | null>(null);
  const [dragOverCardId, setDragOverCardId] = useState<string | null>(null);
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState("member");
  const [labelName, setLabelName] = useState("");
  const [labelColor, setLabelColor] = useState("green");
  const [activity, setActivity] = useState<CardT[] | null>(null);
  const [activityLoading, setActivityLoading] = useState(false);
  const dragRef = useRef<string | null>(null);

  const myRole = useMemo(() => {
    if (!board) return null;
    if (board.ownerId === currentUser.id) return "owner";
    return board.members.find((m) => m.userId === currentUser.id)?.role ?? null;
  }, [board, currentUser.id]);
  const canEdit = myRole === "owner" || myRole === "admin" || myRole === "member";
  const canAdmin = myRole === "owner" || myRole === "admin";

  const openCard = useMemo(() => {
    if (!openCardId || !board) return null;
    for (const l of lists) {
      const c = (l.cards ?? []).find((x) => x.id === openCardId);
      if (c) return c;
    }
    return null;
  }, [openCardId, lists, board]);

  function replaceCard(updated: CardT) {
    onListsChanged(lists.map((l) => ({
      ...l,
      cards: (l.cards ?? []).map((c) => (c.id === updated.id ? updated : c)).filter((c) => c.id !== updated.id || c.listId === l.id),
    })).map((l) => {
      // if card moved lists via modal selector, reinsert handled by reload below
      return l;
    }));
    // Simplest correct sync: refetch board detail
    void reload();
  }

  async function downloadExport(format: "json" | "csv") {
    try {
      const res = await fetch(`/api/boards/${board?.id}/export?format=${format}`, { credentials: "include" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? `Export failed (${res.status})`);
      }
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const match = disposition.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? `board-export.${format}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast(`Board exported as ${format.toUpperCase()}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Export failed", "err");
    }
  }

  async function reload() {
    if (!board) return;
    try {
      const detail = await api.get<{ board: Board; lists: ListT[] }>(`/api/boards/${board.id}`);
      onBoardChanged(detail.board);
      onListsChanged(detail.lists);
    } catch { /* keep current */ }
  }

  async function handleDrop(targetListId: string, beforeCardId: string | null) {
    const cardId = dragRef.current ?? dragCardId;
    dragRef.current = null;
    setDragCardId(null);
    setDragOverListId(null);
    setDragOverCardId(null);
    if (!cardId || !board) return;
    // optimistic local move
    let moved: CardT | null = null;
    const without = lists.map((l) => {
      const cards = (l.cards ?? []).filter((c) => {
        if (c.id === cardId) { moved = { ...c, listId: targetListId }; return false; }
        return true;
      });
      return { ...l, cards };
    });
    if (!moved) return;
    const targetIdx = without.findIndex((l) => l.id === targetListId);
    if (targetIdx === -1) return;
    const targetCards = [...(without[targetIdx].cards ?? [])];
    if (beforeCardId) {
      const idx = targetCards.findIndex((c) => c.id === beforeCardId);
      targetCards.splice(idx === -1 ? targetCards.length : idx, 0, moved);
    } else {
      targetCards.push(moved);
    }
    without[targetIdx] = { ...without[targetIdx], cards: targetCards };
    onListsChanged(without);
    try {
      await api.post<CardT>(`/api/cards/${cardId}/move`, {
        listId: targetListId,
        ...(beforeCardId ? { beforeCardId } : {}),
      });
      void reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Move failed", "err");
      void reload();
    }
  }

  if (loading || !board) {
    return (
      <div className="flex gap-3 overflow-x-auto p-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="w-72 shrink-0 rounded-lg bg-white/70 p-3">
            <Skeleton className="mb-3 h-5 w-32" />
            <Skeleton className="mb-2 h-16" />
            <Skeleton className="mb-2 h-16" />
            <Skeleton className="h-16" />
          </div>
        ))}
      </div>
    );
  }

  const boardMembers = [...new Set([board.ownerId, ...board.members.map((m) => m.userId)])]
    .map((id) => usersById.get(id)).filter(Boolean) as PublicUser[];

  return (
    <div className="flex min-h-[calc(100vh-48px)] flex-col" style={{ background: BOARD_BG_CSS[board.background] ?? "#0079BF" }}>
      <div className="print-only mb-2 px-3 pt-3 text-text-primary">
        <h1 className="text-xl font-bold">{board.title}</h1>
        {board.description ? <p className="mt-1 whitespace-pre-wrap text-sm text-text-secondary">{board.description}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2 bg-black/25 px-3 py-2 text-white print:hidden">
        <button onClick={onBack} className="rounded bg-white/15 px-2 py-1 text-[13px] font-medium hover:bg-white/25">← Boards</button>
        {editingTitle && canAdmin ? (
          <form onSubmit={async (e) => { e.preventDefault(); try { const b = await api.patch<Board>(`/api/boards/${board.id}`, { title: titleDraft.trim() }); onBoardChanged(b); toast("Board renamed"); } catch (err) { toast(err instanceof Error ? err.message : "Failed", "err"); } setEditingTitle(false); }} className="flex items-center gap-1">
            <input autoFocus value={titleDraft} onChange={(e) => setTitleDraft(e.target.value)} aria-label="Board title" className="h-8 rounded bg-white px-2 text-sm font-bold text-text-primary outline-none" />
            <Button type="submit" size="sm" variant="primary">Save</Button>
          </form>
        ) : (
          <button onClick={() => { if (canAdmin) { setTitleDraft(board.title); setEditingTitle(true); } }} className="rounded px-2 py-1 text-lg font-bold hover:bg-white/15" aria-label={canAdmin ? "Edit board title" : board.title}>
            {board.title}
          </button>
        )}
        <button onClick={async () => { try { const b = await api.patch<Board>(`/api/boards/${board.id}`, { starred: !board.starred }); onBoardChanged(b); } catch (e) { toast(e instanceof Error ? e.message : "Failed", "err"); } }} aria-label={board.starred ? "Unstar board" : "Star board"} aria-pressed={board.starred} className="rounded p-1.5 hover:bg-white/15">
          <IconStar width={18} height={18} filled={board.starred} />
        </button>
        <span className="hidden text-[13px] text-white/85 md:inline">{myRole === "owner" ? "Owner" : myRole ? `Role: ${myRole}` : ""}{!canEdit ? " · View only" : ""}</span>
        <div className="ml-auto flex items-center gap-2">
          <div className="flex -space-x-1.5" aria-label="Board members">
            {boardMembers.slice(0, 6).map((m) => <Avatar key={m.id} name={m.name} color={m.avatarColor} size={30} title={`${m.name} (${m.email})`} />)}
            {boardMembers.length > 6 ? <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-white/25 text-[11px] font-bold">+{boardMembers.length - 6}</span> : null}
          </div>
          <div className="relative">
            <button onClick={() => setShowMenu((v) => !v)} aria-haspopup="true" aria-expanded={showMenu} className="rounded bg-white/15 px-3 py-1.5 text-[13px] font-semibold hover:bg-white/25">Menu</button>
            {showMenu ? (
              <div className="absolute right-0 top-full z-40 mt-1 w-80 max-h-[70vh] overflow-y-auto rounded-lg bg-white p-3 text-text-primary shadow-2xl">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-bold">Board menu</h3>
                  <IconButton label="Close menu" onClick={() => setShowMenu(false)}><IconX width={16} height={16} /></IconButton>
                </div>
                <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-text-muted">Background</p>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {BG_OPTIONS.map((o) => (
                    <button key={o} disabled={!canAdmin} onClick={async () => { try { const b = await api.patch<Board>(`/api/boards/${board.id}`, { background: o }); onBoardChanged(b); } catch (e) { toast(e instanceof Error ? e.message : "Failed", "err"); } }} aria-label={`Background ${o}`} aria-pressed={board.background === o} className={`h-8 w-10 rounded disabled:opacity-50 ${board.background === o ? "ring-2 ring-accent ring-offset-1" : "hover:brightness-110"}`} style={{ background: BOARD_BG_CSS[o] }} />
                  ))}
                </div>
                {board.description ? <p className="mb-3 whitespace-pre-wrap text-[13px] text-text-secondary">{board.description}</p> : null}
                <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-text-muted">Members</p>
                <ul className="mb-2 flex flex-col gap-1">
                  {boardMembers.map((m) => {
                    const role = m.id === board.ownerId ? "owner" : board.members.find((x) => x.userId === m.id)?.role ?? "member";
                    return (
                      <li key={m.id} className="flex items-center gap-2 text-[13px]">
                        <Avatar name={m.name} color={m.avatarColor} size={26} />
                        <span className="min-w-0 flex-1 truncate">{m.name} <span className="text-text-muted">({role})</span></span>
                        {canAdmin && m.id !== board.ownerId ? (
                          <select value={role} aria-label={`Role for ${m.name}`} onChange={async (e) => { try { const b = await api.patch<Board>(`/api/boards/${board.id}/members/${m.id}`, { role: e.target.value }); onBoardChanged(b); toast("Role updated"); } catch (err) { toast(err instanceof Error ? err.message : "Failed", "err"); } }} className="h-7 rounded border border-border-subtle px-1 text-xs">
                            <option value="admin">admin</option><option value="member">member</option><option value="viewer">viewer</option>
                          </select>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
                {canAdmin ? (
                  <form onSubmit={async (e) => { e.preventDefault(); try { const b = await api.post<Board>(`/api/boards/${board.id}/members`, { email: memberEmail.trim(), role: memberRole }); onBoardChanged(b); setMemberEmail(""); toast("Member added"); } catch (err) { toast(err instanceof Error ? err.message : "Failed", "err"); } }} className="mb-3 flex gap-1.5">
                    <input value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} type="email" required placeholder="member@example.test" aria-label="Member email" className="h-8 min-w-0 flex-1 rounded border border-border-subtle px-2 text-[13px] outline-none focus:border-accent" />
                    <select value={memberRole} onChange={(e) => setMemberRole(e.target.value)} aria-label="Member role" className="h-8 rounded border border-border-subtle px-1 text-[13px]">
                      <option value="admin">admin</option><option value="member">member</option><option value="viewer">viewer</option>
                    </select>
                    <Button type="submit" size="sm" variant="primary">Add</Button>
                  </form>
                ) : null}
                <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-text-muted">Labels</p>
                <div className="mb-2 flex flex-col gap-1">
                  {board.labels.map((l) => (
                    <span key={l.id} className="rounded px-2 py-1 text-[13px] font-medium text-white" style={{ background: LABEL_CSS[l.color] ?? "#0079BF" }}>{l.name || l.color}</span>
                  ))}
                </div>
                {canEdit ? (
                  <form onSubmit={async (e) => { e.preventDefault(); try { const b = await api.post<Board>(`/api/boards/${board.id}/labels`, { name: labelName.trim(), color: labelColor }); onBoardChanged(b); setLabelName(""); toast("Label created"); } catch (err) { toast(err instanceof Error ? err.message : "Failed", "err"); } }} className="mb-3 flex gap-1.5">
                    <input value={labelName} onChange={(e) => setLabelName(e.target.value)} placeholder="Label name" aria-label="Label name" className="h-8 min-w-0 flex-1 rounded border border-border-subtle px-2 text-[13px] outline-none focus:border-accent" />
                    <select value={labelColor} onChange={(e) => setLabelColor(e.target.value)} aria-label="Label color" className="h-8 rounded border border-border-subtle px-1 text-[13px]">
                      {Object.keys(LABEL_CSS).map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <Button type="submit" size="sm">Add label</Button>
                  </form>
                ) : null}
                <button onClick={async () => { setActivityLoading(true); try { const r = await api.get<{ items: CardT[] }>(`/api/boards/${board.id}/activity?limit=20`); setActivity(r.items); } catch (e) { toast(e instanceof Error ? e.message : "Failed", "err"); } finally { setActivityLoading(false); } }} className="mb-2 w-full rounded bg-[#091e420f] px-2.5 py-1.5 text-left text-[13px] font-medium hover:bg-[#091e4214]">Activity log</button>
                {activityLoading ? <p className="text-[13px] text-text-muted">Loading activity…</p> : activity ? (
                  <ul className="mb-3 flex flex-col gap-1.5 text-[13px] text-text-secondary">
                    {activity.length === 0 ? <li>No recent card activity.</li> : activity.map((c) => <li key={c.id}><span className="font-medium text-text-primary">{c.title}</span> — updated {c.updatedAt ? new Date(c.updatedAt).toLocaleString() : ""}</li>)}
                  </ul>
                ) : null}
                <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-text-muted">Export &amp; print</p>
                <div className="mb-3 flex flex-col gap-1.5">
                  <button onClick={() => void downloadExport("json")} className="flex items-center gap-2 rounded bg-[#091e420f] px-2.5 py-1.5 text-left text-[13px] font-medium hover:bg-[#091e4214]"><IconDownload width={16} height={16} /> Export board (JSON)</button>
                  <button onClick={() => void downloadExport("csv")} className="flex items-center gap-2 rounded bg-[#091e420f] px-2.5 py-1.5 text-left text-[13px] font-medium hover:bg-[#091e4214]"><IconDownload width={16} height={16} /> Export cards (CSV)</button>
                  <button onClick={() => { setShowMenu(false); window.print(); }} className="flex items-center gap-2 rounded bg-[#091e420f] px-2.5 py-1.5 text-left text-[13px] font-medium hover:bg-[#091e4214]"><IconPrinter width={16} height={16} /> Print board</button>
                  <p className="text-[11px] text-text-muted">Exports include non-archived lists and cards. Print shows lists and cards only.</p>
                </div>
                {canAdmin ? (
                  <div className="flex flex-col gap-1.5 border-t border-border-subtle pt-3">
                    <button onClick={async () => { if (!window.confirm("Archive this board?")) return; try { await api.patch<Board>(`/api/boards/${board.id}`, { archived: true }); toast("Board archived"); onBack(); } catch (e) { toast(e instanceof Error ? e.message : "Failed", "err"); } }} className="flex items-center gap-2 rounded bg-[#091e420f] px-2.5 py-1.5 text-left text-[13px] font-medium hover:bg-[#091e4214]"><IconArchive width={16} height={16} /> Archive board</button>
                    <button onClick={async () => { if (!window.confirm("Delete this board permanently?")) return; try { await api.del(`/api/boards/${board.id}`); toast("Board deleted"); onBack(); } catch (e) { toast(e instanceof Error ? e.message : "Failed", "err"); } }} className="flex items-center gap-2 rounded bg-[#ffebe6] px-2.5 py-1.5 text-left text-[13px] font-medium text-danger hover:bg-[#ffd5cc]"><IconTrash width={16} height={16} /> Delete board</button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex flex-1 items-start gap-3 overflow-x-auto p-3 print:block print:overflow-visible" role="region" aria-label="Board lists">
        {lists.map((list) => {
          const isCollapsed = collapsed.has(list.id);
          const cards = list.cards ?? [];
          return (
            <section
              key={list.id}
              aria-label={`List ${list.title}`}
              onDragOver={(e) => { if (dragCardId) { e.preventDefault(); setDragOverListId(list.id); } }}
              onDragLeave={() => setDragOverListId((cur) => (cur === list.id ? null : cur))}
              onDrop={(e) => { e.preventDefault(); void handleDrop(list.id, null); }}
              className={`w-72 shrink-0 rounded-lg bg-bg-list shadow-sm print:mb-3 print:w-full print:break-inside-avoid ${dragOverListId === list.id ? "ring-2 ring-accent" : ""} ${isCollapsed ? "w-11" : ""}`}
              style={isCollapsed ? { width: 44 } : undefined}
            >
              {isCollapsed ? (
                <button onClick={() => setCollapsed((s) => { const n = new Set(s); n.delete(list.id); return n; })} className="flex w-full flex-col items-center gap-2 py-3 text-text-secondary hover:text-text-primary" aria-label={`Expand list ${list.title}`} aria-expanded={false}>
                  <IconChevronRight width={18} height={18} />
                  <span className="text-[13px] font-semibold [writing-mode:vertical-rl]">{list.title} · {cards.length}</span>
                </button>
              ) : (
                <>
                  <div className="flex items-center gap-1 px-2 pb-1 pt-2">
                    <ListTitle list={list} canEdit={canEdit} onRenamed={(t) => onListsChanged(lists.map((l) => l.id === list.id ? { ...l, title: t } : l))} toast={toast} />
                    <span className="text-xs text-text-muted">{cards.length}</span>
                    <div className="relative ml-auto">
                      <IconButton label={`List actions for ${list.title}`} onClick={() => setListMenuFor(listMenuFor === list.id ? null : list.id)}><IconDots width={18} height={18} /></IconButton>
                      {listMenuFor === list.id ? (
                        <div className="absolute right-0 top-full z-30 w-52 rounded-lg bg-white p-1.5 shadow-2xl" role="menu">
                          <button role="menuitem" onClick={() => { setCollapsed((s) => new Set(s).add(list.id)); setListMenuFor(null); }} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px] hover:bg-[#091e420f]"><IconChevronRight width={15} height={15} /> Collapse list</button>
                          <button role="menuitem" disabled={!canEdit} onClick={async () => { try { await api.patch(`/api/lists/${list.id}`, { archived: true }); onListsChanged(lists.filter((l) => l.id !== list.id)); toast("List archived"); } catch (e) { toast(e instanceof Error ? e.message : "Failed", "err"); } setListMenuFor(null); }} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px] hover:bg-[#091e420f] disabled:opacity-50"><IconArchive width={15} height={15} /> Archive list</button>
                          <button role="menuitem" disabled={!canEdit} onClick={async () => { if (!window.confirm(`Delete list "${list.title}" and its cards?`)) return; try { await api.del(`/api/lists/${list.id}`); onListsChanged(lists.filter((l) => l.id !== list.id)); toast("List deleted"); } catch (e) { toast(e instanceof Error ? e.message : "Failed", "err"); } setListMenuFor(null); }} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px] text-danger hover:bg-[#ffebe6] disabled:opacity-50"><IconTrash width={15} height={15} /> Delete list</button>
                          <button role="menuitem" onClick={() => { setListMenuFor(null); setAddingCardFor(list.id); }} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px] hover:bg-[#091e420f]"><IconPlus width={15} height={15} /> Add card</button>
                        </div>
                      ) : null}
                    </div>
                    <IconButton label={`Collapse list ${list.title}`} onClick={() => setCollapsed((s) => new Set(s).add(list.id))}><IconChevronDown width={16} height={16} /></IconButton>
                  </div>

                  <div className="flex max-h-[calc(100vh-190px)] flex-col gap-2 overflow-y-auto px-2 pb-2 print:max-h-none print:overflow-visible">
                    {cards.map((card) => (
                      <CardFace
                        key={card.id}
                        card={card}
                        board={board}
                        usersById={usersById}
                        isDragging={dragCardId === card.id}
                        isOver={dragOverCardId === card.id}
                        onOpen={() => setOpenCardId(card.id)}
                        onDragStart={() => { dragRef.current = card.id; setDragCardId(card.id); }}
                        onDragEnd={() => { dragRef.current = null; setDragCardId(null); setDragOverListId(null); setDragOverCardId(null); }}
                        onDragOverCard={() => setDragOverCardId(card.id)}
                        onDropOnCard={() => void handleDrop(list.id, card.id)}
                        onToggleDue={async () => { try { const u = await api.patch<CardT>(`/api/cards/${card.id}`, { dueComplete: !card.dueComplete }); replaceCard(u); } catch (e) { toast(e instanceof Error ? e.message : "Failed", "err"); } }}
                        canEdit={canEdit}
                      />
                    ))}
                    {cards.length === 0 ? <p className="px-1 py-2 text-[13px] text-text-muted">No cards yet.</p> : null}
                  </div>

                  <div className="px-2 pb-2 print:hidden">
                    {addingCardFor === list.id && canEdit ? (
                      <form onSubmit={async (e) => { e.preventDefault(); const t = (newCardTitle[list.id] ?? "").trim(); if (!t) return; try { const c = await api.post<CardT>(`/api/lists/${list.id}/cards`, { title: t }); onListsChanged(lists.map((l) => l.id === list.id ? { ...l, cards: [...(l.cards ?? []), c] } : l)); setNewCardTitle((s) => ({ ...s, [list.id]: "" })); toast("Card added"); } catch (err) { toast(err instanceof Error ? err.message : "Failed", "err"); } }} className="flex flex-col gap-1.5">
                        <textarea autoFocus value={newCardTitle[list.id] ?? ""} onChange={(e) => setNewCardTitle((s) => ({ ...s, [list.id]: e.target.value }))} placeholder="Enter a title for this card…" aria-label={`New card title in ${list.title}`} rows={2} className="w-full resize-none rounded border border-border-subtle bg-white p-2 text-sm shadow-sm outline-none focus:border-accent" />
                        <div className="flex gap-1.5">
                          <Button type="submit" size="sm" variant="primary">Add card</Button>
                          <IconButton label="Cancel adding card" onClick={() => setAddingCardFor(null)}><IconX width={16} height={16} /></IconButton>
                        </div>
                      </form>
                    ) : canEdit ? (
                      <button onClick={() => setAddingCardFor(list.id)} className="flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-left text-[13px] font-medium text-text-secondary hover:bg-[#091e420f] hover:text-text-primary">
                        <IconPlus width={16} height={16} /> Add a card
                      </button>
                    ) : null}
                  </div>
                </>
              )}
            </section>
          );
        })}

        {canEdit ? (
          <div className="w-72 shrink-0 print:hidden">
            {addingList ? (
              <form onSubmit={async (e) => { e.preventDefault(); if (!newListTitle.trim()) return; try { const l = await api.post<ListT>(`/api/boards/${board.id}/lists`, { title: newListTitle.trim() }); onListsChanged([...lists, { ...l, cards: [] }]); setNewListTitle(""); toast("List added"); } catch (err) { toast(err instanceof Error ? err.message : "Failed", "err"); } }} className="rounded-lg bg-bg-list p-2 shadow-sm">
                <input autoFocus value={newListTitle} onChange={(e) => setNewListTitle(e.target.value)} placeholder="Enter list title…" aria-label="New list title" className="h-9 w-full rounded border border-border-subtle bg-white px-2 text-sm outline-none focus:border-accent" />
                <div className="mt-1.5 flex gap-1.5">
                  <Button type="submit" size="sm" variant="primary">Add list</Button>
                  <IconButton label="Cancel adding list" onClick={() => setAddingList(false)}><IconX width={16} height={16} /></IconButton>
                </div>
              </form>
            ) : (
              <button onClick={() => setAddingList(true)} className="flex w-full items-center gap-2 rounded-lg bg-white/25 px-3 py-2.5 text-left text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/35">
                <IconPlus width={18} height={18} /> Add another list
              </button>
            )}
          </div>
        ) : null}
      </div>

      {openCard ? (
        <CardModal
          card={openCard}
          board={board}
          lists={lists}
          usersById={usersById}
          currentUserId={currentUser.id}
          canEdit={canEdit}
          onClose={() => setOpenCardId(null)}
          onChanged={(c) => replaceCard(c)}
          toast={toast}
        />
      ) : null}
    </div>
  );
}

function ListTitle({ list, canEdit, onRenamed, toast }: { list: ListT; canEdit: boolean; onRenamed: (t: string) => void; toast: (m: string, k?: "ok" | "err") => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(list.title);
  if (editing && canEdit) {
    return (
      <form onSubmit={async (e) => { e.preventDefault(); try { await api.patch(`/api/lists/${list.id}`, { title: draft.trim() }); onRenamed(draft.trim()); } catch (err) { toast(err instanceof Error ? err.message : "Failed", "err"); } setEditing(false); }} className="min-w-0 flex-1">
        <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="List title" className="h-7 w-full rounded border border-accent bg-white px-1.5 text-sm font-semibold outline-none" />
      </form>
    );
  }
  return (
    <button disabled={!canEdit} onClick={() => { setDraft(list.title); setEditing(true); }} className="min-w-0 flex-1 truncate rounded px-1.5 py-1 text-left text-sm font-semibold text-text-primary hover:bg-[#091e420f] disabled:cursor-default" aria-label={canEdit ? `Rename list ${list.title}` : list.title}>
      {list.title}
    </button>
  );
}

function CardFace({
  card, board, usersById, isDragging, isOver, onOpen, onDragStart, onDragEnd, onDragOverCard, onDropOnCard, onToggleDue, canEdit,
}: {
  card: CardT;
  board: Board;
  usersById: Map<string, PublicUser>;
  isDragging: boolean;
  isOver: boolean;
  onOpen: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDragOverCard: () => void;
  onDropOnCard: () => void;
  onToggleDue: () => void;
  canEdit: boolean;
}) {
  const labelMap = new Map(board.labels.map((l) => [l.id, l]));
  const labels = card.labelIds.map((id) => labelMap.get(id)).filter(Boolean) as Board["labels"];
  const state = dueState(card);
  const totalCheck = card.checklists.reduce((a, c) => a + c.total, 0);
  const doneCheck = card.checklists.reduce((a, c) => a + c.done, 0);
  const members = card.memberIds.map((id) => usersById.get(id)).filter(Boolean) as PublicUser[];

  return (
    <article
      draggable={canEdit}
      onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", card.id); } catch { /* noop */ } onDragStart(); }}
      onDragEnd={onDragEnd}
      onDragOver={(e) => { if (isDragging) return; e.preventDefault(); e.stopPropagation(); onDragOverCard(); }}
      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); onDropOnCard(); }}
      className={`cursor-pointer rounded-md bg-bg-card shadow-sm ring-1 ring-black/5 transition-shadow hover:shadow ${isDragging ? "opacity-40" : ""} ${isOver ? "ring-2 ring-accent" : ""}`}
    >
      {card.cover ? <div className="h-8 rounded-t-md" style={{ background: LABEL_CSS[card.cover] ?? card.cover }} aria-hidden /> : null}
      <button onClick={onOpen} className="block w-full px-2.5 pb-2 pt-2 text-left" aria-label={`Open card ${card.title}`}>
        {labels.length > 0 ? (
          <span className="mb-1.5 flex flex-wrap gap-1">
            {labels.map((l) => (
              <span key={l.id} title={l.name || l.color} className="inline-flex h-4 items-center gap-1 rounded-sm px-1.5 text-[10px] font-semibold text-white" style={{ background: LABEL_CSS[l.color] ?? "#0079BF" }}>
                <IconTag width={10} height={10} /> {l.name || ""}
              </span>
            ))}
          </span>
        ) : null}
        <span className="block text-sm leading-snug text-text-primary">{card.title}</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-text-secondary">
          {card.dueDate ? (
            <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium ${state === "done" ? "bg-[#61bd4f] text-white" : state === "overdue" ? "bg-[#eb5a46] text-white" : state === "due-soon" ? "bg-[#f2d600] text-[#172b4d]" : "bg-[#091e420f]"}`}>
              <input type="checkbox" checked={card.dueComplete} disabled={!canEdit} onClick={(e) => e.stopPropagation()} onChange={(e) => { e.stopPropagation(); onToggleDue(); }} className="h-3 w-3 accent-[#0079bf]" aria-label={`Mark ${card.title} due date complete`} />
              <IconClock width={12} height={12} />
              {new Date(card.dueDate).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
              {state === "overdue" ? " Overdue" : state === "due-soon" ? " Due soon" : ""}
            </span>
          ) : null}
          {totalCheck > 0 ? (
            <span className={`inline-flex items-center gap-1 rounded px-1 py-0.5 ${doneCheck === totalCheck ? "bg-[#61bd4f] text-white" : "bg-[#091e420f]"}`}>
              <IconCheck width={12} height={12} /> {doneCheck}/{totalCheck}
            </span>
          ) : null}
          {card.comments.length > 0 ? <span className="inline-flex items-center gap-1"><IconComment width={12} height={12} /> {card.comments.length}</span> : null}
          {card.attachments.length > 0 ? <span className="inline-flex items-center gap-1"><IconPaperclip width={12} height={12} /> {card.attachments.length}</span> : null}
          {(card.watcherIds ?? []).length > 0 ? <span className="inline-flex items-center gap-1" title={`${card.watcherIds.length} watcher${card.watcherIds.length === 1 ? "" : "s"}`}><IconEye width={12} height={12} /> {card.watcherIds.length}</span> : null}
        </span>
        {members.length > 0 ? (
          <span className="mt-1.5 flex justify-end gap-0.5">
            {members.map((m) => <Avatar key={m.id} name={m.name} color={m.avatarColor} size={24} title={m.name} />)}
          </span>
        ) : null}
      </button>
    </article>
  );
}
