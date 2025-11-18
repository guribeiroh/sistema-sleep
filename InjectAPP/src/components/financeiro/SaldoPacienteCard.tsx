"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Clock,
  AlertCircle,
  FileText,
  ArrowRight,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useSaldoPaciente, useMovimentacoesPaciente, useRecalcularSaldo } from "@/hooks/useSaldoPaciente";
import { useDebitosPaciente } from "@/hooks/useDebitos";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Timestamp } from "firebase/firestore";
import Link from "next/link";
import { TipoMovimentacaoFinanceira, StatusMovimentacaoFinanceira } from "@/types";

interface SaldoPacienteCardProps {
  pacienteId: string;
  pacienteNome?: string;
  showActions?: boolean;
  compact?: boolean;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

const tipoLabels: Record<TipoMovimentacaoFinanceira, string> = {
  [TipoMovimentacaoFinanceira.ORCAMENTO]: "Orçamento",
  [TipoMovimentacaoFinanceira.AGENDAMENTO]: "Agendamento",
  [TipoMovimentacaoFinanceira.PAGAMENTO]: "Pagamento",
  [TipoMovimentacaoFinanceira.CANCELAMENTO]: "Cancelamento",
  [TipoMovimentacaoFinanceira.ESTORNO]: "Estorno",
  [TipoMovimentacaoFinanceira.AJUSTE]: "Ajuste",
};

const statusColors: Record<StatusMovimentacaoFinanceira, string> = {
  [StatusMovimentacaoFinanceira.ORCAMENTO]: "bg-blue-100 text-blue-700",
  [StatusMovimentacaoFinanceira.PENDENTE]: "bg-yellow-100 text-yellow-700",
  [StatusMovimentacaoFinanceira.PARCIAL]: "bg-orange-100 text-orange-700",
  [StatusMovimentacaoFinanceira.PAGO]: "bg-green-100 text-green-700",
  [StatusMovimentacaoFinanceira.CANCELADO]: "bg-slate-100 text-slate-600",
};

export function SaldoPacienteCard({
  pacienteId,
  pacienteNome,
  showActions = true,
  compact = false,
}: SaldoPacienteCardProps) {
  const { data: saldo, isLoading: loadingSaldo } = useSaldoPaciente(pacienteId);
  const { data: movimentacoes, isLoading: loadingMovimentacoes } = useMovimentacoesPaciente(pacienteId);
  const { data: debitos } = useDebitosPaciente(pacienteId);
  const recalcularSaldo = useRecalcularSaldo();

  const isLoading = loadingSaldo || loadingMovimentacoes;

  // Calcular débitos vencidos
  const debitosVencidos = debitos?.filter((d) => {
    if (d.status === "pago" || d.status === "cancelado") return false;
    const dataVencimento = d.dataVencimento instanceof Timestamp
      ? d.dataVencimento.toDate()
      : new Date(d.dataVencimento);
    return dataVencimento < new Date();
  }) || [];

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (compact) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <DollarSign className="h-5 w-5 text-green-600" />
            Financeiro
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-xs text-muted-foreground">Orçado</p>
              <p className="font-semibold text-blue-600">
                {formatCurrency(saldo?.totalOrcamentos || 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Pendente</p>
              <p className="font-semibold text-yellow-600">
                {formatCurrency(saldo?.totalPendente || 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Pago</p>
              <p className="font-semibold text-green-600">
                {formatCurrency(saldo?.totalPago || 0)}
              </p>
            </div>
          </div>
          {debitosVencidos.length > 0 && (
            <div className="mt-3 flex items-center gap-2 text-xs text-red-600">
              <AlertCircle className="h-3 w-3" />
              {debitosVencidos.length} débito(s) vencido(s)
            </div>
          )}
          {showActions && (
            <Button variant="outline" size="sm" className="w-full mt-3" asChild>
              <Link href={`/pacientes/${pacienteId}/financeiro`}>
                Ver detalhes
                <ArrowRight className="ml-2 h-3 w-3" />
              </Link>
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-600" />
              Controle Financeiro
            </CardTitle>
            {pacienteNome && (
              <CardDescription>{pacienteNome}</CardDescription>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => recalcularSaldo.mutate(pacienteId)}
            disabled={recalcularSaldo.isPending}
          >
            <RefreshCw className={`h-4 w-4 ${recalcularSaldo.isPending ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Cards de Resumo */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-lg border bg-blue-50 p-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-600" />
              <span className="text-xs font-medium text-blue-600">Orçamentos</span>
            </div>
            <p className="mt-1 text-xl font-bold text-blue-700">
              {formatCurrency(saldo?.totalOrcamentos || 0)}
            </p>
            <p className="text-xs text-blue-600">
              {saldo?.quantidadeOrcamentos || 0} orçamento(s)
            </p>
          </div>

          <div className="rounded-lg border bg-yellow-50 p-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-yellow-600" />
              <span className="text-xs font-medium text-yellow-600">Pendente</span>
            </div>
            <p className="mt-1 text-xl font-bold text-yellow-700">
              {formatCurrency(saldo?.totalPendente || 0)}
            </p>
            <p className="text-xs text-yellow-600">
              {saldo?.quantidadePendentes || 0} débito(s)
            </p>
          </div>

          <div className="rounded-lg border bg-green-50 p-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-600" />
              <span className="text-xs font-medium text-green-600">Recebido</span>
            </div>
            <p className="mt-1 text-xl font-bold text-green-700">
              {formatCurrency(saldo?.totalPago || 0)}
            </p>
            <p className="text-xs text-green-600">
              {saldo?.quantidadePagos || 0} pagamento(s)
            </p>
          </div>

          <div className="rounded-lg border bg-slate-50 p-3">
            <div className="flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-slate-600" />
              <span className="text-xs font-medium text-slate-600">Cancelado</span>
            </div>
            <p className="mt-1 text-xl font-bold text-slate-700">
              {formatCurrency(saldo?.totalCancelado || 0)}
            </p>
          </div>
        </div>

        {/* Alerta de Débitos Vencidos */}
        {debitosVencidos.length > 0 && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4">
            <div className="flex items-center gap-2 text-red-700">
              <AlertCircle className="h-5 w-5" />
              <span className="font-semibold">
                {debitosVencidos.length} Débito(s) Vencido(s)
              </span>
            </div>
            <p className="mt-1 text-sm text-red-600">
              Total vencido: {formatCurrency(
                debitosVencidos.reduce((acc, d) => acc + d.valorPendente, 0)
              )}
            </p>
          </div>
        )}

        <Separator />

        {/* Últimas Movimentações */}
        <div>
          <h4 className="mb-3 font-semibold">Últimas Movimentações</h4>
          {movimentacoes && movimentacoes.length > 0 ? (
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {movimentacoes.slice(0, 5).map((mov) => (
                <div
                  key={mov.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Badge className={`text-xs ${statusColors[mov.status]}`}>
                        {tipoLabels[mov.tipo]}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {mov.createdAt instanceof Timestamp
                          ? format(mov.createdAt.toDate(), "dd/MM/yyyy HH:mm", { locale: ptBR })
                          : ""}
                      </span>
                    </div>
                    <p className="mt-1 text-sm">{mov.descricao}</p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-bold ${
                        mov.tipo === TipoMovimentacaoFinanceira.PAGAMENTO
                          ? "text-green-600"
                          : mov.tipo === TipoMovimentacaoFinanceira.CANCELAMENTO
                          ? "text-slate-500"
                          : "text-slate-900"
                      }`}
                    >
                      {mov.tipo === TipoMovimentacaoFinanceira.PAGAMENTO ? "+" : ""}
                      {formatCurrency(mov.valor)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-sm text-muted-foreground py-4">
              Nenhuma movimentação registrada
            </p>
          )}
        </div>

        {/* Ações */}
        {showActions && (
          <>
            <Separator />
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" asChild>
                <Link href={`/pacientes/${pacienteId}/financeiro`}>
                  Ver Extrato Completo
                </Link>
              </Button>
              <Button className="flex-1" asChild>
                <Link href={`/pacientes/${pacienteId}/financeiro/novo-debito`}>
                  Novo Débito
                </Link>
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
