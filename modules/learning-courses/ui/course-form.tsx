"use client";

import { useWatch } from "react-hook-form";
import {
  CheckboxField,
  FileField,
  NumberField,
  SelectField,
  TextareaField,
  TextField,
} from "@/components/form/fields";
import { ResourceForm } from "@/components/form/resource-form";
import { RowListField } from "@/components/form/row-list";
import { FormGrid } from "@/components/ui/form-field";
import { FileIcon } from "@/components/ui/icons";
import type { SelectOption } from "@/components/ui/select";
import { parseNumber, toPersianDigits } from "@/lib/normalize";
import { competencyCategoryOf, scoringModeOf } from "@/modules/competencies/categories";
import type { CompetencyPick } from "@/modules/competency-models/schema";
import { MANAGEMENT_LEVEL_OPTIONS } from "@/modules/job-titles/levels";
import { levelFor } from "@/modules/rating-scales/levels";
import {
  COURSES_API,
  COURSES_HREF,
  CRITERION_SOURCES,
  DEFAULT_CRITERIA,
  DEFAULT_MIN_GAP,
  DEFAULT_PASS_THRESHOLD,
  DELIVERY_MODES,
  LEARNING_TYPES,
  SYLLABUS_MIMES,
  courseSyllabusHref,
  deliveryModeOf,
  learningTypeOf,
  weightShares,
} from "../kinds";
import { learningCourseSchema, type LearningCourseDto, type LearningCourseInput } from "../schema";

const TYPE_OPTIONS = LEARNING_TYPES.map((t) => ({ value: t.value, label: t.label }));
const DELIVERY_OPTIONS = DELIVERY_MODES.map((d) => ({ value: d.value, label: d.label }));
const SOURCE_OPTIONS = CRITERION_SOURCES.map((s) => ({ value: s.value, label: s.label }));

const Section = ({ title, hint }: { title: string; hint?: string }) => (
  <div className="mt-2 flex flex-col gap-0.5 border-b border-border pb-2">
    <h3 className="text-sm font-bold">{title}</h3>
    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
  </div>
);

/** Explains the chosen learning type; offline / blended courses show the SpotPlayer field. */
function TypeHint() {
  const type = useWatch<LearningCourseInput, "learningType">({ name: "learningType" });
  return type ? (
    <p className="-mt-2 text-xs text-muted-foreground md:col-span-2">{learningTypeOf(type).hint}</p>
  ) : null;
}

function SpotPlayerField() {
  const delivery = useWatch<LearningCourseInput, "delivery">({ name: "delivery" });
  if (!delivery || !deliveryModeOf(delivery).spotPlayer) return null;
  return (
    <TextField
      name="spotPlayerCourseId"
      label="شناسه‌ی دوره در اسپات‌پلیر"
      maxLength={100}
      dir="ltr"
      hint="اختیاری؛ لایسنس هر شرکت‌کننده هنگام ثبت‌نام در اجرای دوره ثبت می‌شود"
    />
  );
}

/** Under a competency row: its category and the level of the target score. */
function CompetencyHint({ prefix, picks }: { prefix: string; picks: Map<string, CompetencyPick> }) {
  const [id, score] = useWatch({ name: [`${prefix}.competencyId`, `${prefix}.targetScore`] }) as [
    string,
    unknown,
  ];
  const c = picks.get(id);
  if (!c) return null;
  const level = c.scoring === "scored" ? levelFor(c.levels, parseNumber(score)) : null;
  return (
    <p className="text-xs text-muted-foreground">
      {competencyCategoryOf(c.category).label} · {scoringModeOf(c.scoring).label}
      {c.scoring === "scored"
        ? level
          ? ` · دوره تا سطح «${level.title}» را پوشش می‌دهد`
          : ""
        : " · برای این شایستگی پیشنهاد مبتنی بر گپ ساخته نمی‌شود"}
    </p>
  );
}

/** Live share of each criterion weight in the total. */
function CriteriaShares() {
  const rows = (useWatch({ name: "criteria" }) as LearningCourseInput["criteria"] | undefined) ?? [];
  const weights = rows.map((r) => parseNumber(r.weight) ?? 0);
  const shares = weightShares(weights);
  if (!rows.length) return null;
  return (
    <p className="text-xs text-muted-foreground">
      سهم معیارها از نمره‌ی دوره:{" "}
      {rows.map((r, i) => `${r.label || "؟"} ${toPersianDigits(shares[i] ?? 0)}٪`).join("، ")}
    </p>
  );
}

