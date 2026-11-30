"use client";

import { useWatch } from "react-hook-form";
import {
  CheckboxField,
  DateField,
  FileField,
  SelectField,
  TextareaField,
  TextField,
} from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { FormGrid } from "@/components/ui/form-field";
import { FileIcon, ImageAddIcon } from "@/components/ui/icons";
import type { SelectOption } from "@/components/ui/select";
import { MANAGEMENT_LEVEL_OPTIONS } from "@/modules/job-titles/levels";
import { CONTENT_API, CONTENT_COVER_MIMES, CONTENT_FILE_MIMES, CONTENT_HREF, CONTENT_KINDS } from "../kinds";
import { contentSchema, type ContentDto, type ContentInput } from "../schema";

const KIND_OPTIONS = CONTENT_KINDS.map((k) => ({ value: k.value, label: k.label }));

export type AudienceOptions = {
  units: SelectOption[];
  families: SelectOption[];
  people: SelectOption[];
  cores: SelectOption[];
};

/** Targets are hidden while «همه» is ticked (the targets are then irrelevant). */
function AudienceTargets({ options }: { options: AudienceOptions }) {
  const all = useWatch<ContentInput, "audienceAll">({ name: "audienceAll" });
  if (all) return null;
  return (
    <>
      <p className="text-xs leading-6 text-muted-foreground">
        در هر فهرست، یکی از گزینه‌ها کافی است. اگر چند فهرست از «هلدینگ/شرکت»، «گروه شغلی» و «سطح» پر شود، فرد
        باید با همه‌ی آن‌ها جور باشد (مثلاً «هلدینگ الف» و «گروه مالی» = مدیران مالی هلدینگ الف). «افراد» و
        «هسته‌ها» مستقل‌اند و همیشه دسترسی می‌دهند. تطبیق با سمت اصلی جاری فرد انجام می‌شود.
      </p>
      <FormGrid>
        <SelectField
          name="unitIds"
          label="هلدینگ / شرکت"
          multiple
          options={options.units}
          hint="شامل همه‌ی واحدهای زیرمجموعه"
        />
        <SelectField name="familyIds" label="گروه شغلی" multiple options={options.families} />
        <SelectField name="levels" label="سطح" multiple options={MANAGEMENT_LEVEL_OPTIONS} />
        <SelectField name="coreIds" label="اعضای فعال هسته‌ی تخصصی" multiple options={options.cores} />
      </FormGrid>
      <SelectField name="personIds" label="افراد مشخص" multiple options={options.people} />
    </>
  );
}

/** Create (always a draft) or edit a content (D-1901..D-1904). */
export function ContentForm({
  item,
  options,
  maxBytes,
}: {
  item?: ContentDto;
  options: AudienceOptions;
  maxBytes: number;
}) {
  const a = item?.audience;
  return (
    <ResourceForm
      schema={contentSchema}
      defaultValues={{
        title: item?.title ?? "",
        kind: item?.kind ?? "journal",
        summary: item?.summary ?? "",
        category: item?.category ?? "",
        tags: item?.tags.join("، ") ?? "",
        author: item?.author ?? "",
        publisher: item?.publisher ?? "",
        publishedOn: item?.publishedOn ?? "",
        issueNo: item?.issueNo ?? "",
        coverId: item?.cover?.id ?? null,
        fileId: item?.file?.id ?? null,
        externalUrl: item?.externalUrl ?? "",
        audienceAll: a?.all ?? false,
        unitIds: a?.units.map((u) => u.id) ?? [],
        familyIds: a?.families.map((f) => f.id) ?? [],
        levels: a?.levels.map((l) => String(l.id)) ?? [],
        personIds: a?.people.map((p) => p.id) ?? [],
        coreIds: a?.cores.map((c) => c.id) ?? [],
      }}
      action={
        item ? { url: `${CONTENT_API}/${item.id}`, method: "PUT" } : { url: CONTENT_API, method: "POST" }
      }
      redirectTo={(res) => `${CONTENT_HREF}/${res.item?.id ?? item?.id ?? ""}`}
      cancelHref={item ? `${CONTENT_HREF}/${item.id}` : CONTENT_HREF}
    >
      <FormGrid>
        <TextField name="title" label="عنوان" required maxLength={300} autoFocus />
        <SelectField name="kind" label="نوع محتوا" required options={KIND_OPTIONS} />
        <TextField name="category" label="دسته" maxLength={100} placeholder="مثلاً مدیریت مالی" />
        <TextField name="tags" label="برچسب‌ها" placeholder="با «،» جدا کنید" />
        <TextField name="author" label="نویسنده / تهیه‌کننده" maxLength={200} />
        <TextField name="publisher" label="ناشر / واحد منتشرکننده" maxLength={200} />
        <DateField name="publishedOn" label="تاریخ انتشار" />
        <TextField name="issueNo" label="شماره یا دوره" maxLength={60} placeholder="ویژه‌ی نشریه و مجله" />
      </FormGrid>
      <TextareaField name="summary" label="خلاصه" rows={3} />
      <FormGrid>
        <FileField
          name="fileId"
          label="فایل اصلی (PDF)"
          initial={item?.file ?? null}
          title="فایل PDF را اینجا بکشید یا انتخاب کنید"
          icon={<FileIcon />}
          tone="accent"
          uploadUrl={`${CONTENT_API}/uploads?slot=file`}
          mimes={CONTENT_FILE_MIMES}
          maxBytes={maxBytes}
          savedHref={item?.file ? `${CONTENT_API}/${item.id}/file` : null}
        />
        <FileField
          name="coverId"
          label="تصویر جلد"
          initial={item?.cover ?? null}
          title="تصویر جلد را اینجا بکشید یا انتخاب کنید"
          icon={<ImageAddIcon />}
          image
          uploadUrl={`${CONTENT_API}/uploads?slot=cover`}
          mimes={CONTENT_COVER_MIMES}
          maxBytes={maxBytes}
          savedHref={item?.cover ? `${CONTENT_API}/${item.id}/cover` : null}
        />
      </FormGrid>
      <TextField
        name="externalUrl"
        label="نشانی وب (اختیاری)"
        dir="ltr"
        placeholder="https://"
        hint="اگر محتوا فایل ندارد یا نسخه‌ی برخط هم دارد"
      />
      <h3 className="mt-2 text-sm font-bold">مخاطبان</h3>
      <CheckboxField
        name="audienceAll"
        label="همه‌ی کاربران پنل شخصی"
        hint="فقط اگر صریحاً برای همه است؛ در غیر این صورت گروه‌ها یا افراد را انتخاب کنید"
      />
      <AudienceTargets options={options} />
    </ResourceForm>
  );
}
