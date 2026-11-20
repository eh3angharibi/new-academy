import Image from "next/image";
import Link from "next/link";
import { AssessmentIcon, DashboardIcon, ViewIcon, type IconType } from "@/components/ui/icons";

const PANELS: { href: string; title: string; description: string; icon: IconType }[] = [
  {
    href: "/admin",
    title: "پنل مدیریت",
    description: "ساختار سازمانی، افراد، شایستگی‌ها، کانون ارزیابی و مخزن استعداد",
    icon: DashboardIcon,
  },
  {
    href: "/assessor",
    title: "پنل ارزیاب",
    description: "برنامه‌های ارزیابی تخصیص‌یافته و ثبت نتایج",
    icon: AssessmentIcon,
  },
  {
    href: "/viewer",
    title: "پنل مشاهده‌گر",
    description: "داشبوردها و گزارش‌های مدیریتی (فقط خواندنی)",
    icon: ViewIcon,
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-8 px-4 py-12">
      <div className="flex flex-col items-center gap-3 text-center">
        <Image src="/brand/logo.png" alt="لوگوی مرکز رشد و توسعه" width={96} height={96} priority />
        <h1 className="text-2xl font-bold sm:text-3xl">مرکز رشد و توسعه</h1>
        <p className="text-muted-foreground">سامانه‌ی مدیریت استعداد و توسعه‌ی منابع انسانی</p>
      </div>
      <nav aria-label="انتخاب پنل" className="grid w-full gap-4 sm:grid-cols-3">
        {PANELS.map(({ href, title, description, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex flex-col gap-2 rounded-xl border border-border bg-surface p-5 shadow-sm transition hover:border-primary hover:shadow-md"
          >
            <Icon className="size-7 text-primary" aria-hidden />
            <span className="font-bold group-hover:text-primary">{title}</span>
            <span className="text-sm leading-6 text-muted-foreground">{description}</span>
          </Link>
        ))}
      </nav>
    </main>
  );
}
