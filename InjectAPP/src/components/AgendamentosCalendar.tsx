"use client";

import { useMemo, useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Agendamento } from "@/types";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar as CalendarIcon, Clock, Users, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface AgendamentosCalendarProps {
  agendamentos: Agendamento[];
  pacientesMap: Record<string, string>;
  prescricoesMap: Record<string, string>;
}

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

const calendarClassNames = {
  months: "w-full",
  month: "w-full space-y-4",
  caption: "flex justify-center pt-1 relative items-center mb-4",
  caption_label: "text-base font-semibold text-slate-900",
  nav: "flex items-center gap-1",
  nav_button: "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-slate-100 h-8 w-8 border border-slate-200",
  nav_button_previous: "absolute left-0",
  nav_button_next: "absolute right-0",
  table: "w-full border-collapse mt-4",
  head_row: "flex w-full",
  head_cell: "text-slate-600 w-full font-medium text-sm text-center pb-2",
  row: "flex w-full mt-0.5",
  cell: "relative p-0 text-center text-sm focus-within:relative focus-within:z-20 w-full",
  day: "inline-flex items-center justify-center rounded-md w-full h-10 text-sm font-normal hover:bg-slate-100 transition-colors cursor-pointer",
  day_selected: "bg-[#0A84FF] text-white hover:bg-[#0A84FF] hover:text-white font-semibold",
  day_today: "bg-slate-100 font-semibold",
  day_outside: "text-slate-300",
  day_disabled: "text-slate-200 cursor-not-allowed hover:bg-transparent",
  day_range_middle: "aria-selected:bg-slate-100",
  day_hidden: "invisible",
};


export function AgendamentosCalendar({ agendamentos, pacientesMap, prescricoesMap }: AgendamentosCalendarProps) {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  // Agrupar agendamentos por dia
  const agendamentosPorDia = useMemo(() => {
    const groups: Record<string, Agendamento[]> = {};

    agendamentos.forEach((agendamento) => {
      const dateKey = format(agendamento.dataHora, "yyyy-MM-dd");
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(agendamento);
    });

    return groups;
  }, [agendamentos]);

  // Agendamentos do dia selecionado
  const agendamentosDoDia = useMemo(() => {
    if (!selectedDate) return [];
    const dateKey = format(selectedDate, "yyyy-MM-dd");
    return (agendamentosPorDia[dateKey] || []).sort(
      (a, b) => new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime()
    );
  }, [selectedDate, agendamentosPorDia]);

  // Dias com agendamentos
  const diasComAgendamentos = useMemo(() => {
    return Object.keys(agendamentosPorDia).map(dateStr => new Date(dateStr + "T12:00:00"));
  }, [agendamentosPorDia]);

  // Customizar dias no calendário
  const modifiers = {
    temAgendamento: diasComAgendamentos,
  };

  const modifiersClassNames = {
    temAgendamento:
      "relative after:content-[''] after:absolute after:bottom-0.5 after:left-1/2 after:-translate-x-1/2 after:h-1 after:w-1 after:rounded-full after:bg-[#0A84FF]",
  };


  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
      {/* Calendário */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5 text-[#0A84FF]" />
            Calendário Mensal
          </CardTitle>
          <CardDescription>Selecione um dia para ver os agendamentos</CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={setSelectedDate}
            locale={ptBR}
            modifiers={modifiers}
            modifiersClassNames={modifiersClassNames}
            classNames={calendarClassNames}
            className="w-full p-0"
            weekStartsOn={0}
          />

          <div className="mt-6 pt-4 border-t space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Legenda</p>
            <div className="flex flex-col gap-2 text-sm">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-[#0A84FF]" />
                <span className="text-slate-700">Dia selecionado</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-slate-100" />
                <span className="text-slate-700">Hoje</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative h-3 w-3 rounded-full border border-slate-300">
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-[#0A84FF]" />
                </div>
                <span className="text-slate-700">Tem agendamentos</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Agendamentos do Dia */}
      <Card>
        <CardHeader>
          <CardTitle>
            {selectedDate ? format(selectedDate, "dd 'de' MMMM", { locale: ptBR }) : "Selecione uma data"}
          </CardTitle>
          <CardDescription>
            {agendamentosDoDia.length === 0
              ? "Nenhum agendamento nesta data"
              : `${agendamentosDoDia.length} ${agendamentosDoDia.length === 1 ? "agendamento" : "agendamentos"}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {agendamentosDoDia.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 p-8 text-center text-sm text-slate-500">
              <CalendarIcon className="mx-auto mb-3 h-10 w-10 text-slate-400" />
              <p className="font-medium">Nenhum agendamento</p>
              <p className="text-xs mt-1">Esta data está livre</p>
              {selectedDate && (
                <Link href={`/agendamentos/novo?data=${format(selectedDate, "yyyy-MM-dd")}`}>
                  <Button className="mt-4" size="sm">
                    Criar agendamento
                  </Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto">
              {agendamentosDoDia.map((agendamento) => (
                <div
                  key={agendamento.id}
                  className="rounded-2xl border bg-white p-4 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <div className={cn("h-2 w-2 rounded-full", statusColors[agendamento.status])} />
                        <p className="font-semibold text-slate-900">
                          {pacientesMap[agendamento.pacienteId] || "Paciente não identificado"}
                        </p>
                      </div>

                      <p className="text-sm text-slate-600 mb-2">
                        {agendamento.titulo ||
                          (agendamento.prescricaoId
                            ? prescricoesMap[agendamento.prescricaoId]
                            : "Prescrição livre")}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          {format(agendamento.dataHora, "HH:mm", { locale: ptBR })}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5" />
                          {agendamento.duracao} min
                        </span>
                      </div>
                    </div>

                    <Badge variant="outline" className="text-xs">
                      {statusLabels[agendamento.status]}
                    </Badge>
                  </div>

                  {agendamento.observacoes && (
                    <p className="mt-3 text-xs text-slate-500 border-t pt-2">
                      {agendamento.observacoes}
                    </p>
                  )}

                  {!["realizado", "cancelado", "faltou"].includes(agendamento.status) && (
                    <div className="mt-3 flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1 text-xs" asChild>
                        <Link href={`/aplicacoes/nova?agendamentoId=${agendamento.id}`}>
                          Registrar aplicação
                        </Link>
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
