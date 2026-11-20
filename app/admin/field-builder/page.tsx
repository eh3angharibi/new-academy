import { ComingSoonPage } from "@/components/shell/coming-soon";

export const metadata = { title: "فیلدهای پویا" };

export default function Page() {
  return <ComingSoonPage title="فیلدهای پویا" rule={{ permission: "admin.field_builder" }} />;
}
