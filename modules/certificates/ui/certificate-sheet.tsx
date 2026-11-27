import { APP_NAME } from "@/lib/brand";
import { formatDateLongFa } from "@/lib/date-fa";
import { CERT_NAME } from "../kinds";

type SheetCertificate = {
  number: string | null;
  person: { fullName: string; nationalId: string | null };
  family: { name: string };
  levelLabel: string;
  issuedAt: string | null;
  expiresAt: string | null;
  committeeChairName: string | null;
  centerHeadName: string | null;
};

/** The A4 landscape certificate with signatures and the inquiry QR (admin print + personal panel). */
export function CertificateSheet({ c, qr }: { c: SheetCertificate; qr: string }) {
  return (
    <>
      <style>{`@page { size: A4 landscape; margin: 12mm; }`}</style>
      <article className="mx-auto flex aspect-[297/210] max-w-5xl flex-col justify-between rounded-xl border-4 border-double border-primary bg-white p-10 text-center text-slate-900">
        <header className="flex flex-col gap-2">
          <p className="text-sm text-slate-600">{APP_NAME}</p>
          <h1 className="text-3xl font-bold text-primary">{CERT_NAME}</h1>
          <p className="text-sm text-slate-600" dir="ltr">
            {c.number}
          </p>
        </header>
        <div className="flex flex-col gap-4 text-lg leading-10">
          <p>
            بدین‌وسیله گواهی می‌شود <strong>{c.person.fullName}</strong>
            {c.person.nationalId && <> به کد ملی {c.person.nationalId}</>} شایستگی‌های حرفه‌ای گروه شغلی{" "}
            <strong>{c.family.name}</strong> در سطح مدیریتی <strong>{c.levelLabel}</strong> را کسب کرده است.
          </p>
          <p className="text-base text-slate-700">
            تاریخ صدور: {formatDateLongFa(c.issuedAt)} · اعتبار تا: {formatDateLongFa(c.expiresAt)}
          </p>
        </div>
        <footer className="grid grid-cols-3 items-end gap-6 text-sm">
          <div className="flex flex-col gap-1">
            <span className="text-slate-600">رئیس کمیته‌ی عالی فنی‌ـ‌تخصصی</span>
            <strong>{c.committeeChairName}</strong>
          </div>
          <div className="flex flex-col items-center gap-1">
            {/* eslint-disable-next-line @next/next/no-img-element -- inline data URL */}
            <img src={qr} alt="کد QR استعلام گواهینامه" className="size-28" />
            <span className="text-xs text-slate-600">استعلام اعتبار</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-slate-600">رئیس مرکز</span>
            <strong>{c.centerHeadName}</strong>
          </div>
        </footer>
      </article>
    </>
  );
}
