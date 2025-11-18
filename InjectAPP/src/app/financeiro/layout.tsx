import { DashboardShell } from "@/components/layout/DashboardShell";

export default function FinanceiroLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
