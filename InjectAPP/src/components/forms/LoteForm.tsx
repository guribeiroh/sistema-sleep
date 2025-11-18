"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loteSchema, type LoteInput } from "@/lib/validations/schemas";
import { useMedicamentos } from "@/hooks/useMedicamentos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Package } from "lucide-react";
import { Lote } from "@/types";

interface LoteFormProps {
  defaultValues?: Partial<Lote>;
  onSubmit: (data: LoteInput) => Promise<void>;
  isLoading?: boolean;
  error?: string;
}

export function LoteForm({ defaultValues, onSubmit, isLoading, error }: LoteFormProps) {
  const { data: medicamentos } = useMedicamentos(true);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<LoteInput>({
    resolver: zodResolver(loteSchema),
    defaultValues: defaultValues
      ? {
          ...defaultValues,
          dataFabricacao: defaultValues.dataFabricacao
            ? new Date(defaultValues.dataFabricacao)
            : undefined,
          dataValidade: defaultValues.dataValidade
            ? new Date(defaultValues.dataValidade)
            : undefined,
        }
      : undefined,
  });

  const medicamentoId = watch("medicamentoId");
  const medicamentoSelecionado = medicamentos?.find((m) => m.id === medicamentoId);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Identificação do Lote */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Identificação do Lote
          </CardTitle>
          <CardDescription>Informações de entrada do lote</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="medicamentoId">Medicamento *</Label>
            <Select
              id="medicamentoId"
              {...register("medicamentoId")}
              disabled={isLoading || !!defaultValues}
            >
              <option value="">Selecione o medicamento...</option>
              {medicamentos?.map((med) => (
                <option key={med.id} value={med.id}>
                  {med.nome} - {med.apresentacao} ({med.laboratorio})
                </option>
              ))}
            </Select>
            {errors.medicamentoId && (
              <p className="text-sm text-destructive">{errors.medicamentoId.message}</p>
            )}
          </div>

          {medicamentoSelecionado && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
              <p className="text-sm font-medium text-blue-900">
                {medicamentoSelecionado.nome}
              </p>
              <p className="text-xs text-blue-700">
                {medicamentoSelecionado.nomeGenerico} • {medicamentoSelecionado.apresentacao}
              </p>
              <p className="text-xs text-blue-600 mt-1">
                Temperatura: {medicamentoSelecionado.temperaturaArmazenamento.min}°C a{" "}
                {medicamentoSelecionado.temperaturaArmazenamento.max}°C
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="numeroLote">Número do Lote *</Label>
            <Input
              id="numeroLote"
              {...register("numeroLote")}
              disabled={isLoading}
              placeholder="Ex: L123456"
            />
            {errors.numeroLote && (
              <p className="text-sm text-destructive">{errors.numeroLote.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="dataFabricacao">Data de Fabricação *</Label>
              <Input
                id="dataFabricacao"
                type="date"
                {...register("dataFabricacao", { valueAsDate: true })}
                disabled={isLoading}
              />
              {errors.dataFabricacao && (
                <p className="text-sm text-destructive">{errors.dataFabricacao.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="dataValidade">Data de Validade *</Label>
              <Input
                id="dataValidade"
                type="date"
                {...register("dataValidade", { valueAsDate: true })}
                disabled={isLoading}
              />
              {errors.dataValidade && (
                <p className="text-sm text-destructive">{errors.dataValidade.message}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quantidade e Fornecedor */}
      <Card>
        <CardHeader>
          <CardTitle>Quantidade e Fornecedor</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="quantidadeInicial">Quantidade Inicial (mg) *</Label>
            <Input
              id="quantidadeInicial"
              type="number"
              min="1"
              {...register("quantidadeInicial", { valueAsNumber: true })}
              disabled={isLoading}
              placeholder="Ex: 1000"
            />
            {errors.quantidadeInicial && (
              <p className="text-sm text-destructive">{errors.quantidadeInicial.message}</p>
            )}
            <p className="text-xs text-gray-500">
              Informe a quantidade total em miligramas que chegou neste lote.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="fornecedor">Fornecedor *</Label>
            <Input
              id="fornecedor"
              {...register("fornecedor")}
              disabled={isLoading}
              placeholder="Ex: Distribuidora XYZ"
            />
            {errors.fornecedor && (
              <p className="text-sm text-destructive">{errors.fornecedor.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="notaFiscal">Número da Nota Fiscal</Label>
              <Input
                id="notaFiscal"
                {...register("notaFiscal")}
                disabled={isLoading}
                placeholder="Ex: NF-123456"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="valorUnitario">Valor Unitário (R$)</Label>
              <Input
                id="valorUnitario"
                type="number"
                step="0.01"
                min="0"
                {...register("valorUnitario", { valueAsNumber: true })}
                disabled={isLoading}
                placeholder="Ex: 450.00"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Observações */}
      <Card>
        <CardHeader>
          <CardTitle>Observações</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            {...register("observacoes")}
            disabled={isLoading}
            rows={3}
            placeholder="Informações adicionais sobre este lote..."
          />
        </CardContent>
      </Card>

      {/* Botões */}
      <div className="flex justify-end space-x-4">
        <Button type="button" variant="outline" disabled={isLoading}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Salvando..." : "Registrar Entrada"}
        </Button>
      </div>
    </form>
  );
}
