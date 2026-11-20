"use client";

import { Toaster as Sonner } from "sonner";
import { ConfirmHost } from "./confirm-dialog";

/** Global toast + confirm hosts; mounted once in the root layout. */
export function Toaster() {
  return (
    <>
      <Sonner
        dir="rtl"
        position="top-center"
        richColors
        closeButton
        toastOptions={{ style: { fontFamily: "var(--font-sans)" } }}
      />
      <ConfirmHost />
    </>
  );
}
