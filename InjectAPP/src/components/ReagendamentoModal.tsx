"use client";

import { useState, useMemo } from "react";
import {
  format,
  addDays,
  setHours,
  setMinutes,
  isSameDay,
  isAfter,
  isBefore,
  startOfWeek,
  addWeeks,
  subWeeks
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar, Clock, Sparkles, Loader2, Check, ChevronLeft, ChevronRight, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Agendamento } from "@/types";
import { useUpdateAgendamento } from "@/hooks/useAgendamentos";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

interface ReagendamentoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agendamento: Agendamento | null;
  agendamentos: Agendamento[];
  pacientesMap: Record<string, string>;
}

interface HorarioSugerido {
  data: Date;
  horario: string;
  motivo: string;
  score: number;
}

export function ReagendamentoModal({
  open,
  onOpenChange,
  agendamento,
  agendamentos,
  pacientesMap,
}: ReagendamentoModalProps) {
  const [selectedSlot, setSelectedSlot] = useState<HorarioSugerido | null>(null);
  const [manualDate, setManualDate] = useState<Date | null>(null);
  const [manualTime, setManualTime] = useState("");
  const [isManual, setIsManual] = useState(false);
  const [semanaAtual, setSemanaAtual] = useState(new Date());
  const [confirmacao, setConfirmacao] = useState<{
    open: boolean;
    novaData: Date | null;
    contador: number;
  }>({ open: false, novaData: null, contador: 0 });

  const updateAgendamento = useUpdateAgendamento();
  const queryClient = useQueryClient();

  // Gerar dias da semana atual
  const diasDaSemana = useMemo(() => {
    const inicio = startOfWeek(semanaAtual, { weekStartsOn: 1 }); // Segunda-feira
    return Array.from({ length: 7 }, (_, i) => addDays(inicio, i));
  }, [semanaAtual]);

  // Agendamentos do dia selecionado no modo manual
  const agendamentosDoDiaSelecionado = useMemo(() => {
    if (!manualDate) return [];
    return agendamentos
      .filter(
        (ag) =>
          isSameDay(new Date(ag.dataHora), manualDate) &&
          !["cancelado", "faltou"].includes(ag.status) &&
          ag.id !== agendamento?.id
      )
      .sort((a, b) => new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime());
  }, [manualDate, agendamentos, agendamento]);

  // Contar agendamentos por dia da semana
  const agendamentosPorDia = useMemo(() => {
    const contagem: Record<string, number> = {};
    diasDaSemana.forEach((dia) => {
      const key = format(dia, "yyyy-MM-dd");
      contagem[key] = agendamentos.filter(
        (ag) =>
          isSameDay(new Date(ag.dataHora), dia) &&
          !["cancelado", "faltou"].includes(ag.status)
      ).length;
    });
    return contagem;
  }, [diasDaSemana, agendamentos]);

  // Gerar sugestões inteligentes de horários
  const sugestoes = useMemo(() => {
    if (!agendamento) return [];

    const horarioOriginal = new Date(agendamento.dataHora);
    const horaOriginal = horarioOriginal.getHours();
    const minutoOriginal = horarioOriginal.getMinutes();
    const duracaoAgendamento = agendamento.duracao || 30;

    // Horários de funcionamento (8h às 18h)
    const HORA_INICIO = 8;
    const HORA_FIM = 18;

    // Próximos 7 dias úteis
    const diasParaAnalisar: Date[] = [];
    let diaAtual = new Date();

    while (diasParaAnalisar.length < 7) {
      diaAtual = addDays(diaAtual, 1);
      const diaSemana = diaAtual.getDay();
      // Pula domingo (0) e sábado (6)
      if (diaSemana !== 0 && diaSemana !== 6) {
        diasParaAnalisar.push(new Date(diaAtual));
      }
    }

    // Função para verificar se um horário está ocupado
    const horarioOcupado = (data: Date, hora: number, minuto: number): boolean => {
      const inicioSlot = setMinutes(setHours(new Date(data), hora), minuto);
      const fimSlot = new Date(inicioSlot.getTime() + duracaoAgendamento * 60000);

      return agendamentos.some((ag) => {
        if (ag.id === agendamento.id) return false;
        if (["cancelado", "faltou"].includes(ag.status)) return false;

        const inicioAg = new Date(ag.dataHora);
        const fimAg = new Date(inicioAg.getTime() + (ag.duracao || 30) * 60000);

        // Verifica sobreposição
        return (
          isSameDay(inicioAg, data) &&
          ((isAfter(inicioSlot, inicioAg) && isBefore(inicioSlot, fimAg)) ||
            (isAfter(fimSlot, inicioAg) && isBefore(fimSlot, fimAg)) ||
            (isBefore(inicioSlot, inicioAg) && isAfter(fimSlot, fimAg)) ||
            (inicioSlot.getTime() === inicioAg.getTime()))
        );
      });
    };

    // Contar agendamentos por dia
    const agendamentosPorDia = (data: Date): number => {
      return agendamentos.filter(
        (ag) =>
          isSameDay(new Date(ag.dataHora), data) &&
          !["cancelado", "faltou"].includes(ag.status)
      ).length;
    };

    const sugestoesGeradas: HorarioSugerido[] = [];

    // 1. Tentar mesmo horário nos próximos dias
    for (const dia of diasParaAnalisar) {
      if (!horarioOcupado(dia, horaOriginal, minutoOriginal)) {
        const cargaDia = agendamentosPorDia(dia);
        sugestoesGeradas.push({
          data: setMinutes(setHours(new Date(dia), horaOriginal), minutoOriginal),
          horario: `${horaOriginal.toString().padStart(2, "0")}:${minutoOriginal.toString().padStart(2, "0")}`,
          motivo: "Mesmo horário original",
          score: 100 - cargaDia * 5,
        });
        break;
      }
    }

    // 2. Horários com menor carga de trabalho
    for (const dia of diasParaAnalisar.slice(0, 3)) {
      const cargaDia = agendamentosPorDia(dia);

      // Testar horários em intervalos de 30 min
      for (let hora = HORA_INICIO; hora < HORA_FIM; hora++) {
        for (const minuto of [0, 30]) {
          if (!horarioOcupado(dia, hora, minuto)) {
            const dataHorario = setMinutes(setHours(new Date(dia), hora), minuto);

            // Calcular score baseado em vários fatores
            let score = 50;

            // Bonus por ser próximo ao horário original
            const diffHora = Math.abs(hora - horaOriginal);
            score += Math.max(0, 20 - diffHora * 5);

            // Bonus por dia com menos agendamentos
            score += Math.max(0, 30 - cargaDia * 5);

            // Bonus por horários "bons" (manhã e início da tarde)
            if (hora >= 9 && hora <= 11) score += 10;
            if (hora >= 14 && hora <= 16) score += 5;

            sugestoesGeradas.push({
              data: dataHorario,
              horario: `${hora.toString().padStart(2, "0")}:${minuto.toString().padStart(2, "0")}`,
              motivo: cargaDia <= 3 ? "Dia com menor demanda" : "Horário disponível",
              score,
            });
          }
        }
      }
    }

    // Ordenar por score e retornar os 2 melhores
    return sugestoesGeradas
      .sort((a, b) => b.score - a.score)
      .slice(0, 2);
  }, [agendamento, agendamentos]);

  const handleReagendar = () => {
    if (!agendamento) return;

    let novaData: Date;

    if (isManual && manualDate && manualTime) {
      const [hora, minuto] = manualTime.split(":").map(Number);
      novaData = setMinutes(setHours(new Date(manualDate), hora), minuto);
    } else if (selectedSlot) {
      novaData = selectedSlot.data;
    } else {
      return;
    }

    const vezesReagendadoAtual = agendamento.vezesReagendado || 0;
    const novoContador = vezesReagendadoAtual + 1;

    setConfirmacao({
      open: true,
      novaData,
      contador: novoContador,
    });
  };

  const confirmarReagendamento = async () => {
    if (!agendamento || !confirmacao.novaData) return;

    const dataOriginalFormatada = format(new Date(agendamento.dataHora), "dd/MM/yyyy HH:mm");
    const observacoesAtuais = agendamento.observacoes || "";
    const novaObservacao = observacoesAtuais
      ? `${observacoesAtuais}\n[Reagendado de ${dataOriginalFormatada}]`
      : `[Reagendado de ${dataOriginalFormatada}]`;

    try {
      // Atualizar o mesmo agendamento com nova data e contador incrementado
      await updateAgendamento.mutateAsync({
        id: agendamento.id,
        data: {
          dataHora: confirmacao.novaData,
          vezesReagendado: confirmacao.contador,
          status: "agendado", // Volta para agendado ao reagendar
          observacoes: novaObservacao,
        },
      });

      queryClient.invalidateQueries({ queryKey: ["agendamentos"] });

      // Fechar modais
      setConfirmacao({ open: false, novaData: null, contador: 0 });
      onOpenChange(false);

      // Reset state
      setSelectedSlot(null);
      setManualDate(null);
      setManualTime("");
      setIsManual(false);
      setSemanaAtual(new Date());
    } catch (error) {
      console.error("Erro ao reagendar:", error);
    }
  };

  const isLoading = updateAgendamento.isPending;
  const canSubmit = isManual ? (manualDate && manualTime) : !!selectedSlot;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#0A84FF]" />
            Reagendamento Inteligente
          </DialogTitle>
          <DialogDescription>
            {agendamento && (
              <>
                Reagendar {pacientesMap[agendamento.pacienteId] || "Paciente"} de{" "}
                {format(new Date(agendamento.dataHora), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Sugestões Inteligentes */}
          {!isManual && sugestoes.length > 0 && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Horários sugeridos</Label>
              {sugestoes.map((sugestao, index) => (
                <Card
                  key={index}
                  className={`cursor-pointer p-4 transition-all ${
                    selectedSlot === sugestao
                      ? "border-[#0A84FF] bg-[#0A84FF]/5 ring-1 ring-[#0A84FF]"
                      : "hover:border-slate-300"
                  }`}
                  onClick={() => setSelectedSlot(sugestao)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-slate-100 p-2">
                        <Calendar className="h-4 w-4 text-slate-600" />
                      </div>
                      <div>
                        <p className="font-medium">
                          {format(sugestao.data, "EEEE, dd 'de' MMMM", { locale: ptBR })}
                        </p>
                        <p className="flex items-center gap-1 text-sm text-slate-500">
                          <Clock className="h-3 w-3" />
                          {sugestao.horario}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">
                        {sugestao.motivo}
                      </Badge>
                      {selectedSlot === sugestao && (
                        <Check className="h-4 w-4 text-[#0A84FF]" />
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Opção Manual */}
          <div className="pt-4 border-t">
            <Button
              variant="outline"
              size="sm"
              className="w-full text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              onClick={() => {
                setIsManual(!isManual);
                setSelectedSlot(null);
              }}
            >
              {isManual ? "← Voltar para sugestões" : "Escolher data e horário manualmente"}
            </Button>
          </div>

          {isManual && (
            <div className="space-y-4">
              {/* Navegação da semana */}
              <div className="flex items-center justify-between">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setSemanaAtual(subWeeks(semanaAtual, 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm font-medium">
                  {format(diasDaSemana[0], "dd MMM", { locale: ptBR })} - {format(diasDaSemana[6], "dd MMM yyyy", { locale: ptBR })}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setSemanaAtual(addWeeks(semanaAtual, 1))}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              {/* Calendário da semana */}
              <div className="grid grid-cols-7 gap-1">
                {diasDaSemana.map((dia) => {
                  const key = format(dia, "yyyy-MM-dd");
                  const qtdAgendamentos = agendamentosPorDia[key] || 0;
                  const isSelected = manualDate && isSameDay(dia, manualDate);
                  const isToday = isSameDay(dia, new Date());
                  const isPast = isBefore(dia, new Date()) && !isToday;

                  return (
                    <button
                      key={key}
                      onClick={() => !isPast && setManualDate(dia)}
                      disabled={isPast}
                      className={cn(
                        "flex flex-col items-center p-2 rounded-lg text-xs transition-all",
                        isSelected && "bg-[#0A84FF] text-white",
                        !isSelected && !isPast && "hover:bg-slate-100",
                        isToday && !isSelected && "bg-slate-100 font-bold",
                        isPast && "opacity-40 cursor-not-allowed"
                      )}
                    >
                      <span className="text-[10px] uppercase">
                        {format(dia, "EEE", { locale: ptBR })}
                      </span>
                      <span className="text-sm font-semibold mt-0.5">
                        {format(dia, "dd")}
                      </span>
                      {qtdAgendamentos > 0 && (
                        <span className={cn(
                          "text-[9px] mt-1 px-1.5 rounded-full",
                          isSelected ? "bg-white/30" : "bg-slate-200"
                        )}>
                          {qtdAgendamentos}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Horário */}
              <div className="space-y-2">
                <Label htmlFor="manual-time">Horário</Label>
                <Input
                  id="manual-time"
                  type="time"
                  value={manualTime}
                  onChange={(e) => setManualTime(e.target.value)}
                  className="w-full"
                />
              </div>

              {/* Agendamentos do dia selecionado */}
              {manualDate && (
                <div className="space-y-2">
                  <Label className="text-xs text-slate-500">
                    Agendamentos em {format(manualDate, "dd/MM", { locale: ptBR })}
                  </Label>
                  {agendamentosDoDiaSelecionado.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">Nenhum agendamento neste dia</p>
                  ) : (
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {agendamentosDoDiaSelecionado.map((ag) => (
                        <div
                          key={ag.id}
                          className="flex items-center justify-between text-xs bg-slate-50 rounded p-2"
                        >
                          <div className="flex items-center gap-2">
                            <Clock className="h-3 w-3 text-slate-400" />
                            <span className="font-medium">
                              {format(new Date(ag.dataHora), "HH:mm")}
                            </span>
                            <span className="text-slate-500">
                              {pacientesMap[ag.pacienteId]?.split(" ")[0] || "Paciente"}
                            </span>
                          </div>
                          <span className="text-slate-400">{ag.duracao}min</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleReagendar} disabled={!canSubmit || isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Reagendando...
              </>
            ) : (
              "Confirmar Reagendamento"
            )}
          </Button>
        </div>
      </DialogContent>

      {/* Modal de Confirmação */}
      <AlertDialog open={confirmacao.open} onOpenChange={(open) => !open && setConfirmacao({ open: false, novaData: null, contador: 0 })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Check className="h-5 w-5 text-green-600" />
              Confirmar Reagendamento
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4 pt-2">
                <p>Você está prestes a reagendar este atendimento:</p>

                <div className="rounded-lg bg-slate-50 p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Paciente:</span>
                    <span className="font-medium">
                      {agendamento ? pacientesMap[agendamento.pacienteId] || "Paciente" : ""}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Nova data:</span>
                    <span className="font-medium text-[#0A84FF]">
                      {confirmacao.novaData && format(confirmacao.novaData, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                    </span>
                  </div>
                  {confirmacao.contador > 1 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Vezes reagendado:</span>
                      <span className="font-medium text-amber-600">
                        {confirmacao.contador}x
                      </span>
                    </div>
                  )}
                </div>

                {confirmacao.contador >= 3 && (
                  <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-700">
                    <strong>Atenção:</strong> Este agendamento já foi reagendado {confirmacao.contador - 1} vezes anteriormente.
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Voltar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmarReagendamento}
              disabled={isLoading}
              className="bg-[#0A84FF] hover:bg-[#0A84FF]/90"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processando...
                </>
              ) : (
                "Confirmar"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
