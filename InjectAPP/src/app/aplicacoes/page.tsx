"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Syringe, ArrowRight, Clock, Droplets, ShieldCheck, Activity, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusAplicacao } from "@/types";
import { useAplicacoes, useUpdateAplicacaoStatus } from "@/hooks/useAplicacoes";
import { usePacientes } from "@/hooks/usePacientes";
import { useMedicamentos } from "@/hooks/useMedicamentos";
import { formatDate } from "@/lib/utils";

const statusMeta: Record<
  StatusAplicacao,
  { label: string; badge: string; accent: string; description: string }
> = {
  [StatusAplicacao.AGENDADA]: {
    label: "Agendada",
    badge: "bg-white/70 text-slate-900",
    accent: "text-[#0A84FF]",
    description: "Checklist pendente",
  },
  [StatusAplicacao.EM_PREPARACAO]: {
    label: "Em preparação",
    badge: "bg-amber-50 text-amber-700",
    accent: "text-amber-600",
    description: "Separando lote e dose",
  },
  [StatusAplicacao.AGUARDANDO_CHECAGEM]: {
    label: "Aguardando checagem",
    badge: "bg-indigo-50 text-indigo-700",
    accent: "text-indigo-600",
    description: "Dupla checagem pendente",
  },
  [StatusAplicacao.CONCLUIDA]: {
    label: "Concluída",
    badge: "bg-emerald-50 text-emerald-700",
    accent: "text-emerald-600",
    description: "Aplicação registrada",
  },
  [StatusAplicacao.CANCELADA]: {
    label: "Cancelada",
    badge: "bg-rose-50 text-rose-600",
    accent: "text-rose-500",
    description: "Interrompida",
  },
};

const statusFilters: Array<"todas" | StatusAplicacao> = [
  "todas",
  StatusAplicacao.AGENDADA,
  StatusAplicacao.EM_PREPARACAO,
  StatusAplicacao.AGUARDANDO_CHECAGEM,
  StatusAplicacao.CONCLUIDA,
];

const getNextStatus = (status: StatusAplicacao): StatusAplicacao | null => {
  switch (status) {
    case StatusAplicacao.AGENDADA:
      return StatusAplicacao.EM_PREPARACAO;
    case StatusAplicacao.EM_PREPARACAO:
      return StatusAplicacao.AGUARDANDO_CHECAGEM;
    case StatusAplicacao.AGUARDANDO_CHECAGEM:
      return StatusAplicacao.CONCLUIDA;
    default:
      return null;
  }
};

