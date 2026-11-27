"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronDownIcon, ChevronLeftIcon, SearchIcon } from "@/components/ui/icons";
import { fieldClass } from "@/components/ui/input";
import { searchKey, toPersianDigits } from "@/lib/normalize";
import { cn } from "@/lib/utils";
import { structureHref } from "@/modules/positions/paths";
import type { OrgUnitDto } from "../schema";

type Node = OrgUnitDto & { children: Node[] };

function buildTree(units: OrgUnitDto[]): Node[] {
  const nodes = new Map(units.map((u) => [u.id, { ...u, children: [] as Node[] }]));
  const roots: Node[] = [];
  for (const n of nodes.values()) {
    const parent = n.parentId ? nodes.get(n.parentId) : undefined;
    (parent ? parent.children : roots).push(n);
  }
  return roots;
}

/** Ids of `id` and all its ancestors. */
function lineage(units: OrgUnitDto[], id: string | null): Set<string> {
  const byId = new Map(units.map((u) => [u.id, u]));
  const out = new Set<string>();
  for (
    let cur = id ? byId.get(id) : undefined;
    cur;
    cur = cur.parentId ? byId.get(cur.parentId) : undefined
  ) {
    out.add(cur.id);
  }
  return out;
}

/**
 * Collapsible organisation tree; each node links to the structure page with that unit selected.
 * Searching shows matching units with their ancestors, all expanded.
 */
export function OrgTree({ units, selectedId }: { units: OrgUnitDto[]; selectedId: string | null }) {
  const roots = useMemo(() => buildTree(units), [units]);
  const [open, setOpen] = useState<Set<string>>(() => lineage(units, selectedId));
  // Navigating elsewhere (cards, breadcrumbs) also opens the path to the new selection.
  const [shownFor, setShownFor] = useState(selectedId);
  if (shownFor !== selectedId) {
    setShownFor(selectedId);
    setOpen((prev) => new Set([...prev, ...lineage(units, selectedId)]));
  }
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = searchKey(query.trim());
    if (!q) return null;
    const keep = new Set<string>();
    for (const u of units) {
      if (searchKey(u.name).includes(q) || searchKey(u.shortName).includes(q)) {
        for (const id of lineage(units, u.id)) keep.add(id);
      }
    }
    return keep;
  }, [query, units]);

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const render = (nodes: Node[], depth: number) => (
    <ul className={cn("flex flex-col", depth > 0 && "ms-3 border-s border-border ps-1")}>
      {nodes
        .filter((n) => !visible || visible.has(n.id))
        .map((n) => {
          const expanded = visible ? true : open.has(n.id);
          return (
            <li key={n.id}>
              <div
                className={cn(
                  "group flex items-center gap-1 rounded-lg pe-2 text-sm",
                  n.id === selectedId ? "bg-primary/10 font-medium text-primary" : "hover:bg-surface-muted",
                )}
              >
                {n.children.length ? (
                  <button
                    type="button"
                    onClick={() => toggle(n.id)}
                    className="flex size-7 shrink-0 items-center justify-center text-muted-foreground"
                    aria-label={expanded ? `بستن ${n.name}` : `باز کردن ${n.name}`}
                    aria-expanded={expanded}
                  >
                    {expanded ? (
                      <ChevronDownIcon className="size-4" />
                    ) : (
                      <ChevronLeftIcon className="size-4" />
                    )}
                  </button>
                ) : (
                  <span className="size-7 shrink-0" />
                )}
                <Link
                  href={structureHref(n.id)}
                  className={cn(
                    "min-w-0 flex-1 truncate py-1.5",
                    !n.isActive && "text-muted-foreground line-through",
                  )}
                  aria-current={n.id === selectedId ? "page" : undefined}
                  title={n.kindLabel}
                >
                  {n.name}
                </Link>
                {n.seatCount > 0 && (
                  <span className="text-xs tabular-nums text-muted-foreground" title="ظرفیت پست‌های این واحد">
                    {toPersianDigits(n.seatCount)}
                  </span>
                )}
              </div>
              {expanded && n.children.length > 0 && render(n.children, depth + 1)}
            </li>
          );
        })}
    </ul>
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <SearchIcon
          className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground"
          aria-hidden
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="جست‌وجوی واحد…"
          aria-label="جست‌وجو در ساختار سازمانی"
          className={cn(fieldClass, "h-control ps-9")}
        />
      </div>
      <nav aria-label="ساختار سازمانی" className="max-h-[70vh] overflow-y-auto">
        {roots.length ? (
          render(roots, 0)
        ) : (
          <p className="p-2 text-sm text-muted-foreground">واحدی ثبت نشده است</p>
        )}
        {visible && visible.size === 0 && (
          <p className="p-2 text-sm text-muted-foreground">نتیجه‌ای یافت نشد</p>
        )}
      </nav>
    </div>
  );
}
