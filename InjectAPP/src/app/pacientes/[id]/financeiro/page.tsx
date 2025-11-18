"use client";

import { useState } from "react";
import Link from "next/link";
import { usePaciente } from "@/hooks/usePacientes";
import { useSaldoPaciente, useMovimentacoesPaciente, useRecalcularSaldo } from "@/hooks/useSaldoPaciente";
import { useDebitosPaciente, useRegistrarPagamento } from "@/hooks/useDebitos";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Clock,
  AlertCircle,
  FileText,
  Plus,
  RefreshCw,
  Loader2,
  CreditCard,
  Receipt,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Timestamp } from "firebase/firestore";
import {
  TipoMovimentacaoFinanceira,
  StatusMovimentacaoFinanceira,
  FormaPagamento,
  StatusDebito,
} from "@/types";
import { useRegistrarPagamentoSaldo } from "@/hooks/useSaldoPaciente";
import { useAuth } from "@/hooks/useAuth";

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

const statusDebitoLabels: Record<StatusDebito, string> = {
  pendente: "Pendente",
  pago: "Pago",
  vencido: "Vencido",
  parcial: "Parcial",
  cancelado: "Cancelado",
};

const statusDebitoColors: Record<StatusDebito, string> = {
  pendente: "bg-yellow-100 text-yellow-700",
  pago: "bg-green-100 text-green-700",
  vencido: "bg-red-100 text-red-700",
  parcial: "bg-orange-100 text-orange-700",
  cancelado: "bg-slate-100 text-slate-600",
};

const formaPagamentoLabels: Record<FormaPagamento, string> = {
  [FormaPagamento.DINHEIRO]: "Dinheiro",
  [FormaPagamento.PIX]: "PIX",
  [FormaPagamento.CARTAO_CREDITO]: "Cartão de Crédito",
  [FormaPagamento.CARTAO_DEBITO]: "Cartão de Débito",
  [FormaPagamento.TRANSFERENCIA]: "Transferência",
  [FormaPagamento.BOLETO]: "Boleto",
};

