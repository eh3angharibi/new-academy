"use client";

import { useState } from "react";
import {
  JALALI_MONTHS,
  JALALI_WEEKDAYS,
  dateToJalali,
  formatJalaliString,
  jalaliMonthLength,
  jalaliToDate,
  parseJalaliString,
  type JalaliDate,
} from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { cn } from "@/lib/utils";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "./icons";
import { fieldClass } from "./input";
import { usePopover } from "./use-popover";

type Props = {
  id?: string;
  name?: string;
  /** ISO date (YYYY-MM-DD, Gregorian) or null. Stored as UTC midnight. */
  value: string | null;
  onChange: (iso: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

const isoOf = (j: JalaliDate) => jalaliToDate(j).toISOString().slice(0, 10);
const fromIso = (iso: string | null): JalaliDate | null =>
  iso ? dateToJalali(new Date(`${iso.slice(0, 10)}T12:00:00Z`)) : null;

/** Shamsi date picker; accepts typing «۱۴۰۳/۰۵/۰۹» or picking from the calendar. */
export function PersianDatePicker({ value, onChange, placeholder = "۱۴۰۳/۰۱/۰۱", disabled, ...a11y }: Props) {
  const { open, setOpen, ref } = usePopover();
  const current = fromIso(value);
  const today = dateToJalali(new Date());
  const [view, setView] = useState<{ jy: number; jm: number }>(current ?? today);
  const [text, setText] = useState<string | null>(null);

  const shown = text ?? (current ? toPersianDigits(formatJalaliString(current)) : "");

  const commitText = () => {
    if (text === null) return;
    if (text.trim() === "") onChange(null);
    else {
      const j = parseJalaliString(text);
      if (j) {
        onChange(isoOf(j));
        setView(j);
      }
    }
    setText(null);
  };

  const move = (delta: number) => {
    const m = view.jm + delta;
    setView({ jy: view.jy + Math.floor((m - 1) / 12), jm: ((((m - 1) % 12) + 12) % 12) + 1 });
  };

  const firstWeekday = (jalaliToDate({ ...view, jd: 1 }).getUTCDay() + 1) % 7; // Saturday = 0
  const days = jalaliMonthLength(view.jy, view.jm);
  const cells: (number | null)[] = [
    ...Array<null>(firstWeekday).fill(null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];

  const isSame = (a: JalaliDate | null, d: number) =>
    !!a && a.jy === view.jy && a.jm === view.jm && a.jd === d;

  return (
    <div ref={ref} className="relative">
      <div className="relative">
        <input
          {...a11y}
          inputMode="numeric"
          disabled={disabled}
          value={shown}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => setText(e.target.value)}
          onBlur={commitText}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commitText();
              setOpen(false);
            }
          }}
          className={cn(fieldClass, "h-10 pe-16 tabular-nums")}
        />
        <span className="absolute inset-y-0 end-2 flex items-center gap-1 text-muted-foreground">
          {value && !disabled && (
            <button type="button" aria-label="پاک کردن تاریخ" onClick={() => onChange(null)}>
              <CloseIcon className="size-4" />
            </button>
          )}
          <button
            type="button"
            aria-label="باز کردن تقویم"
            disabled={disabled}
            onClick={() => setOpen(!open)}
          >
            <CalendarIcon className="size-4" />
          </button>
        </span>
      </div>
      {open && (
        <div
          className="absolute z-30 mt-1 w-72 rounded-lg border border-border bg-surface p-3 shadow-lg"
          role="dialog"
          aria-label="تقویم"
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              className="rounded p-1 hover:bg-surface-muted"
              aria-label="ماه قبل"
              onClick={() => move(-1)}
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
                  if (y > 1200 && y < 1600) setView({ ...view, jy: y });
                }}
              />
            </div>
            <button
              type="button"
              className="rounded p-1 hover:bg-surface-muted"
              aria-label="ماه بعد"
              onClick={() => move(1)}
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
            {cells.map((d, i) =>
              d === null ? (
                <span key={`e${i}`} />
              ) : (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    onChange(isoOf({ ...view, jd: d }));
                    setText(null);
                    setOpen(false);
                  }}
                  className={cn(
                    "rounded py-1.5 tabular-nums hover:bg-surface-muted",
                    isSame(today, d) && "ring-1 ring-primary",
                    isSame(current, d) && "bg-primary text-primary-foreground hover:bg-secondary",
                  )}
                >
                  {toPersianDigits(d)}
                </button>
              ),
            )}
          </div>
          <div className="mt-2 flex justify-between text-xs">
            <button
              type="button"
              className="text-primary hover:underline"
              onClick={() => {
                onChange(isoOf(today));
                setView(today);
                setOpen(false);
              }}
            >
              امروز
            </button>
            <button
              type="button"
              className="text-muted-foreground hover:underline"
              onClick={() => setOpen(false)}
            >
              بستن
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
