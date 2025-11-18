import { DashboardShell } from "@/components/layout/DashboardShell";

export default function ProtocolosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
