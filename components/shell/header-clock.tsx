"use client";

import { useState, useSyncExternalStore } from "react";
import { CalendarIcon, ClockIcon } from "@/components/ui/icons";
import { JalaliMonth, type MonthView } from "@/components/ui/jalali-month";
import { usePopover } from "@/components/ui/use-popover";
import { dateToJalali, formatDateLongFa, formatTimeFa, formatWeekdayDateFa } from "@/lib/date-fa";

// One shared one-second ticker for every subscriber.
function subscribe(onTick: () => void) {
  const id = window.setInterval(onTick, 1000);
  return () => window.clearInterval(id);
}
const nowSeconds = () => Math.floor(Date.now() / 1000);

/** Live Tehran time + Shamsi date in the header; click opens a month calendar. */
export function HeaderClock() {
  // null on the server: the time is rendered only in the browser (no hydration mismatch).
  const seconds = useSyncExternalStore(subscribe, nowSeconds, () => null);
  const { open, setOpen, ref } = usePopover();
  const [view, setView] = useState<MonthView>(() => dateToJalali(new Date()));

  if (seconds === null) return <div className="h-9 w-24 md:w-52" aria-hidden />;
  const now = new Date(seconds * 1000);
  const today = dateToJalali(now);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          setView(today);
          setOpen(!open);
        }}
        aria-expanded={open}
        aria-label={`تقویم — امروز ${formatWeekdayDateFa(now)}`}
        className="flex h-9 items-center gap-2 rounded-lg border border-border px-2.5 text-sm hover:bg-surface-muted"
        data-testid="header-clock"
      >
        <ClockIcon className="size-4 text-muted-foreground" aria-hidden />
        <span className="font-medium tabular-nums">{formatTimeFa(now)}</span>
        <span className="hidden h-4 w-px bg-border md:block" aria-hidden />
        <CalendarIcon className="hidden size-4 text-muted-foreground md:block" aria-hidden />
        <span className="hidden text-muted-foreground md:block">{formatDateLongFa(now)}</span>
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="تقویم"
          className="absolute end-0 z-40 mt-1 w-72 rounded-lg border border-border bg-surface p-3 shadow-lg"
        >
          <p className="mb-3 border-b border-border pb-2 text-center text-sm font-medium">
            {formatWeekdayDateFa(now)}
          </p>
          <JalaliMonth view={view} onViewChange={setView} />
          <button
            type="button"
            className="mt-2 text-xs text-primary hover:underline"
            onClick={() => setView(today)}
          >
            امروز
          </button>
        </div>
      )}
    </div>
  );
}
