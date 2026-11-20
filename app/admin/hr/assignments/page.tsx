import { ComingSoonPage } from "@/components/shell/coming-soon";

export const metadata = { title: "اتصال فرد و شغل" };

export default function Page() {
  return <ComingSoonPage title="اتصال فرد و شغل" rule={{ permission: "admin.hr_core" }} />;
}
