import Link from "next/link";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { BrandMark } from "@/components/ui/brand-mark";
import { APP_NAME } from "@/lib/brand";
import { LinkButton } from "@/components/ui/button";
import { AssessmentIcon, DashboardIcon, LoginIcon, ViewIcon, type IconType } from "@/components/ui/icons";
import { getCurrentUser } from "@/lib/auth/session";
import type { Panel } from "@/lib/permissions";

const PANEL_CARDS: { key: Panel; href: string; title: string; description: string; icon: IconType }[] = [
  {
    key: "admin",
    href: "/admin",
    title: "پنل مدیریت",
    description: "ساختار سازمانی، افراد، شایستگی‌ها، کانون ارزیابی و مخزن استعداد",
    icon: DashboardIcon,
  },
  {
    key: "assessor",
    href: "/assessor",
    title: "پنل ارزیاب",
    description: "برنامه‌های ارزیابی تخصیص‌یافته و ثبت نتایج",
    icon: AssessmentIcon,
  },
  {
    key: "viewer",
    href: "/viewer",
    title: "پنل مشاهده‌گر",
    description: "داشبوردها و گزارش‌های مدیریتی (فقط خواندنی)",
    icon: ViewIcon,
  },
];

export default async function HomePage() {
  const user = await getCurrentUser();
  const cards = user ? PANEL_CARDS.filter((c) => user.panels.includes(c.key)) : PANEL_CARDS;
  return (
    <main className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-8 px-4 py-12">
      <div className="absolute end-4 top-4">
        <ThemeToggle />
      </div>
      <div className="flex flex-col items-center gap-3 text-center">
        <BrandMark className="size-16 rounded-2xl" />
        <h1 className="text-2xl font-bold sm:text-3xl">{APP_NAME}</h1>
        <p className="text-muted-foreground">
          {user
            ? `${user.fullName} عزیز، پنل مورد نظر را انتخاب کنید`
            : "سامانه‌ی مدیریت استعداد و توسعه‌ی منابع انسانی"}
        </p>
      </div>
      <nav aria-label="انتخاب پنل" className="grid w-full gap-4 sm:grid-cols-3">
        {cards.map(({ href, title, description, icon: Icon }) => (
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
      {!user && (
        <LinkButton href="/auth/login" size="lg" icon={<LoginIcon />}>
          ورود به سامانه
        </LinkButton>
      )}
    </main>
  );
}
