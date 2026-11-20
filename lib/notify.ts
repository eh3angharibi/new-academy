"use client";

import { toast } from "sonner";
import { ApiError } from "./api-client";

/** Single place for user feedback messages (all Persian). */
export const notify = {
  success: (msg = "با موفقیت ثبت شد") => toast.success(msg),
  info: (msg: string) => toast.info(msg),
  warning: (msg: string) => toast.warning(msg),
  error: (e: unknown, fallback = "عملیات انجام نشد؛ لطفاً دوباره تلاش کنید") => {
    const msg = e instanceof ApiError ? e.message : typeof e === "string" ? e : fallback;
    toast.error(msg);
  },
};
