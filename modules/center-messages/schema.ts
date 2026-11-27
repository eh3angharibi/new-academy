import { z, zBool, zText } from "@/lib/zod";
import { BODY_MAX, MESSAGE_STATUS_VALUES, SUBJECT_MAX } from "./kinds";

export const newMessageSchema = z.object({ subject: zText(SUBJECT_MAX), body: zText(BODY_MAX) });
export type NewMessageInput = z.input<typeof newMessageSchema>;
export type NewMessageValues = z.infer<typeof newMessageSchema>;

/** A follow-up of the author, or a reply of the centre (`close` = reply and close). */
export const postSchema = z.object({ body: zText(BODY_MAX), close: zBool().default(false) });
export type PostInput = z.input<typeof postSchema>;
export type PostValues = z.infer<typeof postSchema>;

export const statusSchema = z.object({ status: z.enum(MESSAGE_STATUS_VALUES) });
export type StatusValues = z.infer<typeof statusSchema>;

export type MessagePostDto = {
  id: string;
  fromStaff: boolean;
  /** Author view: «دفتر رئیس مرکز» for the centre; inbox view: the writer's name. */
  author: string;
  body: string;
  createdAt: string;
};

export type MessageRow = {
  id: string;
  subject: string;
  status: string;
  statusLabel: string;
  statusTone: string;
  createdAt: string;
  lastActivityAt: string;
  posts: number;
  /** Author view: a centre post the author has not opened yet. */
  newReply: boolean;
  /** Inbox view only. */
  sender: { fullName: string; mobile: string; person: string | null } | null;
};

export type MessageThreadDto = MessageRow & { closedAt: string | null; items: MessagePostDto[] };
