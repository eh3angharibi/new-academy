import { ComingSoonPage } from "@/components/shell/coming-soon";

export const metadata = { title: "دسته‌بندی‌ها" };

export default function Page() {
  return <ComingSoonPage title="دسته‌بندی‌ها" rule={{ permission: "admin.categories" }} />;
}
