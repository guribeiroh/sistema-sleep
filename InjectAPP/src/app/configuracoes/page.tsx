"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Moon, Sun, ShieldCheck, Download, Bell, Key } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useUIStore } from "@/store/useUIStore";
import { useAuth } from "@/hooks/useAuth";

export default function ConfiguracoesPage() {
  const { theme, setTheme } = useUIStore();
  const { user } = useAuth();
  const [notificacoesPush, setNotificacoesPush] = useState(true);
  const [resumoDiario, setResumoDiario] = useState(true);
  const lastUpdate =
    user?.updatedAt && typeof (user.updatedAt as any).toDate === "function"
      ? (user.updatedAt as any).toDate()
      : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Preferências</p>
          <h1 className="text-3xl font-semibold text-slate-900">Configurações do InjectApp</h1>
          <p className="text-slate-500">Personalize o ambiente Apple-like para o seu fluxo clínico.</p>
        </div>
        <Button variant="outline" className="rounded-[999px] px-6">
          <Download className="mr-2 h-4 w-4" />
          Baixar políticas LGPD
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.6fr_0.4fr]">
        <Card>
          <CardHeader>
            <CardTitle>Experiência visual</CardTitle>
            <CardDescription>Escolha o mood que conversa com a sua operação.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap gap-3">
              <Button
                variant={theme === "light" ? "default" : "outline"}
                onClick={() => setTheme("light")}
                className="gap-2 rounded-[999px] px-5"
              >
                <Sun className="h-4 w-4" />
                Claro
              </Button>
              <Button
                variant={theme === "dark" ? "default" : "outline"}
                onClick={() => setTheme("dark")}
                className="gap-2 rounded-[999px] px-5"
              >
                <Moon className="h-4 w-4" />
                Escuro
              </Button>
            </div>
            <p className="text-sm text-slate-500">
              O tema selecionado sincroniza com a sessão e é aplicado instantaneamente em todo o painel.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center gap-3">
            <div>
              <CardTitle>Perfil autenticado</CardTitle>
              <CardDescription>Gerencie quem pode acessar e as roles do time.</CardDescription>
            </div>
            <Badge variant="secondary">{user?.role ? user.role.toUpperCase() : "SEM PERFIL"}</Badge>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-600">
            <p className="font-semibold text-slate-900">
              {user?.nome} {user?.sobrenome}
            </p>
            <p>{user?.email}</p>
            <p className="text-xs text-slate-400">ID • {user?.id?.slice(0, 8) || "00000000"}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Alertas e notificações</CardTitle>
            <CardDescription>Controle granular do que chega para sua equipe.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-600">
            <div className="flex items-center justify-between rounded-[20px] border border-white/60 bg-white/80 p-3 shadow-inner">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#0A84FF]" />
                Notificações push
              </div>
              <Button
                variant={notificacoesPush ? "default" : "outline"}
                size="sm"
                className="rounded-[999px] px-3"
                onClick={() => setNotificacoesPush((prev) => !prev)}
              >
                {notificacoesPush ? "Ativas" : "Inativas"}
              </Button>
            </div>
            <div className="flex items-center justify-between rounded-[20px] border border-white/60 bg-white/80 p-3 shadow-inner">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                Resumo diário
              </div>
              <Button
                variant={resumoDiario ? "default" : "outline"}
                size="sm"
                className="rounded-[999px] px-3"
                onClick={() => setResumoDiario((prev) => !prev)}
              >
                {resumoDiario ? "Ativo" : "Inativo"}
              </Button>
            </div>
            <p className="text-xs text-slate-400">
              Personalize notificações para estoque crítico, atrasos e eventos adversos.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Segurança e auditoria</CardTitle>
            <CardDescription>Suas credenciais protegidas com camadas extras.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-[22px] border border-white/60 bg-white/80 p-4">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Autenticação</p>
              <p className="text-sm text-slate-500">
                Última troca de senha: {lastUpdate ? format(lastUpdate, "dd/MM/yyyy HH:mm") : "—"}
              </p>
            </div>
            <Button variant="outline" className="w-full gap-2 rounded-[999px] px-5">
              <Key className="h-4 w-4" />
              Gerenciar chaves e integrações
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Diagnósticos</CardTitle>
            <CardDescription>Ferramentas para time técnico.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <div className="rounded-[22px] border border-white/60 bg-white/80 p-4">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Status LGPD</p>
              <p className="text-lg font-semibold text-emerald-600">Conforme</p>
              <p className="text-xs text-slate-400">Auditoria automática habilitada</p>
            </div>
            <Button variant="outline" className="w-full rounded-[999px] px-5">
              Exportar logs de auditoria
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

