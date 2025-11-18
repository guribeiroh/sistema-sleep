"use client";

import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { medicamentoSchema, type MedicamentoInput } from "@/lib/validations/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, AlertTriangle, Trash2 } from "lucide-react";
import { Medicamento, ViaAdministracao, CategoriaRisco } from "@/types";

interface MedicamentoFormProps {
  defaultValues?: Partial<Medicamento>;
  onSubmit: (data: MedicamentoInput) => Promise<void>;
  isLoading?: boolean;
  error?: string;
}

export function MedicamentoForm({
  defaultValues,
  onSubmit,
  isLoading,
  error,
}: MedicamentoFormProps) {
  const fallbackValues: MedicamentoInput = {
    nome: "",
    nomeGenerico: "",
    laboratorio: "",
    apresentacao: "",
    concentracaoMg: 0,
    volumeMl: 0,
    codigoBarras: "",
    categoriaRisco: CategoriaRisco.BAIXO,
    viasAdministracao: [],
    temperaturaArmazenamento: {
      min: 2,
      max: 8,
    },
    exigeDiluicao: false,
    medicamentoLASA: false,
    bula: "",
    observacoes: "",
    guiasAplicacao: [],
    precoCusto: undefined,
    precoVenda: undefined,
    margemLucro: undefined,
  };

  const mergedDefaults: MedicamentoInput = {
    ...fallbackValues,
    ...defaultValues,
    viasAdministracao: defaultValues?.viasAdministracao ?? [],
    temperaturaArmazenamento:
      defaultValues?.temperaturaArmazenamento ?? fallbackValues.temperaturaArmazenamento,
    guiasAplicacao: defaultValues?.guiasAplicacao ?? [],
  };

  const {
    register,
    handleSubmit,
    watch,
    control,
    setValue,
    formState: { errors },
  } = useForm<MedicamentoInput>({
    resolver: zodResolver(medicamentoSchema),
    defaultValues: mergedDefaults,
  });

  const exigeDiluicao = watch("exigeDiluicao");
  const medicamentoLASA = watch("medicamentoLASA");
  const concentracaoCadastro = watch("concentracaoMg");
  const volumeCadastro = watch("volumeMl");
  const precoCusto = watch("precoCusto");
  const precoVenda = watch("precoVenda");
  const {
    fields: guiasFields,
    append: appendGuia,
    remove: removeGuia,
  } = useFieldArray({
    control,
    name: "guiasAplicacao",
  });

  // Calcular margem de lucro automaticamente
  const calcularMargemLucro = (custo: number | undefined, venda: number | undefined) => {
    if (!custo || !venda || venda <= 0) {
      return 0;
    }
    // Margem sobre Venda = ((Preço Venda - Preço Custo) / Preço Venda) * 100
    const margem = ((venda - custo) / venda) * 100;
    return Math.max(0, margem); // Não permitir margem negativa
  };

  // Atualizar margem automaticamente quando custo ou venda mudar
  const margemCalculada = calcularMargemLucro(precoCusto, precoVenda);

  // Sincronizar margem calculada com o campo do formulário
  if (precoCusto && precoVenda && precoCusto > 0) {
    const currentMargem = watch("margemLucro");
    if (currentMargem !== margemCalculada) {
      setValue("margemLucro", margemCalculada, { shouldDirty: true });
    }
  }

  const handleAddGuia = () => {
    appendGuia({
      dose: "",
      seringa: "1ml",
      volumeRetirado: "",
      observacoes: "",
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Informações Básicas */}
      <Card>
        <CardHeader>
          <CardTitle>Informações Básicas</CardTitle>
          <CardDescription>Dados principais do medicamento</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="nome">Nome Comercial *</Label>
              <Input id="nome" {...register("nome")} disabled={isLoading} placeholder="Ex: Ozempic" />
              {errors.nome && <p className="text-sm text-destructive">{errors.nome.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="nomeGenerico">Nome Genérico</Label>
              <Input
                id="nomeGenerico"
                {...register("nomeGenerico")}
                disabled={isLoading}
                placeholder="Ex: Semaglutida"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="laboratorio">Laboratório *</Label>
              <Input
                id="laboratorio"
                {...register("laboratorio")}
                disabled={isLoading}
                placeholder="Ex: Novo Nordisk"
              />
              {errors.laboratorio && (
                <p className="text-sm text-destructive">{errors.laboratorio.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="apresentacao">Apresentação *</Label>
              <Input
                id="apresentacao"
                {...register("apresentacao")}
                disabled={isLoading}
                placeholder="Ex: Frasco 10 mg em 0,5 mL"
              />
              {errors.apresentacao && (
                <p className="text-sm text-destructive">{errors.apresentacao.message}</p>
              )}
            </div>
          </div>

          {/* Explicação da Concentração */}
          <Alert className="bg-blue-50 border-blue-200">
            <AlertCircle className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-900">
              <p className="font-semibold mb-1">📐 Como preencher concentração e volume:</p>
              <p className="text-sm">
                Informe a <strong>quantidade total de medicamento (mg)</strong> presente no <strong>volume total da apresentação (mL)</strong>.
              </p>
              <p className="text-xs mt-2 text-blue-700">
                <strong>Exemplo:</strong> Um frasco com 90mg em 3,6mL → Concentração: 90mg, Volume: 3,6mL
              </p>
            </AlertDescription>
          </Alert>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="concentracaoMg" className="flex items-center gap-2">
                Concentração Total (mg) *
                <span className="text-xs text-gray-500 font-normal">Quanto de medicamento tem no frasco</span>
              </Label>
              <Input
                id="concentracaoMg"
                type="number"
                step="0.01"
                min="0"
                {...register("concentracaoMg", { valueAsNumber: true })}
                disabled={isLoading}
                placeholder="Ex: 90"
              />
              {errors.concentracaoMg && (
                <p className="text-sm text-destructive">{errors.concentracaoMg.message}</p>
              )}
              <p className="text-xs text-gray-500">
                Digite apenas o número em miligramas (mg)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="volumeMl" className="flex items-center gap-2">
                Volume Total (mL) *
                <span className="text-xs text-gray-500 font-normal">Qual o volume total do frasco</span>
              </Label>
              <Input
                id="volumeMl"
                type="number"
                step="0.01"
                min="0"
                {...register("volumeMl", { valueAsNumber: true })}
                disabled={isLoading}
                placeholder="Ex: 3.6"
              />
              {errors.volumeMl && <p className="text-sm text-destructive">{errors.volumeMl.message}</p>}
              <p className="text-xs text-gray-500">
                Digite apenas o número em mililitros (mL)
              </p>
            </div>
          </div>

          {/* Preview do Cálculo */}
          {concentracaoCadastro > 0 && volumeCadastro > 0 && (
            <Alert className="bg-green-50 border-green-200">
              <AlertCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-900">
                <p className="font-semibold mb-1">✅ Concentração calculada:</p>
                <p className="text-sm">
                  <strong>{concentracaoCadastro}mg em {volumeCadastro}mL</strong> = {(concentracaoCadastro / volumeCadastro).toFixed(2)} mg/mL
                </p>
                <p className="text-xs mt-2 text-green-700">
                  O sistema usará estes valores para calcular automaticamente as doses nas aplicações.
                </p>
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="codigoBarras">Código de Barras</Label>
            <Input
              id="codigoBarras"
              {...register("codigoBarras")}
              disabled={isLoading}
              placeholder="Ex: 7891106012805"
            />
          </div>
        </CardContent>
      </Card>

      {/* Precificação */}
      <Card>
        <CardHeader>
          <CardTitle>Precificação</CardTitle>
          <CardDescription>Configure os valores de custo e venda para controle financeiro</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert className="bg-amber-50 border-amber-200">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-900">
              <p className="font-semibold mb-1">💰 Controle Financeiro Automático</p>
              <p className="text-sm">
                Ao configurar o <strong>Preço de Venda</strong>, toda aplicação concluída gerará automaticamente uma receita no financeiro.
              </p>
            </AlertDescription>
          </Alert>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="precoCusto">Preço de Custo (R$ por mg)</Label>
              <Input
                id="precoCusto"
                type="number"
                step="0.01"
                min="0"
                {...register("precoCusto", { valueAsNumber: true })}
                disabled={isLoading}
                placeholder="0,00"
              />
              <p className="text-xs text-gray-500">
                Quanto você paga por mg deste medicamento
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="precoVenda">Preço de Venda (R$ por aplicação)</Label>
              <Input
                id="precoVenda"
                type="number"
                step="0.01"
                min="0"
                {...register("precoVenda", { valueAsNumber: true })}
                disabled={isLoading}
                placeholder="0,00"
              />
              <p className="text-xs text-gray-500">
                Quanto você cobra por aplicação
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="margemLucro" className="flex items-center gap-2">
                Margem de Lucro (%)
                <span className="text-xs text-gray-500 font-normal">Calculado automaticamente</span>
              </Label>
              <Input
                id="margemLucro"
                type="number"
                step="0.1"
                min="0"
                max="100"
                {...register("margemLucro", { valueAsNumber: true })}
                disabled={true}
                placeholder="0"
                className="bg-gray-50"
              />
              <p className="text-xs text-gray-500">
                Calculado: (Venda - Custo) / Venda × 100
              </p>
            </div>
          </div>

          {/* Preview do Cálculo de Margem */}
          {precoCusto && precoVenda && precoCusto > 0 && (
            <Alert className="bg-green-50 border-green-200">
              <AlertCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-900">
                <p className="font-semibold mb-2">💰 Cálculo de Margem:</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-green-700">Preço de Custo:</p>
                    <p className="font-semibold">R$ {precoCusto.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-green-700">Preço de Venda:</p>
                    <p className="font-semibold">R$ {precoVenda.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-green-700">Margem de Lucro:</p>
                    <p className="font-semibold text-lg">{margemCalculada.toFixed(2)}%</p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-green-300">
                  <p className="text-xs text-green-700">Lucro por mg:</p>
                  <p className="font-semibold">
                    R$ {(precoVenda - precoCusto).toFixed(2)} por mg
                  </p>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Alerta se margem for muito baixa ou negativa */}
          {precoCusto && precoVenda && precoVenda < precoCusto && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <p className="font-semibold">⚠️ Atenção: Preço de venda menor que o custo!</p>
                <p className="text-sm mt-1">
                  Você está vendendo com prejuízo. O preço de venda (R$ {precoVenda.toFixed(2)}) é menor que o custo (R$ {precoCusto.toFixed(2)}).
                </p>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Categoria e Administração */}
      <Card>
        <CardHeader>
          <CardTitle>Categoria e Administração</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="categoriaRisco">Categoria de Risco *</Label>
            <Select id="categoriaRisco" {...register("categoriaRisco")} disabled={isLoading}>
              <option value="">Selecione...</option>
              <option value={CategoriaRisco.BAIXO}>Baixo Risco</option>
              <option value={CategoriaRisco.MEDIO}>Médio Risco</option>
              <option value={CategoriaRisco.ALTO}>Alto Risco (exige dupla checagem)</option>
            </Select>
            {errors.categoriaRisco && (
              <p className="text-sm text-destructive">{errors.categoriaRisco.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Vias de Administração *</Label>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {Object.values(ViaAdministracao).map((via) => (
                <label key={via} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    value={via}
                    {...register("viasAdministracao")}
                    disabled={isLoading}
                    className="rounded"
                  />
                  <span className="text-sm">{via}</span>
                </label>
              ))}
            </div>
            {errors.viasAdministracao && (
              <p className="text-sm text-destructive">{errors.viasAdministracao.message}</p>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="medicamentoLASA"
              {...register("medicamentoLASA")}
              disabled={isLoading}
              className="rounded"
            />
            <Label htmlFor="medicamentoLASA" className="font-normal cursor-pointer">
              Medicamento LASA (Look-Alike Sound-Alike) - nome ou embalagem similar a outros
            </Label>
          </div>

          {medicamentoLASA && (
            <Alert variant="warning">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Este medicamento será marcado com alerta visual especial para evitar confusão.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Armazenamento */}
      <Card>
        <CardHeader>
          <CardTitle>Condições de Armazenamento</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="temperaturaMin">Temperatura Mínima (°C) *</Label>
              <Input
                id="temperaturaMin"
                type="number"
                step="0.1"
                {...register("temperaturaArmazenamento.min", { valueAsNumber: true })}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="temperaturaMax">Temperatura Máxima (°C) *</Label>
              <Input
                id="temperaturaMax"
                type="number"
                step="0.1"
                {...register("temperaturaArmazenamento.max", { valueAsNumber: true })}
                disabled={isLoading}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Diluição */}
      <Card>
        <CardHeader>
          <CardTitle>Preparo e Diluição</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="exigeDiluicao"
              {...register("exigeDiluicao")}
              disabled={isLoading}
              className="rounded"
            />
            <Label htmlFor="exigeDiluicao" className="font-normal cursor-pointer">
              Este medicamento exige diluição antes da aplicação
            </Label>
          </div>

          {exigeDiluicao && (
            <div className="space-y-4 rounded-lg border p-4">
              <div className="space-y-2">
                <Label htmlFor="diluente">Diluente *</Label>
                <Input
                  id="diluente"
                  {...register("diluicaoInfo.diluente")}
                  disabled={isLoading}
                  placeholder="Ex: Soro Fisiológico 0,9%"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="proporcao">Proporção *</Label>
                <Input
                  id="proporcao"
                  {...register("diluicaoInfo.proporcao")}
                  disabled={isLoading}
                  placeholder="Ex: 1:1 (1ml medicamento + 1ml diluente)"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="diluicaoObs">Observações de Diluição</Label>
                <Textarea
                  id="diluicaoObs"
                  {...register("diluicaoInfo.observacoes")}
                  disabled={isLoading}
                  rows={2}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Guia de Aplicação */}
      <Card>
        <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle>Guia de Aplicação</CardTitle>
            <CardDescription>
              Informe doses padronizadas, seringa e volume de retirada para orientar o time assistencial.
            </CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={handleAddGuia} disabled={isLoading}>
            Adicionar guia
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {guiasFields.length === 0 ? (
            <p className="text-sm text-slate-500">
              Nenhuma orientação cadastrada. Clique em &quot;Adicionar guia&quot; para criar.
            </p>
          ) : (
            guiasFields.map((field, index) => (
              <div key={field.id} className="space-y-3 rounded-lg border border-slate-200 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-[160px] space-y-2">
                    <Label>Dose (mg)</Label>
                    <Input
                      placeholder="Ex: 7.5 mg"
                      disabled={isLoading}
                      {...register(`guiasAplicacao.${index}.dose` as const)}
                    />
                    {errors.guiasAplicacao?.[index]?.dose && (
                      <p className="text-xs text-destructive">
                        {errors.guiasAplicacao[index]?.dose?.message}
                      </p>
                    )}
                  </div>
                  <div className="flex-1 min-w-[160px] space-y-2">
                    <Label>Seringa recomendada</Label>
                    <select
                      className="w-full rounded-2xl border border-white/60 bg-white/80 px-3 py-2 text-sm text-slate-900 shadow-inner shadow-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]"
                      disabled={isLoading}
                      {...register(`guiasAplicacao.${index}.seringa` as const)}
                    >
                      {["1ml", "3ml", "5ml", "10ml", "20ml"].map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    {errors.guiasAplicacao?.[index]?.seringa && (
                      <p className="text-xs text-destructive">
                        {errors.guiasAplicacao[index]?.seringa?.message}
                      </p>
                    )}
                  </div>
                  <div className="flex-1 min-w-[160px] space-y-2">
                    <Label>Volume a retirar (seringa de insulina)</Label>
                    <Input
                      placeholder="Ex: 25 U"
                      disabled={isLoading}
                      {...register(`guiasAplicacao.${index}.volumeRetirado` as const)}
                    />
                    {errors.guiasAplicacao?.[index]?.volumeRetirado && (
                      <p className="text-xs text-destructive">
                        {errors.guiasAplicacao[index]?.volumeRetirado?.message}
                      </p>
                    )}
                    {(() => {
                      const doseValue = watch(`guiasAplicacao.${index}.dose` as const);
                      const numericDose = doseValue
                        ? parseFloat(String(doseValue).replace(/[^0-9.,]/g, "").replace(",", "."))
                        : NaN;
                      if (
                        !numericDose ||
                        isNaN(numericDose) ||
                        !concentracaoCadastro ||
                        !volumeCadastro ||
                        volumeCadastro === 0
                      ) {
                        return (
                          <p className="text-[11px] text-slate-400">
                            Para calcular automaticamente, preencha dose, concentração (mg) e volume (mL).
                          </p>
                        );
                      }
                      const volumeMl = (numericDose * volumeCadastro) / concentracaoCadastro;
                      if (!isFinite(volumeMl) || volumeMl <= 0) return null;
                      const unidades = Number((volumeMl * 100).toFixed(1));
                      const displayValue = `${unidades} U (${Number(volumeMl.toFixed(3))} mL)`;
                      setValue(`guiasAplicacao.${index}.volumeRetirado`, displayValue, { shouldDirty: true });
                      return (
                        <div className="space-y-1 text-[11px] text-slate-500">
                          <p>
                            Conversão automática aplicada:{" "}
                            <span className="font-semibold text-slate-800">{displayValue}</span>
                          </p>
                          <p>1 mL = 100 U • 1 U = 0,01 mL</p>
                        </div>
                      );
                    })()}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeGuia(index)}
                    disabled={isLoading}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
                <div className="space-y-2">
                  <Label>Observações</Label>
                  <Textarea
                    rows={2}
                    placeholder="Ex: Retirar lentamente para evitar bolhas."
                    disabled={isLoading}
                    {...register(`guiasAplicacao.${index}.observacoes` as const)}
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Informações Adicionais */}
      <Card>
        <CardHeader>
          <CardTitle>Informações Adicionais</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="bula">Link da Bula (URL)</Label>
            <Input
              id="bula"
              type="url"
              {...register("bula")}
              disabled={isLoading}
              placeholder="https://..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="observacoes">Observações Gerais</Label>
            <Textarea
              id="observacoes"
              {...register("observacoes")}
              disabled={isLoading}
              rows={3}
              placeholder="Informações adicionais importantes..."
            />
          </div>
        </CardContent>
      </Card>

      {/* Botões */}
      <div className="flex justify-end space-x-4">
        <Button type="button" variant="outline" disabled={isLoading}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Salvando..." : defaultValues ? "Atualizar" : "Cadastrar"}
        </Button>
      </div>
    </form>
  );
}
