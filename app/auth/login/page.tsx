import { LoginForm } from "@/modules/auth/ui/login-form";

export const metadata = { title: "ورود" };

export default async function LoginPage({ searchParams }: PageProps<"/auth/login">) {
  const { next } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : undefined} />;
}
