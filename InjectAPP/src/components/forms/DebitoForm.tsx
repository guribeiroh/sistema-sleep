"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DebitoPaciente, ParcelaDebito, FormaPagamentoDebito, StatusDebito } from "@/types";
import { CreditCard, Banknote, Smartphone, Calendar } from "lucide-react";

const debitoSchema = z.object({
  descricao: z.string().min(3, "Descrição deve ter no mínimo 3 caracteres"),
  valorTotal: z.number().min(0.01, "Valor deve ser maior que zero"),
  formaPagamento: z.enum(["dinheiro", "pix", "debito", "credito_vista", "credito_parcelado"]),
  numeroParcelas: z.number().min(1).max(12).optional(),
  dataVencimento: z.date(),
  observacoes: z.string().optional(),
});

type DebitoFormData = z.infer<typeof debitoSchema>;

interface DebitoFormProps {
  pacienteId: string;
  agendamentoId?: string;
  protocoloId?: string;
  aplicacaoId?: string;
  valorInicial?: number;
  descricaoInicial?: string;
  onSubmit: (data: Omit<DebitoPaciente, "id" | "createdAt" | "updatedAt">) => void | Promise<void>;
  onCancel?: () => void;
}

const formasPagamento = [
  { value: "dinheiro", label: "Dinheiro", icon: Banknote },
  { value: "pix", label: "PIX", icon: Smartphone },
  { value: "debito", label: "Cartão de Débito", icon: CreditCard },
  { value: "credito_vista", label: "Cartão de Crédito à Vista", icon: CreditCard },
  { value: "credito_parcelado", label: "Cartão de Crédito Parcelado", icon: Calendar },
];

export function DebitoForm({
  pacienteId,
  agendamentoId,
  protocoloId,
  aplicacaoId,
  valorInicial,
  descricaoInicial,
  onSubmit,
  onCancel,
}: DebitoFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [parcelas, setParcelas] = useState<ParcelaDebito[]>([]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<DebitoFormData>({
    resolver: zodResolver(debitoSchema),
    defaultValues: {
      valorTotal: valorInicial || 0,
      descricao: descricaoInicial || "",
      formaPagamento: "pix",
      numeroParcelas: 1,
      dataVencimento: new Date(),
    },
  });

  const formaPagamento = watch("formaPagamento");
  const valorTotal = watch("valorTotal");
  const numeroParcelas = watch("numeroParcelas") || 1;
  const dataVencimento = watch("dataVencimento");

  const isParcelado = formaPagamento === "credito_parcelado";

  // Calcular parcelas quando mudar valor, número de parcelas ou data
  useEffect(() => {
    if (isParcelado && valorTotal > 0 && numeroParcelas > 0) {
      const valorParcela = parseFloat((valorTotal / numeroParcelas).toFixed(2));
      const dataBase = dataVencimento ? new Date(dataVencimento) : new Date();

      const novasParcelas: ParcelaDebito[] = [];
      let totalAlocado = 0;

      for (let i = 1; i <= numeroParcelas; i++) {
        const dataVencParcela = new Date(dataBase);
        dataVencParcela.setMonth(dataVencParcela.getMonth() + (i - 1));

        // Última parcela pode ter valor ajustado para compensar arredondamentos
        const valor = i === numeroParcelas
          ? parseFloat((valorTotal - totalAlocado).toFixed(2))
          : valorParcela;

        totalAlocado += valor;

        novasParcelas.push({
          id: `parcela-${i}`,
          numero: i,
          valor,
          dataVencimento: dataVencParcela,
          status: "pendente" as StatusDebito,
        });
      }

      setParcelas(novasParcelas);
    } else {
      setParcelas([]);
    }
  }, [valorTotal, numeroParcelas, dataVencimento, isParcelado]);

  const handleFormSubmit = async (data: DebitoFormData) => {
    setIsSubmitting(true);

    try {
      const debitoData: Omit<DebitoPaciente, "id" | "createdAt" | "updatedAt"> = {
        pacienteId,
        agendamentoId,
        protocoloId,
        aplicacaoId,
        descricao: data.descricao,
        valorTotal: parseFloat(data.valorTotal.toFixed(2)),
        valorPago: 0,
        valorPendente: parseFloat(data.valorTotal.toFixed(2)),
        formaPagamento: data.formaPagamento as FormaPagamentoDebito,
        parcelado: isParcelado,
        numeroParcelas: isParcelado ? data.numeroParcelas : undefined,
        parcelas: isParcelado ? parcelas : undefined,
        status: "pendente",
        dataVencimento: data.dataVencimento,
        observacoes: data.observacoes,
        comprovantes: [],
        createdBy: "current-user-id", // TODO: Pegar do contexto de autenticação
      };

      await onSubmit(debitoData);
    } catch (error) {
      console.error("Erro ao criar débito:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("pt-BR").format(date);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Informações do Débito</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="descricao">Descrição *</Label>
            <Input
              id="descricao"
              placeholder="Ex: Pagamento de protocolo de tratamento"
              {...register("descricao")}
            />
            {errors.descricao && (
              <p className="text-sm text-destructive">{errors.descricao.message}</p>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="valorTotal">Valor Total *</Label>
              <Input
                id="valorTotal"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                {...register("valorTotal", { valueAsNumber: true })}
              />
              {errors.valorTotal && (
                <p className="text-sm text-destructive">{errors.valorTotal.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="dataVencimento">Data de Vencimento *</Label>
              <Input
                id="dataVencimento"
                type="date"
                {...register("dataVencimento", { valueAsDate: true })}
              />
              {errors.dataVencimento && (
                <p className="text-sm text-destructive">{errors.dataVencimento.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="observacoes">Observações</Label>
            <Textarea
              id="observacoes"
              rows={3}
              placeholder="Informações adicionais..."
              {...register("observacoes")}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Forma de Pagamento</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {formasPagamento.map((forma) => {
              const Icon = forma.icon;
              const isSelected = formaPagamento === forma.value;

              return (
                <button
                  key={forma.value}
                  type="button"
                  onClick={() => setValue("formaPagamento", forma.value as any)}
                  className={`p-4 border-2 rounded-lg flex flex-col items-center gap-2 transition-all ${
                    isSelected
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  <Icon className={`h-6 w-6 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                  <span className={`text-sm font-medium ${isSelected ? "text-primary" : ""}`}>
                    {forma.label}
                  </span>
                </button>
              );
            })}
          </div>

          {isParcelado && (
            <div className="space-y-2">
              <Label htmlFor="numeroParcelas">Número de Parcelas</Label>
              <Select
                value={numeroParcelas?.toString()}
                onValueChange={(value) => setValue("numeroParcelas", parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((num) => (
                    <SelectItem key={num} value={num.toString()}>
                      {num}x {valorTotal > 0 ? `de ${formatCurrency(valorTotal / num)}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

      {isParcelado && parcelas.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Resumo das Parcelas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {parcelas.map((parcela) => (
                <div
                  key={parcela.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">{parcela.numero}ª</Badge>
                    <div>
                      <p className="font-medium">{formatCurrency(parcela.valor)}</p>
                      <p className="text-xs text-muted-foreground">
                        Vencimento: {formatDate(parcela.dataVencimento)}
                      </p>
                    </div>
                  </div>
                  <Badge variant="secondary">Pendente</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-end gap-3">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Salvando..." : "Criar Débito"}
        </Button>
      </div>
    </form>
  );
}
