import { z, zInt, zOptionalText } from "@/lib/zod";

export const FEEDBACK_HREF = "/admin/system-feedback";
export const FEEDBACK_TITLE = "نظرات کاربران درباره‌ی سامانه";
export const MY_FEEDBACK_API = "/api/viewer/feedback";

export const processQuestions = {
  information: "اطلاع‌رسانی مرکز درباره‌ی مراحل شرکت در برنامه‌ها چقدر روشن بود؟",
  registration: "ثبت‌نام در برنامه‌های مرکز چقدر آسان بود؟",
  scheduling: "از زمان‌بندی جلسات و برنامه‌های مرکز چقدر رضایت داشتید؟",
  assessment: "از نحوه‌ی برگزاری کانون ارزیابی چقدر رضایت داشتید؟",
  results: "کارنامه‌ی ارزیابی چقدر به شناخت نقاط قوت و زمینه‌های رشد شما کمک کرد؟",
  development: "برنامه‌ی توسعه‌ی فردی چقدر با نیازهای شغلی شما تناسب داشت؟",
  training: "دوره‌های آموزشی چقدر در کارتان کاربرد داشتند؟",
  content: "محتوا و انتشارات مرکز چقدر برای شما مفید بود؟",
  monitoring: "از نحوه‌ی پیگیری پیشرفت خود توسط مرکز چقدر رضایت داشتید؟",
  certificate: "دسترسی به گواهینامه‌ی خود چقدر آسان بود؟",
  support: "از پاسخ‌گویی مرکز به پرسش‌ها و درخواست‌هایتان چقدر رضایت داشتید؟",
} as const;

export const answerLabels = {
  "1": "خیلی کم",
  "2": "کم",
  "3": "متوسط",
  "4": "زیاد",
  "5": "خیلی زیاد",
} as const;

export const questionKeys = Object.keys(processQuestions) as (keyof typeof processQuestions)[];
export const processAnswersSchema = z
  .partialRecord(z.enum(questionKeys), z.enum(["1", "2", "3", "4", "5", "unused"]))
  .transform((answers) => {
    // Earlier forms stored an explicit no-experience choice.
    const scores: Partial<Record<keyof typeof processQuestions, keyof typeof answerLabels>> = {};
    for (const key of questionKeys) {
      const value = answers[key];
      if (value && value !== "unused") scores[key] = value;
    }
    return scores;
  });

export const feedbackSchema = z.object({
  rating: zInt(1, 5),
  comment: zOptionalText(2000),
  answers: processAnswersSchema.optional(),
});
export type FeedbackInput = z.input<typeof feedbackSchema>;
export type FeedbackValues = z.infer<typeof feedbackSchema>;

export type MyFeedbackDto = {
  rating: number;
  comment: string | null;
  answers: z.infer<typeof processAnswersSchema>;
  updatedAt: string;
} | null;

export type FeedbackRow = {
  id: string;
  fullName: string;
  mobile: string;
  roleName: string;
  rating: number;
  comment: string | null;
  answers: z.infer<typeof processAnswersSchema>;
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
