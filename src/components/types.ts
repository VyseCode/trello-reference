export type PublicUser = { id: string; name: string; email: string; bio: string; avatarColor: string; createdAt?: string };
export type BoardLabel = { id: string; name: string; color: string };
export type Board = {
  id: string; title: string; description: string; background: string; workspaceId: string | null;
  ownerId: string; members: { userId: string; role: string }[]; starred: boolean; labels: BoardLabel[];
  archived: boolean; createdAt: string | null; updatedAt: string | null;
};
export type Workspace = {
  id: string; name: string; description: string; ownerId: string;
  members: { userId: string; role: string }[]; createdAt: string | null; updatedAt: string | null;
};
export type ChecklistItem = { id: string; text: string; done: boolean; position: number };
export type Checklist = { id: string; title: string; items: ChecklistItem[]; total: number; done: number; progress: number };
export type CardComment = { id: string; authorId: string; body: string; createdAt: string | null };
export type CardActivity = { id: string; actorId: string; type: string; message: string; createdAt: string | null };
export type CardT = {
  id: string; boardId: string; listId: string; title: string; description: string; position: number;
  labelIds: string[]; memberIds: string[]; watcherIds: string[]; dueDate: string | null; dueComplete: boolean; cover: string;
  attachments: { id: string; name: string; url: string }[];
  checklists: Checklist[]; comments: CardComment[]; activity: CardActivity[];
  archived: boolean; createdAt: string | null; updatedAt: string | null;
};
export type ListT = { id: string; boardId: string; title: string; position: number; archived: boolean; cards?: CardT[] };
export type TemplateT = { id: string; name: string; description: string; background: string; lists: string[] };
