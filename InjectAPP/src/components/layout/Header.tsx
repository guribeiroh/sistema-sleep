"use client";

import { memo } from "react";
import Link from "next/link";
import { Menu, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useUIStore } from "@/store/useUIStore";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NotificacoesDropdown } from "@/components/NotificacoesDropdown";
import { PerfilDropdown } from "@/components/PerfilDropdown";

export const Header = memo(function Header() {
  const { user } = useAuth();
  const { toggleSidebar } = useUIStore();

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      admin: "Administrador",
      medico: "Médico",
      enfermeiro: "Enfermeiro",
      secretaria: "Secretária",
    };
    return labels[role] || role;
  };

  return (
    <header className="sticky top-0 z-30 mb-2 flex flex-wrap items-center justify-between gap-4 border-b border-white/40 bg-white/80 px-4 py-4 backdrop-blur-2xl sm:px-6 lg:px-10">
      <div className="flex flex-1 items-center gap-4">
        <button
          onClick={toggleSidebar}
          className="rounded-2xl border border-white/60 bg-white/90 p-3 text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md lg:hidden"
          aria-label="Abrir menu de navegação"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
            Sessão autenticada
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold text-slate-900">
              Olá, {user?.nome || "equipe"}!
            </h1>
            {user?.role && (
              <Badge variant="secondary" className="rounded-full bg-slate-900/90 text-white/90">
                {getRoleLabel(user.role)}
              </Badge>
            )}
          </div>
          <p className="text-sm text-slate-500">
            Monitoramento em tempo real das aplicações e da assistência segura.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <NotificacoesDropdown />

        <Link href="/aplicacoes/modo">
          <Button className="hidden gap-2 rounded-2xl bg-gradient-to-r from-[#0A84FF] to-[#5AC8FA] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(10,132,255,0.4)] transition-all hover:scale-105 hover:shadow-[0_16px_40px_rgba(10,132,255,0.5)] sm:flex">
            <Sparkles className="h-4 w-4 animate-pulse" />
            Modo Aplicação
          </Button>
        </Link>

        <PerfilDropdown />
      </div>
    </header>
  );
});
