import { ComingSoonPage } from "@/components/shell/coming-soon";

export const metadata = { title: "مخزن استعداد" };

export default function Page() {
  return <ComingSoonPage title="مخزن استعداد" rule={{ permission: "admin.talent_pool" }} />;
}
