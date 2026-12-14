"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api-client";
import { Avatar, Button, IconButton } from "./ui/primitives";
import { IconArchive, IconCheck, IconClock, IconComment, IconEye, IconMove, IconPaperclip, IconTag, IconTrash, IconUser, IconX } from "./icons";
import { LABEL_CSS, dueState } from "@/lib/boardStyles";
import type { Board, CardT, ListT, PublicUser } from "./types";

const COVERS = ["", "green", "yellow", "orange", "red", "purple", "blue", "sky", "lime", "pink", "black"];

export function CardModal({
  card, board, lists, usersById, currentUserId, canEdit, onClose, onChanged, toast,
}: {
  card: CardT;
  board: Board;
  lists: ListT[];
  usersById: Map<string, PublicUser>;
  currentUserId: string;
  canEdit: boolean;
  onClose: () => void;
  onChanged: (c: CardT) => void;
  toast: (msg: string, kind?: "ok" | "err") => void;
}) {
  const [title, setTitle] = useState(card.title);
  const [desc, setDesc] = useState(card.description);
  const [editingDesc, setEditingDesc] = useState(false);
  const [comment, setComment] = useState("");
  const [newItem, setNewItem] = useState<Record<string, string>>({});
  const [newChecklistTitle, setNewChecklistTitle] = useState("");
  const [showChecklistForm, setShowChecklistForm] = useState(false);
  const [attachName, setAttachName] = useState("");
  const [attachUrl, setAttachUrl] = useState("");
  const [showAttach, setShowAttach] = useState(false);
  const [dueInput, setDueInput] = useState(card.dueDate ? card.dueDate.slice(0, 16) : "");
  const [busy, setBusy] = useState(false);

  // Sync local drafts when a different card opens (keyed by card.id via parent remount pattern:
  // use a deferred sync to satisfy lint while keeping drafts fresh after server updates).
  useEffect(() => {
    const t = setTimeout(() => {
      setTitle(card.title);
      setDesc(card.description);
      setDueInput(card.dueDate ? card.dueDate.slice(0, 16) : "");
    }, 0);
    return () => clearTimeout(t);
  }, [card.id, card.title, card.description, card.dueDate]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const labels = useMemo(() => {
    const map = new Map(board.labels.map((l) => [l.id, l]));
    return card.labelIds.map((id) => map.get(id)).filter(Boolean) as Board["labels"];
  }, [board.labels, card.labelIds]);

  const members = useMemo(
    () => card.memberIds.map((id) => usersById.get(id)).filter(Boolean) as PublicUser[],
    [card.memberIds, usersById]
  );

  const watchers = useMemo(
    () => (card.watcherIds ?? []).map((id) => usersById.get(id)).filter(Boolean) as PublicUser[],
    [card.watcherIds, usersById]
  );
  const isWatching = (card.watcherIds ?? []).includes(currentUserId);

  const boardMembers = useMemo(() => {
    const ids = new Set<string>([board.ownerId, ...board.members.map((m) => m.userId)]);
    return [...ids].map((id) => usersById.get(id)).filter(Boolean) as PublicUser[];
  }, [board, usersById]);

  const state = dueState(card);

  async function run(fn: () => Promise<CardT>, okMsg?: string) {
    setBusy(true);
    try {
      const updated = await fn();
      onChanged(updated);
      if (okMsg) toast(okMsg);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Action failed", "err");
    } finally { setBusy(false); }
  }

  const patch = (data: Record<string, unknown>, msg?: string) =>
    run(() => api.patch<CardT>(`/api/cards/${card.id}`, data), msg);

  function toggleLabel(id: string) {
    const next = card.labelIds.includes(id) ? card.labelIds.filter((x) => x !== id) : [...card.labelIds, id];
    void patch({ labelIds: next });
  }
  function toggleMember(id: string) {
    const next = card.memberIds.includes(id) ? card.memberIds.filter((x) => x !== id) : [...card.memberIds, id];
    void patch({ memberIds: next });
  }
  function toggleWatcher(id: string) {
    const current = card.watcherIds ?? [];
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    void patch({ watcherIds: next });
  }
  function toggleMyWatch() {
    void run(
      () => api.post<CardT>(`/api/cards/${card.id}/watch`, { watching: !isWatching }),
      isWatching ? "Stopped watching this card" : "Watching this card"
    );
  }

  const listName = lists.find((l) => l.id === card.listId)?.title ?? "List";

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#172b4d]/60 p-3 sm:p-6 animate-overlay-in" role="dialog" aria-modal="true" aria-label={`Card ${card.title}`} onClick={onClose}>
      <div className="mx-auto my-4 w-full max-w-3xl rounded-lg bg-[#f4f5f7] shadow-2xl animate-fade-in" onClick={(e) => e.stopPropagation()}>
        {card.cover ? <div className="h-16 rounded-t-lg" style={{ background: LABEL_CSS[card.cover] ?? card.cover }} aria-hidden /> : null}
        <div className="flex items-start gap-2 px-4 pt-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-text-muted">in list <span className="font-medium text-text-secondary underline">{listName}</span></p>
            <textarea
              value={title}
              disabled={!canEdit}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => { if (title.trim() && title !== card.title) void patch({ title: title.trim() }, "Card title saved"); }}
              rows={1}
              aria-label="Card title"
              className="mt-0.5 w-full resize-none rounded bg-transparent px-1 py-0.5 text-xl font-semibold text-text-primary outline-none hover:bg-[#091e420f] focus:bg-white focus:ring-2 focus:ring-accent"
            />
          </div>
          <IconButton label="Close card" onClick={onClose}><IconX width={20} height={20} /></IconButton>
        </div>

        <div className="grid gap-6 px-4 pb-6 pt-2 sm:px-6 md:grid-cols-[1fr_200px]">
          <div className="min-w-0">
            {(labels.length > 0 || members.length > 0 || watchers.length > 0 || card.dueDate) ? (
              <div className="mb-4 flex flex-wrap gap-4">
                {labels.length > 0 ? (
                  <div>
                    <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-text-muted">Labels</p>
                    <div className="flex flex-wrap gap-1">
                      {labels.map((l) => (
                        <span key={l.id} className="rounded px-2 py-0.5 text-xs font-medium text-white" style={{ background: LABEL_CSS[l.color] ?? "#0079BF" }}>{l.name || l.color}</span>
                      ))}
                    </div>
                  </div>
                ) : null}
                {members.length > 0 ? (
                  <div>
                    <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-text-muted">Members</p>
                    <div className="flex -space-x-1">
                      {members.map((m) => <Avatar key={m.id} name={m.name} color={m.avatarColor} size={30} title={m.name} />)}
                    </div>
                  </div>
                ) : null}
                {watchers.length > 0 ? (
                  <div>
                    <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-text-muted">Watchers</p>
                    <div className="flex -space-x-1">
                      {watchers.map((m) => <Avatar key={m.id} name={m.name} color={m.avatarColor} size={30} title={`${m.name} is watching`} />)}
                    </div>
                  </div>
                ) : null}
                {card.dueDate ? (
                  <div>
                    <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-text-muted">Due date</p>
                    <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-2 py-1 text-[13px] font-medium ${state === "done" ? "bg-[#61bd4f] text-white" : state === "overdue" ? "bg-[#eb5a46] text-white" : state === "due-soon" ? "bg-[#f2d600] text-[#172b4d]" : "bg-[#091e420f] text-text-primary"}`}>
                      <input type="checkbox" checked={card.dueComplete} disabled={!canEdit} onChange={(e) => void patch({ dueComplete: e.target.checked })} className="h-3.5 w-3.5 accent-[#0079bf]" aria-label="Mark due date complete" />
                      {new Date(card.dueDate).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                      {state === "overdue" ? " · Overdue" : state === "due-soon" ? " · Due soon" : state === "done" ? " · Done" : ""}
                    </label>
                  </div>
                ) : null}
              </div>
            ) : null}

            <section aria-label="Description" className="mb-5">
              <h3 className="mb-1.5 text-sm font-semibold text-text-primary">Description</h3>
              {editingDesc && canEdit ? (
                <div>
                  <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={5} aria-label="Card description" className="w-full rounded border border-border-subtle bg-white p-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/30" placeholder="Add a more detailed description…" />
                  <div className="mt-2 flex gap-2">
                    <Button variant="primary" size="sm" loading={busy} onClick={() => { void patch({ description: desc }, "Description saved"); setEditingDesc(false); }}>Save</Button>
                    <Button size="sm" onClick={() => { setDesc(card.description); setEditingDesc(false); }}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <div>
                  {card.description ? <p className="whitespace-pre-wrap text-sm text-text-secondary">{card.description}</p> : <p className="text-sm text-text-muted">No description yet.</p>}
                  {canEdit ? <button onClick={() => setEditingDesc(true)} className="mt-1.5 rounded bg-[#091e420f] px-2.5 py-1 text-[13px] font-medium text-text-primary hover:bg-[#091e4214]">{card.description ? "Edit" : "Add description"}</button> : null}
                </div>
              )}
            </section>

            {card.attachments.length > 0 ? (
              <section aria-label="Attachments" className="mb-5">
                <h3 className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold"><IconPaperclip width={16} height={16} /> Attachments</h3>
                <ul className="flex flex-col gap-1">
                  {card.attachments.map((a) => (
                    <li key={a.id} className="flex items-center gap-2 rounded bg-white px-2.5 py-1.5 text-sm shadow-sm">
                      <a href={a.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-medium text-accent hover:underline">{a.name}</a>
                      <span className="truncate text-xs text-text-muted">{a.url}</span>
                      {canEdit ? <IconButton label={`Remove attachment ${a.name}`} onClick={() => void run(() => api.del<CardT>(`/api/cards/${card.id}/attachments/${a.id}`))}><IconTrash width={15} height={15} /></IconButton> : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {card.checklists.map((cl) => (
              <section key={cl.id} aria-label={`Checklist ${cl.title}`} className="mb-5">
                <div className="mb-1.5 flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{cl.title}</h3>
                  <span className="text-xs text-text-muted">{cl.done}/{cl.total} · {cl.progress}%</span>
                </div>
                <div className="mb-2 h-2 overflow-hidden rounded-full bg-[#091e4214]" role="progressbar" aria-valuenow={cl.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${cl.title} progress`}>
                  <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${cl.progress}%` }} />
                </div>
                <ul className="flex flex-col gap-0.5">
                  {cl.items.map((it) => (
                    <li key={it.id} className="group flex items-center gap-2 rounded px-1 py-1 hover:bg-[#091e420f]">
                      <input type="checkbox" checked={it.done} disabled={!canEdit} onChange={(e) => void run(() => api.patch<CardT>(`/api/cards/${card.id}/checklists/${cl.id}/items/${it.id}`, { done: e.target.checked }))} className="h-4 w-4 accent-[#0079bf]" aria-label={`Mark ${it.text} ${it.done ? "incomplete" : "complete"}`} />
                      <span className={`flex-1 text-sm ${it.done ? "text-text-muted line-through" : "text-text-primary"}`}>{it.text}</span>
                      {canEdit ? <IconButton label={`Delete item ${it.text}`} className="opacity-0 group-hover:opacity-100" onClick={() => void run(() => api.del<CardT>(`/api/cards/${card.id}/checklists/${cl.id}/items/${it.id}`))}><IconTrash width={15} height={15} /></IconButton> : null}
                    </li>
                  ))}
                </ul>
                {canEdit ? (
                  <form onSubmit={(e) => { e.preventDefault(); const t = (newItem[cl.id] ?? "").trim(); if (!t) return; void run(() => api.post<CardT>(`/api/cards/${card.id}/checklists/${cl.id}/items`, { text: t }), "Item added"); setNewItem((s) => ({ ...s, [cl.id]: "" })); }} className="mt-1.5 flex gap-2">
                    <input value={newItem[cl.id] ?? ""} onChange={(e) => setNewItem((s) => ({ ...s, [cl.id]: e.target.value }))} placeholder="Add an item…" aria-label={`New item for ${cl.title}`} className="h-8 flex-1 rounded border border-border-subtle bg-white px-2 text-sm outline-none focus:border-accent" />
                    <Button type="submit" size="sm" variant="primary">Add</Button>
                  </form>
                ) : null}
              </section>
            ))}

            {canEdit && showChecklistForm ? (
              <form onSubmit={(e) => { e.preventDefault(); void run(() => api.post<CardT>(`/api/cards/${card.id}/checklists`, { title: newChecklistTitle.trim() || "Checklist" }), "Checklist added"); setShowChecklistForm(false); setNewChecklistTitle(""); }} className="mb-4 flex gap-2 rounded bg-white p-2 shadow-sm">
                <input value={newChecklistTitle} onChange={(e) => setNewChecklistTitle(e.target.value)} placeholder="Checklist title" aria-label="Checklist title" className="h-8 flex-1 rounded border border-border-subtle px-2 text-sm outline-none focus:border-accent" />
                <Button type="submit" size="sm" variant="primary">Add checklist</Button>
              </form>
            ) : null}

            {canEdit && showAttach ? (
              <form onSubmit={(e) => { e.preventDefault(); if (!attachName.trim() || !attachUrl.trim()) return; void run(() => api.post<CardT>(`/api/cards/${card.id}/attachments`, { name: attachName.trim(), url: attachUrl.trim() }), "Attachment added"); setShowAttach(false); setAttachName(""); setAttachUrl(""); }} className="mb-4 flex flex-col gap-2 rounded bg-white p-3 shadow-sm">
                <input value={attachName} onChange={(e) => setAttachName(e.target.value)} placeholder="Link name" aria-label="Attachment name" className="h-8 rounded border border-border-subtle px-2 text-sm outline-none focus:border-accent" />
                <input value={attachUrl} onChange={(e) => setAttachUrl(e.target.value)} placeholder="https://…" aria-label="Attachment URL" className="h-8 rounded border border-border-subtle px-2 text-sm outline-none focus:border-accent" />
                <div className="flex gap-2"><Button type="submit" size="sm" variant="primary">Attach</Button><Button type="button" size="sm" onClick={() => setShowAttach(false)}>Cancel</Button></div>
                <p className="text-[11px] text-text-muted">Simulated attachments: named links only, no file upload.</p>
              </form>
            ) : null}

            <section aria-label="Comments and activity">
              <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><IconComment width={16} height={16} /> Comments &amp; activity</h3>
              {canEdit ? (
                <form onSubmit={(e) => { e.preventDefault(); if (!comment.trim()) return; void run(() => api.post<CardT>(`/api/cards/${card.id}/comments`, { body: comment.trim() }), "Comment posted"); setComment(""); }} className="mb-3 flex gap-2">
                  <Avatar name={usersById.get(currentUserId)?.name ?? "You"} color={usersById.get(currentUserId)?.avatarColor} size={30} />
                  <div className="flex-1">
                    <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} placeholder="Write a comment…" aria-label="Write a comment" className="w-full rounded border border-border-subtle bg-white p-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/30" />
                    <Button type="submit" size="sm" variant="primary" className="mt-1.5" loading={busy}>Save comment</Button>
                  </div>
                </form>
              ) : <p className="mb-3 text-[13px] text-text-muted">You have view-only access to this board.</p>}

              <ul className="flex flex-col gap-3">
                {[...card.comments].reverse().map((cm) => {
                  const author = usersById.get(cm.authorId);
                  const mine = cm.authorId === currentUserId;
                  return (
                    <li key={cm.id} className="flex gap-2">
                      <Avatar name={author?.name ?? "?"} color={author?.avatarColor} size={30} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px]"><span className="font-semibold">{author?.name ?? "Unknown"}</span> <span className="text-text-muted">· {cm.createdAt ? new Date(cm.createdAt).toLocaleString() : ""}</span></p>
                        <p className="mt-0.5 whitespace-pre-wrap rounded bg-white px-2.5 py-1.5 text-sm shadow-sm">{cm.body}</p>
                        {mine && canEdit ? <button onClick={() => void run(() => api.del<CardT>(`/api/cards/${card.id}/comments/${cm.id}`))} className="mt-1 text-xs font-medium text-danger hover:underline">Delete comment</button> : null}
                      </div>
                    </li>
                  );
                })}
                {[...card.activity].reverse().slice(0, 20).map((a) => {
                  const actor = usersById.get(a.actorId);
                  return (
                    <li key={a.id} className="flex items-center gap-2 text-[13px] text-text-secondary">
                      <Avatar name={actor?.name ?? "?"} color={actor?.avatarColor} size={22} />
                      <span><span className="font-semibold text-text-primary">{actor?.name ?? "Someone"}</span> {a.message} <span className="text-text-muted">· {a.createdAt ? new Date(a.createdAt).toLocaleString() : ""}</span></span>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          <aside className="flex flex-col gap-1" aria-label="Card actions">
            <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-text-muted">Add to card</p>
            <button disabled={!canEdit} onClick={() => setShowAttach((v) => !v)} className="flex items-center gap-2 rounded bg-[#091e420f] px-2.5 py-1.5 text-left text-[13px] font-medium hover:bg-[#091e4214] disabled:opacity-50"><IconPaperclip width={16} height={16} /> Attachment</button>
            <button disabled={!canEdit} onClick={() => setShowChecklistForm((v) => !v)} className="flex items-center gap-2 rounded bg-[#091e420f] px-2.5 py-1.5 text-left text-[13px] font-medium hover:bg-[#091e4214] disabled:opacity-50"><IconCheck width={16} height={16} /> Checklist</button>

            <p className="mb-1 mt-3 text-[11px] font-bold uppercase tracking-wide text-text-muted">Labels</p>
            <div className="flex flex-col gap-1">
              {board.labels.map((l) => {
                const active = card.labelIds.includes(l.id);
                return (
                  <button key={l.id} disabled={!canEdit} onClick={() => toggleLabel(l.id)} aria-pressed={active} className={`flex items-center gap-2 rounded px-2 py-1 text-left text-[13px] font-medium text-white disabled:opacity-50 ${active ? "ring-2 ring-[#172b4d] ring-offset-1" : "opacity-90 hover:opacity-100"}`} style={{ background: LABEL_CSS[l.color] ?? "#0079BF" }}>
                    <IconTag width={14} height={14} /> {l.name || l.color} {active ? <IconCheck width={14} height={14} className="ml-auto" /> : null}
                  </button>
                );
              })}
            </div>

            <p className="mb-1 mt-3 text-[11px] font-bold uppercase tracking-wide text-text-muted">Members</p>
            <div className="flex flex-col gap-0.5">
              {boardMembers.map((m) => {
                const active = card.memberIds.includes(m.id);
                return (
                  <button key={m.id} disabled={!canEdit} onClick={() => toggleMember(m.id)} aria-pressed={active} className={`flex items-center gap-2 rounded px-2 py-1 text-left text-[13px] hover:bg-[#091e420f] disabled:opacity-50 ${active ? "bg-[#091e4214] font-semibold" : ""}`}>
                    <Avatar name={m.name} color={m.avatarColor} size={24} /> <span className="truncate">{m.name}</span> {active ? <IconCheck width={14} height={14} className="ml-auto text-accent" /> : null}
                  </button>
                );
              })}
              {boardMembers.length === 0 ? <p className="text-xs text-text-muted">No board members to assign.</p> : null}
            </div>

            <p className="mb-1 mt-3 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-text-muted"><IconEye width={13} height={13} /> Watchers</p>
            <button
              onClick={toggleMyWatch}
              aria-pressed={isWatching}
              className={`mb-1.5 flex items-center gap-2 rounded px-2.5 py-1.5 text-left text-[13px] font-medium ${isWatching ? "bg-accent text-white hover:bg-accent-hover" : "bg-[#091e420f] text-text-primary hover:bg-[#091e4214]"}`}
            >
              <IconEye width={16} height={16} /> {isWatching ? "Watching" : "Watch"}
            </button>
            {watchers.length > 0 ? (
              <div className="mb-1 flex -space-x-1" aria-label="Card watchers">
                {watchers.map((m) => <Avatar key={m.id} name={m.name} color={m.avatarColor} size={24} title={`${m.name} is watching`} />)}
              </div>
            ) : null}
            <div className="flex flex-col gap-0.5">
              {boardMembers.map((m) => {
                const active = (card.watcherIds ?? []).includes(m.id);
                return (
                  <button key={m.id} disabled={!canEdit} onClick={() => toggleWatcher(m.id)} aria-pressed={active} aria-label={`${active ? "Remove" : "Add"} ${m.name} as watcher`} className={`flex items-center gap-2 rounded px-2 py-1 text-left text-[13px] hover:bg-[#091e420f] disabled:opacity-50 ${active ? "bg-[#091e4214] font-semibold" : ""}`}>
                    <Avatar name={m.name} color={m.avatarColor} size={24} /> <span className="truncate">{m.name}</span> {active ? <IconCheck width={14} height={14} className="ml-auto text-accent" /> : null}
                  </button>
                );
              })}
            </div>
            <p className="mt-1 text-[11px] text-text-muted">Watching is a personal subscription — viewers can watch too; it does not grant edit access.</p>

            <p className="mb-1 mt-3 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-text-muted"><IconClock width={13} height={13} /> Due date</p>
            <div className="flex flex-col gap-1.5">
              <input type="datetime-local" value={dueInput} disabled={!canEdit} onChange={(e) => setDueInput(e.target.value)} aria-label="Due date" className="h-8 rounded border border-border-subtle bg-white px-2 text-[13px] outline-none focus:border-accent disabled:opacity-50" />
              <div className="flex gap-1.5">
                <Button size="sm" variant="primary" disabled={!canEdit || !dueInput} onClick={() => void patch({ dueDate: new Date(dueInput).toISOString() }, "Due date saved")}>Save</Button>
                {card.dueDate ? <Button size="sm" disabled={!canEdit} onClick={() => void patch({ dueDate: null }, "Due date removed")}>Remove</Button> : null}
              </div>
            </div>

            <p className="mb-1 mt-3 text-[11px] font-bold uppercase tracking-wide text-text-muted">Cover</p>
            <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Card cover color">
              {COVERS.map((c) => (
                <button key={c || "none"} role="radio" aria-checked={card.cover === c} aria-label={c ? `Cover ${c}` : "No cover"} disabled={!canEdit} onClick={() => void patch({ cover: c })} className={`h-6 w-9 rounded border border-black/10 disabled:opacity-50 ${card.cover === c ? "ring-2 ring-accent ring-offset-1" : ""}`} style={{ background: c ? LABEL_CSS[c] : "#dfe1e6" }} />
              ))}
            </div>

            <p className="mb-1 mt-3 text-[11px] font-bold uppercase tracking-wide text-text-muted"><IconMove width={13} height={13} className="inline" /> Move</p>
            <label className="sr-only" htmlFor="move-list">Move card to list</label>
            <select id="move-list" disabled={!canEdit} value={card.listId} onChange={(e) => { if (e.target.value !== card.listId) void run(() => api.post<CardT>(`/api/cards/${card.id}/move`, { listId: e.target.value }), "Card moved"); }} className="h-8 rounded border border-border-subtle bg-white px-2 text-[13px] disabled:opacity-50">
              {lists.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
            </select>

            <p className="mb-1 mt-3 text-[11px] font-bold uppercase tracking-wide text-text-muted">Actions</p>
            <button disabled={!canEdit} onClick={() => { void patch({ archived: true }, "Card archived"); onClose(); }} className="flex items-center gap-2 rounded bg-[#091e420f] px-2.5 py-1.5 text-left text-[13px] font-medium hover:bg-[#091e4214] disabled:opacity-50"><IconArchive width={16} height={16} /> Archive card</button>
            <button disabled={!canEdit} onClick={() => { if (window.confirm("Delete this card permanently?")) { void run(() => api.del<CardT>(`/api/cards/${card.id}`), "Card deleted").then(() => onClose()); } }} className="flex items-center gap-2 rounded bg-[#091e420f] px-2.5 py-1.5 text-left text-[13px] font-medium text-danger hover:bg-[#ffebe6] disabled:opacity-50"><IconTrash width={16} height={16} /> Delete card</button>
            <p className="mt-2 flex items-center gap-1 text-[11px] text-text-muted"><IconUser width={12} height={12} /> {canEdit ? "You can edit this card." : "View-only access."}</p>
          </aside>
        </div>
      </div>
    </div>
  );
}
