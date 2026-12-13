export type DomainEvent = {
  type: string;
  entity: string;
  entityId?: string;
  actorId?: string;
  occurredAt: string;
  payload?: Record<string, unknown>;
};

export function publish(event: Omit<DomainEvent, "occurredAt"> & { occurredAt?: string }) {
  const e: DomainEvent = { ...event, occurredAt: event.occurredAt ?? new Date().toISOString() };
  // Realtime seam: currently logged no-op; later fans out to SSE/WebSocket gateway.
  if (process.env.NODE_ENV !== "production") {
    console.log("[event]", e.type, e.entity, e.entityId ?? "");
  }
  return e;
}
