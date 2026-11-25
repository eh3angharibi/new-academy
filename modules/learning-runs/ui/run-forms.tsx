"use client";

import { DateField, NumberField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { RowListField } from "@/components/form/row-list";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import {
  ENROLLMENTS_API,
  ENROLLMENT_SOURCES,
  MANUAL_ENROLLMENT_STATUSES,
  RUNS_API,
  RUNS_HREF,
  enrollmentStatusOf,
  optionsOf,
} from "../kinds";
import {
  enrollmentSchema,
  enrollSchema,
  licensesSchema,
  sessionsSchema,
  type EnrollmentDto,
  type EnrollmentInput,
  type RunDto,
} from "../schema";

const SOURCE_OPTIONS = optionsOf(ENROLLMENT_SOURCES);

/** Add several people to a run at once. */
export function EnrollForm({ runId, people }: { runId: string; people: SelectOption[] }) {
  const back = `${RUNS_HREF}/${runId}`;
  return (
    <ResourceForm
      schema={enrollSchema}
      defaultValues={{ personIds: [], source: "direct" }}
      action={{ url: `${RUNS_API}/${runId}/enrollments`, method: "POST" }}
      redirectTo={back}
      cancelHref={back}
      submitLabel="ثبت‌نام"
    >
      <SelectField
        name="personIds"
        label="افراد"
        required
        multiple
        options={people}
        placeholder="جست‌وجو با نام یا کد ملی…"
        hint="افرادی که در این اجرا ثبت‌نام دارند در فهرست نیستند"
      />
      <SelectField name="source" label="منبع ثبت‌نام" required options={SOURCE_OPTIONS} />
    </ResourceForm>
  );
}

/** One participant: status, source, SpotPlayer licence and note. */
export function EnrollmentForm({ run, item }: { run: RunDto; item: EnrollmentDto }) {
  const back = `${RUNS_HREF}/${run.id}`;
  const graded = item.status === "passed" || item.status === "failed";
  const statuses = graded ? [enrollmentStatusOf(item.status)] : MANUAL_ENROLLMENT_STATUSES;
  return (
    <ResourceForm
      schema={enrollmentSchema}
      defaultValues={{
        status: item.status as EnrollmentInput["status"],
        source: item.source,
        spotPlayerLicense: item.spotPlayerLicense ?? "",
        spotPlayerUrl: item.spotPlayerUrl ?? "",
        note: item.note ?? "",
      }}
      action={{ url: `${ENROLLMENTS_API}/${item.id}`, method: "PUT" }}
      redirectTo={back}
      cancelHref={back}
    >
      <FormGrid>
        <SelectField
          name="status"
          label="وضعیت"
          required
          options={optionsOf(statuses)}
          disabled={graded}
          hint={graded ? "قبول/مردود با «ثبت نتایج» تعیین شده است" : "قبول/مردود با «ثبت نتایج» تعیین می‌شود"}
        />
        <SelectField
          name="source"
          label="منبع ثبت‌نام"
          required
          options={SOURCE_OPTIONS}
          disabled={run.status === "finished"}
        />
      </FormGrid>
      {run.spotPlayer && (
        <FormGrid>
          <TextareaField
            name="spotPlayerLicense"
            label="لایسنس اسپات‌پلیر"
            rows={2}
            hint="کلید لایسنس اختصاصی این نفر؛ در پنل خودش نمایش داده می‌شود"
          />
          <TextField
            name="spotPlayerUrl"
            label="لینک اختصاصی"
            maxLength={1000}
            dir="ltr"
            placeholder="https://"
            hint="لینک پخش/دانلود اختصاصی این نفر (اختیاری)"
          />
        </FormGrid>
      )}
      <TextareaField name="note" label="یادداشت / بازخورد" rows={3} />
    </ResourceForm>
  );
}

/** All sessions of a run in one list (rows keep their id so attendance survives edits). */
export function SessionsForm({ run }: { run: RunDto }) {
  const back = `${RUNS_HREF}/${run.id}`;
  return (
    <ResourceForm
      schema={sessionsSchema}
      defaultValues={{
        sessions: run.sessions.map((s) => ({
          id: s.id,
          sessionDate: s.sessionDate,
          startTime: s.startTime ?? "",
          hours: String(s.hours),
          topic: s.topic ?? "",
        })),
      }}
      action={{ url: `${RUNS_API}/${run.id}/sessions`, method: "PUT" }}
      redirectTo={back}
      cancelHref={back}
    >
      <RowListField
        name="sessions"
        label="جلسات"
        hint="ترتیب جلسات بر اساس تاریخ و ساعت تعیین می‌شود؛ حذف یک جلسه حضور و غیاب آن را هم پاک می‌کند"
        addLabel="جلسه"
        newRow={{ id: "", sessionDate: "", startTime: "", hours: "", topic: "" }}
        emptyText="جلسه‌ای تعریف نشده است"
      >
        {(p) => (
          <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,3fr)]">
            <DateField name={`${p}.sessionDate`} label="تاریخ" required />
            <TextField
              name={`${p}.startTime`}
              label="ساعت شروع"
              maxLength={5}
              dir="ltr"
              placeholder="09:30"
            />
            <NumberField name={`${p}.hours`} label="مدت (ساعت)" required />
            <TextField name={`${p}.topic`} label="موضوع" maxLength={300} />
          </div>
        )}
      </RowListField>
    </ResourceForm>
  );
}

/** Paste SpotPlayer licences from Excel: national id, licence, link. */
export function LicensesForm({ runId }: { runId: string }) {
  const back = `${RUNS_HREF}/${runId}`;
  return (
    <ResourceForm
      schema={licensesSchema}
      defaultValues={{ text: "" }}
      action={{ url: `${RUNS_API}/${runId}/licenses`, method: "POST" }}
      redirectTo={back}
      cancelHref={back}
      submitLabel="ثبت لایسنس‌ها"
    >
      <TextareaField
        name="text"
        label="ردیف‌ها"
        required
        rows={12}
        dir="ltr"
        placeholder={"0012345678\tLICENSE-KEY\thttps://…\n0087654321\tLICENSE-KEY"}
        hint="از اکسل سه ستون «کد ملی، لایسنس، لینک اختصاصی (اختیاری)» را کپی و این‌جا بچسبانید؛ جداکننده می‌تواند تب، ویرگول یا ; باشد. افراد با کد ملی بین شرکت‌کنندگان همین اجرا پیدا می‌شوند."
      />
    </ResourceForm>
  );
}
