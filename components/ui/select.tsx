"use client";

import { useMemo, useState } from "react";
import { normalizePersianText, toEnglishDigits } from "@/lib/normalize";
import { cn } from "@/lib/utils";
import { CheckIcon, ChevronDownIcon, CloseIcon, SearchIcon } from "./icons";
import { fieldClass } from "./input";
import { usePopover } from "./use-popover";

export type SelectOption = { value: string; label: string; disabled?: boolean };

type BaseProps = {
  id?: string;
  name?: string;
  options: readonly SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

type SingleProps = BaseProps & {
  multiple?: false;
  value: string | null;
  onChange: (value: string | null) => void;
  clearable?: boolean;
};

type MultiProps = BaseProps & {
  multiple: true;
  value: string[];
  onChange: (value: string[]) => void;
};

const searchKey = (s: string) => normalizePersianText(toEnglishDigits(s)).toLowerCase();

/** Searchable single/multi select. Search ignores Arabic/Persian letter variants. */
export function Select(props: SingleProps | MultiProps) {
  const { options, placeholder = "انتخاب کنید", disabled, className, id, name } = props;
  const { open, setOpen, ref } = usePopover();
  const [query, setQuery] = useState("");

  const selected = useMemo(
    () => new Set(props.multiple ? props.value : props.value ? [props.value] : []),
    [props.multiple, props.value],
  );
  const filtered = useMemo(() => {
    const q = searchKey(query);
    return q ? options.filter((o) => searchKey(o.label).includes(q)) : options;
  }, [options, query]);

  const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? v;

  const choose = (v: string) => {
    if (props.multiple) {
      const next = selected.has(v) ? props.value.filter((x) => x !== v) : [...props.value, v];
      props.onChange(next);
    } else {
      props.onChange(v);
      setOpen(false);
      setQuery("");
    }
  };

  const summary = props.multiple ? (
    props.value.length ? (
      <span className="flex flex-wrap gap-1">
        {props.value.map((v) => (
          <span
            key={v}
            className="inline-flex items-center gap-1 rounded bg-primary/10 px-1.5 py-0.5 text-xs text-secondary"
          >
            {labelOf(v)}
            <span
              role="button"
              tabIndex={-1}
              aria-label={`حذف ${labelOf(v)}`}
              onClick={(e) => {
                e.stopPropagation();
                choose(v);
              }}
            >
              <CloseIcon className="size-3" />
            </span>
          </span>
        ))}
      </span>
    ) : null
  ) : props.value ? (
    <span className="truncate">{labelOf(props.value)}</span>
  ) : null;

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        id={id}
        name={name}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        data-invalid={props["aria-invalid"] || undefined}
        aria-describedby={props["aria-describedby"]}
        onClick={() => setOpen(!open)}
        className={cn(fieldClass, "flex min-h-10 items-center justify-between gap-2 py-1.5 text-start")}
      >
        {summary ?? <span className="text-muted-foreground/70">{placeholder}</span>}
        <span className="flex items-center gap-1 text-muted-foreground">
          {!props.multiple && props.clearable && props.value && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="پاک کردن"
              onClick={(e) => {
                e.stopPropagation();
                props.onChange(null);
              }}
            >
              <CloseIcon className="size-4" />
            </span>
          )}
          <ChevronDownIcon className="size-4" />
        </span>
      </button>
      {open && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-border bg-surface shadow-lg">
          <div className="flex items-center gap-2 border-b border-border px-3">
            <SearchIcon className="size-4 text-muted-foreground" aria-hidden />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جست‌وجو…"
              className="h-9 w-full bg-transparent text-sm outline-none"
              aria-label="جست‌وجو در گزینه‌ها"
            />
          </div>
          <ul
            role="listbox"
            aria-multiselectable={props.multiple || undefined}
            className="max-h-64 overflow-auto py-1"
          >
            {filtered.length === 0 && (
              <li className="px-3 py-2 text-sm text-muted-foreground">موردی یافت نشد</li>
            )}
            {filtered.map((o) => (
              <li
                key={o.value}
                role="option"
                aria-selected={selected.has(o.value)}
                aria-disabled={o.disabled || undefined}
                onClick={() => !o.disabled && choose(o.value)}
                className={cn(
                  "flex cursor-pointer items-center justify-between px-3 py-2 text-sm hover:bg-surface-muted",
                  selected.has(o.value) && "font-medium text-primary",
                  o.disabled && "cursor-not-allowed opacity-50",
                )}
              >
                {o.label}
                {selected.has(o.value) && <CheckIcon className="size-4" aria-hidden />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
