import { DashboardShell } from "@/components/layout/DashboardShell";

export default function PacientesLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
