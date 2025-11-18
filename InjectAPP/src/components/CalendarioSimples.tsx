"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Agendamento } from "@/types";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  addMonths,
  subMonths
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Clock, Users, CheckCircle2, MoreHorizontal, CalendarClock, UserX, X, Loader2, DollarSign } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUpdateAgendamentoStatus } from "@/hooks/useAgendamentos";

interface CalendarioSimplesProps {
  agendamentos: Agendamento[];
  pacientesMap: Record<string, string>;
  prescricoesMap: Record<string, string>;
  onReagendar?: (agendamento: Agendamento) => void;
  onReceber?: (pacienteId: string, pacienteNome: string) => void;
}

const statusFlow: Record<Agendamento["status"], Agendamento["status"] | null> = {
  agendado: "confirmado",
  confirmado: "realizado",
  realizado: null,
  cancelado: null,
  faltou: null,
};

const statusColors: Record<Agendamento["status"], string> = {
  agendado: "bg-slate-500",
  confirmado: "bg-blue-500",
  realizado: "bg-green-500",
  cancelado: "bg-red-500",
  faltou: "bg-amber-500",
};

const statusLabels: Record<Agendamento["status"], string> = {
  agendado: "Agendado",
  confirmado: "Confirmado",
  realizado: "Realizado",
  cancelado: "Cancelado",
  faltou: "Faltou",
};

const DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function CalendarioSimples({ agendamentos, pacientesMap, prescricoesMap, onReagendar, onReceber }: CalendarioSimplesProps) {
  const [mesAtual, setMesAtual] = useState(new Date());
  const [diaSelecionado, setDiaSelecionado] = useState<Date>(new Date());
  const updateStatus = useUpdateAgendamentoStatus();

  // Agrupar agendamentos por dia
  const agendamentosPorDia = useMemo(() => {
    const grupos: Record<string, Agendamento[]> = {};
    agendamentos.forEach((ag) => {
      const key = format(ag.dataHora, "yyyy-MM-dd");
      if (!grupos[key]) grupos[key] = [];
      grupos[key].push(ag);
    });
    return grupos;
  }, [agendamentos]);

  // Gerar dias do mês
  const diasDoMes = useMemo(() => {
    const inicio = startOfMonth(mesAtual);
    const fim = endOfMonth(mesAtual);
    const dias = eachDayOfInterval({ start: inicio, end: fim });

    // Preencher dias vazios no começo
    const primeiroDiaSemana = inicio.getDay();
    const diasVaziosInicio = Array(primeiroDiaSemana).fill(null);

    return [...diasVaziosInicio, ...dias];
  }, [mesAtual]);

  // Agendamentos do dia selecionado
  const agendamentosDoDia = useMemo(() => {
    const key = format(diaSelecionado, "yyyy-MM-dd");
    return (agendamentosPorDia[key] || []).sort(
      (a, b) => new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime()
    );
  }, [diaSelecionado, agendamentosPorDia]);

  const mesAnterior = () => setMesAtual(subMonths(mesAtual, 1));
  const proximoMes = () => setMesAtual(addMonths(mesAtual, 1));

  const temAgendamentos = (dia: Date) => {
    const key = format(dia, "yyyy-MM-dd");
    return agendamentosPorDia[key]?.length > 0;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
      {/* CALENDÁRIO */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl font-bold capitalize">
              {format(mesAtual, "MMMM yyyy", { locale: ptBR })}
            </CardTitle>
            <div className="flex gap-1">
              <Button variant="outline" size="icon" onClick={mesAnterior} className="h-9 w-9">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={proximoMes} className="h-9 w-9">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Cabeçalho dos dias da semana */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {DIAS_SEMANA.map((dia) => (
              <div key={dia} className="text-center text-xs font-semibold text-slate-500 py-2">
                {dia}
              </div>
            ))}
          </div>

          {/* Grade de dias */}
          <div className="grid grid-cols-7 gap-1">
            {diasDoMes.map((dia, index) => {
              if (!dia) {
                return <div key={`vazio-${index}`} className="aspect-square" />;
              }

              const ehHoje = isToday(dia);
              const ehSelecionado = isSameDay(dia, diaSelecionado);
              const temAg = temAgendamentos(dia);

              return (
                <button
                  key={dia.toISOString()}
                  onClick={() => setDiaSelecionado(dia)}
                  className={cn(
                    "aspect-square rounded-lg text-sm font-medium transition-all relative",
                    "hover:bg-slate-100",
                    ehSelecionado && "bg-[#0A84FF] text-white hover:bg-[#0A84FF]",
                    ehHoje && !ehSelecionado && "bg-slate-100 font-bold",
                    !isSameMonth(dia, mesAtual) && "text-slate-300"
                  )}
                >
                  {format(dia, "d")}
                  {temAg && (
                    <div className={cn(
                      "absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full",
                      ehSelecionado ? "bg-white" : "bg-[#0A84FF]"
                    )} />
                  )}
                </button>
              );
            })}
          </div>

          {/* Legenda */}
          <div className="mt-6 pt-4 border-t space-y-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Legenda</p>
            <div className="flex flex-col gap-1.5 text-xs">
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded bg-[#0A84FF]" />
                <span className="text-slate-600">Dia selecionado</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded bg-slate-100 font-bold flex items-center justify-center text-[10px]">
                  15
                </div>
                <span className="text-slate-600">Hoje</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded border flex items-center justify-center relative">
                  <span className="text-[10px]">20</span>
                  <div className="absolute bottom-0.5 h-1 w-1 rounded-full bg-[#0A84FF]" />
                </div>
                <span className="text-slate-600">Tem agendamentos</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* LISTA DE AGENDAMENTOS DO DIA */}
      <Card>
        <CardHeader>
          <CardTitle>{format(diaSelecionado, "dd 'de' MMMM", { locale: ptBR })}</CardTitle>
          <CardDescription>
            {agendamentosDoDia.length === 0
              ? "Nenhum agendamento"
              : `${agendamentosDoDia.length} ${agendamentosDoDia.length === 1 ? "agendamento" : "agendamentos"}`}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {agendamentosDoDia.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <p className="font-medium">Nenhum agendamento nesta data</p>
              <p className="text-sm mt-1">Este dia está livre</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {agendamentosDoDia.map((ag) => {
                const nextStatus = statusFlow[ag.status];

                return (
                  <div
                    key={ag.id}
                    className="rounded-xl border bg-white p-4 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <div className={cn("h-2 w-2 rounded-full", statusColors[ag.status])} />
                          <p className="font-semibold text-slate-900">
                            {pacientesMap[ag.pacienteId] || "Paciente não identificado"}
                          </p>
                        </div>

                        <p className="text-sm text-slate-600 mb-2">
                          {ag.titulo || (ag.prescricaoId ? prescricoesMap[ag.prescricaoId] : "Prescrição livre")}
                        </p>

                        <div className="flex items-center gap-3 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {format(ag.dataHora, "HH:mm")}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" />
                            {ag.duracao} min
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1">
                        {ag.vezesReagendado && ag.vezesReagendado > 0 && (
                          <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-300 bg-amber-50">
                            {ag.vezesReagendado}x reagendado
                          </Badge>
                        )}
                        <Badge variant="outline">{statusLabels[ag.status]}</Badge>
                      </div>
                    </div>

                    {ag.observacoes && (
                      <p className="mt-3 text-xs text-slate-500 border-t pt-2">{ag.observacoes}</p>
                    )}

                    <div className="mt-3 flex items-center justify-end gap-2">
                      {/* Botão principal de avanço de status */}
                      {nextStatus && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-[999px]"
                          onClick={() => updateStatus.mutate({ id: ag.id, status: nextStatus })}
                          disabled={updateStatus.isPending}
                        >
                          {updateStatus.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              {statusLabels[nextStatus]}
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
                          {onReceber && (
                            <DropdownMenuItem
                              onClick={() => onReceber(ag.pacienteId, pacientesMap[ag.pacienteId] || "Paciente")}
                              className="cursor-pointer text-green-600"
                            >
                              <DollarSign className="mr-2 h-4 w-4" />
                              Receber Pagamento
                            </DropdownMenuItem>
                          )}
                          {!["realizado", "cancelado", "faltou"].includes(ag.status) && (
                            <>
                              {onReceber && <DropdownMenuSeparator />}
                              {onReagendar && (
                                <DropdownMenuItem
                                  onClick={() => onReagendar(ag)}
                                  className="cursor-pointer"
                                >
                                  <CalendarClock className="mr-2 h-4 w-4" />
                                  Reagendar
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => updateStatus.mutate({ id: ag.id, status: "faltou" })}
                                className="cursor-pointer text-amber-600"
                              >
                                <UserX className="mr-2 h-4 w-4" />
                                Marcar como Faltou
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => updateStatus.mutate({ id: ag.id, status: "cancelado" })}
                                className="cursor-pointer text-rose-600"
                              >
                                <X className="mr-2 h-4 w-4" />
                                Cancelar
                              </DropdownMenuItem>
                            </>
                          )}
                          {["cancelado", "faltou"].includes(ag.status) && onReagendar && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => onReagendar(ag)}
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
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
