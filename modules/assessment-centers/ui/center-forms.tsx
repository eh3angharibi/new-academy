"use client";

import { useEffect, useRef } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { DateField, NumberField, SelectField, TextareaField, TextField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { RowListField } from "@/components/form/row-list";
import { FormGrid } from "@/components/ui/form-field";
import type { SelectOption } from "@/components/ui/select";
import { AC_HREF, CENTER_STATUSES, CENTERS_API, TEAM_ROLES, optionsOf } from "../kinds";
import {
  centerSchema,
  exercisesSchema,
  teamSchema,
  type CenterDto,
  type CenterInput,
  type ExercisesInput,
} from "../schema";

function CancelReason() {
  const status = useWatch<CenterInput, "status">({ name: "status" });
  return status === "cancelled" ? (
    <TextareaField name="cancelReason" label="دلیل لغو" required rows={2} />
  ) : null;
}

/** Create (no `item`) or edit (`item`) a centre run. */
export function CenterForm({ item, entryPaths }: { item?: CenterDto; entryPaths: SelectOption[] }) {
  const back = item ? `${AC_HREF}/${item.id}` : AC_HREF;
  return (
    <ResourceForm
      schema={centerSchema}
      defaultValues={{
        code: item?.code ?? "",
        title: item?.title ?? "",
        entryPathId: item?.entryPath.id ?? "",
        executor: item?.executor ?? "",
        venue: item?.venue ?? "",
        startDate: item?.startDate ?? "",
        endDate: item?.endDate ?? "",
        status: item?.status ?? "planned",
        cancelReason: item?.cancelReason ?? "",
        centerWeight: String(item?.centerWeight ?? 60),
        psychologyWeight: String(item?.psychologyWeight ?? 40),
        description: item?.description ?? "",
      }}
      action={
        item ? { url: `${CENTERS_API}/${item.id}`, method: "PUT" } : { url: CENTERS_API, method: "POST" }
      }
      redirectTo={(res) => `${AC_HREF}/${res.item?.id ?? item?.id ?? ""}`}
      cancelHref={back}
    >
      <FormGrid>
        <TextField
          name="code"
          label="کد کانون"
          required
          maxLength={30}
          dir="ltr"
          placeholder="AC-T-01"
          autoFocus
        />
        <TextField
          name="title"
          label="عنوان"
          required
          maxLength={200}
          placeholder="مثلاً کانون انتصابات مدیریتی یک"
        />
        <SelectField
          name="entryPathId"
          label="نحوه‌ی ورود"
          required
          options={entryPaths}
          hint="طرح/کانونی که این اجرا زیر آن است؛ مدل شایستگی اختصاصی آن طرح (اگر باشد) اعمال می‌شود"
        />
        <SelectField name="status" label="وضعیت" required options={optionsOf(CENTER_STATUSES)} />
        <CancelReason />
        <TextField
          name="executor"
          label="مجری"
          maxLength={150}
          placeholder="سازمان یا پیمانکار برگزارکننده"
        />
        <TextField name="venue" label="محل برگزاری" maxLength={200} />
        <DateField name="startDate" label="تاریخ شروع" />
        <DateField name="endDate" label="تاریخ پایان" />
      </FormGrid>
      <FormGrid>
        <NumberField
          name="centerWeight"
          label="وزن نمره‌ی کانون در نتیجه‌ی نهایی (٪)"
          hint="شایستگی‌های عمومی، تخصصی، سازمانی و بافتار"
        />
        <NumberField
          name="psychologyWeight"
          label="وزن نمره‌ی روانشناسی (٪)"
          hint="جمع دو وزن ۱۰۰؛ پیش‌فرض ۶۰ و ۴۰"
        />
      </FormGrid>
      <TextareaField name="description" label="توضیحات" rows={3} />
    </ResourceForm>
  );
}

/** The centre team: assessor + role rows. */
export function TeamForm({ item, assessors }: { item: CenterDto; assessors: SelectOption[] }) {
  const back = `${AC_HREF}/${item.id}`;
  return (
    <ResourceForm
      schema={teamSchema}
      defaultValues={{ members: item.team.map((t) => ({ assessorId: t.assessorId, role: t.role })) }}
      action={{ url: `${CENTERS_API}/${item.id}/team`, method: "PUT" }}
      redirectTo={back}
      cancelHref={back}
    >
      <RowListField
        name="members"
        label="اعضای تیم"
        hint="ارزیاب‌ها از بانک ارزیابان انتخاب می‌شوند؛ ارزیاب جدید را ابتدا در بانک ثبت کنید. سرارزیاب، ارزیاب و روانشناس به شرکت‌کنندگان تخصیص داده می‌شوند."
        addLabel="عضو"
        newRow={{ assessorId: "", role: "assessor" }}
        emptyText="هنوز عضوی به تیم اضافه نشده است"
      >
        {(p) => (
          <FormGrid>
            <SelectField name={`${p}.assessorId`} label="ارزیاب" required options={assessors} />
            <SelectField name={`${p}.role`} label="نقش" required options={optionsOf(TEAM_ROLES)} />
          </FormGrid>
        )}
      </RowListField>
    </ResourceForm>
  );
}

export type ToolPick = SelectOption & { competencyIds: string[] };

/** When a row's tool changes to a new one, its competencies default to the tool's own. */
function ToolDefaults({ prefix, tools }: { prefix: string; tools: ToolPick[] }) {
  const { setValue, getValues } = useFormContext<ExercisesInput>();
  const toolId = useWatch({ name: `${prefix}.toolId` }) as string;
  const last = useRef(toolId);
  useEffect(() => {
    if (!toolId || toolId === last.current) return;
    last.current = toolId;
    const path = `${prefix}.competencyIds` as `exercises.${number}.competencyIds`;
    const current = getValues(path) as string[] | undefined;
    if (!current?.length) setValue(path, tools.find((t) => t.value === toolId)?.competencyIds ?? []);
  }, [toolId, prefix, tools, getValues, setValue]);
  return null;
}

/** Exercises of the centre and the competencies observed in each (exercise × competency matrix). */
export function ExercisesForm({
  item,
  tools,
  competencies,
}: {
  item: CenterDto;
  tools: ToolPick[];
  competencies: SelectOption[];
}) {
  const back = `${AC_HREF}/${item.id}`;
  return (
    <ResourceForm
      schema={exercisesSchema}
      defaultValues={{
        exercises: item.exercises.map((e) => ({
          toolId: e.toolId,
          sessionDate: e.sessionDate ?? "",
          competencyIds: e.competencies.map((c) => c.id),
          note: e.note ?? "",
        })),
      }}
      action={{ url: `${CENTERS_API}/${item.id}/exercises`, method: "PUT" }}
      redirectTo={back}
      cancelHref={back}
    >
      <RowListField
        name="exercises"
        label="تمرین‌ها و ابزارها"
        hint="ابزارها از بانک ابزار انتخاب می‌شوند؛ شایستگی‌های هر تمرین به‌طور پیش‌فرض همان شایستگی‌های ابزار است."
        addLabel="تمرین"
        newRow={{ toolId: "", sessionDate: "", competencyIds: [], note: "" }}
        emptyText="هنوز تمرینی برای این کانون تعریف نشده است"
      >
        {(p) => (
          <div className="flex flex-col gap-3">
            <ToolDefaults prefix={p} tools={tools} />
            <FormGrid>
              <SelectField name={`${p}.toolId`} label="ابزار / تمرین" required options={tools} />
              <DateField name={`${p}.sessionDate`} label="تاریخ اجرا" />
            </FormGrid>
            <SelectField
              name={`${p}.competencyIds`}
              label="شایستگی‌هایی که در این تمرین دیده می‌شوند"
              multiple
              options={competencies}
            />
            <TextField name={`${p}.note`} label="توضیح" maxLength={500} />
          </div>
        )}
      </RowListField>
    </ResourceForm>
  );
}
