import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/*
 * Static tables (matrices, grids, report rows) that are not a `DataTable` list. The cell look
 * (padding, header tone, row borders) lives in `.ui-table` in app/globals.css, shared with
 * DataTable, so the markup stays plain <thead>/<th>/<td> and cell utilities still override it.
 */

/** Bordered box that scrolls a wide table sideways inside itself (never the page on mobile). */
export function TableFrame({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("overflow-x-auto rounded-lg border border-border bg-surface", className)} {...props} />
  );
}

export function Table({ className, ...props }: ComponentProps<"table">) {
  return <table className={cn("ui-table", className)} {...props} />;
}
