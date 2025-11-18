"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useProtocolo, useUpdateProtocolo } from "@/hooks/useProtocolos";
import { useMedicamentos } from "@/hooks/useMedicamentos";
import { useLotes } from "@/hooks/useEstoque";
import { useAuth } from "@/hooks/useAuth";
import {
  calcularCustoDose,
  converterDoseParaMg,
  verificarEstoqueDisponivel,
  formatarInfoEstoque,
} from "@/lib/calculos-custo";
import { protocoloSchema, type ProtocoloInput, calcularPrecificacao } from "@/lib/validations/protocolo-schema";
import { ViaAdministracao } from "@/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Plus,
  Trash2,
  Save,
  ArrowLeft,
  DollarSign,
  Calculator,
  Pill,
  Clock,
  AlertCircle,
  Sparkles,
  Syringe,
  CalendarDays,
  Package,
  Copy,
  ChevronDown,
  ChevronUp,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";

export default function EditarProtocoloPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const { user } = useAuth();
  const { data: protocolo, isLoading: loadingProtocolo } = useProtocolo(id);
  const updateProtocolo = useUpdateProtocolo();
  const { data: medicamentos } = useMedicamentos(true);
  const { data: lotes } = useLotes();

  const [categoriaCustom, setCategoriaCustom] = useState(false);
  const [aplicacaoAberta, setAplicacaoAberta] = useState<number | null>(0);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ProtocoloInput>({
    resolver: zodResolver(protocoloSchema),
    defaultValues: {
      ativo: true,
      destaque: false,
      numeroAplicacoes: 1,
      medicamentos: [],
      aplicacoesPlanejadas: [],
      indicacoes: [""],
      precificacao: {
        custoMedicamentos: 0,
        custoMateriais: 0,
        custoMaoObra: 0,
        custosAdicionais: 0,
        custoTotal: 0,
        margemLucro: 50,
        precoVenda: 0,
      },
    },
  });

  // Carregar dados do protocolo quando disponível
  useEffect(() => {
    if (protocolo) {
      reset(protocolo);
    }
  }, [protocolo, reset]);

  const {
    fields: aplicacoesFields,
    append: appendAplicacao,
    remove: removeAplicacao,
  } = useFieldArray({
    control,
    name: "aplicacoesPlanejadas",
  });

  const {
    fields: indicacoesFields,
    append: appendIndicacao,
    remove: removeIndicacao,
  } = useFieldArray({
    control,
    name: "indicacoes",
  });

  // Adicionar aplicação com valores iniciais
  const handleAddAplicacao = () => {
    const ordem = aplicacoesFields.length + 1;
    appendAplicacao({
      id: `aplic-${Date.now()}`,
      ordem,
      titulo: `${ordem}ª Aplicação`,
      intervalo: ordem === 1 ? "Imediato" : `${(ordem - 1) * 7} dias`,
      diasIntervalo: ordem === 1 ? 0 : (ordem - 1) * 7,
      medicamentos: [],
      duracaoMinutos: 30,
    });
    // Abrir automaticamente a nova aplicação
    setAplicacaoAberta(aplicacoesFields.length);
  };

  // Duplicar aplicação existente
  const handleDuplicarAplicacao = (aplicacaoIndex: number) => {
    const aplicacaoOriginal = watch(`aplicacoesPlanejadas.${aplicacaoIndex}`);
    const ordem = aplicacoesFields.length + 1;

    // Criar cópia profunda dos medicamentos
    const medicamentosDuplicados = (aplicacaoOriginal.medicamentos || []).map(med => ({
      ...med,
    }));

    appendAplicacao({
      id: `aplic-${Date.now()}`,
      ordem,
      titulo: `${ordem}ª Aplicação (cópia de ${aplicacaoOriginal.titulo})`,
      descricao: aplicacaoOriginal.descricao,
      intervalo: aplicacaoOriginal.intervalo,
      diasIntervalo: aplicacaoOriginal.diasIntervalo,
      medicamentos: medicamentosDuplicados,
      duracaoMinutos: aplicacaoOriginal.duracaoMinutos,
    });

    // Abrir automaticamente a aplicação duplicada
    setAplicacaoAberta(aplicacoesFields.length);

    // Atualizar custos após duplicar
    setTimeout(() => {
      atualizarCustoMedicamentos();
    }, 100);
  };

  // Adicionar medicamento a uma aplicação
  const handleAddMedicamentoAplicacao = (aplicacaoIndex: number) => {
    const medicamentos = watch(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos`) || [];
    setValue(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos`, [
      ...medicamentos,
      {
        medicamentoId: "",
        dose: "",
        via: ViaAdministracao.INTRAMUSCULAR,
        custoPorDose: 0,
        custoAdicional: 0,
      },
    ]);
  };

  // Remover medicamento de uma aplicação
  const handleRemoveMedicamentoAplicacao = (aplicacaoIndex: number, medIndex: number) => {
    const medicamentos = watch(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos`) || [];
    setValue(
      `aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos`,
      medicamentos.filter((_, i) => i !== medIndex)
    );
    atualizarCustoMedicamentos();
  };

  // Calcular custo quando medicamento ou dose mudar
  const handleMedicamentoChange = (aplicacaoIndex: number, medIndex: number, medicamentoId: string) => {
    const medicamento = medicamentos?.find((m) => m.id === medicamentoId);
    if (medicamento) {
      setValue(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.nomeMedicamento`, medicamento.nome);
      setValue(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.medicamentoId`, medicamentoId);

      const dose = watch(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.dose`);
      if (dose) {
        handleDoseChange(aplicacaoIndex, medIndex, dose, medicamento);
      }
    }
  };

  const handleDoseChange = (aplicacaoIndex: number, medIndex: number, dose: string, medicamento?: any) => {
    if (!medicamento) {
      const medicamentoId = watch(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.medicamentoId`);
      medicamento = medicamentos?.find((m) => m.id === medicamentoId);
    }

    if (medicamento && dose) {
      const doseMg = parseFloat(converterDoseParaMg(dose, medicamento).toFixed(2));
      const custoPorDose = parseFloat(calcularCustoDose(medicamento, doseMg).toFixed(2));

      setValue(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.doseMg`, doseMg);
      setValue(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.custoPorDose`, custoPorDose);
      setValue(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.dose`, dose);

      atualizarCustoMedicamentos();
    }
  };

  // Atualizar custo total dos medicamentos
  const atualizarCustoMedicamentos = () => {
    const aplicacoes = watch("aplicacoesPlanejadas");
    if (aplicacoes) {
      const custoTotal = aplicacoes.reduce((total, aplicacao) => {
        const custoAplicacao = (aplicacao.medicamentos || []).reduce(
          (subtotal, med) => subtotal + (med.custoPorDose || 0) + (med.custoAdicional || 0),
          0
        );
        return total + custoAplicacao;
      }, 0);
      setValue("precificacao.custoMedicamentos", parseFloat(custoTotal.toFixed(2)));
      atualizarPrecificacao();
    }
  };

  // Watch para cálculo automático de precificação
  const custoMedicamentos = watch("precificacao.custoMedicamentos") || 0;
  const custoMateriais = watch("precificacao.custoMateriais") || 0;
  const custoMaoObra = watch("precificacao.custoMaoObra") || 0;
  const custosAdicionais = watch("precificacao.custosAdicionais") || 0;
  const margemLucro = watch("precificacao.margemLucro") || 0;

  const precificacaoCalculada = calcularPrecificacao(
    custoMedicamentos,
    custoMateriais,
    custoMaoObra,
    custosAdicionais,
    margemLucro
  );

  const atualizarPrecificacao = () => {
    setValue("precificacao.custoTotal", parseFloat(precificacaoCalculada.custoTotal.toFixed(2)));
    setValue("precificacao.precoVenda", parseFloat(precificacaoCalculada.precoVenda.toFixed(2)));
    setValue("precificacao.precoMinimo", parseFloat((precificacaoCalculada.precoMinimo || 0).toFixed(2)));
  };

  // Atualizar número de aplicações
  useEffect(() => {
    setValue("numeroAplicacoes", aplicacoesFields.length);
  }, [aplicacoesFields.length, setValue]);

  const onSubmit = async (data: ProtocoloInput) => {
    try {
      if (!user) return;

      data.precificacao = precificacaoCalculada;

      await updateProtocolo.mutateAsync({
        id,
        data: {
          ...data,
          updatedBy: user.id,
        },
      });

      router.push("/protocolos");
    } catch (error) {
      console.error("Erro ao atualizar protocolo:", error);
    }
  };

  const categoriasPredefinidas = [
    "Estética",
    "Terapêutico",
    "Preventivo",
    "Regenerativo",
    "Antienvelhecimento",
  ];

  if (loadingProtocolo) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!protocolo) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Protocolo não encontrado</h2>
        <Link href="/protocolos">
          <Button>Voltar para Protocolos</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Link href="/protocolos">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Editar Protocolo</h1>
              <p className="text-muted-foreground">
                Atualize as informações do protocolo
              </p>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Informações Básicas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Informações Básicas
            </CardTitle>
            <CardDescription>Dados principais do protocolo</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome do Protocolo *</Label>
                <Input
                  id="nome"
                  placeholder="Ex: Protocolo de Semaglutida - Emagrecimento"
                  {...register("nome")}
                />
                {errors.nome && (
                  <p className="text-sm text-destructive">{errors.nome.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="categoria">Categoria</Label>
                <div className="flex gap-2">
                  {!categoriaCustom ? (
                    <>
                      <Select {...register("categoria")} className="flex-1">
                        <option value="">Selecione...</option>
                        {categoriasPredefinidas.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </Select>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setCategoriaCustom(true)}
                      >
                        Outra
                      </Button>
                    </>
                  ) : (
                    <>
                      <Input
                        placeholder="Digite a categoria"
                        {...register("categoria")}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setCategoriaCustom(false)}
                      >
                        Voltar
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="descricao">Descrição *</Label>
              <Textarea
                id="descricao"
                rows={3}
                placeholder="Descreva o protocolo detalhadamente..."
                {...register("descricao")}
              />
              {errors.descricao && (
                <p className="text-sm text-destructive">{errors.descricao.message}</p>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="duracaoTotal">Duração Total</Label>
                <Input
                  id="duracaoTotal"
                  placeholder="Ex: 3 meses, 12 semanas"
                  {...register("duracaoTotal")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="intervaloAplicacoes">Intervalo Típico</Label>
                <Input
                  id="intervaloAplicacoes"
                  placeholder="Ex: Semanal, Quinzenal"
                  {...register("intervaloAplicacoes")}
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2">
                <input type="checkbox" {...register("ativo")} className="rounded" />
                <span className="text-sm">Protocolo ativo</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" {...register("destaque")} className="rounded" />
                <span className="text-sm">Protocolo em destaque</span>
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Indicações */}
        <Card>
          <CardHeader>
            <CardTitle>Indicações Clínicas *</CardTitle>
            <CardDescription>Para quais condições este protocolo é indicado</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {indicacoesFields.map((field, index) => (
              <div key={field.id} className="flex gap-2">
                <Input
                  placeholder="Ex: Obesidade grau I e II, Sobrepeso..."
                  {...register(`indicacoes.${index}` as const)}
                  className="flex-1"
                />
                {indicacoesFields.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => removeIndicacao(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => appendIndicacao("")}
              className="w-full"
            >
              <Plus className="mr-2 h-4 w-4" />
              Adicionar Indicação
            </Button>
          </CardContent>
        </Card>

        {/* APLICAÇÕES PLANEJADAS - Coração do sistema */}
        <Card className="border-2 border-purple-200 bg-purple-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-purple-900">
              <CalendarDays className="h-5 w-5" />
              Aplicações do Protocolo *
            </CardTitle>
            <CardDescription>
              Organize o protocolo por aplicações. Cada aplicação terá seus próprios medicamentos.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {aplicacoesFields.length === 0 ? (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Nenhuma aplicação adicionada. Clique no botão abaixo para começar.
                </AlertDescription>
              </Alert>
            ) : (
              aplicacoesFields.map((field, aplicacaoIndex) => {
                const medicamentosAplicacao = watch(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos`) || [];

                return (
                  <Card key={field.id} className="border-2 border-purple-300 bg-white">
                    <CardHeader className="bg-purple-50/50">
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setAplicacaoAberta(aplicacaoAberta === aplicacaoIndex ? null : aplicacaoIndex)}
                          className="flex items-center gap-3 flex-1 text-left hover:opacity-80 transition-opacity"
                        >
                          {aplicacaoAberta === aplicacaoIndex ? (
                            <ChevronUp className="h-5 w-5 text-purple-600 flex-shrink-0" />
                          ) : (
                            <ChevronDown className="h-5 w-5 text-purple-600 flex-shrink-0" />
                          )}
                          <Badge variant="default" className="bg-purple-600">
                            Aplicação #{aplicacaoIndex + 1}
                          </Badge>
                          <CardTitle className="text-lg">
                            {watch(`aplicacoesPlanejadas.${aplicacaoIndex}.titulo`) || `Aplicação ${aplicacaoIndex + 1}`}
                          </CardTitle>
                          {medicamentosAplicacao.length > 0 && (
                            <Badge variant="outline" className="ml-2">
                              {medicamentosAplicacao.length} medicamento{medicamentosAplicacao.length > 1 ? 's' : ''}
                            </Badge>
                          )}
                        </button>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDuplicarAplicacao(aplicacaoIndex);
                            }}
                            className="text-purple-700 border-purple-300 hover:bg-purple-50"
                          >
                            <Copy className="mr-2 h-4 w-4" />
                            Duplicar
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeAplicacao(aplicacaoIndex);
                              atualizarCustoMedicamentos();
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>

                    {aplicacaoAberta === aplicacaoIndex && (
                      <CardContent className="space-y-6 pt-6">
                        {/* Informações da Aplicação */}
                      <div className="grid gap-4 md:grid-cols-3">
                        <div className="space-y-2">
                          <Label htmlFor={`titulo-${aplicacaoIndex}`}>Título *</Label>
                          <Input
                            id={`titulo-${aplicacaoIndex}`}
                            placeholder="Ex: 1ª Aplicação"
                            {...register(`aplicacoesPlanejadas.${aplicacaoIndex}.titulo`)}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor={`intervalo-${aplicacaoIndex}`}>Intervalo *</Label>
                          <Input
                            id={`intervalo-${aplicacaoIndex}`}
                            placeholder="Ex: Imediato, 7 dias"
                            {...register(`aplicacoesPlanejadas.${aplicacaoIndex}.intervalo`)}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor={`duracao-${aplicacaoIndex}`}>Duração (min) *</Label>
                          <Input
                            id={`duracao-${aplicacaoIndex}`}
                            type="number"
                            min="5"
                            {...register(`aplicacoesPlanejadas.${aplicacaoIndex}.duracaoMinutos`, {
                              valueAsNumber: true,
                            })}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`descricao-${aplicacaoIndex}`}>Descrição</Label>
                        <Textarea
                          id={`descricao-${aplicacaoIndex}`}
                          rows={2}
                          placeholder="Observações sobre esta aplicação..."
                          {...register(`aplicacoesPlanejadas.${aplicacaoIndex}.descricao`)}
                        />
                      </div>

                      {/* MEDICAMENTOS DA APLICAÇÃO */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <Label className="text-base flex items-center gap-2">
                            <Pill className="h-4 w-4" />
                            Medicamentos desta Aplicação *
                          </Label>
                          <Button
                            type="button"
                            className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg hover:shadow-xl transition-all"
                            size="sm"
                            onClick={() => handleAddMedicamentoAplicacao(aplicacaoIndex)}
                          >
                            <Plus className="mr-2 h-4 w-4" />
                            Adicionar Medicamento
                          </Button>
                        </div>

                        {medicamentosAplicacao.length === 0 ? (
                          <div className="rounded-lg border-2 border-dashed border-blue-300 bg-blue-50/50 p-8 text-center">
                            <Pill className="mx-auto h-12 w-12 text-blue-400 mb-3" />
                            <p className="text-sm font-medium text-blue-900 mb-2">
                              Nenhum medicamento adicionado
                            </p>
                            <p className="text-xs text-blue-600 mb-4">
                              Clique no botão azul acima para adicionar medicamentos desta aplicação
                            </p>
                            <Button
                              type="button"
                              className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg"
                              onClick={() => handleAddMedicamentoAplicacao(aplicacaoIndex)}
                            >
                              <Plus className="mr-2 h-4 w-4" />
                              Adicionar Primeiro Medicamento
                            </Button>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {medicamentosAplicacao.map((_, medIndex) => {
                              const medicamentoId = watch(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.medicamentoId`);
                              const dose = watch(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.dose`);
                              const doseMg = watch(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.doseMg`);
                              const custoPorDose = watch(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.custoPorDose`);

                              const medicamentoSelecionado = medicamentos?.find((m) => m.id === medicamentoId);
                              const infoEstoque = medicamentoSelecionado && doseMg && lotes
                                ? verificarEstoqueDisponivel(medicamentoSelecionado, lotes, doseMg)
                                : null;

                              return (
                                <Card key={medIndex} className="bg-slate-50">
                                  <CardContent className="pt-4 space-y-4">
                                    <div className="flex items-center justify-between">
                                      <Badge variant="outline">Medicamento #{medIndex + 1}</Badge>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleRemoveMedicamentoAplicacao(aplicacaoIndex, medIndex)}
                                      >
                                        <Trash2 className="h-3 w-3 text-destructive" />
                                      </Button>
                                    </div>

                                    <div className="grid gap-4 md:grid-cols-2">
                                      <div className="space-y-2">
                                        <Label>Medicamento em Estoque *</Label>
                                        <Select
                                          {...register(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.medicamentoId`)}
                                          onChange={(e) => handleMedicamentoChange(aplicacaoIndex, medIndex, e.target.value)}
                                        >
                                          <option value="">Selecione...</option>
                                          {medicamentos?.map((med) => (
                                            <option key={med.id} value={med.id}>
                                              {med.nome} - {med.apresentacao}
                                            </option>
                                          ))}
                                        </Select>
                                      </div>

                                      <div className="space-y-2">
                                        <Label>Dose *</Label>
                                        <Input
                                          placeholder="Ex: 7.5mg, 0.5ml, 100UI"
                                          {...register(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.dose`)}
                                          onChange={(e) => handleDoseChange(aplicacaoIndex, medIndex, e.target.value)}
                                        />
                                      </div>
                                    </div>

                                    {medicamentoSelecionado && dose && (
                                      <div className="rounded-lg border bg-white p-3 space-y-2">
                                        {/* Alerta se medicamento sem preço de custo */}
                                        {(!medicamentoSelecionado.precoCusto || medicamentoSelecionado.precoCusto === 0) && (
                                          <Alert variant="destructive" className="mb-2">
                                            <AlertCircle className="h-4 w-4" />
                                            <AlertDescription className="text-xs">
                                              ⚠️ Este medicamento não tem <strong>preço de custo</strong> configurado.
                                              Vá em Estoque → Medicamentos → Editar "{medicamentoSelecionado.nome}" e configure o preço/mg.
                                            </AlertDescription>
                                          </Alert>
                                        )}

                                        {/* Alerta se não houver lotes */}
                                        {infoEstoque && infoEstoque.lotesDisponiveis.length === 0 && (
                                          <Alert className="mb-2 bg-orange-50 border-orange-200">
                                            <AlertCircle className="h-4 w-4 text-orange-600" />
                                            <AlertDescription className="text-xs text-orange-800">
                                              📦 Nenhum lote disponível para "{medicamentoSelecionado.nome}".
                                              <br />
                                              Cadastre um lote em: <strong>Estoque → Lotes → Novo Lote</strong>
                                            </AlertDescription>
                                          </Alert>
                                        )}

                                        <div className="grid gap-3 md:grid-cols-3 text-sm">
                                          <div>
                                            <span className="text-muted-foreground">Dose (mg):</span>
                                            <p className="font-semibold">{doseMg?.toFixed(2)}mg</p>
                                          </div>
                                          <div>
                                            <span className="text-muted-foreground">Custo:</span>
                                            {custoPorDose > 0 ? (
                                              <p className="font-semibold text-blue-600">
                                                {formatCurrency(custoPorDose)}
                                              </p>
                                            ) : (
                                              <p className="font-semibold text-red-600">
                                                R$ 0,00 ⚠️
                                              </p>
                                            )}
                                          </div>
                                          {infoEstoque && (
                                            <div>
                                              <span className="text-muted-foreground">Estoque:</span>
                                              <p className={`font-semibold text-xs ${formatarInfoEstoque(infoEstoque.quantidadeDisponivel, doseMg).cor}`}>
                                                {formatarInfoEstoque(infoEstoque.quantidadeDisponivel, doseMg).mensagem}
                                              </p>
                                            </div>
                                          )}
                                        </div>

                                        {/* Distribuição FIFO */}
                                        {infoEstoque && infoEstoque.distribuicao && infoEstoque.distribuicao.length > 0 && (
                                          <div className="border-t pt-3">
                                            <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                                              <Package className="h-3 w-3" />
                                              Distribuição FIFO ({infoEstoque.lotesUtilizados} {infoEstoque.lotesUtilizados === 1 ? 'lote' : 'lotes'}):
                                            </p>
                                            <div className="space-y-1.5">
                                              {infoEstoque.distribuicao.map((dist, idx) => (
                                                <div key={dist.loteId} className="flex items-center justify-between text-xs bg-slate-50 rounded px-2 py-1.5">
                                                  <div className="flex items-center gap-2">
                                                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                                      #{idx + 1}
                                                    </Badge>
                                                    <span className="font-medium">{dist.numeroLote}</span>
                                                  </div>
                                                  <div className="flex items-center gap-3">
                                                    <span className="text-muted-foreground">
                                                      Usar: <strong className="text-blue-600">{dist.quantidadeUtilizada.toFixed(2)}mg</strong>
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                      Disp: {dist.quantidadeDisponivel.toFixed(2)}mg
                                                    </span>
                                                    <span className="text-[10px] text-muted-foreground">
                                                      Val: {new Date(dist.dataValidade).toLocaleDateString('pt-BR')}
                                                    </span>
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        )}

                                        {/* Info sobre concentração */}
                                        <div className="text-xs text-muted-foreground border-t pt-2">
                                          <p>
                                            📊 Concentração: {medicamentoSelecionado.concentracaoMg}mg em {medicamentoSelecionado.volumeMl}ml
                                            {medicamentoSelecionado.precoCusto && medicamentoSelecionado.precoCusto > 0 && (
                                              <> • Custo: {formatCurrency(medicamentoSelecionado.precoCusto)}/mg</>
                                            )}
                                          </p>
                                        </div>
                                      </div>
                                    )}

                                    <div className="grid gap-4 md:grid-cols-2">
                                      <div className="space-y-2">
                                        <Label>Via de Administração *</Label>
                                        <Select
                                          {...register(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.via`)}
                                        >
                                          <option value={ViaAdministracao.INTRAMUSCULAR}>IM</option>
                                          <option value={ViaAdministracao.SUBCUTANEA}>SC</option>
                                          <option value={ViaAdministracao.INTRAVENOSA}>IV</option>
                                          <option value={ViaAdministracao.INTRADERMICA}>ID</option>
                                          <option value={ViaAdministracao.ORAL}>VO</option>
                                        </Select>
                                      </div>

                                      <div className="space-y-2">
                                        <Label>Custo Adicional</Label>
                                        <Input
                                          type="number"
                                          step="0.01"
                                          min="0"
                                          placeholder="0.00"
                                          {...register(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.custoAdicional`, {
                                            valueAsNumber: true,
                                          })}
                                          onBlur={atualizarCustoMedicamentos}
                                        />
                                      </div>
                                    </div>

                                    <div className="space-y-2">
                                      <Label>Observações</Label>
                                      <Input
                                        placeholder="Observações sobre este medicamento..."
                                        {...register(`aplicacoesPlanejadas.${aplicacaoIndex}.medicamentos.${medIndex}.observacoes`)}
                                      />
                                    </div>
                                  </CardContent>
                                </Card>
                              );
                            })}
                          </div>
                        )}
                      </div>
                      </CardContent>
                    )}
                  </Card>
                );
              })
            )}

            <Button
              type="button"
              variant="outline"
              onClick={handleAddAplicacao}
              className="w-full border-purple-300 hover:bg-purple-50"
            >
              <Plus className="mr-2 h-4 w-4" />
              Adicionar Nova Aplicação
            </Button>

            {errors.aplicacoesPlanejadas && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Adicione pelo menos uma aplicação ao protocolo
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Precificação */}
        <Card className="border-2 border-green-200 bg-green-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-900">
              <DollarSign className="h-5 w-5" />
              Precificação
            </CardTitle>
            <CardDescription>Configure os custos e margem de lucro</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border-2 border-blue-300 bg-blue-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-blue-900 mb-2">
                <Calculator className="h-4 w-4" />
                Custo dos Medicamentos (calculado automaticamente)
              </div>
              <p className="text-2xl font-bold text-blue-600">
                {formatCurrency(custoMedicamentos)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Soma de todos os medicamentos de todas as aplicações
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="custoMateriais">Custo Materiais</Label>
                <Input
                  id="custoMateriais"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  {...register("precificacao.custoMateriais", { valueAsNumber: true })}
                  onBlur={atualizarPrecificacao}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="custoMaoObra">Custo Mão de Obra</Label>
                <Input
                  id="custoMaoObra"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  {...register("precificacao.custoMaoObra", { valueAsNumber: true })}
                  onBlur={atualizarPrecificacao}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="custosAdicionais">Custos Adicionais</Label>
                <Input
                  id="custosAdicionais"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  {...register("precificacao.custosAdicionais", { valueAsNumber: true })}
                  onBlur={atualizarPrecificacao}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="margemLucro">Margem de Lucro (%)</Label>
              <Input
                id="margemLucro"
                type="number"
                step="1"
                min="0"
                max="1000"
                placeholder="50"
                {...register("precificacao.margemLucro", { valueAsNumber: true })}
                onBlur={atualizarPrecificacao}
              />
            </div>

            <div className="space-y-3 rounded-lg border-2 border-green-300 bg-white p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-green-900">
                <Calculator className="h-4 w-4" />
                Resultado Final
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Custo Total:</span>
                  <span className="font-semibold">
                    {formatCurrency(precificacaoCalculada.custoTotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Preço Sugerido:</span>
                  <span className="font-semibold text-blue-600">
                    {formatCurrency(precificacaoCalculada.precoVenda)}
                  </span>
                </div>
              </div>

              <div className="border-t pt-3 space-y-2">
                <Label htmlFor="precoVenda" className="text-sm font-semibold text-green-900">
                  Preço de Venda Final (editável) *
                </Label>
                <Input
                  id="precoVenda"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  {...register("precificacao.precoVenda", { valueAsNumber: true })}
                  className="text-lg font-bold text-green-600"
                />
                <p className="text-xs text-muted-foreground">
                  💡 Sugestão baseada na margem: {formatCurrency(precificacaoCalculada.precoVenda)}
                  <br />
                  ⚠️ Preço mínimo (custo): {formatCurrency(precificacaoCalculada.precoMinimo || 0)}
                </p>
              </div>

              <div className="flex items-center justify-between text-sm border-t pt-3">
                <span className="text-muted-foreground">Lucro Estimado:</span>
                <span className="font-semibold text-green-600">
                  {formatCurrency((watch("precificacao.precoVenda") || precificacaoCalculada.precoVenda) - precificacaoCalculada.custoTotal)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Erro Geral */}
        {Object.keys(errors).length > 0 && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Por favor, corrija os erros no formulário antes de salvar.
            </AlertDescription>
          </Alert>
        )}

        {/* Ações */}
        <div className="flex justify-end gap-3">
          <Link href="/protocolos">
            <Button type="button" variant="outline">
              Cancelar
            </Button>
          </Link>
          <Button type="submit" disabled={updateProtocolo.isPending} className="gap-2">
            {updateProtocolo.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Atualizar Protocolo
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
