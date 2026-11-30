import Link from "next/link";
import { LinkButton } from "@/components/ui/button";
import { DownloadIcon, FileIcon, LinkIcon, SearchIcon, ViewIcon } from "@/components/ui/icons";
import { fieldClass } from "@/components/ui/input";
import { Badge, Card } from "@/components/ui/layout";
import { formatDateFa } from "@/lib/date-fa";
import { formatFileSize } from "@/lib/file-types";
import { toPersianDigits } from "@/lib/normalize";
import { cn } from "@/lib/utils";
import { CONTENT_SORTS, contentKindOf, MY_CONTENT_API, MY_CONTENT_HREF } from "../kinds";
import type { MyContentDto } from "../schema";

/** One publication card: cover, title, kind, summary, meta and view / download. */
export function ContentCard({ c }: { c: MyContentDto }) {
  const fileUrl = `${MY_CONTENT_API}/${c.id}/file`;
  const by = [c.author, c.publisher].filter(Boolean).join(" · ");
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex gap-3">
        {c.hasCover ? (
          // eslint-disable-next-line @next/next/no-img-element -- served by the access-checked route
          <img
            src={`${MY_CONTENT_API}/${c.id}/cover`}
            alt={`جلد «${c.title}»`}
            loading="lazy"
            className="h-32 w-24 shrink-0 rounded-md border border-border object-cover"
          />
        ) : (
          <span className="flex h-32 w-24 shrink-0 items-center justify-center rounded-md bg-surface-muted text-muted-foreground">
            <FileIcon className="size-8" aria-hidden />
          </span>
        )}
        <div className="flex min-w-0 flex-col gap-1.5">
          <h3 className="font-bold leading-7">{c.title}</h3>
          <span className="flex flex-wrap gap-1">
            <Badge tone={contentKindOf(c.kind).tone}>{c.kindLabel}</Badge>
            {c.category && <Badge>{c.category}</Badge>}
          </span>
          {by && <span className="text-xs text-muted-foreground">{by}</span>}
          <span className="text-xs text-muted-foreground">
            {[
              c.publishedOn && formatDateFa(c.publishedOn),
              c.issueNo && `شماره‌ی ${c.issueNo}`,
              c.file && `PDF · ${formatFileSize(c.file.size)}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </div>
      </div>
      {c.summary && <p className="line-clamp-3 text-sm leading-7 text-muted-foreground">{c.summary}</p>}
      {c.tags.length > 0 && (
        <span className="flex flex-wrap gap-1 text-xs text-muted-foreground">
          {c.tags.map((t) => (
            <span key={t}>#{t}</span>
          ))}
        </span>
      )}
      <div className="mt-auto flex flex-wrap gap-2">
        {c.file && (
          <>
            <LinkButton href={fileUrl} target="_blank" rel="noopener" size="sm" icon={<ViewIcon />}>
              مشاهده
            </LinkButton>
            <LinkButton href={`${fileUrl}?download=1`} size="sm" variant="outline" icon={<DownloadIcon />}>
              دانلود
            </LinkButton>
          </>
        )}
        {c.externalUrl && (
          <LinkButton
            href={c.externalUrl}
            target="_blank"
            rel="noopener noreferrer nofollow"
            size="sm"
            variant="outline"
            icon={<LinkIcon />}
          >
            پیوند بیرونی
          </LinkButton>
        )}
      </div>
    </Card>
  );
}

type Filters = { q: string; kind: string; category: string; sort: string };

/** GET search form — works without JavaScript; filters live in the URL. */
export function ContentFilters({
  f,
  kinds,
  categories,
}: {
  f: Filters;
  kinds: string[];
  categories: string[];
}) {
  const select = cn(fieldClass, "h-10");
  return (
    <form
      method="get"
      action={MY_CONTENT_HREF}
      className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto]"
    >
      <input
        name="q"
        defaultValue={f.q}
        placeholder="جست‌وجو در عنوان و خلاصه"
        aria-label="جست‌وجو"
        className={cn(fieldClass, "h-10")}
      />
      <select name="kind" defaultValue={f.kind} aria-label="نوع محتوا" className={select}>
        <option value="">همه‌ی انواع</option>
        {kinds.map((k) => (
          <option key={k} value={k}>
            {contentKindOf(k).label}
          </option>
        ))}
      </select>
      <select name="category" defaultValue={f.category} aria-label="دسته" className={select}>
        <option value="">همه‌ی دسته‌ها</option>
        {categories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <select name="sort" defaultValue={f.sort} aria-label="مرتب‌سازی" className={select}>
        {CONTENT_SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <button
        type="submit"
        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-secondary"
      >
        <SearchIcon className="size-4" aria-hidden />
        جست‌وجو
      </button>
    </form>
  );
}

/** «قبلی · صفحه‌ی ۲ از ۵ · بعدی» keeping the filters. */
export function Pager({ f, page, pages }: { f: Filters; page: number; pages: number }) {
  if (pages < 2) return null;
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
    q.set("page", String(p));
    return `${MY_CONTENT_HREF}?${q}`;
  };
  const link = "rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-surface-muted";
  return (
    <nav aria-label="صفحه‌بندی" className="mt-4 flex items-center justify-center gap-3">
      {page > 1 && (
        <Link className={link} href={href(page - 1)}>
          قبلی
        </Link>
      )}
      <span className="text-sm text-muted-foreground">
        صفحه‌ی {toPersianDigits(page)} از {toPersianDigits(pages)}
      </span>
      {page < pages && (
        <Link className={link} href={href(page + 1)}>
          بعدی
        </Link>
      )}
    </nav>
  );
}
