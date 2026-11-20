import { ComingSoonPage } from "@/components/shell/coming-soon";

export const metadata = { title: "مدیریت دوره‌ها" };

export default function Page() {
  return <ComingSoonPage title="مدیریت دوره‌ها" rule={{ permission: "admin.learning_development" }} />;
}
