import { ComingSoonPage } from "@/components/shell/coming-soon";

export const metadata = { title: "مشخصات شغل" };

export default function Page() {
  return <ComingSoonPage title="مشخصات شغل" rule={{ permission: "admin.job_positions" }} />;
}
