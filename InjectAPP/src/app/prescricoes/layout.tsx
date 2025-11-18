import { DashboardShell } from "@/components/layout/DashboardShell";

export default function PrescricoesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