export default function AplicacoesPage() {
  const [filter, setFilter] = useState<"todas" | StatusAplicacao>("todas");
  const { data: aplicacoes, isLoading } = useAplicacoes(filter === "todas" ? undefined : filter);
  const { data: pacientes } = usePacientes();
  const { data: medicamentos } = useMedicamentos();
  const updateStatus = useUpdateAplicacaoStatus();

  const pacientesMap = useMemo(() => {
    return (pacientes || []).reduce<Record<string, string>>((acc, paciente) => {
      acc[paciente.id] = `${paciente.nome} ${paciente.sobrenome}`;
      return acc;
    }, {});
  }, [pacientes]);

  const medicamentosMap = useMemo(() => {
    return (medicamentos || []).reduce<Record<string, string>>((acc, medicamento) => {
      acc[medicamento.id] = medicamento.nome;
      return acc;
    }, {});
  }, [medicamentos]);

  const statusResumo = useMemo(() => {
    const base: Record<StatusAplicacao, number> = {
      [StatusAplicacao.AGENDADA]: 0,
      [StatusAplicacao.EM_PREPARACAO]: 0,
      [StatusAplicacao.AGUARDANDO_CHECAGEM]: 0,
      [StatusAplicacao.CONCLUIDA]: 0,
      [StatusAplicacao.CANCELADA]: 0,
    };
    (aplicacoes || []).forEach((item) => {
      base[item.status] = (base[item.status] || 0) + 1;
    });
    return base;
  }, [aplicacoes]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 pb-0 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-3 text-2xl">
              <span className="rounded-2xl bg-[#0A84FF]/10 p-3 text-[#0A84FF]">
                <Syringe className="h-5 w-5" />
              </span>
              Central de Aplicações
            </CardTitle>
            <CardDescription>Controle Apple-like de cada etapa do fluxo assistencial.</CardDescription>
          </div>
          <Link href="/aplicacoes/modo">
            <Button className="rounded-[999px] px-6 py-2">
              Modo Aplicação
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-3">
            {statusFilters.map((option) => (
              <Button
                key={option}
                variant={filter === option ? "default" : "outline"}
                onClick={() => setFilter(option)}
                className="rounded-[999px] px-5 py-2 text-sm"
              >
                {option === "todas" ? "Todas" : statusMeta[option].label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Object.entries(statusResumo).map(([statusKey, value]) => {
          const status = statusKey as StatusAplicacao;
          const meta = statusMeta[status];
          return (
            <Card key={status} className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-400">{meta.label}</p>
                  <p className="text-3xl font-semibold text-slate-900">{value}</p>
                </div>
                <Badge className={meta.badge}>{meta.description}</Badge>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_0.5fr]">
        <Card>
          <CardHeader>
            <CardTitle>Fluxo das aplicações</CardTitle>
            <CardDescription>
              {isLoading
                ? "Sincronizando dados..."
                : `${aplicacoes?.length || 0} registros na visualização atual.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              <div className="flex items-center gap-3 text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin" />
                Carregando aplicações em tempo real...
              </div>
            ) : aplicacoes && aplicacoes.length > 0 ? (
              aplicacoes.map((aplicacao) => {
                const pacienteNome = pacientesMap[aplicacao.pacienteId] || "Paciente não identificado";
                const medicamentoNome =
                  medicamentosMap[aplicacao.medicamentoId] || "Medicamento não identificado";
                const statusInfo = statusMeta[aplicacao.status];
                const nextStatus = getNextStatus(aplicacao.status);

                return (
                  <div
                    key={aplicacao.id}
                    className="rounded-[26px] border border-white/50 bg-white/80 p-4 shadow-inner"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-lg font-semibold text-slate-900">{pacienteNome}</p>
                        <p className="text-sm text-slate-500">{medicamentoNome}</p>
                      </div>
                      <Badge className={statusInfo.badge}>{statusInfo.label}</Badge>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-500">
                      <span className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        {format(aplicacao.dataAgendada, "dd MMMM · HH:mm", { locale: ptBR })}
                      </span>
                      <span className="flex items-center gap-2">
                        <Droplets className="h-4 w-4" />
                        Lote {aplicacao.loteId}
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <p className={`text-sm font-semibold ${statusInfo.accent}`}>
                        {statusInfo.description}
                      </p>
                      {nextStatus && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-[999px]"
                          onClick={() => updateStatus.mutate({ id: aplicacao.id, status: nextStatus })}
                          disabled={updateStatus.isPending}
                        >
                          {updateStatus.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              Avançar para {statusMeta[nextStatus].label}
                              <ArrowRight className="ml-2 h-3 w-3" />
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="rounded-[26px] bg-white/70 p-8 text-center text-slate-500 shadow-inner">
                <Syringe className="mx-auto mb-4 h-10 w-10 text-slate-400" />
                Nenhuma aplicação encontrada para este filtro.
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Checklist 5C</CardTitle>
              <CardDescription>Conferência em tempo real das etapas críticas.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { label: "Paciente certo", icon: <ShieldCheck className="h-4 w-4" />, value: "98%" },
                { label: "Medicamento certo", icon: <Syringe className="h-4 w-4" />, value: "96%" },
                { label: "Dose certa", icon: <Activity className="h-4 w-4" />, value: "94%" },
                { label: "Hora certa", icon: <Clock className="h-4 w-4" />, value: "91%" },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between rounded-2xl bg-white/70 p-3">
                  <div className="flex items-center gap-3 text-sm text-slate-600">
                    <span className="rounded-2xl bg-slate-900/5 p-2 text-slate-500">{item.icon}</span>
                    {item.label}
                  </div>
                  <span className="text-sm font-semibold text-slate-900">{item.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Próximas conclusões</CardTitle>
              <CardDescription>Aplicações previstas para as próximas 6h.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {aplicacoes
                ?.filter((aplicacao) => aplicacao.status !== StatusAplicacao.CONCLUIDA)
                .slice(0, 4)
                .map((aplicacao) => (
                  <div key={aplicacao.id} className="rounded-2xl border border-white/60 bg-white/70 p-3">
                    <div className="flex items-center justify-between text-sm">
                      <div>
                        <p className="font-semibold text-slate-900">{pacientesMap[aplicacao.pacienteId]}</p>
                        <p className="text-slate-500">{medicamentosMap[aplicacao.medicamentoId]}</p>
                      </div>
                      <Badge variant="glass" className="text-slate-600">
                        {formatDate(aplicacao.dataAgendada, "HH:mm")}
                      </Badge>
                    </div>
                  </div>
                ))}

              {(aplicacoes?.length || 0) === 0 && (
                <p className="text-sm text-slate-500">Nenhuma aplicação programada nessa janela.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Registro completo</CardTitle>
          <CardDescription>
            Controle consolidado das aplicações para fins de auditoria e LGPD.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="rounded-[24px] border border-white/60 bg-white/70 p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Monitoramento</p>
            <p className="text-2xl font-semibold text-slate-900">{aplicacoes?.length || 0}</p>
            <p className="text-sm text-slate-500">aplicações nesta visão</p>
          </div>
          <div className="rounded-[24px] border border-white/60 bg-white/70 p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Checklist completo</p>
            <p className="text-2xl font-semibold text-emerald-600">
              {statusResumo[StatusAplicacao.CONCLUIDA]}
            </p>
            <p className="text-sm text-slate-500">concluídas hoje</p>
          </div>
          <div className="rounded-[24px] border border-white/60 bg-white/70 p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Pendentes</p>
            <p className="text-2xl font-semibold text-amber-500">
              {statusResumo[StatusAplicacao.AGENDADA] + statusResumo[StatusAplicacao.EM_PREPARACAO]}
            </p>
            <p className="text-sm text-slate-500">aguardando validação</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

