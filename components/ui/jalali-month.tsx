"use client";

import {
  JALALI_MONTHS,
  JALALI_WEEKDAYS,
  dateToJalali,
  jalaliMonthLength,
  jalaliToDate,
  type JalaliDate,
} from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { cn } from "@/lib/utils";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

export type MonthView = { jy: number; jm: number };

export function shiftMonth(view: MonthView, delta: number): MonthView {
  const m = view.jm + delta;
  return { jy: view.jy + Math.floor((m - 1) / 12), jm: ((((m - 1) % 12) + 12) % 12) + 1 };
}

type Props = {
  view: MonthView;
  onViewChange: (view: MonthView) => void;
  /** Highlighted (selected) day, if any. */
  selected?: JalaliDate | null;
  /** When given, days are buttons; otherwise the calendar is read-only. */
  onPick?: (day: JalaliDate) => void;
};

/** One Shamsi month: header with month/year navigation and the day grid (Saturday first). */
export function JalaliMonth({ view, onViewChange, selected, onPick }: Props) {
  const today = dateToJalali(new Date());
  const firstWeekday = (jalaliToDate({ ...view, jd: 1 }).getUTCDay() + 1) % 7; // Saturday = 0
  const days = jalaliMonthLength(view.jy, view.jm);
  const cells: (number | null)[] = [
    ...Array<null>(firstWeekday).fill(null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];
  const isSame = (a: JalaliDate | null | undefined, d: number) =>
    !!a && a.jy === view.jy && a.jm === view.jm && a.jd === d;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          className="rounded p-1 hover:bg-surface-muted"
          aria-label="ماه قبل"
          onClick={() => onViewChange(shiftMonth(view, -1))}
        >
          <ChevronRightIcon className="size-4" />
        </button>
        <div className="flex items-center gap-1 text-sm font-medium">
          <span>{JALALI_MONTHS[view.jm - 1]}</span>
          <input
            aria-label="سال"
            className="w-16 rounded border border-border bg-transparent text-center tabular-nums"
            value={toPersianDigits(view.jy)}
            onChange={(e) => {
              const y = Number(e.target.value.replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))));
              if (y > 1200 && y < 1600) onViewChange({ ...view, jy: y });
            }}
          />
        </div>
        <button
          type="button"
          className="rounded p-1 hover:bg-surface-muted"
          aria-label="ماه بعد"
          onClick={() => onViewChange(shiftMonth(view, 1))}
        >
          <ChevronLeftIcon className="size-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {JALALI_WEEKDAYS.map((w) => (
          <span key={w} className="py-1 text-muted-foreground">
            {w}
          </span>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <span key={`e${i}`} />;
          const cls = cn(
            "rounded py-1.5 tabular-nums",
            // Friday (last column) is the weekend.
            i % 7 === 6 && "text-danger",
            isSame(today, d) && "ring-1 ring-primary font-bold",
            isSame(selected, d) && "bg-primary text-primary-foreground",
          );
          return onPick ? (
            <button
              key={d}
              type="button"
              onClick={() => onPick({ ...view, jd: d })}
              className={cn(cls, isSame(selected, d) ? "hover:bg-secondary" : "hover:bg-surface-muted")}
            >
              {toPersianDigits(d)}
            </button>
          ) : (
            <span key={d} className={cls} aria-current={isSame(today, d) ? "date" : undefined}>
              {toPersianDigits(d)}
            </span>
          );
        })}
      </div>
    </div>
  );
}
