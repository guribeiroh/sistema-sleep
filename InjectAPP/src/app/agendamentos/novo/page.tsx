"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Calendar, AlertCircle } from "lucide-react";
import { agendamentoSchema, AgendamentoInput } from "@/lib/validations/schemas";
import { usePacientes } from "@/hooks/usePacientes";
import { usePrescricoes } from "@/hooks/usePrescricoes";
import { useProtocolos } from "@/hooks/useProtocolos";
import { useCreateAgendamento } from "@/hooks/useAgendamentos";
import { useGatewaysPagamento, useMeiosPagamentoDireto } from "@/hooks/useConfiguracaoFinanceira";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { FormaPagamento, GatewayPagamento, MeioPagamentoDireto, FormaPagamentoGateway } from "@/types";

// Componente Select nativo para compatibilidade com react-hook-form
import React from "react";

const NativeSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ children, className, ...props }, ref) => (
  <select
    ref={ref}
    className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className || ""}`}
    {...props}
  >
    {children}
  </select>
));
NativeSelect.displayName = "NativeSelect";

const dateToInputValue = (value?: Date) => (value ? format(value, "yyyy-MM-dd'T'HH:mm") : "");

type TipoAgendamento = "consulta" | "protocolo" | "prescricao";

const tipoLabels: Record<FormaPagamento, string> = {
  [FormaPagamento.DINHEIRO]: "Dinheiro",
  [FormaPagamento.PIX]: "PIX",
  [FormaPagamento.CARTAO_CREDITO]: "Cartão de Crédito",
  [FormaPagamento.CARTAO_DEBITO]: "Cartão de Débito",
  [FormaPagamento.TRANSFERENCIA]: "Transferência",
  [FormaPagamento.BOLETO]: "Boleto",
};

export default function NovoAgendamentoPage() {
  const router = useRouter();
  const { data: pacientes } = usePacientes(true);
  const { data: prescricoes } = usePrescricoes();
  const { data: protocolos } = useProtocolos();
  const { data: gateways } = useGatewaysPagamento(true); // Apenas ativos
  const { data: meiosDiretos } = useMeiosPagamentoDireto(true); // Apenas ativos
  const createAgendamento = useCreateAgendamento();
  const [formError, setFormError] = useState("");
  const [tipoAgendamento, setTipoAgendamento] = useState<TipoAgendamento>("consulta");
  const [protocoloSelecionado, setProtocoloSelecionado] = useState("");
  const [gerarDebito, setGerarDebito] = useState(true);
  const [valorDebito, setValorDebito] = useState("");

  // Seleção de pagamento
  const [tipoPagamento, setTipoPagamento] = useState<"gateway" | "direto">("gateway");
  const [gatewayId, setGatewayId] = useState("");
  const [formaPagamentoTipo, setFormaPagamentoTipo] = useState<FormaPagamento | "">("");
  const [meioDiretoId, setMeioDiretoId] = useState("");
  const [numeroParcelas, setNumeroParcelas] = useState(1);

  // Obter gateway e forma de pagamento selecionados
  const gatewaySelecionado = gateways?.find(g => g.id === gatewayId);
  const formaPagamentoSelecionada = gatewaySelecionado?.formasPagamento?.find(
    f => f.tipo === formaPagamentoTipo && f.ativo
  );

  // Atualizar valor quando protocolo é selecionado
  const handleProtocoloChange = (protocoloId: string) => {
    setProtocoloSelecionado(protocoloId);
    if (protocoloId) {
      const protocolo = protocolos?.find(p => p.id === protocoloId);
      if (protocolo?.precificacao?.precoVenda) {
        setValorDebito(protocolo.precificacao.precoVenda.toString());
        setGerarDebito(true);
      }
    }
  };

  const {
    register,
    control,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<AgendamentoInput>({
    resolver: zodResolver(agendamentoSchema),
    defaultValues: {
      dataHora: new Date(Date.now() + 2 * 60 * 60 * 1000),
      duracao: 30,
    },
  });

  const selectedPaciente = watch("pacienteId");

  const onSubmit = async (data: AgendamentoInput) => {
    try {
      setFormError("");

      // Definir título baseado no tipo
      let titulo = data.titulo;
      if (!titulo) {
        if (tipoAgendamento === "consulta") {
          titulo = "Consulta";
        } else if (tipoAgendamento === "protocolo" && protocoloSelecionado) {
          const protocolo = protocolos?.find(p => p.id === protocoloSelecionado);
          titulo = protocolo?.nome || "Protocolo";
        } else if (tipoAgendamento === "prescricao" && data.prescricaoId) {
          titulo = "Aplicação - Prescrição";
        }
      }

      // Construir objeto sem campos undefined
      const agendamentoData: Record<string, unknown> = {
        ...data,
        titulo,
      };

      // Adicionar campos opcionais apenas se tiverem valor
      if (tipoAgendamento === "protocolo" && protocoloSelecionado) {
        agendamentoData.protocoloId = protocoloSelecionado;
      }

      if (gerarDebito && valorDebito) {
        agendamentoData.valorDebito = parseFloat(valorDebito);
        agendamentoData.descricaoDebito = titulo;

        if (tipoPagamento === "gateway" && gatewayId) {
          agendamentoData.gatewayId = gatewayId;
          if (formaPagamentoTipo) {
            agendamentoData.formaPagamentoTipo = formaPagamentoTipo;
          }
        } else if (tipoPagamento === "direto" && meioDiretoId) {
          agendamentoData.meioDiretoId = meioDiretoId;
        }

        if (numeroParcelas > 1) {
          agendamentoData.numeroParcelas = numeroParcelas;
        }
      }

      await createAgendamento.mutateAsync(agendamentoData as any);
      router.push("/agendamentos");
    } catch (error: any) {
      setFormError(error.message || "Não foi possível registrar o agendamento.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Novo agendamento</p>
          <h1 className="text-3xl font-semibold text-slate-900">Sincronize a agenda assistencial</h1>
          <p className="text-slate-500">Defina paciente, prescrição e duração em um ambiente refinado.</p>
        </div>
        <Link href="/agendamentos">
          <Button variant="outline" className="rounded-[999px] px-6">
            Voltar para agenda
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.65fr_0.35fr]">
        <Card>
          <CardHeader>
            <CardTitle>Detalhes do agendamento</CardTitle>
            <CardDescription>Todos os campos são registrados para auditoria e LGPD.</CardDescription>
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
                  <NativeSelect id="pacienteId" {...register("pacienteId")} defaultValue="">
                    <option value="" disabled>
                      Escolha o paciente...
                    </option>
                    {pacientes?.map((paciente) => (
                      <option key={paciente.id} value={paciente.id}>
                        {paciente.nome} {paciente.sobrenome}
                      </option>
                    ))}
                  </NativeSelect>
                  {errors.pacienteId && (
                    <p className="text-xs text-destructive">{errors.pacienteId.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tipoAgendamento">Tipo de Agendamento</Label>
                  <NativeSelect
                    id="tipoAgendamento"
                    value={tipoAgendamento}
                    onChange={(e) => setTipoAgendamento(e.target.value as TipoAgendamento)}
                  >
                    <option value="consulta">Consulta</option>
                    <option value="protocolo">Protocolo</option>
                    <option value="prescricao">Prescrição</option>
                  </NativeSelect>
                </div>
              </div>

              {/* Campo condicional baseado no tipo */}
              {tipoAgendamento === "protocolo" && (
                <div className="space-y-2">
                  <Label htmlFor="protocoloId">Protocolo</Label>
                  <NativeSelect
                    id="protocoloId"
                    value={protocoloSelecionado}
                    onChange={(e) => handleProtocoloChange(e.target.value)}
                  >
                    <option value="">Selecione o protocolo...</option>
                    {protocolos?.map((protocolo) => (
                      <option key={protocolo.id} value={protocolo.id}>
                        {protocolo.nome} - R$ {protocolo.precificacao?.precoVenda?.toFixed(2) || "0,00"}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              )}

              {tipoAgendamento === "prescricao" && (
                <div className="space-y-2">
                  <Label htmlFor="prescricaoId">Prescrição</Label>
                  <NativeSelect id="prescricaoId" {...register("prescricaoId")} defaultValue="">
                    <option value="">Selecione a prescrição...</option>
                    {prescricoes
                      ?.filter((prescricao) => (selectedPaciente ? prescricao.pacienteId === selectedPaciente : true))
                      .map((prescricao) => (
                        <option key={prescricao.id} value={prescricao.id}>
                          {prescricao.dose} · {prescricao.frequencia}
                        </option>
                      ))}
                  </NativeSelect>
                  {errors.prescricaoId && (
                    <p className="text-xs text-destructive">{errors.prescricaoId.message}</p>
                  )}
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="dataHora">Data e hora</Label>
                  <Controller
                    control={control}
                    name="dataHora"
                    render={({ field }) => (
                      <Input
                        id="dataHora"
                        type="datetime-local"
                        value={dateToInputValue(field.value)}
                        onChange={(event) => field.onChange(new Date(event.target.value))}
                      />
                    )}
                  />
                  {errors.dataHora && (
                    <p className="text-xs text-destructive">{errors.dataHora.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="duracao">Duração (minutos)</Label>
                  <Input
                    id="duracao"
                    type="number"
                    min={5}
                    max={480}
                    {...register("duracao", { valueAsNumber: true })}
                  />
                  {errors.duracao && <p className="text-xs text-destructive">{errors.duracao.message}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="observacoes">Observações (opcional)</Label>
                <Textarea
                  id="observacoes"
                  rows={4}
                  placeholder="Orientações específicas, particularidades do paciente ou preferências."
                  {...register("observacoes")}
                />
              </div>

              {/* Seção Financeira */}
              <div className="border-t pt-4 mt-4">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <Label>Gerar Débito</Label>
                    <p className="text-xs text-muted-foreground">
                      Criar cobrança para este agendamento
                    </p>
                  </div>
                  <Switch
                    checked={gerarDebito}
                    onCheckedChange={setGerarDebito}
                  />
                </div>

                {gerarDebito && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="valorDebito">Valor (R$)</Label>
                      <Input
                        id="valorDebito"
                        type="number"
                        step="0.01"
                        min="0"
                        value={valorDebito}
                        onChange={(e) => setValorDebito(e.target.value)}
                        placeholder="0,00"
                      />
                    </div>

                    {/* Tipo de Pagamento */}
                    <div className="space-y-2">
                      <Label>Tipo de Pagamento</Label>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant={tipoPagamento === "gateway" ? "default" : "outline"}
                          size="sm"
                          onClick={() => {
                            setTipoPagamento("gateway");
                            setMeioDiretoId("");
                          }}
                        >
                          Gateway
                        </Button>
                        <Button
                          type="button"
                          variant={tipoPagamento === "direto" ? "default" : "outline"}
                          size="sm"
                          onClick={() => {
                            setTipoPagamento("direto");
                            setGatewayId("");
                            setFormaPagamentoTipo("");
                            setNumeroParcelas(1);
                          }}
                        >
                          Pagamento Direto
                        </Button>
                      </div>
                    </div>

                    {/* Gateway */}
                    {tipoPagamento === "gateway" && (
                      <div className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2">
                          <div className="space-y-2">
                            <Label htmlFor="gateway">Gateway</Label>
                            <NativeSelect
                              id="gateway"
                              value={gatewayId}
                              onChange={(e) => {
                                setGatewayId(e.target.value);
                                setFormaPagamentoTipo("");
                                setNumeroParcelas(1);
                              }}
                            >
                              <option value="">Selecione o gateway...</option>
                              {gateways?.map((gateway) => (
                                <option key={gateway.id} value={gateway.id}>
                                  {gateway.nome}
                                </option>
                              ))}
                            </NativeSelect>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="formaPagamento">Forma de Pagamento</Label>
                            <NativeSelect
                              id="formaPagamento"
                              value={formaPagamentoTipo}
                              onChange={(e) => {
                                setFormaPagamentoTipo(e.target.value as FormaPagamento);
                                setNumeroParcelas(1);
                              }}
                              disabled={!gatewayId}
                            >
                              <option value="">Selecione...</option>
                              {gatewaySelecionado?.formasPagamento
                                ?.filter((f) => f.ativo)
                                .map((forma) => (
                                  <option key={forma.tipo} value={forma.tipo}>
                                    {tipoLabels[forma.tipo]}
                                  </option>
                                ))}
                            </NativeSelect>
                          </div>
                        </div>

                        {/* Parcelas - apenas se forma permite */}
                        {formaPagamentoSelecionada?.permiteParcelamento && (
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor="parcelas">Parcelas</Label>
                              <NativeSelect
                                id="parcelas"
                                value={numeroParcelas}
                                onChange={(e) => setNumeroParcelas(parseInt(e.target.value))}
                              >
                                {Array.from({ length: formaPagamentoSelecionada.maxParcelas || 12 }, (_, i) => i + 1).map((num) => {
                                  const parcelasSemJuros = formaPagamentoSelecionada.parcelasSemJuros || 1;
                                  const valorBase = parseFloat(valorDebito || "0");
                                  const taxaParcela = formaPagamentoSelecionada.taxasPorParcela?.[num] || 0;

                                  let valorParcela = valorBase / num;
                                  let indicadorJuros = "";

                                  if (taxaParcela > 0) {
                                    const valorComJuros = valorBase * (1 + taxaParcela / 100);
                                    valorParcela = valorComJuros / num;
                                    indicadorJuros = ` (+${taxaParcela}%)`;
                                  } else if (num > 1 && num <= parcelasSemJuros) {
                                    indicadorJuros = " (sem juros)";
                                  }

                                  return (
                                    <option key={num} value={num}>
                                      {num}x {num === 1 ? "à vista" : `de R$ ${valorParcela.toFixed(2)}${indicadorJuros}`}
                                    </option>
                                  );
                                })}
                              </NativeSelect>
                              {formaPagamentoSelecionada.parcelasSemJuros && formaPagamentoSelecionada.parcelasSemJuros > 1 && (
                                <p className="text-xs text-muted-foreground">
                                  Até {formaPagamentoSelecionada.parcelasSemJuros}x sem juros
                                </p>
                              )}
                            </div>

                            {(() => {
                              const taxaParcela = formaPagamentoSelecionada.taxasPorParcela?.[numeroParcelas] || 0;
                              if (taxaParcela > 0) {
                                return (
                                  <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm">
                                    <p className="font-medium text-amber-800">Parcelamento com juros</p>
                                    <p className="text-amber-700 text-xs mt-1">
                                      Taxa de {taxaParcela}% para {numeroParcelas}x
                                    </p>
                                  </div>
                                );
                              }
                              return null;
                            })()}
                          </div>
                        )}

                        {/* Resumo de taxas */}
                        {formaPagamentoSelecionada && valorDebito && (
                          <div className="rounded-lg bg-slate-50 p-3 text-sm">
                            <p className="font-medium mb-1">Resumo:</p>
                            <div className="text-muted-foreground space-y-1">
                              {(() => {
                                const valorBase = parseFloat(valorDebito);
                                const taxaParcela = formaPagamentoSelecionada.taxasPorParcela?.[numeroParcelas] || 0;

                                let valorFinal = valorBase;
                                if (taxaParcela > 0) {
                                  valorFinal = valorBase * (1 + taxaParcela / 100);
                                }

                                return (
                                  <>
                                    <p>Valor bruto: R$ {valorBase.toFixed(2)}</p>
                                    {taxaParcela > 0 && (
                                      <p className="text-amber-600">
                                        Juros ({taxaParcela}%): R$ {(valorFinal - valorBase).toFixed(2)}
                                      </p>
                                    )}
                                    {taxaParcela > 0 && (
                                      <p className="font-medium text-slate-900">
                                        Total: R$ {valorFinal.toFixed(2)} ({numeroParcelas}x de R$ {(valorFinal / numeroParcelas).toFixed(2)})
                                      </p>
                                    )}
                                    {(formaPagamentoSelecionada.taxaPercentual > 0 || formaPagamentoSelecionada.taxaFixa > 0) && (
                                      <p>
                                        Taxa operadora: {formaPagamentoSelecionada.taxaPercentual}% + R$ {formaPagamentoSelecionada.taxaFixa.toFixed(2)}
                                      </p>
                                    )}
                                    <p>Recebimento em: {formaPagamentoSelecionada.diasParaRecebimento} dia(s)</p>
                                  </>
                                );
                              })()}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Pagamento Direto */}
                    {tipoPagamento === "direto" && (
                      <div className="space-y-2">
                        <Label htmlFor="meioDireto">Meio de Pagamento</Label>
                        <NativeSelect
                          id="meioDireto"
                          value={meioDiretoId}
                          onChange={(e) => setMeioDiretoId(e.target.value)}
                        >
                          <option value="">Selecione...</option>
                          {meiosDiretos?.map((meio) => (
                            <option key={meio.id} value={meio.id}>
                              {meio.nome}
                            </option>
                          ))}
                        </NativeSelect>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <Button type="submit" className="w-full rounded-[999px]" disabled={createAgendamento.isPending}>
                {createAgendamento.isPending ? "Registrando…" : "Salvar agendamento"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resumo do compromisso</CardTitle>
            <CardDescription>Calendário sincronizado com o time assistencial.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-[22px] border border-white/60 bg-white/70 p-4">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Paciente</p>
              <p className="text-lg font-semibold text-slate-900">
                {pacientes?.find((p) => p.id === selectedPaciente)?.nome || "Selecione um paciente"}
              </p>
              <p className="text-sm text-slate-500">
                {selectedPaciente ? "Dados sincronizados automaticamente" : "Pendente de seleção"}
              </p>
            </div>

            <div className="rounded-[22px] border border-white/60 bg-white/70 p-4">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Disponibilidade</p>
              <div className="mt-2 flex items-center gap-3 text-slate-500">
                <Calendar className="h-4 w-4" />
                Data sincroniza automaticamente com os painéis do InjectApp.
              </div>
            </div>

            <div className="rounded-[22px] bg-slate-900/90 p-6 text-white shadow-[0_25px_55px_rgba(15,23,42,0.4)]">
              <p className="text-sm uppercase tracking-[0.4em] text-white/60">LGPD & Auditoria</p>
              <p className="mt-2 text-lg font-semibold">Todos os acessos são registrados.</p>
              <p className="text-sm text-white/70">
                Histórico completo disponível em Relatórios → Auditoria de Agenda.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}