export default function FinanceiroPacientePage({ params }: { params: { id: string } }) {
  const { id: pacienteId } = params;
  const { user } = useAuth();
  const { data: paciente, isLoading: loadingPaciente } = usePaciente(pacienteId);
  const { data: saldo, isLoading: loadingSaldo } = useSaldoPaciente(pacienteId);
  const { data: movimentacoes, isLoading: loadingMovimentacoes } = useMovimentacoesPaciente(pacienteId);
  const { data: debitos, isLoading: loadingDebitos } = useDebitosPaciente(pacienteId);
  const recalcularSaldo = useRecalcularSaldo();
  const registrarPagamentoDebito = useRegistrarPagamento();
  const registrarPagamentoSaldo = useRegistrarPagamentoSaldo();

  const [showPagamentoModal, setShowPagamentoModal] = useState(false);
  const [debitoSelecionado, setDebitoSelecionado] = useState<string | null>(null);
  const [valorPagamento, setValorPagamento] = useState("");
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>(FormaPagamento.PIX);

  const isLoading = loadingPaciente || loadingSaldo || loadingMovimentacoes || loadingDebitos;

  // Calcular débitos vencidos
  const debitosVencidos = debitos?.filter((d) => {
    if (d.status === "pago" || d.status === "cancelado") return false;
    const dataVencimento = d.dataVencimento instanceof Timestamp
      ? d.dataVencimento.toDate()
      : new Date(d.dataVencimento);
    return dataVencimento < new Date();
  }) || [];

  const debitosPendentes = debitos?.filter(
    (d) => d.status === "pendente" || d.status === "vencido" || d.status === "parcial"
  ) || [];

  const handleAbrirPagamento = (debitoId: string) => {
    const debito = debitos?.find((d) => d.id === debitoId);
    if (debito) {
      setDebitoSelecionado(debitoId);
      setValorPagamento(debito.valorPendente.toString());
      setShowPagamentoModal(true);
    }
  };

  const handleRegistrarPagamento = async () => {
    if (!debitoSelecionado || !valorPagamento || !user) return;

    const debito = debitos?.find((d) => d.id === debitoSelecionado);
    if (!debito) return;

    const valor = parseFloat(valorPagamento);

    try {
      // Registrar pagamento no débito
      await registrarPagamentoDebito.mutateAsync({
        id: debitoSelecionado,
        valorPago: valor,
        dataPagamento: new Date(),
        formaPagamento: formaPagamento,
      });

      // Registrar no saldo do paciente
      await registrarPagamentoSaldo.mutateAsync({
        pacienteId,
        debitoId: debitoSelecionado,
        valor,
        formaPagamento,
        descricao: `Pagamento - ${debito.descricao}`,
        createdBy: user.id,
      });

      setShowPagamentoModal(false);
      setDebitoSelecionado(null);
      setValorPagamento("");
    } catch (error) {
      console.error("Erro ao registrar pagamento:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
          <p className="mt-4 text-gray-600">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!paciente) {
    return (
      <div className="text-center py-12">
        <DollarSign className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-4 text-lg font-medium">Paciente não encontrado</h3>
        <Link href="/pacientes">
          <Button className="mt-4">Voltar para Pacientes</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href={`/pacientes/${pacienteId}`}>
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Financeiro - {paciente.nome} {paciente.sobrenome}
            </h1>
            <p className="text-gray-600">Controle completo de orçamentos, débitos e pagamentos</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => recalcularSaldo.mutate(pacienteId)}
            disabled={recalcularSaldo.isPending}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${recalcularSaldo.isPending ? "animate-spin" : ""}`} />
            Recalcular
          </Button>
          <Button asChild>
            <Link href={`/pacientes/${pacienteId}/debitos`}>
              <Plus className="mr-2 h-4 w-4" />
              Novo Débito
            </Link>
          </Button>
        </div>
      </div>

      {/* Cards de Resumo */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-blue-700">Orçamentos</CardTitle>
            <FileText className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700">
              {formatCurrency(saldo?.totalOrcamentos || 0)}
            </div>
            <p className="text-xs text-blue-600 mt-1">
              {saldo?.quantidadeOrcamentos || 0} orçamento(s)
            </p>
          </CardContent>
        </Card>

        <Card className="bg-yellow-50 border-yellow-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-yellow-700">Pendente</CardTitle>
            <Clock className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-700">
              {formatCurrency(saldo?.totalPendente || 0)}
            </div>
            <p className="text-xs text-yellow-600 mt-1">
              {saldo?.quantidadePendentes || 0} débito(s)
            </p>
          </CardContent>
        </Card>

        <Card className="bg-green-50 border-green-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-green-700">Recebido</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-700">
              {formatCurrency(saldo?.totalPago || 0)}
            </div>
            <p className="text-xs text-green-600 mt-1">
              {saldo?.quantidadePagos || 0} pagamento(s)
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-700">Cancelado</CardTitle>
            <TrendingDown className="h-4 w-4 text-slate-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-700">
              {formatCurrency(saldo?.totalCancelado || 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerta de Débitos Vencidos */}
      {debitosVencidos.length > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700">
              <AlertCircle className="h-5 w-5" />
              Atenção: {debitosVencidos.length} Débito(s) Vencido(s)
            </CardTitle>
            <CardDescription className="text-red-600">
              Total vencido: {formatCurrency(
                debitosVencidos.reduce((acc, d) => acc + d.valorPendente, 0)
              )}
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Tabs de Conteúdo */}
      <Tabs defaultValue="debitos" className="space-y-4">
        <TabsList>
          <TabsTrigger value="debitos">
            Débitos ({debitosPendentes.length})
          </TabsTrigger>
          <TabsTrigger value="movimentacoes">
            Movimentações ({movimentacoes?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="historico">
            Histórico Completo
          </TabsTrigger>
        </TabsList>

        {/* Tab Débitos Pendentes */}
        <TabsContent value="debitos">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-yellow-600" />
                Débitos Pendentes
              </CardTitle>
              <CardDescription>
                Débitos aguardando pagamento
              </CardDescription>
            </CardHeader>
            <CardContent>
              {debitosPendentes.length > 0 ? (
                <div className="space-y-3">
                  {debitosPendentes.map((debito) => {
                    const dataVencimento = debito.dataVencimento instanceof Timestamp
                      ? debito.dataVencimento.toDate()
                      : new Date(debito.dataVencimento);
                    const vencido = dataVencimento < new Date();

                    return (
                      <div
                        key={debito.id}
                        className={`rounded-lg border p-4 ${
                          vencido ? "bg-red-50 border-red-200" : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{debito.descricao}</p>
                              <Badge className={`text-xs ${statusDebitoColors[debito.status]}`}>
                                {statusDebitoLabels[debito.status]}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                              Vencimento: {format(dataVencimento, "dd/MM/yyyy", { locale: ptBR })}
                            </p>
                            {debito.parcelado && (
                              <p className="text-xs text-blue-600 mt-1">
                                Parcelado em {debito.numeroParcelas}x
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-lg">
                              {formatCurrency(debito.valorPendente)}
                            </p>
                            {debito.valorPago > 0 && (
                              <p className="text-xs text-green-600">
                                Pago: {formatCurrency(debito.valorPago)}
                              </p>
                            )}
                            <Button
                              size="sm"
                              className="mt-2"
                              onClick={() => handleAbrirPagamento(debito.id)}
                            >
                              <CreditCard className="mr-2 h-3 w-3" />
                              Pagar
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-4" />
                  <p>Nenhum débito pendente</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab Movimentações */}
        <TabsContent value="movimentacoes">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                Movimentações Financeiras
              </CardTitle>
              <CardDescription>
                Histórico de todas as movimentações do paciente
              </CardDescription>
            </CardHeader>
            <CardContent>
              {movimentacoes && movimentacoes.length > 0 ? (
                <div className="space-y-3">
                  {movimentacoes.map((mov) => (
                    <div
                      key={mov.id}
                      className="flex items-center justify-between rounded-lg border p-4"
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
                        {mov.formaPagamento && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {formaPagamentoLabels[mov.formaPagamento]}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p
                          className={`font-bold text-lg ${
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
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="mx-auto h-12 w-12 mb-4" />
                  <p>Nenhuma movimentação registrada</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab Histórico Completo */}
        <TabsContent value="historico">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Histórico Completo de Débitos
              </CardTitle>
              <CardDescription>
                Todos os débitos incluindo pagos e cancelados
              </CardDescription>
            </CardHeader>
            <CardContent>
              {debitos && debitos.length > 0 ? (
                <div className="space-y-3">
                  {debitos.map((debito) => {
                    const dataVencimento = debito.dataVencimento instanceof Timestamp
                      ? debito.dataVencimento.toDate()
                      : new Date(debito.dataVencimento);

                    return (
                      <div
                        key={debito.id}
                        className="flex items-center justify-between rounded-lg border p-4"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{debito.descricao}</p>
                            <Badge className={`text-xs ${statusDebitoColors[debito.status]}`}>
                              {statusDebitoLabels[debito.status]}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            Vencimento: {format(dataVencimento, "dd/MM/yyyy", { locale: ptBR })}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">
                            {formatCurrency(debito.valorTotal)}
                          </p>
                          {debito.valorPago > 0 && (
                            <p className="text-xs text-green-600">
                              Pago: {formatCurrency(debito.valorPago)}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="mx-auto h-12 w-12 mb-4" />
                  <p>Nenhum débito registrado</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modal de Pagamento */}
      <Dialog open={showPagamentoModal} onOpenChange={setShowPagamentoModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar Pagamento</DialogTitle>
            <DialogDescription>
              Registre o pagamento para este débito
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="valor">Valor do Pagamento</Label>
              <Input
                id="valor"
                type="number"
                step="0.01"
                value={valorPagamento}
                onChange={(e) => setValorPagamento(e.target.value)}
                placeholder="0,00"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="formaPagamento">Forma de Pagamento</Label>
              <Select
                value={formaPagamento}
                onValueChange={(value) => setFormaPagamento(value as FormaPagamento)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a forma" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(formaPagamentoLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPagamentoModal(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleRegistrarPagamento}
              disabled={registrarPagamentoDebito.isPending || registrarPagamentoSaldo.isPending}
            >
              {(registrarPagamentoDebito.isPending || registrarPagamentoSaldo.isPending) && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Confirmar Pagamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
