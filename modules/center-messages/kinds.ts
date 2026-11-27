/** Client-safe codes and paths of «ارتباط با رئیس مرکز» (D-1705). */
export const INBOX_HREF = "/admin/center-inbox";
export const INBOX_TITLE = "صندوق پیام رئیس مرکز";
export const INBOX_API = "/api/admin/center-messages";
export const MY_MESSAGES_API = "/api/viewer/messages";

export const MESSAGE_STATUSES = [
  { value: "received", label: "دریافت‌شده", tone: "info" },
  { value: "in_review", label: "در حال بررسی", tone: "warning" },
  { value: "answered", label: "پاسخ داده شد", tone: "success" },
  { value: "closed", label: "بسته‌شده", tone: "neutral" },
] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number]["value"];
export const MESSAGE_STATUS_VALUES = MESSAGE_STATUSES.map((s) => s.value) as [
  MessageStatus,
  ...MessageStatus[],
];
export const messageStatusOf = (v: string) =>
  MESSAGE_STATUSES.find((s) => s.value === v) ?? MESSAGE_STATUSES[0];
export const MESSAGE_STATUS_OPTIONS = MESSAGE_STATUSES.map((s) => ({ value: s.value, label: s.label }));

/** How the centre signs its posts in the person's view (staff names stay internal). */
export const CENTRE_SIGNATURE = "دفتر رئیس مرکز";

export const SUBJECT_MAX = 150;
export const BODY_MAX = 4000;