/** Create (no `item`) or edit (`item`) one catalogue course. */
export function CourseForm({
  item,
  families,
  picks,
  maxBytes,
}: {
  item?: LearningCourseDto;
  families: SelectOption[];
  picks: CompetencyPick[];
  maxBytes: number;
}) {
  const pickMap = new Map(picks.map((p) => [p.value, p]));
  const competencyOptions = picks.map((p) => ({
    value: p.value,
    label: `${p.label} — ${competencyCategoryOf(p.category).label}`,
  }));
  const criteria = item?.criteria ?? DEFAULT_CRITERIA;
  return (
    <ResourceForm
      schema={learningCourseSchema}
      defaultValues={{
        title: item?.title ?? "",
        code: item?.code ?? "",
        learningType: item?.learningType ?? ("" as LearningCourseInput["learningType"]),
        delivery: item?.delivery ?? ("" as LearningCourseInput["delivery"]),
        durationHours: item ? String(item.durationHours) : "",
        provider: item?.provider ?? "",
        instructor: item?.instructor ?? "",
        description: item?.description ?? "",
        syllabus: item?.syllabus ?? "",
        passThreshold: String(item?.passThreshold ?? DEFAULT_PASS_THRESHOLD),
        minGap: String(item?.minGap ?? DEFAULT_MIN_GAP),
        familyIds: item?.families.map((f) => f.id) ?? [],
        levels: item?.levels.map(String) ?? [],
        syllabusFileId: item?.syllabusFile?.id ?? "",
        spotPlayerCourseId: item?.spotPlayerCourseId ?? "",
        competencies:
          item?.competencies.map((c) => ({
            competencyId: c.competencyId,
            targetScore: c.targetScore === null ? "" : String(c.targetScore),
            weight: String(c.weight),
          })) ?? [],
        criteria: criteria.map((c) => ({ label: c.label, weight: String(c.weight), source: c.source })),
        links: item?.links ?? [],
        sortOrder: String(item?.sortOrder ?? 0),
        isActive: item?.isActive ?? true,
      }}
      action={
        item ? { url: `${COURSES_API}/${item.id}`, method: "PUT" } : { url: COURSES_API, method: "POST" }
      }
      redirectTo={COURSES_HREF}
      cancelHref={COURSES_HREF}
    >
      <Section title="مشخصات دوره" />
      <FormGrid>
        <TextField
          name="title"
          label="عنوان دوره"
          required
          maxLength={200}
          autoFocus
          placeholder="مثلاً تفکر راهبردی برای مدیران میانی"
        />
        <TextField name="code" label="کد" maxLength={30} dir="ltr" hint="اختیاری، یکتا" />
        <SelectField name="learningType" label="نوع یادگیری" required options={TYPE_OPTIONS} />
        <SelectField name="delivery" label="شیوه‌ی ارائه" required options={DELIVERY_OPTIONS} />
        <TypeHint />
        <NumberField name="durationHours" label="مدت (ساعت)" required hint="مثلاً ۱۶ یا ۲۴٫۵" />
        <SpotPlayerField />
        <TextField
          name="provider"
          label="ارائه‌دهنده"
          maxLength={150}
          placeholder="مؤسسه یا واحد برگزارکننده"
        />
        <TextField name="instructor" label="مدرس / منتور پیش‌فرض" maxLength={150} />
      </FormGrid>
      <TextareaField name="description" label="شرح و هدف دوره" rows={3} />
      <TextareaField name="syllabus" label="سرفصل‌ها" rows={5} hint="هر سرفصل در یک سطر" />
      <FileField
        name="syllabusFileId"
        label="فایل سرفصل / جزوه"
        initial={item?.syllabusFile ?? null}
        title="فایل را اینجا بکشید یا انتخاب کنید"
        icon={<FileIcon />}
        tone="accent"
        uploadUrl={`${COURSES_API}/uploads`}
        mimes={SYLLABUS_MIMES}
        maxBytes={maxBytes}
        savedHref={item ? courseSyllabusHref(item.id) : null}
      />

      <Section
        title="مخاطب"
        hint="خالی یعنی همه؛ پیشنهاد دوره فقط به افرادی می‌رسد که گروه و سطح سمت هدفشان در مخاطب باشد"
      />
      <FormGrid>
        <SelectField
          name="familyIds"
          label="گروه‌های شغلی"
          multiple
          options={families}
          placeholder="همه‌ی گروه‌های شغلی"
        />
        <SelectField
          name="levels"
          label="سطوح"
          multiple
          options={MANAGEMENT_LEVEL_OPTIONS}
          placeholder="همه‌ی سطوح"
        />
      </FormGrid>

      <Section
        title="شایستگی‌های هدف"
        hint="مبنای پیشنهاد آموزش بر اساس گپ کانون: افرادی که در این شایستگی‌ها گپ دارند این دوره را پیشنهاد می‌گیرند"
      />
      <FormGrid>
        <NumberField
          name="minGap"
          label="حداقل گپ برای پیشنهاد"
          hint="دوره فقط به کسی پیشنهاد می‌شود که گپش (مورد انتظار − توافقی، ۰ تا ۱۰۰) در شایستگی هدف بیشتر از این عدد باشد؛ گپ برابر با آن پیشنهاد نمی‌گیرد."
          required
        />
      </FormGrid>
      <RowListField
        name="competencies"
        label="شایستگی‌ها"
        hint="«تا نمره» سطحی است که دوره فرد را به آن می‌رساند (۰ تا ۱۰۰ روی مقیاس همان شایستگی)؛ وزن، اولویت این دوره را میان دوره‌های همان شایستگی تعیین می‌کند."
        addLabel="شایستگی"
        newRow={{ competencyId: "", targetScore: "", weight: "1" }}
        emptyText="هنوز شایستگی‌ای اضافه نشده است؛ دوره بدون شایستگی هدف هرگز پیشنهاد نمی‌شود"
      >
        {(p) => (
          <div className="flex flex-col gap-2">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,1fr)]">
              <SelectField name={`${p}.competencyId`} label="شایستگی" required options={competencyOptions} />
              <NumberField name={`${p}.targetScore`} label="تا نمره" />
              <NumberField name={`${p}.weight`} label="وزن (۱ تا ۱۰)" />
            </div>
            <CompetencyHint prefix={p} picks={pickMap} />
          </div>
        )}
      </RowListField>

      <Section
        title="ارزشیابی"
        hint="هر معیار برای هر شرکت‌کننده نمره‌ی ۱ تا ۵ می‌گیرد؛ میانگین وزنی، درصد کسب‌شده و قبولی را تعیین می‌کند"
      />
      <FormGrid>
        <NumberField name="passThreshold" label="حد نصاب قبولی (درصد)" required />
      </FormGrid>
      <RowListField
        name="criteria"
        label="معیارهای ارزشیابی"
        addLabel="معیار"
        newRow={{ label: "", weight: "25", source: "manual" }}
        minRows={1}
      >
        {(p) => (
          <div className="grid gap-3 sm:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,2fr)]">
            <TextField name={`${p}.label`} label="معیار" required maxLength={150} />
            <NumberField name={`${p}.weight`} label="وزن (۱ تا ۱۰۰)" />
            <SelectField name={`${p}.source`} label="منبع نمره" required options={SOURCE_OPTIONS} />
          </div>
        )}
      </RowListField>
      <CriteriaShares />

      <Section title="پیوندها" hint="ویدئوی معرفی، صفحه‌ی دوره، منابع مطالعه" />
      <RowListField
        name="links"
        label="پیوندها"
        addLabel="پیوند"
        newRow={{ title: "", url: "" }}
        emptyText="پیوندی ثبت نشده است"
      >
        {(p) => (
          <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <TextField name={`${p}.title`} label="عنوان" required maxLength={150} />
            <TextField
              name={`${p}.url`}
              label="نشانی"
              required
              maxLength={1000}
              dir="ltr"
              placeholder="https://"
            />
          </div>
        )}
      </RowListField>

      <FormGrid>
        <NumberField name="sortOrder" label="ترتیب نمایش" hint="عدد کوچک‌تر بالاتر نمایش داده می‌شود" />
        <CheckboxField
          name="isActive"
          label="فعال"
          hint="دوره‌ی غیرفعال پیشنهاد نمی‌شود و اجرای جدید نمی‌گیرد، ولی در سوابق باقی می‌ماند"
        />
      </FormGrid>
    </ResourceForm>
  );
}
