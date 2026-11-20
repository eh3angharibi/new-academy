"use client";

import { Toaster as Sonner } from "sonner";
import { UI_PREFS } from "@/lib/ui-prefs";
import { useUiPref } from "@/lib/ui-prefs-client";
import { ConfirmHost } from "./confirm-dialog";

/** Global toast + confirm hosts; mounted once in the root layout. */
export function Toaster() {
  const theme = useUiPref(UI_PREFS.theme) === "dark" ? "dark" : "light";
  return (
    <>
      <Sonner
        dir="rtl"
        theme={theme}
        position="top-center"
        richColors
        closeButton
        toastOptions={{ style: { fontFamily: "var(--font-sans)" } }}
      />
      <ConfirmHost />
    </>
  );
}
