"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar, Clock, Users, CheckCircle2, AlertTriangle, Loader2, List, X, UserX, CalendarClock, MoreHorizontal, DollarSign } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAgendamentos, useUpdateAgendamentoStatus } from "@/hooks/useAgendamentos";
import { usePacientes } from "@/hooks/usePacientes";
import { usePrescricoes } from "@/hooks/usePrescricoes";
import { Agendamento } from "@/types";
import { CalendarioSimples } from "@/components/CalendarioSimples";
import { ReagendamentoModal } from "@/components/ReagendamentoModal";
import { RecebimentoModal } from "@/components/financeiro/RecebimentoModal";

const statusMeta: Record<
  Agendamento["status"],
  { label: string; badge: string; description: string }
> = {
  agendado: { label: "Agendado", badge: "bg-slate-200 text-slate-800", description: "Aguardando confirmação" },
  confirmado: { label: "Confirmado", badge: "bg-[#0A84FF]/10 text-[#0A84FF]", description: "Paciente confirmado" },
  realizado: { label: "Realizado", badge: "bg-emerald-50 text-emerald-600", description: "Atendimento concluído" },
  cancelado: { label: "Cancelado", badge: "bg-rose-50 text-rose-500", description: "Interrompido" },
  faltou: { label: "Faltou", badge: "bg-amber-50 text-amber-600", description: "Paciente ausente" },
};

const statusFlow: Record<Agendamento["status"], Agendamento["status"] | null> = {
  agendado: "confirmado",
  confirmado: "realizado",
  realizado: null,
  cancelado: null,
  faltou: null,
};

const filters: Array<"todos" | Agendamento["status"]> = [
  "todos",
  "agendado",
  "confirmado",
  "realizado",
  "cancelado",
  "faltou",
];

