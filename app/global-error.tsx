"use client";

import "./globals.css";

/** Last-resort error boundary (root layout failed); must render its own <html>. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="flex min-h-screen items-center justify-center p-6 font-sans">
        <div className="flex max-w-md flex-col items-center gap-3 text-center">
          <h1 className="text-2xl font-bold">خطای سرور</h1>
          <p className="text-muted-foreground">مشکلی در بارگذاری سامانه رخ داد.</p>
          <button className="rounded-lg bg-primary px-4 py-2 text-primary-foreground" onClick={() => retry()}>
            تلاش دوباره
          </button>
        </div>
      </body>
    </html>
  );
}
