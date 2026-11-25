import Link from "next/link";
import { Badge } from "@/components/ui/layout";
import { DownloadIcon, FileIcon } from "@/components/ui/icons";
import { formatDateFa } from "@/lib/date-fa";
import { formatFileSize } from "@/lib/file-types";
import { toPersianDigits } from "@/lib/normalize";
import { AC_HREF, detailedReportHref, recommendationOf } from "@/modules/assessment-centers/kinds";
import type { AssessmentEntry, ProfileRow, ReportCard } from "../schema";

const fa = (n: number | null) => (n === null ? "—" : toPersianDigits(n));

export const recommendationBadge = (e: Pick<AssessmentEntry, "recommendation">) => {
  if (!e.recommendation) return null;
  const r = recommendationOf(e.recommendation);
  return <Badge tone={r.tone}>{r.label}</Badge>;
};

/** Headline numbers of the latest finalized result. */
export function KpiTiles({ e }: { e: AssessmentEntry }) {
  const tiles = [
    { label: "نتیجه‌ی نهایی", value: fa(e.finalScore), strong: true },
    { label: "نمره‌ی کانون", value: fa(e.centerScore) },
    { label: "نمره‌ی کانون روانشناسی", value: fa(e.psychologyScore) },
    { label: "توسعه‌پذیری", value: fa(e.developabilityScore) },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((t) => (
        <div
          key={t.label}
          className="flex flex-col gap-1 rounded-xl border border-border bg-surface-muted p-4"
        >
          <span className="text-xs text-muted-foreground">{t.label}</span>
          <span className={`tabular-nums font-bold ${t.strong ? "text-3xl text-primary" : "text-2xl"}`}>
            {t.value}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Strongest / middle / weakest competency cards. */
export function Highlights({ h }: { h: ReportCard["highlights"] }) {
  const cards: { label: string; row: ProfileRow | null }[] = [
    { label: "بهترین شایستگی", row: h.best },
    { label: "شایستگی میانه", row: h.middle },
    { label: "ضعیف‌ترین شایستگی", row: h.weakest },
  ];
  if (!h.best) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {cards
        .filter((c) => c.row)
        .map((c) => (
          <div key={c.label} className="flex flex-col gap-1 rounded-xl border border-border p-4">
            <span className="text-xs text-muted-foreground">{c.label}</span>
            <span className="font-medium">
              {c.row!.name}
              {c.row!.level ? ` (${c.row!.level})` : ""}
            </span>
            <span className="text-xs tabular-nums text-muted-foreground">
              امتیاز: {fa(c.row!.score)}
              {c.row!.expectedScore !== null ? ` · مورد انتظار: ${fa(c.row!.expectedScore)}` : ""}
            </span>
          </div>
        ))}
    </div>
  );
}

/** Opinions and narrative of the integration session. */
export function Opinions({ e }: { e: AssessmentEntry }) {
  const blocks = [
    ["نقاط قوت", e.strengths],
    ["زمینه‌های توسعه", e.developmentAreas],
    ["نظر تخصصی مرکز رشد", e.growthCenterOpinion],
    ["نظر خبره‌ی کانون", e.centerExpertOpinion],
  ].filter(([, v]) => v);
  if (!blocks.length) return <p className="text-sm text-muted-foreground">نظری ثبت نشده است.</p>;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {blocks.map(([label, value]) => (
        <div key={label} className="rounded-xl border border-border p-4">
          <span className="text-xs text-muted-foreground">{label}</span>
          <p className="mt-1 whitespace-pre-line text-sm leading-7">{value}</p>
        </div>
      ))}
    </div>
  );
}

/** Every centre the person took part in. */
export function AssessmentHistory({ rows }: { rows: AssessmentEntry[] }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">در کانونی شرکت نکرده است.</p>;
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="bg-surface-muted text-xs text-muted-foreground">
          <tr>
            {["کانون", "سمت هدف", "وضعیت", "نتیجه‌ی نهایی", "توصیه", "تاریخ نهایی‌سازی"].map((h) => (
              <th key={h} className="p-2 text-start font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.candidateId} className="border-t border-border">
              <td className="p-2">
                <Link href={`${AC_HREF}/${r.center.id}`} className="text-primary hover:underline">
                  {r.center.title}
                </Link>
                <span className="ms-1 text-xs text-muted-foreground" dir="ltr">
                  {r.center.code}
                </span>
              </td>
              <td className="p-2">{r.target}</td>
              <td className="p-2">{r.statusLabel}</td>
              <td className="p-2 tabular-nums">{fa(r.finalScore)}</td>
              <td className="p-2">{recommendationBadge(r) ?? "—"}</td>
              <td className="p-2 tabular-nums">{r.finalizedAt ? formatDateFa(r.finalizedAt) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * «کارنامه به تفصیل» (D-818): the detailed report (Word / PDF) of each centre, for download;
 * without one, a link to the scoring page where it is uploaded.
 */
export function DetailedReports({ rows }: { rows: AssessmentEntry[] }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">در کانونی شرکت نکرده است.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((r) => (
        <li
          key={r.candidateId}
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface-muted text-primary [&_svg]:size-5">
              <FileIcon />
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium">{r.center.title}</span>
              <span className="truncate text-xs text-muted-foreground">
                {r.detailedReport
                  ? `${r.detailedReport.name} · ${formatFileSize(r.detailedReport.size)}${
                      r.detailedReport.attachedAt ? ` · ${formatDateFa(r.detailedReport.attachedAt)}` : ""
                    }`
                  : "کارنامه‌ی تفصیلی هنوز بارگذاری نشده است"}
              </span>
            </div>
          </div>
          {r.detailedReport ? (
            <a
              href={detailedReportHref(r.candidateId)}
              className="no-print inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-secondary [&_svg]:size-4"
            >
              <DownloadIcon />
              دانلود
            </a>
          ) : (
            <Link
              href={`${AC_HREF}/${r.center.id}/candidates/${r.candidateId}/integration`}
              className="no-print text-xs text-primary hover:underline"
            >
              بارگذاری در صفحه‌ی نمره‌ها
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
