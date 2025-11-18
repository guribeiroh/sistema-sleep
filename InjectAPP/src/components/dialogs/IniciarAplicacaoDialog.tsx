"use client";

import { useState, useMemo } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Loader2, Syringe, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Agendamento, Medicamento, StatusAplicacao } from "@/types";
import { useCreateAplicacao, useUpdateAplicacaoStatus } from "@/hooks/useAplicacoes";
import { useUpdateAgendamentoStatus } from "@/hooks/useAgendamentos";
import { useMedicamento } from "@/hooks/useMedicamentos";
import { calcularDosagemComSugestaoSeringa } from "@/lib/calculos-dosagem";
import { parseDoseToNumber } from "@/lib/utils";

interface IniciarAplicacaoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agendamento: Agendamento | null;
  pacienteNome: string;
  medicamentoNome: string;
  prescricaoId?: string;
  medicamentoId?: string;
  loteId?: string;
  numeroAplicacao?: number | null;
  totalAplicacoes?: number | null;
  doseAtualMg?: string;
  proximasAplicacoes?: Array<{ id: string; titulo: string; dose: string }>;
}

export function IniciarAplicacaoDialog({
  open,
  onOpenChange,
  agendamento,
  pacienteNome,
  medicamentoNome,
  prescricaoId,
  medicamentoId,
  loteId,
  numeroAplicacao,
  totalAplicacoes,
  doseAtualMg,
  proximasAplicacoes = [],
}: IniciarAplicacaoDialogProps) {
  const [observacoes, setObservacoes] = useState("");
  const [doseAtual, setDoseAtual] = useState(doseAtualMg || "");
  const [ajustarProximas, setAjustarProximas] = useState(false);
  const [proximasDoses, setProximasDoses] = useState<Record<string, string>>({});
  const createAplicacao = useCreateAplicacao();
  const updateAplicacaoStatus = useUpdateAplicacaoStatus();
  const updateAgendamentoStatus = useUpdateAgendamentoStatus();

  // Buscar dados do medicamento para cálculo
  const { data: medicamento } = useMedicamento(medicamentoId);

  // Calcular dosagem em UI
  const calculoDosagem = useMemo(() => {
    if (!medicamento || !doseAtual) return null;

    const doseMg = parseDoseToNumber(doseAtual);
    if (!doseMg || doseMg <= 0) return null;

    try {
      return calcularDosagemComSugestaoSeringa(
        doseMg,
        medicamento.concentracaoMg,
        medicamento.volumeMl,
        medicamento.seringaRecomendada
      );
    } catch (error) {
      console.error("Erro ao calcular dosagem:", error);
      return null;
    }
  }, [medicamento, doseAtual]);

  // Atualiza dose atual quando o dialog abre
  useState(() => {
    if (open && doseAtualMg) {
      setDoseAtual(doseAtualMg);
    }
  });

  const handleIniciar = async () => {
    if (!agendamento || !prescricaoId || !medicamentoId) {
      toast.error("Dados incompletos", {
        description: "Faltam informações necessárias para iniciar a aplicação.",
      });
      return;
    }

    try {
      console.log("🚀 Iniciando aplicação no modo foco...");

      // Cria a aplicação (status inicial: AGENDADA)
      const aplicacaoCriada = await createAplicacao.mutateAsync({
        pacienteId: agendamento.pacienteId,
        prescricaoId,
        agendamentoId: agendamento.id,
        cronogramaId: agendamento.cronogramaId,
        medicamentoId,
        loteId: loteId || "", // Você pode melhorar isso para selecionar lote automaticamente
        dataAgendada: agendamento.dataHora,
        observacoes: observacoes || undefined,
      });

      console.log("✅ Aplicação criada:", aplicacaoCriada.id);

      // Marca a aplicação como CONCLUÍDA (isso vai debitar do estoque!)
      console.log("💉 Marcando como CONCLUÍDA para debitar estoque...");
      await updateAplicacaoStatus.mutateAsync({
        id: aplicacaoCriada.id,
        status: StatusAplicacao.CONCLUIDA,
      });

      console.log("✅ Aplicação marcada como CONCLUÍDA!");

      // Marca o agendamento como realizado
      await updateAgendamentoStatus.mutateAsync({
        id: agendamento.id,
        status: "realizado",
      });

      toast.success("Aplicação concluída!", {
        description: `Aplicação registrada e estoque debitado para ${pacienteNome}.`,
      });

      // Limpa o formulário e fecha
      setObservacoes("");
      setDoseAtual(doseAtualMg || "");
      setAjustarProximas(false);
      setProximasDoses({});
      onOpenChange(false);
    } catch (error) {
      console.error("Erro ao iniciar aplicação:", error);
      toast.error("Erro ao iniciar aplicação", {
        description: error instanceof Error ? error.message : "Tente novamente.",
      });
    }
  };

  if (!agendamento) return null;

  const temProximas = proximasAplicacoes.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Syringe className="h-6 w-6 text-blue-600" />
            Iniciar Aplicação
          </DialogTitle>
          <DialogDescription>
            Registre a aplicação para {pacienteNome}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4 overflow-y-auto pr-2 scrollbar-invisible">
          {/* Informações do agendamento */}
          <div className="rounded-2xl border-2 border-blue-100 bg-blue-50/50 p-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Paciente</p>
                <p className="text-lg font-semibold text-slate-900">{pacienteNome}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Medicamento</p>
                <p className="text-lg font-semibold text-slate-900">{medicamentoNome}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Horário</p>
                <p className="text-lg font-semibold text-slate-900">
                  {format(agendamento.dataHora, "HH:mm", { locale: ptBR })}
                </p>
              </div>
              {numeroAplicacao && totalAplicacoes && (
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Aplicação</p>
                  <p className="text-lg font-semibold text-blue-600">
                    {numeroAplicacao}ª de {totalAplicacoes}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Informações de Dosagem */}
          {calculoDosagem && (
            <div className="rounded-xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-white p-4">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="text-center">
                  <p className="text-xs uppercase tracking-wider text-slate-500 mb-1">Dose</p>
                  <p className="text-2xl font-bold text-slate-900">{calculoDosagem.doseMg}</p>
                  <p className="text-sm text-slate-600">mg</p>
                </div>
                <div className="text-center">
                  <p className="text-xs uppercase tracking-wider text-slate-500 mb-1">Volume</p>
                  <p className="text-2xl font-bold text-slate-900">{calculoDosagem.volumeMl}</p>
                  <p className="text-sm text-slate-600">mL</p>
                </div>
                {calculoDosagem.unidadesInsulinaUI && (
                  <div className="text-center bg-blue-100 rounded-lg p-2">
                    <p className="text-xs uppercase tracking-wider text-blue-700 mb-1">💉 Seringa</p>
                    <p className="text-3xl font-black text-blue-600">{calculoDosagem.unidadesInsulinaUI}</p>
                    <p className="text-sm font-semibold text-blue-700">UI</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Dose atual */}
          <div className="space-y-2">
            <Label htmlFor="dose-atual">
              Dose desta aplicação (mg)
              <span className="ml-2 text-xs text-slate-500">
                Ajuste se necessário
              </span>
            </Label>
            <Input
              id="dose-atual"
              type="text"
              placeholder="Ex: 7.5 mg"
              value={doseAtual}
              onChange={(e) => setDoseAtual(e.target.value)}
              className="rounded-xl font-semibold"
            />
            <p className="text-xs text-slate-500">
              Dose prescrita: {doseAtualMg || "Não definida"}
            </p>
          </div>

          {/* Ajuste das próximas aplicações */}
          {temProximas && (
            <div className="space-y-3 rounded-xl border-2 border-blue-100 bg-blue-50/30 p-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">
                  Ajustar doses das próximas aplicações
                </Label>
                <Button
                  type="button"
                  variant={ajustarProximas ? "default" : "outline"}
                  size="sm"
                  onClick={() => setAjustarProximas(!ajustarProximas)}
                  className="rounded-lg"
                >
                  {ajustarProximas ? "Ocultar" : "Mostrar"}
                </Button>
              </div>

              {ajustarProximas && (
                <div className="space-y-3 pt-2">
                  <p className="text-sm text-slate-600">
                    Ajuste as doses das próximas {proximasAplicacoes.length} aplicações:
                  </p>
                  {proximasAplicacoes.map((proxima, index) => (
                    <div key={proxima.id} className="space-y-1">
                      <Label htmlFor={`proxima-${proxima.id}`} className="text-sm">
                        {index + 1}. {proxima.titulo}
                      </Label>
                      <Input
                        id={`proxima-${proxima.id}`}
                        type="text"
                        placeholder={proxima.dose}
                        value={proximasDoses[proxima.id] || ""}
                        onChange={(e) =>
                          setProximasDoses((prev) => ({
                            ...prev,
                            [proxima.id]: e.target.value,
                          }))
                        }
                        className="rounded-lg"
                      />
                      <p className="text-xs text-slate-500">Dose original: {proxima.dose}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Observações */}
          <div className="space-y-2">
            <Label htmlFor="observacoes">
              Observações desta aplicação
              <span className="ml-2 text-xs text-slate-500">(opcional)</span>
            </Label>
            <Textarea
              id="observacoes"
              placeholder="Registre observações importantes sobre esta aplicação..."
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              rows={4}
              className="rounded-xl"
            />
          </div>

          {/* Alertas */}
          {numeroAplicacao && numeroAplicacao > 1 && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
              <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" />
              <div className="text-sm text-amber-900">
                <p className="font-semibold">Aplicação {numeroAplicacao}ª do tratamento</p>
                <p className="text-amber-700">
                  Verifique se houve reações adversas nas aplicações anteriores.
                </p>
              </div>
            </div>
          )}

          {numeroAplicacao === totalAplicacoes && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600" />
              <div className="text-sm text-emerald-900">
                <p className="font-semibold">Última aplicação do protocolo</p>
                <p className="text-emerald-700">
                  Esta é a aplicação final do tratamento planejado.
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 flex-shrink-0 border-t pt-4 mt-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={createAplicacao.isPending}
            className="rounded-xl"
          >
            Cancelar
          </Button>
          <Button
            onClick={handleIniciar}
            disabled={createAplicacao.isPending}
            className="rounded-xl"
          >
            {createAplicacao.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Registrando...
              </>
            ) : (
              <>
                <Syringe className="mr-2 h-4 w-4" />
                Registrar Aplicação
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
