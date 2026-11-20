import { ComingSoonPage } from "@/components/shell/coming-soon";

export const metadata = { title: "اشتراک محتوا" };

export default function Page() {
  return <ComingSoonPage title="اشتراک محتوا" rule={{ permission: "admin.content" }} />;
}
