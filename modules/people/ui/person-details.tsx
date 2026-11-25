import { DownloadIcon, UserIcon } from "@/components/ui/icons";
import { Badge, CardTitle, DetailList } from "@/components/ui/layout";
import { formatDateTimeFa, formatNumberFa } from "@/lib/date-fa";
import { formatFileSize } from "@/lib/file-types";
import { PERSON_VOCABULARY_FIELDS, personFileHref } from "../constants";
import type { PersonDto } from "../schema";

/** Read-only profile: photo, identity, education/employment values and résumé link. */
export function PersonDetails({ person: p, showName = true }: { person: PersonDto; showName?: boolean }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex size-24 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20 [&_svg]:size-10">
          {p.photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- authenticated API URL
            <img
              src={personFileHref(p.id, "photo")}
              alt={`عکس ${p.fullName}`}
              className="size-full object-cover"
            />
          ) : (
            <UserIcon aria-hidden />
          )}
        </span>
        <div className="flex flex-col gap-1.5">
          {showName && <span className="text-lg font-bold">{p.fullName}</span>}
          <span className="flex flex-wrap gap-1.5">
            <Badge tone="primary">{p.employmentStatusLabel}</Badge>
            {p.isActive ? <Badge tone="success">فعال</Badge> : <Badge tone="danger">غیرفعال</Badge>}
          </span>
        </div>
      </div>

      <section>
        <CardTitle>مشخصات فردی</CardTitle>
        <DetailList
          items={[
            { label: "نام", value: p.firstName },
            { label: "نام خانوادگی", value: p.lastName },
            { label: "کد ملی", value: p.nationalId && <span dir="ltr">{p.nationalId}</span> },
            { label: "شماره موبایل", value: p.mobile && <span dir="ltr">{p.mobile}</span> },
            { label: "سن", value: p.age != null ? formatNumberFa(p.age) : null },
            { label: "سمت فعلی", value: p.currentPosition },
            { label: "نحوه ورود", value: p.entryPath },
            {
              label: "رزومه",
              value: p.resume && (
                <a
                  href={personFileHref(p.id, "resume")}
                  className="inline-flex items-center gap-1 text-primary hover:underline [&_svg]:size-4"
                >
                  <DownloadIcon aria-hidden />
                  <span dir="auto">{p.resume.name}</span>
                  <span className="text-xs text-muted-foreground">({formatFileSize(p.resume.size)})</span>
                </a>
              ),
            },
          ]}
        />
      </section>

      <section>
        <CardTitle>تحصیلات و استخدام</CardTitle>
        <DetailList
          items={PERSON_VOCABULARY_FIELDS.map((f) => ({ label: f.label, value: p[`${f.field}Name`] }))}
        />
      </section>

      {p.tenureNote && (
        <section>
          <CardTitle>سابقه</CardTitle>
          <p className="whitespace-pre-line text-sm leading-7">{p.tenureNote}</p>
        </section>
      )}

      <p className="text-xs text-muted-foreground">
        ثبت: {formatDateTimeFa(p.createdAt)} · آخرین تغییر: {formatDateTimeFa(p.updatedAt)}
      </p>
    </div>
  );
}
