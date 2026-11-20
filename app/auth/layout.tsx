import Link from "next/link";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { BrandMark } from "@/components/ui/brand-mark";
import { APP_NAME } from "@/lib/brand";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

/** Centered card for login / register / forgot-password. Signed-in users go home. */
export default async function AuthLayout({ children }: LayoutProps<"/auth">) {
  if (await getCurrentUser()) redirect("/");
  return (
    <main className="relative flex flex-1 items-center justify-center px-4 py-10">
      <div className="absolute end-4 top-4">
        <ThemeToggle />
      </div>
      <div className="flex w-full max-w-md flex-col gap-6">
        <Link href="/" className="flex flex-col items-center gap-2">
          <BrandMark className="size-14 rounded-2xl" />
          <span className="text-lg font-bold">{APP_NAME}</span>
        </Link>
        <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">{children}</div>
      </div>
    </main>
  );
}
