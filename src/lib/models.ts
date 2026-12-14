import mongoose, { Schema, type Model, type Types } from "mongoose";

export const BOARD_BACKGROUNDS = [
  "blue", "orange", "green", "red", "purple", "pink", "lime", "sky", "grey",
  "grad-sunset", "grad-ocean", "grad-forest", "grad-dusk", "grad-peach",
] as const;
export type BoardBackground = (typeof BOARD_BACKGROUNDS)[number];

export const LABEL_COLORS = ["green", "yellow", "orange", "red", "purple", "blue", "sky", "lime", "pink", "black"] as const;
export type LabelColor = (typeof LABEL_COLORS)[number];

export const COVER_COLORS = ["green", "yellow", "orange", "red", "purple", "blue", "sky", "lime", "pink", "black"] as const;

export interface UserDoc {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  bio: string;
  avatarColor: string;
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkspaceMemberDoc { userId: Types.ObjectId; role: string }
export interface WorkspaceDoc {
  _id: Types.ObjectId;
  name: string;
  description: string;
  ownerId: Types.ObjectId;
  members: WorkspaceMemberDoc[];
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BoardMemberDoc { userId: Types.ObjectId; role: string }
export interface BoardLabelDoc { id: string; name: string; color: string }
export interface BoardDoc {
  _id: Types.ObjectId;
  title: string;
  description: string;
  background: string;
  workspaceId: Types.ObjectId | null;
  ownerId: Types.ObjectId;
  members: BoardMemberDoc[];
  starredBy: Types.ObjectId[];
  labels: BoardLabelDoc[];
  archived: boolean;
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListDoc {
  _id: Types.ObjectId;
  boardId: Types.ObjectId;
  title: string;
  position: number;
  archived: boolean;
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChecklistItemDoc { id: string; text: string; done: boolean; position: number }
export interface ChecklistDoc { id: string; title: string; items: ChecklistItemDoc[] }
export interface AttachmentDoc { id: string; name: string; url: string }
export interface CommentDoc { id: string; authorId: Types.ObjectId; body: string; createdAt: Date }
export interface ActivityDoc { id: string; actorId: Types.ObjectId; type: string; message: string; createdAt: Date }

export interface CardDoc {
  _id: Types.ObjectId;
  boardId: Types.ObjectId;
  listId: Types.ObjectId;
  title: string;
  description: string;
  position: number;
  labelIds: string[];
  memberIds: Types.ObjectId[];
  watcherIds: Types.ObjectId[];
  dueDate: Date | null;
  dueComplete: boolean;
  cover: string;
  attachments: AttachmentDoc[];
  checklists: ChecklistDoc[];
  comments: CommentDoc[];
  activity: ActivityDoc[];
  archived: boolean;
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TemplateDoc {
  _id: Types.ObjectId;
  name: string;
  description: string;
  background: string;
  lists: string[];
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDoc>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    bio: { type: String, default: "", maxlength: 280 },
    avatarColor: { type: String, default: "#0079BF" },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);
// email unique index declared inline on the field above

const workspaceMemberSchema = new Schema<WorkspaceMemberDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["owner", "admin", "member"], default: "member" },
  },
  { _id: false }
);

const workspaceSchema = new Schema<WorkspaceDoc>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: "", maxlength: 500 },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    members: { type: [workspaceMemberSchema], default: [] },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);
workspaceSchema.index({ ownerId: 1, createdAt: -1 });

const boardMemberSchema = new Schema<BoardMemberDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["admin", "member", "viewer"], default: "member" },
  },
  { _id: false }
);

const labelSchema = new Schema<BoardLabelDoc>(
  {
    id: { type: String, required: true },
    name: { type: String, default: "", maxlength: 40 },
    color: { type: String, enum: LABEL_COLORS, required: true },
  },
  { _id: false }
);

const boardSchema = new Schema<BoardDoc>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 2000 },
    background: { type: String, enum: BOARD_BACKGROUNDS, default: "blue" },
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", default: null },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    members: { type: [boardMemberSchema], default: [] },
    starredBy: { type: [{ type: Schema.Types.ObjectId, ref: "User" }], default: [] },
    labels: { type: [labelSchema], default: [] },
    archived: { type: Boolean, default: false },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);
boardSchema.index({ ownerId: 1, createdAt: -1 });
boardSchema.index({ workspaceId: 1, createdAt: -1 });
boardSchema.index({ "members.userId": 1 });

const listSchema = new Schema<ListDoc>(
  {
    boardId: { type: Schema.Types.ObjectId, ref: "Board", required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    position: { type: Number, required: true, default: 0 },
    archived: { type: Boolean, default: false },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);
listSchema.index({ boardId: 1, position: 1, _id: 1 });

const checklistItemSchema = new Schema<ChecklistItemDoc>(
  {
    id: { type: String, required: true },
    text: { type: String, required: true, trim: true, maxlength: 300 },
    done: { type: Boolean, default: false },
    position: { type: Number, default: 0 },
  },
  { _id: false }
);

const checklistSchema = new Schema<ChecklistDoc>(
  {
    id: { type: String, required: true },
    title: { type: String, default: "Checklist", maxlength: 120 },
    items: { type: [checklistItemSchema], default: [] },
  },
  { _id: false }
);

const attachmentSchema = new Schema<AttachmentDoc>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    url: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { _id: false }
);

const commentSchema = new Schema<CommentDoc>(
  {
    id: { type: String, required: true },
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const activitySchema = new Schema<ActivityDoc>(
  {
    id: { type: String, required: true },
    actorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, required: true, maxlength: 60 },
    message: { type: String, required: true, maxlength: 500 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const cardSchema = new Schema<CardDoc>(
  {
    boardId: { type: Schema.Types.ObjectId, ref: "Board", required: true },
    listId: { type: Schema.Types.ObjectId, ref: "List", required: true },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    description: { type: String, default: "", maxlength: 5000 },
    position: { type: Number, required: true, default: 0 },
    labelIds: { type: [String], default: [] },
    memberIds: { type: [{ type: Schema.Types.ObjectId, ref: "User" }], default: [] },
    watcherIds: { type: [{ type: Schema.Types.ObjectId, ref: "User" }], default: [] },
    dueDate: { type: Date, default: null },
    dueComplete: { type: Boolean, default: false },
    cover: { type: String, enum: [...COVER_COLORS, ""], default: "" },
    attachments: { type: [attachmentSchema], default: [] },
    checklists: { type: [checklistSchema], default: [] },
    comments: { type: [commentSchema], default: [] },
    activity: { type: [activitySchema], default: [] },
    archived: { type: Boolean, default: false },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);
cardSchema.index({ boardId: 1, listId: 1, position: 1, _id: 1 });
cardSchema.index({ listId: 1, position: 1 });
cardSchema.index({ title: "text" });

const templateSchema = new Schema<TemplateDoc>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 500 },
    background: { type: String, enum: BOARD_BACKGROUNDS, default: "blue" },
    lists: { type: [String], default: [] },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);

function reg<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema);
}

export const User = reg<UserDoc>("User", userSchema);
export const Workspace = reg<WorkspaceDoc>("Workspace", workspaceSchema);
export const Board = reg<BoardDoc>("Board", boardSchema);
export const List = reg<ListDoc>("List", listSchema);
export const Card = reg<CardDoc>("Card", cardSchema);
export const Template = reg<TemplateDoc>("Template", templateSchema);
