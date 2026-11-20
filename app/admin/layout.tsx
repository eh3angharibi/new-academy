import { PanelLayout } from "@/components/shell/panel-layout";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <PanelLayout panel="admin">{children}</PanelLayout>;
}
