export function serialize<T>(doc: T): Record<string, unknown> {
  if (doc && typeof (doc as { toJSON?: unknown }).toJSON === "function") {
    return (doc as unknown as { toJSON: () => Record<string, unknown> }).toJSON();
  }
  return doc as Record<string, unknown>;
}

export function publicUser(u: {
  _id: unknown; name: string; email: string; bio?: string; avatarColor?: string; createdAt?: Date | string;
}) {
  return {
    id: String(u._id),
    name: u.name,
    email: u.email,
    bio: u.bio ?? "",
    avatarColor: u.avatarColor ?? "#0079BF",
    createdAt: u.createdAt ? new Date(u.createdAt as string).toISOString() : undefined,
  };
}
