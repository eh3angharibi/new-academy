import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Label } from "./input";

type FormFieldProps = {
  /** Field name; used for the id and for scroll-to-first-error. */
  name: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  children: (a11y: {
    id: string;
    name: string;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
  }) => ReactNode;
};

/** Label + control + hint + error, with consistent spacing and a11y wiring. */
export function FormField({ name, label, required, error, hint, className, children }: FormFieldProps) {
  const id = `field-${name.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div
      className={cn("flex flex-col gap-1.5", className)}
      data-field={name}
      data-invalid={!!error || undefined}
    >
      <Label htmlFor={id}>
        {label}
        {required && (
          <span className="ms-1 text-danger" aria-hidden>
            *
          </span>
        )}
      </Label>
      {children({ id, name, "aria-invalid": !!error, "aria-describedby": describedBy })}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Scrolls to and focuses the first field marked invalid inside `root`. */
export function scrollToFirstError(root: ParentNode = document) {
  requestAnimationFrame(() => {
    const el = root.querySelector<HTMLElement>("[data-invalid]");
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.querySelector<HTMLElement>("input, textarea, select, button")?.focus({ preventScroll: true });
  });
}

/** Responsive grid for form fields. */
export function FormGrid({ children, cols = 2 }: { children: ReactNode; cols?: 1 | 2 | 3 }) {
  return (
    <div
      className={cn(
        "grid gap-4",
        cols === 2 && "md:grid-cols-2",
        cols === 3 && "md:grid-cols-2 xl:grid-cols-3",
      )}
    >
      {children}
    </div>
  );
}
