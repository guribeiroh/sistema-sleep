"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Settings,
  LogOut,
  Shield,
  HelpCircle,
  Users,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

export function PerfilDropdown() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    router.push("/auth/login");
  };

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      admin: "Administrador",
      medico: "Médico",
      enfermeiro: "Enfermeiro",
      secretaria: "Secretária",
    };
    return labels[role] || role;
  };

  const getRoleColor = (role: string) => {
    const colors: Record<string, string> = {
      admin: "bg-purple-100 text-purple-700",
      medico: "bg-blue-100 text-blue-700",
      enfermeiro: "bg-green-100 text-green-700",
      secretaria: "bg-amber-100 text-amber-700",
    };
    return colors[role] || "bg-slate-100 text-slate-700";
  };

  const menuItems = [
    {
      icon: User,
      label: "Meu Perfil",
      href: "/perfil",
      description: "Dados pessoais e foto",
    },
    {
      icon: Users,
      label: "Gestão de Equipe",
      href: "/equipe",
      description: "Membros e permissões",
      adminOnly: true,
    },
    {
      icon: Settings,
      label: "Configurações",
      href: "/configuracoes",
      description: "Preferências do sistema",
    },
    {
      icon: Shield,
      label: "Segurança",
      href: "/perfil?tab=seguranca",
      description: "Senha e autenticação",
    },
    {
      icon: HelpCircle,
      label: "Ajuda",
      href: "/ajuda",
      description: "Suporte e documentação",
    },
  ];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-3 rounded-3xl border border-white/50 bg-white/80 px-3 py-2 shadow-sm backdrop-blur transition-all hover:bg-white hover:shadow-md">
          {user?.foto ? (
            <img
              src={user.foto}
              alt={user.nome}
              className="h-10 w-10 rounded-2xl border border-white/70 object-cover shadow-inner"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900/90 text-white">
              <User className="h-4 w-4" />
            </div>
          )}
          <div className="hidden text-left sm:block">
            <p className="text-sm font-semibold text-slate-900">
              {user?.nome} {user?.sobrenome}
            </p>
            <p className="text-xs text-slate-500">
              {user?.role ? getRoleLabel(user.role) : "Usuário"}
            </p>
          </div>
        </button>
      </PopoverTrigger>

      <PopoverContent
        className="w-72 p-0 bg-white border shadow-lg"
        align="end"
        sideOffset={8}
      >
        {/* Header do perfil */}
        <div className="p-4 border-b bg-gradient-to-br from-slate-50 to-white">
          <div className="flex items-center gap-3">
            {user?.foto ? (
              <img
                src={user.foto}
                alt={user.nome}
                className="h-12 w-12 rounded-2xl border-2 border-white object-cover shadow-md"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 text-white shadow-md">
                <User className="h-5 w-5" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-slate-900 truncate">
                {user?.nome} {user?.sobrenome}
              </p>
              <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            </div>
          </div>
          {user?.role && (
            <Badge className={cn("mt-3 text-xs", getRoleColor(user.role))}>
              {getRoleLabel(user.role)}
            </Badge>
          )}
        </div>

        {/* Menu de opções */}
        <div className="py-2">
          {menuItems
            .filter((item) => !item.adminOnly || user?.role === "admin")
            .map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors group"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 group-hover:bg-slate-200">
                  <item.icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900">{item.label}</p>
                  <p className="text-xs text-slate-500">{item.description}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-slate-500" />
              </Link>
            ))}
        </div>

        {/* Separador */}
        <div className="border-t" />

        {/* Botão de logout */}
        <div className="p-2">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-100">
              <LogOut className="h-4 w-4" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-medium">Encerrar sessão</p>
              <p className="text-xs text-rose-400">Sair da conta</p>
            </div>
          </button>
        </div>

        {/* Footer */}
        <div className="border-t px-4 py-2 bg-slate-50">
          <p className="text-[10px] text-slate-400 text-center">
            ID: {user?.id?.slice(0, 8)}... • v1.0.0
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}
