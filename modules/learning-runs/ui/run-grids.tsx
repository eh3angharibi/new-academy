"use client";

import type { ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { ResourceForm } from "@/components/form/resource-form";
import { fieldClass } from "@/components/ui/input";
import { formatDateFa } from "@/lib/date-fa";
import { toPersianDigits } from "@/lib/normalize";
import { cn } from "@/lib/utils";
import { ATTENDANCE_STATUSES, DROPPED, LIKERT, RUNS_API, RUNS_HREF } from "../kinds";
import { attendanceSchema, scoresSchema, type EnrollmentDto, type RunDto } from "../schema";

/** A compact native select bound to one grid cell (many per page — no searchable Select). */
function CellSelect({
  name,
  label,
  options,
}: {
  name: string;
  label: string;
  options: readonly { value: string; label: string }[];
}) {
  const { register } = useFormContext();
  return (
    <select {...register(name)} aria-label={label} className={cn(fieldClass, "h-9 min-w-20 px-2 text-xs")}>
      <option value="">—</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** Sticky-first-column grid of people × columns. */
function Grid({
  heads,
  rows,
}: {
  heads: ReactNode[];
  rows: { key: string; name: string; cells: ReactNode[] }[];
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="bg-surface-muted text-xs text-muted-foreground">
          <tr>
            <th className="sticky start-0 bg-surface-muted p-2 text-start font-medium">نام</th>
            {heads.map((h, i) => (
              <th key={i} className="p-2 text-start font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-border">
              <td className="sticky start-0 whitespace-nowrap bg-surface p-2 font-medium">{r.name}</td>
              {r.cells.map((c, i) => (
                <td key={i} className="p-1.5">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const activeOf = (rows: EnrollmentDto[]) => rows.filter((e) => !DROPPED.includes(e.status));
const ATTENDANCE_OPTIONS = ATTENDANCE_STATUSES.map((s) => ({ value: s.value, label: s.label }));

/** Attendance of every active participant in every session (D-905). */
export function AttendanceGrid({ run, rows }: { run: RunDto; rows: EnrollmentDto[] }) {
  const people = activeOf(rows);
  const back = `${RUNS_HREF}/${run.id}`;
  const cells = people.flatMap((e) =>
    run.sessions.map((s) => ({ enrollmentId: e.id, sessionId: s.id, status: e.attendance[s.id] ?? "" })),
  );
  const at = (ei: number, si: number) => `cells.${ei * run.sessions.length + si}.status`;
  return (
    <ResourceForm
      schema={attendanceSchema}
      defaultValues={{ cells }}
      action={{ url: `${RUNS_API}/${run.id}/attendance`, method: "PUT" }}
      redirectTo={back}
      cancelHref={back}
      submitLabel="ذخیره‌ی حضور و غیاب"
    >
      <p className="text-xs text-muted-foreground">
        حاضر و تأخیر حضور حساب می‌شوند؛ غیبت موجه و خانه‌ی خالی در درصد حضور شمرده نمی‌شوند.
      </p>
      <Grid
        heads={run.sessions.map((s, i) => (
          <span key={s.id} className="flex flex-col">
            <span>جلسه‌ی {toPersianDigits(i + 1)}</span>
            <span className="font-normal">{formatDateFa(s.sessionDate)}</span>
          </span>
        ))}
        rows={people.map((e, ei) => ({
          key: e.id,
          name: e.person.fullName,
          cells: run.sessions.map((s, si) => (
            <CellSelect
              key={s.id}
              name={at(ei, si)}
              label={`${e.person.fullName} — جلسه‌ی ${si + 1}`}
              options={ATTENDANCE_OPTIONS}
            />
          )),
        }))}
      />
    </ResourceForm>
  );
}

/** Likert 1..5 of every manual criterion for every active participant. */
export function ScoresGrid({ run, rows }: { run: RunDto; rows: EnrollmentDto[] }) {
  const people = activeOf(rows);
  const manual = run.criteria.filter((c) => c.source === "manual");
  const auto = run.criteria.find((c) => c.source === "attendance");
  const back = `${RUNS_HREF}/${run.id}`;
  const cells = people.flatMap((e) =>
    manual.map((c) => ({
      enrollmentId: e.id,
      key: c.key,
      value: e.scores[c.key] ? String(e.scores[c.key]) : "",
    })),
  );
  const at = (ei: number, ci: number) => `cells.${ei * manual.length + ci}.value`;
  return (
    <ResourceForm
      schema={scoresSchema}
      defaultValues={{ cells }}
      action={{ url: `${RUNS_API}/${run.id}/scores`, method: "PUT" }}
      redirectTo={back}
      cancelHref={back}
      submitLabel="ذخیره‌ی نمره‌ها"
    >
      {auto && (
        <p className="text-xs text-muted-foreground">
          معیار «{auto.label}» خودکار از درصد حضور پر می‌شود و این‌جا نمره نمی‌گیرد.
        </p>
      )}
      <Grid
        heads={[...manual.map((c) => c.label), ...(auto ? [auto.label] : [])]}
        rows={people.map((e, ei) => ({
          key: e.id,
          name: e.person.fullName,
          cells: [
            ...manual.map((c, ci) => (
              <CellSelect
                key={c.key}
                name={at(ei, ci)}
                label={`${e.person.fullName} — ${c.label}`}
                options={LIKERT}
              />
            )),
            ...(auto
              ? [
                  <span key="auto" className="tabular-nums text-muted-foreground">
                    {e.attendancePercent === null ? "—" : `${toPersianDigits(e.attendancePercent)}٪`}
                  </span>,
                ]
              : []),
          ],
        }))}
      />
    </ResourceForm>
  );
}
