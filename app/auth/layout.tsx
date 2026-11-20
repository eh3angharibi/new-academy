import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

/** Centered card for login / register / forgot-password. Signed-in users go home. */
export default async function AuthLayout({ children }: LayoutProps<"/auth">) {
  if (await getCurrentUser()) redirect("/");
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-md flex-col gap-6">
        <Link href="/" className="flex flex-col items-center gap-2">
          <Image src="/brand/logo.png" alt="" width={64} height={64} priority />
          <span className="text-lg font-bold">مرکز رشد و توسعه</span>
        </Link>
        <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">{children}</div>
      </div>
    </main>
  );
}
