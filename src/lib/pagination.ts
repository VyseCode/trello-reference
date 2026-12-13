export function clampLimit(raw: string | null, def = 20, max = 100) {
  const n = raw ? parseInt(raw, 10) : def;
  if (Number.isNaN(n)) return def;
  return Math.min(Math.max(n, 1), max);
}
export function clampPage(raw: string | null) {
  const n = raw ? parseInt(raw, 10) : 1;
  if (Number.isNaN(n)) return 1;
  return Math.min(Math.max(n, 1), 10000);
}
export function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
export function encodeCursor(createdAt: Date | string, id: string) {
  return Buffer.from(JSON.stringify({ c: new Date(createdAt).toISOString(), i: id })).toString("base64url");
}
export function decodeCursor(raw: string | null): { createdAt: Date; id: string } | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as { c: string; i: string };
    if (!o.c || !o.i) return null;
    return { createdAt: new Date(o.c), id: o.i };
  } catch {
    return null;
  }
}
