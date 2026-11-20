import { notFound } from "next/navigation";
import { ERROR_CODES, ErrorPage, isErrorCode } from "@/components/error-page";

export function generateStaticParams() {
  return Object.keys(ERROR_CODES).map((code) => ({ code }));
}

export default async function ErrorCodePage({ params }: PageProps<"/errors/[code]">) {
  const code = Number((await params).code);
  if (!isErrorCode(code)) notFound();
  return <ErrorPage code={code} />;
}
