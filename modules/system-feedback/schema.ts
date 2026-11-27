import { z, zInt, zOptionalText } from "@/lib/zod";

export const FEEDBACK_HREF = "/admin/system-feedback";
export const FEEDBACK_TITLE = "نظرات کاربران درباره‌ی سامانه";
export const MY_FEEDBACK_API = "/api/viewer/feedback";

/** Overall opinion of the system: 1..5 stars + optional comment (D-1707). */
export const feedbackSchema = z.object({ rating: zInt(1, 5), comment: zOptionalText(2000) });
export type FeedbackInput = z.input<typeof feedbackSchema>;
export type FeedbackValues = z.infer<typeof feedbackSchema>;

export type MyFeedbackDto = { rating: number; comment: string | null; updatedAt: string } | null;

export type FeedbackRow = {
  id: string;
  fullName: string;
  mobile: string;
  roleName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
};

export type FeedbackReport = {
  count: number;
  average: number | null;
  /** Index 0 = one star … index 4 = five stars. */
  distribution: number[];
  rows: FeedbackRow[];
};
