"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { AlertCircle, Sparkles } from "lucide-react";
import { AplicacaoInput, aplicacaoSchema } from "@/lib/validations/schemas";
import { usePacientes } from "@/hooks/usePacientes";
import { useMedicamentos } from "@/hooks/useMedicamentos";
import { useLotes } from "@/hooks/useEstoque";
import { usePrescricoesAtivas } from "@/hooks/usePrescricoes";
import { useCreateAplicacao } from "@/hooks/useAplicacoes";
import { useAgendamento } from "@/hooks/useAgendamentos";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { formatDate, formatMg, toDate } from "@/lib/utils";
import type { Lote } from "@/types";
import { calcularDosagemComSugestaoSeringa } from "@/lib/calculos-dosagem";

const dateToInputValue = (value?: Date) => (value ? format(value, "yyyy-MM-dd'T'HH:mm") : "");

export default function NovaAplicacaoPage({ searchParams }: { searchParams?: { agendamentoId?: string } }) {
  const router = useRouter();
  const { data: pacientes } = usePacientes(true);
  const { data: medicamentos } = useMedicamentos(true);
  const [formError, setFormError] = useState<string>("");
  const createAplicacao = useCreateAplicacao();
  const agendamentoIdParam =
    typeof searchParams?.agendamentoId === "string" ? searchParams.agendamentoId : undefined;
  const { data: agendamento } = useAgendamento(agendamentoIdParam);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<AplicacaoInput>({
    resolver: zodResolver(aplicacaoSchema),
    defaultValues: {
      dataAgendada: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  const selectedPaciente = watch("pacienteId");
  const selectedPrescricaoId = watch("prescricaoId");
  const selectedMedicamento = watch("medicamentoId");
  const selectedLoteId = watch("loteId");
  const { data: prescricoes } = usePrescricoesAtivas(selectedPaciente);
  const selectedPrescricao = useMemo(
    () => prescricoes?.find((prescricao) => prescricao.id === selectedPrescricaoId),
    [prescricoes, selectedPrescricaoId]
  );
  const { data: lotes } = useLotes(selectedMedicamento);
  const selectedMedicamentoInfo = useMemo(
    () => medicamentos?.find((med) => med.id === selectedMedicamento),
    [medicamentos, selectedMedicamento]
  );
  const selectedLote = useMemo(
    () => lotes?.find((lote) => lote.id === selectedLoteId),
    [lotes, selectedLoteId]
  );

  useEffect(() => {
    if (!agendamento) return;
    setValue("pacienteId", agendamento.pacienteId);
    if (agendamento.prescricaoId) {
      setValue("prescricaoId", agendamento.prescricaoId);
    }
    if (agendamento.dataHora) {
      setValue("dataAgendada", new Date(agendamento.dataHora));
    }
  }, [agendamento, setValue]);

  useEffect(() => {
    if (selectedPrescricao?.medicamentoId) {
      setValue("medicamentoId", selectedPrescricao.medicamentoId);
    }
  }, [selectedPrescricao?.medicamentoId, setValue]);

  const cronogramaId = useMemo(() => {
    if (agendamento?.cronogramaId) return agendamento.cronogramaId;
    if (agendamento?.id && selectedPrescricao?.aplicacoesPlanejadas) {
      const match = selectedPrescricao.aplicacoesPlanejadas.find(
        (item) => item.agendamentoId === agendamento.id
      );
      return match?.id;
    }
    return undefined;
  }, [agendamento, selectedPrescricao]);

  const doseNumerica = useMemo(() => {
    if (!selectedPrescricao?.dose) return null;
    const parsed = parseFloat(selectedPrescricao.dose.replace(/[^0-9.,]/g, "").replace(",", "."));
    return isNaN(parsed) ? null : parsed;
  }, [selectedPrescricao]);

  // Novo cálculo usando regra de três
  const calculoDosagem = useMemo(() => {
    if (
      !doseNumerica ||
      !selectedMedicamentoInfo?.concentracaoMg ||
      !selectedMedicamentoInfo.volumeMl ||
      selectedMedicamentoInfo.volumeMl === 0 ||
      doseNumerica <= 0
    ) {
      return null;
    }

    try {
      return calcularDosagemComSugestaoSeringa(
        doseNumerica,
        selectedMedicamentoInfo.concentracaoMg,
        selectedMedicamentoInfo.volumeMl,
        selectedMedicamentoInfo.seringaRecomendada
      );
    } catch (error) {
      console.error("Erro ao calcular dosagem:", error);
      return null;
    }
  }, [doseNumerica, selectedMedicamentoInfo]);

  const volumeCalculado = calculoDosagem?.volumeMl || null;
  const unidadesInsulina = calculoDosagem?.unidadesInsulinaUI || null;

  const lotesOrdenadosPreview = useMemo(() => {
    if (!lotes?.length) return [];
    const preferencial = selectedLoteId;
    const ordenarPorValidade = (a: Lote, b: Lote) => {
      const dataA = toDate(a.dataValidade);
      const dataB = toDate(b.dataValidade);
      return dataA.getTime() - dataB.getTime();
    };
    return [
      ...lotes.filter((lote) => lote.id === preferencial),
      ...lotes.filter((lote) => lote.id !== preferencial).sort(ordenarPorValidade),
    ];
  }, [lotes, selectedLoteId]);

  const consumoPrevisto = useMemo(() => {
    if (!doseNumerica || !lotesOrdenadosPreview.length) return null;
    let restante = doseNumerica;
    const passos: {
      id: string;
      numeroLote: string;
      quantidade: number;
      saldoApos: number;
      validade?: Date;
    }[] = [];

    for (const lote of lotesOrdenadosPreview) {
      if (restante <= 0) break;
      const disponivel = lote.quantidadeAtual || 0;
      if (disponivel <= 0) continue;
      const consumir = Number(Math.min(restante, disponivel).toFixed(3));
      if (consumir <= 0) continue;
      passos.push({
        id: lote.id,
        numeroLote: lote.numeroLote,
        quantidade: consumir,
        saldoApos: Number((disponivel - consumir).toFixed(3)),
        validade: toDate(lote.dataValidade),
      });
      restante = Number((restante - consumir).toFixed(3));
    }

    const totalDisponivel = lotesOrdenadosPreview.reduce(
      (acc, lote) => acc + (lote.quantidadeAtual || 0),
      0
    );

    return {
      passos,
      falta: restante > 0 ? restante : 0,
      totalDisponivel,
    };
  }, [doseNumerica, lotesOrdenadosPreview]);

  const onSubmit = async (data: AplicacaoInput) => {
    try {
      setFormError("");
      await createAplicacao.mutateAsync({
        ...data,
        agendamentoId: agendamento?.id,
        cronogramaId,
      });
      router.push("/aplicacoes");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível registrar a aplicação.";
      setFormError(message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Nova aplicação</p>
          <h1 className="text-3xl font-semibold text-slate-900">Orquestrar aplicação segura</h1>
          <p className="text-slate-500">
            Defina paciente, prescrição e lote com a experiência refinada do InjectApp.
          </p>
        </div>
        <Link href="/aplicacoes">
          <Button variant="outline" className="rounded-[999px] px-6">
            Voltar para lista
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.65fr_0.35fr]">
        <Card>
          <CardHeader>
            <CardTitle>Informações da aplicação</CardTitle>
            <CardDescription>Todos os campos são validados para garantir rastreabilidade.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              {formError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{formError}</AlertDescription>
                </Alert>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="pacienteId">Paciente</Label>
                  <Select id="pacienteId" {...register("pacienteId")} defaultValue="">
                    <option value="" disabled>
                      Selecione um paciente...
                    </option>
                    {pacientes?.map((paciente) => (
                      <option key={paciente.id} value={paciente.id}>
                        {paciente.nome} {paciente.sobrenome}
                      </option>
                    ))}
                  </Select>
                  {errors.pacienteId && (
                    <p className="text-xs text-destructive">{errors.pacienteId.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="prescricaoId">Prescrição ativa</Label>
                  <Select id="prescricaoId" {...register("prescricaoId")} defaultValue="">
                    <option value="" disabled>
                      {selectedPaciente ? "Selecione a prescrição..." : "Selecione um paciente primeiro"}
                    </option>
                    {prescricoes?.map((prescricao) => (
                      <option key={prescricao.id} value={prescricao.id}>
                        {prescricao.dose} · {prescricao.frequencia}
                      </option>
                    ))}
                  </Select>
                  {errors.prescricaoId && (
                    <p className="text-xs text-destructive">{errors.prescricaoId.message}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="medicamentoId">Medicamento</Label>
                  <Select id="medicamentoId" {...register("medicamentoId")} defaultValue="">
                    <option value="" disabled>
                      Escolha o medicamento...
                    </option>
                    {medicamentos?.map((medicamento) => (
                      <option key={medicamento.id} value={medicamento.id}>
                        {medicamento.nome}
                      </option>
                    ))}
                  </Select>
                  {errors.medicamentoId && (
                    <p className="text-xs text-destructive">{errors.medicamentoId.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="loteId">Lote</Label>
                  <Select id="loteId" {...register("loteId")} defaultValue="">
                    <option value="" disabled>
                      {selectedMedicamento ? "Selecione o lote..." : "Filtro pelo medicamento"}
                    </option>
                    {lotes?.map((lote) => (
                      <option key={lote.id} value={lote.id}>
                        {lote.numeroLote} · Saldo {formatMg(lote.quantidadeAtual)} · Vence em{" "}
                        {formatDate(lote.dataValidade, "dd/MM/yy")}
                      </option>
                    ))}
                  </Select>
                  {errors.loteId && <p className="text-xs text-destructive">{errors.loteId.message}</p>}
                  {selectedLote && (
                    <div className="rounded-[18px] border border-white/70 bg-white/60 p-3 text-xs text-slate-600">
                      <p className="font-semibold text-slate-900">
                        Lote {selectedLote.numeroLote} — saldo {formatMg(selectedLote.quantidadeAtual)}
                      </p>
                      <p>Validade: {formatDate(selectedLote.dataValidade, "dd/MM/yyyy")}</p>
                      {doseNumerica && doseNumerica > 0 && (
                        <p>
                          Aproximadamente{" "}
                          {Math.max(0, Math.floor((selectedLote.quantidadeAtual || 0) / doseNumerica))} aplicações
                          completas restantes com a dose atual.
                        </p>
                      )}
                      <p className="text-[11px] text-slate-500">
                        Se este lote não cobrir toda a dose, o sistema complementa automaticamente com os próximos
                        lotes (FIFO) e registra todas as movimentações.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="dataAgendada">Data e hora da aplicação</Label>
                <Controller
                  control={control}
                  name="dataAgendada"
                  render={({ field }) => (
                    <Input
                      id="dataAgendada"
                      type="datetime-local"
                      value={dateToInputValue(field.value)}
                      onChange={(event) => field.onChange(new Date(event.target.value))}
                    />
                  )}
                />
                {errors.dataAgendada && (
                  <p className="text-xs text-destructive">{errors.dataAgendada.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="observacoes">Observações (opcional)</Label>
                <Textarea
                  id="observacoes"
                  rows={4}
                  placeholder="Detalhes clínicos, orientações ou particularidades da aplicação."
                  {...register("observacoes")}
                />
              </div>

              <Button
                type="submit"
                className="w-full rounded-[999px]"
                disabled={createAplicacao.isPending}
              >
                {createAplicacao.isPending ? "Registrando…" : "Registrar aplicação"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Resumo inteligente</CardTitle>
              <CardDescription>Pré-visualize a aplicação antes de finalizar.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-[22px] border border-white/60 bg-white/80 p-4">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Paciente</p>
                <p className="text-lg font-semibold text-slate-900">
                  {pacientes?.find((p) => p.id === selectedPaciente)?.nome || "Selecione um paciente"}
                </p>
                <p className="text-sm text-slate-500">
                  {prescricoes?.length
                    ? `${prescricoes.length} prescrições ativas`
                    : "Nenhuma prescrição selecionada"}
                </p>
              </div>

              <div className="rounded-[22px] border border-white/60 bg-white/80 p-4">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Medicamento</p>
                <p className="text-lg font-semibold text-slate-900">
                  {selectedMedicamentoInfo?.nome || "Aguardando escolha"}
                </p>
                <p className="text-sm text-slate-500">
                  {lotes?.length ? `${lotes.length} lotes disponíveis` : "Selecione para listar os lotes"}
                </p>
                {selectedMedicamentoInfo?.guiasAplicacao?.length ? (
                  <div className="mt-3 space-y-2 rounded-2xl border border-white/70 bg-white/60 p-3 text-xs text-slate-600">
                    <p className="font-semibold text-slate-800">Guias de seringa</p>
                    {selectedMedicamentoInfo.guiasAplicacao.map((guia, index) => (
                      <div key={`${guia.dose}-${index}`} className="rounded-xl bg-white/80 p-2 shadow-inner">
                        <p className="font-medium text-slate-900">{guia.dose}</p>
                        <p>{guia.seringa}</p>
                        <p>Retirar: {guia.volumeRetirado}</p>
                        {guia.observacoes && <p className="text-[11px] text-slate-500">{guia.observacoes}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  selectedMedicamentoInfo && (
                    <p className="mt-3 text-xs text-slate-400">Nenhuma guia cadastrada para este medicamento.</p>
                  )
                )}
              </div>

              {selectedPrescricao && selectedMedicamentoInfo && (
                <div className="space-y-3 rounded-[22px] border border-[#0A84FF]/30 bg-[#0A84FF]/5 p-4 text-sm text-slate-700">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-[#0A84FF]">Conversão automática</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      Dose prescrita: {selectedPrescricao.dose}
                    </p>
                  </div>

                  {calculoDosagem ? (
                    <>
                      {/* Passo 1: mg → mL */}
                      <div className="rounded-2xl border border-white/50 bg-white/70 p-3">
                        <p className="text-xs font-semibold text-[#0A84FF] mb-2">1️⃣ Cálculo: mg → mL</p>
                        <div className="text-xs text-slate-600 space-y-1">
                          <p>Medicamento: {calculoDosagem.passos.passo1_mg_para_ml.concentracaoTotalMg}mg em {calculoDosagem.passos.passo1_mg_para_ml.volumeTotalMl}mL</p>
                          <p>Dose: {calculoDosagem.passos.passo1_mg_para_ml.doseMg}mg</p>
                          <div className="mt-2 p-2 bg-white rounded-lg font-mono text-xs">
                            <p>{calculoDosagem.passos.passo1_mg_para_ml.concentracaoTotalMg} mg ---- {calculoDosagem.passos.passo1_mg_para_ml.volumeTotalMl} mL</p>
                            <p>{calculoDosagem.passos.passo1_mg_para_ml.doseMg} mg ----  x mL</p>
                            <p className="mt-1 border-t pt-1">x = {calculoDosagem.passos.passo1_mg_para_ml.formula}</p>
                          </div>
                        </div>
                        <p className="mt-3 font-bold text-lg text-[#0A84FF]">
                          ✅ Aspirar: {calculoDosagem.volumeMl} mL
                        </p>
                      </div>

                      {/* Passo 2: mL → UI (se for seringa de insulina) */}
                      {calculoDosagem.passos.passo2_ml_para_ui && (
                        <div className="rounded-2xl border border-white/50 bg-white/70 p-3">
                          <p className="text-xs font-semibold text-[#0A84FF] mb-2">2️⃣ Conversão: mL → UI (Seringa de Insulina)</p>
                          <div className="text-xs text-slate-600 space-y-1">
                            <p className="font-semibold text-slate-900">⚠️ REGRA FIXA: 1 mL = 100 UI</p>
                            <p className="text-[11px]">(Esta conversão não depende do tamanho da seringa)</p>
                            <div className="mt-2 p-2 bg-white rounded-lg font-mono text-xs">
                              <p>1 mL = 100 UI</p>
                              <p>{calculoDosagem.passos.passo2_ml_para_ui.volumeCalculadoMl} mL = x UI</p>
                              <p className="mt-1 border-t pt-1">x = {calculoDosagem.passos.passo2_ml_para_ui.formula}</p>
                            </div>
                          </div>
                          <p className="mt-3 font-bold text-lg text-[#0A84FF]">
                            ✅ Marcar na seringa: {calculoDosagem.passos.passo2_ml_para_ui.unidadesCalculadasUI} UI
                          </p>
                        </div>
                      )}

                      {/* Resumo Final */}
                      <div className="rounded-2xl bg-gradient-to-r from-[#0A84FF]/20 to-[#0A84FF]/10 p-4 border-2 border-[#0A84FF]">
                        <p className="text-xs font-semibold text-[#0A84FF] mb-2">📌 RESUMO FINAL</p>
                        <div className="space-y-1">
                          <p className="font-bold text-slate-900">Dose: {calculoDosagem.doseMg}mg</p>
                          <p className="font-bold text-slate-900">Volume: {calculoDosagem.volumeMl} mL</p>
                          {calculoDosagem.unidadesInsulinaUI && (
                            <p className="font-bold text-2xl text-[#0A84FF] mt-2">
                              {calculoDosagem.unidadesInsulinaUI} UI
                            </p>
                          )}
                        </div>
                      </div>

                      <ul className="space-y-1 text-xs text-slate-600 mt-3">
                        <li>✅ Cálculos usando regra de três (FIFO automático)</li>
                        <li>✅ Valores arredondados para precisão clínica</li>
                        <li>✅ Rastreabilidade completa de lote</li>
                      </ul>
                    </>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Preencha concentração (mg) e volume (mL) no cadastro do medicamento para liberar o cálculo
                      automático.
                    </p>
                  )}
                </div>
              )}

              {doseNumerica && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Baixa de estoque prevista</CardTitle>
                    <CardDescription>
                      Estimativa de como a dose atual será descontada dos lotes selecionados (FIFO automático).
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm text-slate-600">
                    {consumoPrevisto && consumoPrevisto.passos.length > 0 ? (
                      <>
                        <div className="space-y-3">
                          {consumoPrevisto.passos.map((passo) => (
                            <div
                              key={passo.id}
                              className="rounded-2xl border border-slate-100 bg-white/80 p-3 shadow-inner shadow-white/40"
                            >
                              <p className="text-sm font-semibold text-slate-900">
                                Lote {passo.numeroLote} · consome {formatMg(passo.quantidade)}
                              </p>
                              <p className="text-xs text-slate-500">
                                Saldo previsto: {formatMg(passo.saldoApos)} · Validade{" "}
                                {passo.validade ? formatDate(passo.validade, "dd/MM/yyyy") : "—"}
                              </p>
                            </div>
                          ))}
                        </div>
                        {consumoPrevisto.falta > 0 && (
                          <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>
                              Faltariam {formatMg(consumoPrevisto.falta)} para completar a dose. Ajuste os lotes ou
                              reforce o estoque.
                            </AlertDescription>
                          </Alert>
                        )}
                        <p className="text-xs text-slate-400">
                          Total disponível: {formatMg(consumoPrevisto.totalDisponivel)}. O InjectApp registrará cada
                          baixa automaticamente na conclusão.
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Selecione um lote e garanta ao menos um frasco com saldo para visualizar a distribuição
                        prevista.
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}

              <div className="rounded-[22px] bg-slate-900/90 p-5 text-white shadow-[0_25px_55px_rgba(15,23,42,0.4)]">
                <p className="text-sm uppercase tracking-[0.4em] text-white/60">Checklist</p>
                <p className="mt-2 text-lg font-semibold">5 certos prontos para conferência.</p>
                <p className="text-sm text-white/70">
                  O InjectApp orienta cada passo para garantir a administração segura.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Por que registrar aqui?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-600">
              {[
                "Integração direta com estoque e lote aplicado.",
                "Auditoria automática com LGPD e trilha completa.",
                "Alertas inteligentes de alergia e incompatibilidades.",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <span className="rounded-2xl bg-[#0A84FF]/10 p-2 text-[#0A84FF]">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  {item}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

