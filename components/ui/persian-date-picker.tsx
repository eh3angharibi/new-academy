"use client";

import { useState } from "react";
import {
  dateToJalali,
  formatJalaliString,
  jalaliToDate,
  parseJalaliString,
  type JalaliDate,
} from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { cn } from "@/lib/utils";
import { CalendarIcon, CloseIcon } from "./icons";
import { fieldClass } from "./input";
import { JalaliMonth, type MonthView } from "./jalali-month";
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
  const [view, setView] = useState<MonthView>(current ?? today);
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
          className={cn(fieldClass, "h-control pe-16 tabular-nums")}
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
          <JalaliMonth
            view={view}
            onViewChange={setView}
            selected={current}
            onPick={(j) => {
              onChange(isoOf(j));
              setText(null);
              setOpen(false);
            }}
          />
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
