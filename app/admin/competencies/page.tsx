import { ComingSoonPage } from "@/components/shell/coming-soon";

export const metadata = { title: "شایستگی‌ها" };

export default function Page() {
  return <ComingSoonPage title="شایستگی‌ها" rule={{ permission: "admin.competencies" }} />;
}
