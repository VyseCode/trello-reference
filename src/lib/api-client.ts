export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || (body && body.ok === false)) {
    const msg = body?.error?.message ?? `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return (body?.data ?? body) as T;
}

export const api = {
  get: <T>(p: string) => apiFetch<T>(p),
  post: <T>(p: string, data?: unknown) =>
    apiFetch<T>(p, { method: "POST", body: data ? JSON.stringify(data) : undefined }),
  patch: <T>(p: string, data: unknown) =>
    apiFetch<T>(p, { method: "PATCH", body: JSON.stringify(data) }),
  del: <T>(p: string) => apiFetch<T>(p, { method: "DELETE" }),
};
