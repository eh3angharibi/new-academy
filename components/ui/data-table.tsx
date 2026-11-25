"use client";

import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import { useMemo, useState, type ReactNode } from "react";
import { csvFileName, toCsv } from "@/lib/csv";
import { searchKey, toPersianDigits } from "@/lib/normalize";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Modal } from "./modal";
import { EmptyState } from "./states";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  DownloadIcon,
  SearchIcon,
  SortAscIcon,
  SortDescIcon,
  SortIcon,
} from "./icons";
import { fieldClass } from "./input";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Plain value for CSV export; defaults to the accessor value. `false` excludes the column. */
    csv?: ((row: TData) => unknown) | false;
    /** Header text used in CSV when `header` is not a string. */
    label?: string;
    className?: string;
    /** The row's main field (e.g. the person's name); clicking it opens the details popup. */
    primary?: boolean;
  }
}

type DataTableProps<T> = {
  columns: ColumnDef<T, unknown>[];
  data: T[];
  /** Base file name for CSV export; omit to hide the export button. */
  exportName?: string;
  searchPlaceholder?: string;
  toolbar?: ReactNode;
  emptyMessage?: string;
  pageSize?: number;
  getRowId?: (row: T) => string;
  /** Prepends a «ردیف» column numbering rows in their displayed order (across pages). */
  rowNumbers?: boolean;
  /**
   * Details popup opened by clicking the row's main field (the column with `meta.primary`,
   * otherwise the first data column). Every list should provide one (see docs/DECISIONS.md).
   */
  details?: DataTableDetails<T>;
};

export type DataTableDetails<T> = {
  title: (row: T) => ReactNode;
  description?: (row: T) => ReactNode;
  render: (row: T) => ReactNode;
  /** Buttons under the details (e.g. «ویرایش», «صفحه‌ی کامل»). */
  footer?: (row: T) => ReactNode;
};

function rowNumberColumn<T>(): ColumnDef<T, unknown> {
  return {
    id: "rowNumber",
    header: "ردیف",
    enableSorting: false,
    enableGlobalFilter: false,
    meta: { csv: false, className: "w-14 tabular-nums text-muted-foreground" },
    cell: ({ row, table }) => {
      const { pageIndex, pageSize } = table.getState().pagination;
      return toPersianDigits(pageIndex * pageSize + table.getRowModel().rows.indexOf(row) + 1);
    },
  };
}

/** The one table used across the app: sort, search, paginate, export CSV. */
export function DataTable<T>({
  columns,
  data,
  exportName,
  searchPlaceholder = "جست‌وجو…",
  toolbar,
  emptyMessage = "هنوز موردی ثبت نشده است",
  pageSize = 20,
  getRowId,
  rowNumbers = false,
  details,
}: DataTableProps<T>) {
  const [detail, setDetail] = useState<T | null>(null);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");

  const allColumns = useMemo<ColumnDef<T, unknown>[]>(
    () => (rowNumbers ? [rowNumberColumn<T>(), ...columns] : columns),
    [columns, rowNumbers],
  );

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table is the chosen table engine
  const table = useReactTable({
    data,
    columns: allColumns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: (row, columnId, filter) => searchKey(row.getValue(columnId)).includes(searchKey(filter)),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowId,
    initialState: { pagination: { pageSize } },
  });

  const exportCsv = useMemo(
    () => () => {
      const cols = table
        .getAllLeafColumns()
        .filter((c) => c.columnDef.meta?.csv !== false && c.id !== "actions");
      const csv = toCsv(
        table.getFilteredRowModel().rows,
        cols.map((c) => ({
          header:
            c.columnDef.meta?.label ?? (typeof c.columnDef.header === "string" ? c.columnDef.header : c.id),
          value: (row) => {
            const fn = c.columnDef.meta?.csv;
            return typeof fn === "function" ? fn(row.original) : row.getValue(c.id);
          },
        })),
      );
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const a = Object.assign(document.createElement("a"), {
        href: url,
        download: csvFileName(exportName ?? "export"),
      });
      a.click();
      URL.revokeObjectURL(url);
    },
    [table, exportName],
  );

  const primaryId = useMemo(() => {
    if (!details) return null;
    const cols = table.getAllLeafColumns();
    const marked = cols.find((c) => c.columnDef.meta?.primary);
    return (marked ?? cols.find((c) => c.id !== "rowNumber" && c.id !== "actions"))?.id ?? null;
  }, [table, details]);

  const { pageIndex } = table.getState().pagination;
  const pageCount = table.getPageCount();
  const total = table.getFilteredRowModel().rows.length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <SearchIcon
            className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground"
            aria-hidden
          />
          <input
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label="جست‌وجو در جدول"
            className={cn(fieldClass, "h-10 ps-9")}
          />
        </div>
        <div className="ms-auto flex flex-wrap items-center gap-2">
          {toolbar}
          {exportName && (
            <Button
              variant="outline"
              size="sm"
              icon={<DownloadIcon />}
              onClick={exportCsv}
              disabled={total === 0}
            >
              خروجی CSV
            </Button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-surface">
        <table className="w-full min-w-max text-sm">
          <thead className="bg-surface-muted text-muted-foreground">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => {
                  const sorted = h.column.getIsSorted();
                  return (
                    <th
                      key={h.id}
                      className={cn("px-3 py-2.5 text-start font-medium", h.column.columnDef.meta?.className)}
                    >
                      {h.isPlaceholder ? null : h.column.getCanSort() ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1"
                          onClick={h.column.getToggleSortingHandler()}
                        >
                          {flexRender(h.column.columnDef.header, h.getContext())}
                          {sorted === "asc" ? (
                            <SortAscIcon className="size-3.5" />
                          ) : sorted === "desc" ? (
                            <SortDescIcon className="size-3.5" />
                          ) : (
                            <SortIcon className="size-3.5 opacity-40" />
                          )}
                        </button>
                      ) : (
                        flexRender(h.column.columnDef.header, h.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-t border-border hover:bg-surface-muted/50">
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={cn("px-3 py-2.5 align-middle", cell.column.columnDef.meta?.className)}
                  >
                    {cell.column.id === primaryId ? (
                      <button
                        type="button"
                        className="text-start font-medium text-primary underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
                        title="نمایش جزئیات"
                        onClick={() => setDetail(row.original)}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </button>
                    ) : (
                      flexRender(cell.column.columnDef.cell, cell.getContext())
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {total === 0 && <EmptyState title={globalFilter ? "نتیجه‌ای یافت نشد" : emptyMessage} />}
      </div>

      {pageCount > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <span>
            {toPersianDigits(total)} مورد — صفحه‌ی {toPersianDigits(pageIndex + 1)} از{" "}
            {toPersianDigits(pageCount)}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon"
              aria-label="صفحه‌ی اول"
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronsRightIcon />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="صفحه‌ی قبل"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronRightIcon />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="صفحه‌ی بعد"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="صفحه‌ی آخر"
              onClick={() => table.setPageIndex(pageCount - 1)}
              disabled={!table.getCanNextPage()}
            >
              <ChevronsLeftIcon />
            </Button>
          </div>
        </div>
      )}
      {details && (
        <Modal
          open={detail !== null}
          onClose={() => setDetail(null)}
          title={detail ? details.title(detail) : ""}
          description={detail && details.description ? details.description(detail) : undefined}
          footer={detail && details.footer ? details.footer(detail) : undefined}
        >
          {detail && details.render(detail)}
        </Modal>
      )}
    </div>
  );
}
