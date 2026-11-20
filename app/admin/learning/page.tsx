import { ComingSoonPage } from "@/components/shell/coming-soon";

export const metadata = { title: "توسعه و یادگیری" };

export default function Page() {
  return <ComingSoonPage title="توسعه و یادگیری" rule={{ permission: "admin.learning_development" }} />;
}
