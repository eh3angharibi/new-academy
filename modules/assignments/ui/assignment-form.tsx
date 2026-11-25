"use client";

import { useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { CheckboxField, DateField, SelectField, TextareaField } from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormField, FormGrid } from "@/components/ui/form-field";
import { Select, type SelectOption } from "@/components/ui/select";
import { apiGet } from "@/lib/api-client";
import { notify } from "@/lib/notify";
import type { EntryPathOption } from "@/modules/entry-paths/schema";
import { ASSIGNMENT_POSTS_API, ASSIGNMENTS_API, ASSIGNMENTS_HREF } from "../constants";
import { assignmentSchema, type AssignablePost, type AssignmentDto, type AssignmentInput } from "../schema";
import { SeatCard } from "./seat-card";

/**
 * Unit → post → entry path picker. Posts are loaded per unit with occupancy; the chosen seat is
 * described, and only entry paths that target the seat's job family and level are offered.
 */
function SeatPicker({
  units,
  entryPaths,
  initialUnitId,
}: {
  units: SelectOption[];
  entryPaths: EntryPathOption[];
  initialUnitId: string | null;
}) {
  const { control, setValue, getValues } = useFormContext<AssignmentInput>();
  const [unitId, setUnitId] = useState<string | null>(initialUnitId);
  const [posts, setPosts] = useState<AssignablePost[]>([]);
  const [loading, setLoading] = useState(false);
  const postId = useWatch({ control, name: "workPostId" });
  const seat = posts.find((p) => p.id === postId);
  const entryPathId = useWatch({ control, name: "entryPathId" });
  const pathOptions = entryPaths.filter(
    (o) =>
      o.value === entryPathId ||
      !seat ||
      ((!o.familyIds.length || o.familyIds.includes(seat.familyId)) &&
        (!o.levels.length || o.levels.includes(seat.level))),
  );

  useEffect(() => {
    if (!unitId) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading flag for the fetch below
    setLoading(true);
    apiGet<{ items: AssignablePost[] }>(`${ASSIGNMENT_POSTS_API}?orgUnitId=${unitId}`)
      .then((res) => {
        if (cancelled) return;
        setPosts(res.items);
        if (!res.items.some((p) => p.id === getValues("workPostId"))) setValue("workPostId", "");
      })
      .catch((e) => notify.error(e))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [unitId, getValues, setValue]);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <FormField name="orgUnit" label="واحد سازمانی" required>
          {(a11y) => (
            <Select
              {...a11y}
              options={units}
              value={unitId}
              onChange={setUnitId}
              placeholder="انتخاب واحد…"
            />
          )}
        </FormField>
        <SelectField
          name="workPostId"
          label="پست (صندلی)"
          required
          options={posts.map((p) => ({ value: p.id, label: p.label, disabled: !p.isActive }))}
          disabled={!unitId || loading}
          placeholder={!unitId ? "ابتدا واحد را انتخاب کنید" : loading ? "در حال بارگذاری…" : "انتخاب پست…"}
          hint={unitId && !loading && posts.length === 0 ? "در این واحد پستی تعریف نشده است" : undefined}
        />
        <SelectField
          name="entryPathId"
          label="نحوه‌ی ورود به مرکز"
          options={pathOptions}
          hint="از کدام طرح یا کانون به این صندلی رسیده است؛ فقط نحوه‌های ورود مرتبط با گروه شغلی و سطح پست نمایش داده می‌شوند"
        />
        {seat?.isTarget && (
          <CheckboxField
            name="centerApproved"
            label="انتصاب به تأیید مرکز رسیده است"
            hint="طبق نظام‌نامه، انتصاب در سمت هدف منوط به تأیید مرکز رشد است"
          />
        )}
      </div>
      {seat ? (
        <SeatCard post={seat} />
      ) : (
        <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
          پس از انتخاب پست، ویژگی‌ها و شرایط احراز صندلی این‌جا نمایش داده می‌شود.
        </p>
      )}
    </div>
  );
}

/** Create (optionally preselecting a person/unit) or edit a person ↔ post assignment. */
export function AssignmentForm({
  item,
  people,
  units,
  entryPaths,
  defaultPersonId,
  defaultUnitId,
}: {
  item?: AssignmentDto;
  people: SelectOption[];
  units: SelectOption[];
  entryPaths: EntryPathOption[];
  defaultPersonId?: string;
  defaultUnitId?: string;
}) {
  return (
    <ResourceForm
      schema={assignmentSchema}
      defaultValues={{
        personId: item?.personId ?? defaultPersonId ?? "",
        workPostId: item?.workPostId ?? "",
        entryPathId: item?.entryPathId ?? "",
        isPrimary: item?.isPrimary ?? true,
        effectiveFrom: item?.effectiveFrom ?? "",
        effectiveTo: item?.effectiveTo ?? "",
        centerApproved: item?.centerApproved ?? false,
        notes: item?.notes ?? "",
      }}
      action={
        item
          ? { url: `${ASSIGNMENTS_API}/${item.id}`, method: "PUT" }
          : { url: ASSIGNMENTS_API, method: "POST" }
      }
      redirectTo={ASSIGNMENTS_HREF}
      cancelHref={ASSIGNMENTS_HREF}
    >
      <FormGrid>
        <SelectField
          name="personId"
          label="فرد"
          required
          options={people}
          placeholder="جست‌وجوی نام یا کد ملی…"
        />
      </FormGrid>
      <SeatPicker
        units={units}
        entryPaths={entryPaths}
        initialUnitId={item?.orgUnitId ?? defaultUnitId ?? null}
      />
      <FormGrid cols={3}>
        <DateField name="effectiveFrom" label="تاریخ شروع" required />
        <DateField name="effectiveTo" label="تاریخ پایان" hint="خالی یعنی انتصاب جاری است" />
        <CheckboxField
          name="isPrimary"
          label="سمت اصلی فرد"
          hint="انتصاب اصلی جدید، سمت اصلی قبلی را از روز پیش از شروع پایان می‌دهد؛ نقش‌های هم‌زمان (مثل عضویت هیئت مدیره) را غیراصلی ثبت کنید"
        />
      </FormGrid>
      <TextareaField name="notes" label="توضیحات" rows={2} />
    </ResourceForm>
  );
}
