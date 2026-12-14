import { z } from "zod";
import { BOARD_BACKGROUNDS, LABEL_COLORS, COVER_COLORS } from "./models";

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(128),
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(128),
}).strict();

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).optional(),
}).strict();

export const patchWorkspaceSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(500).optional(),
}).strict().refine((o) => Object.keys(o).length > 0, { message: "Empty patch" });

export const addMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  role: z.enum(["owner", "admin", "member", "viewer"]).optional(),
}).strict();

export const createBoardSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000).optional(),
  background: z.enum(BOARD_BACKGROUNDS).optional(),
  workspaceId: objectId.nullable().optional(),
  templateId: objectId.optional(),
}).strict();

export const patchBoardSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  background: z.enum(BOARD_BACKGROUNDS).optional(),
  archived: z.boolean().optional(),
  starred: z.boolean().optional(),
}).strict().refine((o) => Object.keys(o).length > 0, { message: "Empty patch" });

export const createListSchema = z.object({
  title: z.string().trim().min(1).max(120),
}).strict();

export const patchListSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  position: z.number().finite().optional(),
  archived: z.boolean().optional(),
}).strict().refine((o) => Object.keys(o).length > 0, { message: "Empty patch" });

export const createCardSchema = z.object({
  title: z.string().trim().min(1).max(300),
  description: z.string().trim().max(5000).optional(),
}).strict();

export const patchCardSchema = z.object({
  title: z.string().trim().min(1).max(300).optional(),
  description: z.string().trim().max(5000).optional(),
  labelIds: z.array(z.string().max(40)).max(20).optional(),
  memberIds: z.array(objectId).max(20).optional(),
  watcherIds: z.array(objectId).max(20).optional(),
  dueDate: z.string().datetime().nullable().optional(),
  dueComplete: z.boolean().optional(),
  cover: z.enum([...COVER_COLORS, ""]).optional(),
  archived: z.boolean().optional(),
  position: z.number().finite().optional(),
}).strict().refine((o) => Object.keys(o).length > 0, { message: "Empty patch" });

export const watchCardSchema = z.object({
  watching: z.boolean(),
}).strict();

export const moveCardSchema = z.object({
  listId: objectId,
  position: z.number().finite().optional(),
  beforeCardId: objectId.nullable().optional(),
  afterCardId: objectId.nullable().optional(),
}).strict();

export const createLabelSchema = z.object({
  name: z.string().trim().max(40).optional(),
  color: z.enum(LABEL_COLORS),
}).strict();

export const createCommentSchema = z.object({
  body: z.string().trim().min(1).max(2000),
}).strict();

export const createChecklistSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
}).strict();

export const createChecklistItemSchema = z.object({
  text: z.string().trim().min(1).max(300),
}).strict();

export const patchChecklistItemSchema = z.object({
  text: z.string().trim().min(1).max(300).optional(),
  done: z.boolean().optional(),
}).strict().refine((o) => Object.keys(o).length > 0, { message: "Empty patch" });

export const addAttachmentSchema = z.object({
  name: z.string().trim().min(1).max(200),
  url: z.string().trim().min(1).max(1000),
}).strict();

export const patchProfileSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  bio: z.string().trim().max(280).optional(),
  avatarColor: z.string().trim().max(20).optional(),
}).strict().refine((o) => Object.keys(o).length > 0, { message: "Empty patch" });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128),
}).strict();

export const searchQuerySchema = z.object({
  q: z.string().trim().min(2).max(100),
}).strict();

export const exportQuerySchema = z.object({
  format: z.enum(["json", "csv"]).default("json"),
}).strict();
