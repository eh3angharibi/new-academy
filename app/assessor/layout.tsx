import { PanelLayout } from "@/components/shell/panel-layout";

export default function Layout({ children }: LayoutProps<"/assessor">) {
  return <PanelLayout panel="assessor">{children}</PanelLayout>;
}
