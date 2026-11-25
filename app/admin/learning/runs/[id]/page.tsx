import type { ReactNode } from "react";
import { LinkButton } from "@/components/ui/button";
import { AddIcon, BackIcon, CheckIcon, EditIcon, UploadIcon } from "@/components/ui/icons";
import { Card, CardTitle, PageHeader } from "@/components/ui/layout";
import { RUNS_HREF, RUNS_TITLE } from "@/modules/learning-runs/kinds";
import { EnrollmentTable } from "@/modules/learning-runs/ui/enrollment-table";
import { runWithEnrollments } from "@/modules/learning-runs/ui/page-context";
import { RunActions } from "@/modules/learning-runs/ui/run-actions";
import { RunFacts, SessionList } from "@/modules/learning-runs/ui/run-parts";

function Section({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <Card className="mt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <CardTitle className="mb-0">{title}</CardTitle>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </Card>
  );
}

export default async function RunPage({ params }: PageProps<"/admin/learning/runs/[id]">) {
  const { item: run, enrollments } = await runWithEnrollments((await params).id);
  const base = `${RUNS_HREF}/${run.id}`;
  const editable = run.status !== "finished";
  const open = editable && run.status !== "cancelled";
  const hasActive = run.counts.active > 0;
  return (
    <>
      <PageHeader
        title={`${run.course.title} — ${run.title}`}
        description={`${RUNS_TITLE} · ${run.statusLabel}`}
        actions={
          <>
            <LinkButton href={RUNS_HREF} variant="outline" icon={<BackIcon />}>
              {RUNS_TITLE}
            </LinkButton>
            <RunActions r={run} />
          </>
        }
      />
      <Card>
        <RunFacts r={run} />
      </Card>

      <Section
        title="جلسات"
        actions={
          editable && (
            <LinkButton href={`${base}/sessions`} variant="outline" size="sm" icon={<EditIcon />}>
              تعیین جلسات
            </LinkButton>
          )
        }
      >
        <SessionList r={run} />
      </Section>

      <Section
        title="شرکت‌کنندگان"
        actions={
          <>
            {open && (
              <LinkButton href={`${base}/enroll`} size="sm" icon={<AddIcon />}>
                ثبت‌نام افراد
              </LinkButton>
            )}
            {editable && hasActive && run.sessions.length > 0 && (
              <LinkButton href={`${base}/attendance`} variant="outline" size="sm" icon={<CheckIcon />}>
                حضور و غیاب
              </LinkButton>
            )}
            {editable && hasActive && run.criteria.some((c) => c.source === "manual") && (
              <LinkButton href={`${base}/scores`} variant="outline" size="sm" icon={<EditIcon />}>
                ارزشیابی
              </LinkButton>
            )}
            {run.spotPlayer && run.counts.enrolled > 0 && (
              <LinkButton href={`${base}/licenses`} variant="outline" size="sm" icon={<UploadIcon />}>
                لایسنس‌های اسپات‌پلیر
              </LinkButton>
            )}
          </>
        }
      >
        <EnrollmentTable run={run} rows={enrollments} />
      </Section>
    </>
  );
}