export default function AgendamentosPage() {
  const [filter, setFilter] = useState<"todos" | Agendamento["status"]>("todos");
  const [reagendamentoModal, setReagendamentoModal] = useState<{ open: boolean; agendamento: Agendamento | null }>({
    open: false,
    agendamento: null,
  });
  const [recebimentoModal, setRecebimentoModal] = useState<{ open: boolean; pacienteId: string; pacienteNome: string }>({
    open: false,
    pacienteId: "",
    pacienteNome: "",
  });
  const { data: agendamentos, isLoading } = useAgendamentos(filter === "todos" ? undefined : filter);
  const { data: pacientes } = usePacientes();
  const { data: prescricoes } = usePrescricoes();
  const updateStatus = useUpdateAgendamentoStatus();

  const pacientesMap = useMemo(() => {
    return (pacientes || []).reduce<Record<string, string>>((acc, paciente) => {
      acc[paciente.id] = `${paciente.nome} ${paciente.sobrenome}`;
      return acc;
    }, {});
  }, [pacientes]);

  const prescricoesMap = useMemo(() => {
    return (prescricoes || []).reduce<Record<string, string>>((acc, prescricao) => {
      acc[prescricao.id] = `${prescricao.dose} · ${prescricao.frequencia}`;
      return acc;
    }, {});
  }, [prescricoes]);

  const resumo = useMemo(() => {
    const base: Record<Agendamento["status"], number> = {
      agendado: 0,
      confirmado: 0,
      realizado: 0,
      cancelado: 0,
      faltou: 0,
    };
    (agendamentos || []).forEach((item) => {
      base[item.status] += 1;
    });
    return base;
  }, [agendamentos]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-3 text-2xl">
                <span className="rounded-2xl bg-[#0A84FF]/10 p-3 text-[#0A84FF]">
                  <Calendar className="h-5 w-5" />
                </span>
                Agenda assistencial
              </CardTitle>
              <CardDescription className="mt-2">Controle de slots e confirmação para cada paciente.</CardDescription>
            </div>
            <Link href="/agendamentos/novo">
              <Button className="rounded-[999px] px-6 py-2">Novo agendamento</Button>
            </Link>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {Object.entries(resumo).map(([statusKey, value]) => {
          const meta = statusMeta[statusKey as Agendamento["status"]];
          return (
            <Card key={statusKey} className="p-5">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">{meta.label}</p>
              <p className="text-3xl font-semibold text-slate-900">{value}</p>
              <p className="text-sm text-slate-500">{meta.description}</p>
            </Card>
          );
        })}
      </div>

      <Tabs defaultValue="calendar" className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="calendar" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Calendário
          </TabsTrigger>
          <TabsTrigger value="list" className="flex items-center gap-2">
            <List className="h-4 w-4" />
            Lista
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calendar" className="space-y-6">
          {isLoading ? (
            <Card>
              <CardContent className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </CardContent>
            </Card>
          ) : (
            <CalendarioSimples
              agendamentos={agendamentos || []}
              pacientesMap={pacientesMap}
              prescricoesMap={prescricoesMap}
              onReagendar={(agendamento) => setReagendamentoModal({ open: true, agendamento })}
              onReceber={(pacienteId, pacienteNome) => setRecebimentoModal({ open: true, pacienteId, pacienteNome })}
            />
          )}
        </TabsContent>

        <TabsContent value="list" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Filtros</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex flex-wrap gap-3">
                {filters.map((option) => (
                  <Button
                    key={option}
                    variant={filter === option ? "default" : "outline"}
                    onClick={() => setFilter(option)}
                    className="rounded-[999px] px-5 py-2 text-sm"
                  >
                    {option === "todos" ? "Todos" : statusMeta[option].label}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-[1fr_0.4fr]">
        <Card>
          <CardHeader>
            <CardTitle>Próximos agendamentos</CardTitle>
            <CardDescription>{agendamentos?.length || 0} registros nesta visão.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              <div className="flex items-center gap-3 text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin" />
                Carregando agendamentos...
              </div>
            ) : agendamentos && agendamentos.length > 0 ? (
              agendamentos.map((agendamento) => {
                const meta = statusMeta[agendamento.status];
                const nextStatus = statusFlow[agendamento.status];

                return (
                  <div
                    key={agendamento.id}
                    className="rounded-[26px] border border-white/50 bg-white/80 p-4 shadow-inner"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-lg font-semibold text-slate-900">
                          {pacientesMap[agendamento.pacienteId] || "Paciente não identificado"}
                        </p>
                        <p className="text-sm text-slate-500">
                          {agendamento.titulo ||
                            (agendamento.prescricaoId
                              ? prescricoesMap[agendamento.prescricaoId]
                              : "Prescrição livre")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {agendamento.vezesReagendado && agendamento.vezesReagendado > 0 && (
                          <Badge variant="outline" className="text-xs text-amber-600 border-amber-300 bg-amber-50">
                            {agendamento.vezesReagendado}x reagendado
                          </Badge>
                        )}
                        <Badge className={meta.badge}>{meta.label}</Badge>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-500">
                      <span className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        {format(agendamento.dataHora, "dd MMMM · HH:mm", { locale: ptBR })}
                      </span>
                      <span className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Duração {agendamento.duracao} min
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm text-slate-500">{meta.description}</p>
                      <div className="flex flex-wrap gap-2">
                        {/* Botão principal de avanço de status */}
                        {nextStatus && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-[999px]"
                            onClick={() => updateStatus.mutate({ id: agendamento.id, status: nextStatus })}
                            disabled={updateStatus.isPending}
                          >
                            {updateStatus.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                {statusMeta[nextStatus].label}
                                <CheckCircle2 className="ml-2 h-3 w-3" />
                              </>
                            )}
                          </Button>
                        )}

                        {/* Menu de ações adicionais */}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="rounded-[999px] px-2">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => setRecebimentoModal({
                                open: true,
                                pacienteId: agendamento.pacienteId,
                                pacienteNome: pacientesMap[agendamento.pacienteId] || "Paciente",
                              })}
                              className="cursor-pointer text-green-600"
                            >
                              <DollarSign className="mr-2 h-4 w-4" />
                              Receber Pagamento
                            </DropdownMenuItem>
                            {!["realizado", "cancelado", "faltou"].includes(agendamento.status) && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => setReagendamentoModal({ open: true, agendamento })}
                                  className="cursor-pointer"
                                >
                                  <CalendarClock className="mr-2 h-4 w-4" />
                                  Reagendar
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => updateStatus.mutate({ id: agendamento.id, status: "faltou" })}
                                  className="cursor-pointer text-amber-600"
                                >
                                  <UserX className="mr-2 h-4 w-4" />
                                  Marcar como Faltou
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => updateStatus.mutate({ id: agendamento.id, status: "cancelado" })}
                                  className="cursor-pointer text-rose-600"
                                >
                                  <X className="mr-2 h-4 w-4" />
                                  Cancelar
                                </DropdownMenuItem>
                              </>
                            )}
                            {["cancelado", "faltou"].includes(agendamento.status) && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => setReagendamentoModal({ open: true, agendamento })}
                                  className="cursor-pointer"
                                >
                                  <CalendarClock className="mr-2 h-4 w-4" />
                                  Reagendar
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="rounded-[26px] bg-white/70 p-8 text-center text-slate-500 shadow-inner">
                <Calendar className="mx-auto mb-4 h-10 w-10 text-slate-400" />
                Nenhum agendamento encontrado para esse filtro.
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Alertas rápidos</CardTitle>
              <CardDescription>Fique atento aos compromissos críticos.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3 rounded-2xl bg-rose-50 p-3 text-sm text-rose-600">
                <AlertTriangle className="h-4 w-4" />
                {resumo.cancelado + resumo.faltou} agendamentos precisam de reagendamento imediato.
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-amber-50 p-3 text-sm text-amber-600">
                <Clock className="h-4 w-4" />
                {resumo.agendado} aguardando confirmação nas próximas 6 horas.
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Métricas operacionais</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-600">
              <div className="flex items-center justify-between rounded-2xl border border-white/60 bg-white/70 p-3">
                <span>Taxa de confirmação</span>
                <span className="font-semibold text-[#0A84FF]">
                  {agendamentos && agendamentos.length
                    ? `${Math.round((resumo.confirmado / agendamentos.length) * 100)}%`
                    : "0%"}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-white/60 bg-white/70 p-3">
                <span>Adesão ao horário</span>
                <span className="font-semibold text-emerald-600">92%</span>
              </div>
            </CardContent>
          </Card>
        </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Modal de Reagendamento Inteligente */}
      <ReagendamentoModal
        open={reagendamentoModal.open}
        onOpenChange={(open) => setReagendamentoModal({ open, agendamento: open ? reagendamentoModal.agendamento : null })}
        agendamento={reagendamentoModal.agendamento}
        agendamentos={agendamentos || []}
        pacientesMap={pacientesMap}
      />

      {/* Modal de Recebimento */}
      <RecebimentoModal
        open={recebimentoModal.open}
        onOpenChange={(open) => setRecebimentoModal({ ...recebimentoModal, open })}
        pacienteId={recebimentoModal.pacienteId}
        pacienteNome={recebimentoModal.pacienteNome}
      />
    </div>
  );
}


