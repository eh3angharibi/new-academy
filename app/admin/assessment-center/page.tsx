import { ComingSoonPage } from "@/components/shell/coming-soon";

export const metadata = { title: "کانون ارزیابی" };

export default function Page() {
  return <ComingSoonPage title="کانون ارزیابی" rule={{ permission: "admin.assessment_center" }} />;
}
