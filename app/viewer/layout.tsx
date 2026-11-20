import { PanelLayout } from "@/components/shell/panel-layout";

export default function Layout({ children }: LayoutProps<"/viewer">) {
  return <PanelLayout panel="viewer">{children}</PanelLayout>;
}
