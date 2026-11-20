import { ComingSoonPage } from "@/components/shell/coming-soon";

export const metadata = { title: "نتایج و کارنامه‌ها" };

export default function Page() {
  return <ComingSoonPage title="نتایج و کارنامه‌ها" rule={{ permission: "admin.assessment_center" }} />;
}
