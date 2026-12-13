import type { BoardDoc, WorkspaceDoc } from "../models";

export type BoardRole = "admin" | "member" | "viewer";

export function boardRoleFor(board: BoardDoc, userId: string): BoardRole | "owner" | null {
  if (String(board.ownerId) === userId) return "owner";
  const m = (board.members ?? []).find((x) => String(x.userId) === userId);
  return m ? (m.role as BoardRole) : null;
}

export function canViewBoard(board: BoardDoc, userId: string) {
  return boardRoleFor(board, userId) !== null;
}
export function canEditBoard(board: BoardDoc, userId: string) {
  const r = boardRoleFor(board, userId);
  return r === "owner" || r === "admin" || r === "member";
}
export function canAdminBoard(board: BoardDoc, userId: string) {
  const r = boardRoleFor(board, userId);
  return r === "owner" || r === "admin";
}
export function canDeleteBoard(board: BoardDoc, userId: string) {
  return String(board.ownerId) === userId || boardRoleFor(board, userId) === "admin";
}

export function workspaceRoleFor(ws: WorkspaceDoc, userId: string): string | null {
  if (String(ws.ownerId) === userId) return "owner";
  const m = (ws.members ?? []).find((x) => String(x.userId) === userId);
  return m ? m.role : null;
}
export function canViewWorkspace(ws: WorkspaceDoc, userId: string) {
  return workspaceRoleFor(ws, userId) !== null;
}
export function canAdminWorkspace(ws: WorkspaceDoc, userId: string) {
  const r = workspaceRoleFor(ws, userId);
  return r === "owner" || r === "admin";
}
