import { ComingSoonPage } from "@/components/shell/coming-soon";

export const metadata = { title: "تگ‌ها و برچسب‌ها" };

export default function Page() {
  return <ComingSoonPage title="تگ‌ها و برچسب‌ها" rule={{ permission: "admin.hr_core" }} />;
}
