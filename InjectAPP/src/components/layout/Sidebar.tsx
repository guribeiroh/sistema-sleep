"use client";

import { useEffect, memo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Users,
  Package,
  Syringe,
  Calendar,
  BarChart3,
  Settings,
  Sparkles,
  ShieldCheck,
  ChevronLeft,
  Pill,
  DollarSign,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/useUIStore";
import { useAuth } from "@/hooks/useAuth";
import { UserRole } from "@/types";

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: UserRole[];
  accent?: string;
  badge?: string;
}

const navigation: NavItem[] = [
  { name: "Dashboard", href: "/dashboard", icon: Home, accent: "from-[#0A84FF] to-[#5AC8FA]" },
  { name: "Pacientes", href: "/pacientes", icon: Users, accent: "from-[#8E8E93] to-[#AEAEB2]" },
  {
    name: "Prescrições",
    href: "/prescricoes",
    icon: Pill,
    roles: [UserRole.ADMIN, UserRole.MEDICO],
    accent: "from-[#FF2D55] to-[#FF375F]",
  },
  {
    name: "Protocolos",
    href: "/protocolos",
    icon: Syringe,
    roles: [UserRole.ADMIN, UserRole.MEDICO],
    accent: "from-[#34C759] to-[#30DB5B]",
    badge: "Pro",
  },
  {
    name: "Estoque",
    href: "/estoque",
    icon: Package,
    roles: [UserRole.ADMIN, UserRole.ENFERMEIRO, UserRole.MEDICO],
    accent: "from-[#FF9F0A] to-[#FFD60A]",
  },
  {
    name: "Agendamentos",
    href: "/agendamentos",
    icon: Calendar,
    accent: "from-[#AF52DE] to-[#BF5AF2]",
  },
  {
    name: "Financeiro",
    href: "/financeiro",
    icon: DollarSign,
    roles: [UserRole.ADMIN],
    accent: "from-[#32D74B] to-[#30DB5B]",
  },
  {
    name: "Relatórios",
    href: "/relatorios",
    icon: BarChart3,
    roles: [UserRole.ADMIN, UserRole.MEDICO],
    accent: "from-[#5856D6] to-[#5E5CE6]",
  },
  {
    name: "Configurações",
    href: "/configuracoes",
    icon: Settings,
    roles: [UserRole.ADMIN],
    accent: "from-[#1C1C1E] to-[#3A3A3C]",
  },
];

export const Sidebar = memo(function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, toggleSidebar, setSidebarOpen } = useUIStore();
  const { user } = useAuth();

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    if (mediaQuery.matches) {
      setSidebarOpen(true);
    }

    const handler = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setSidebarOpen(true);
      }
    };

    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, [setSidebarOpen]);

  const handleNavClick = () => {
    if (typeof window === "undefined") return;
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const canAccessItem = (item: NavItem) => {
    if (!item.roles) return true;
    if (!user) return false;
    return item.roles.includes(user.role);
  };

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={toggleSidebar}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-white/20 bg-white/70 px-6 py-6 shadow-[0_25px_80px_rgba(15,23,42,0.07)] backdrop-blur-2xl transition-transform duration-500 lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="mb-8 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-gradient-to-br from-[#0A84FF] to-[#5AC8FA] text-white shadow-[0_15px_35px_rgba(10,132,255,0.35)]">
              <Syringe className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-semibold text-slate-900">InjectApp</p>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">Care OS</p>
            </div>
          </Link>

          <button
            onClick={toggleSidebar}
            className="rounded-full border border-white/60 bg-white/80 p-2 text-slate-500 shadow-sm backdrop-blur lg:hidden"
            aria-label="Fechar menu"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto pb-6">
          {navigation.map((item) => {
            if (!canAccessItem(item)) return null;

            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={handleNavClick}
                className={cn(
                  "group relative flex items-center gap-4 rounded-3xl px-4 py-3 text-sm font-semibold transition-all duration-300",
                  isActive
                    ? cn(
                        "text-white shadow-[0_15px_35px_rgba(15,23,42,0.18)]",
                        item.accent ? `bg-gradient-to-r ${item.accent}` : "bg-slate-900"
                      )
                    : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                <span
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-2xl bg-white/60 text-slate-500 transition-all",
                    isActive && "bg-white/20 text-white"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>

                <div className="flex flex-1 items-center justify-between overflow-hidden">
                  <span className="truncate">{item.name}</span>
                  {item.badge && (
                    <span
                      className={cn(
                        "text-[11px] font-semibold uppercase tracking-wider",
                        isActive ? "text-white/90" : "text-slate-400"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="rounded-[26px] bg-gradient-to-br from-slate-900 to-slate-800 p-5 text-white shadow-[0_20px_45px_rgba(15,23,42,0.35)]">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-white/20 p-3">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">Modo Seguro</p>
              <p className="text-xs text-white/70">Rastreamento ativo</p>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-white/70">
            <span>v1.4 · Atualizado agora</span>
            <Sparkles className="h-4 w-4 text-amber-300" />
          </div>
        </div>
      </aside>
    </>
  );
});
