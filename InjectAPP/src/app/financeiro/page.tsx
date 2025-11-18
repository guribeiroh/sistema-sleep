"use client";

import { useState, useMemo, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  Plus,
  ArrowUpCircle,
  ArrowDownCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  AlertCircle,
  Settings,
  Receipt,
  CreditCard,
  Trash2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { useTransacoesMes, useDashboardFinanceiro, useDeleteTransacao } from "@/hooks/useFinanceiro";
import { useTodosDebitos, useDebitosVencidos } from "@/hooks/useDebitos";
import { useSincronizarAgendamentos } from "@/hooks/useSaldoPaciente";
import { useGerarDespesasFixasMes } from "@/hooks/useConfiguracaoFinanceira";
import { useAuth } from "@/hooks/useAuth";
import { format, addMonths, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { TipoTransacao, StatusPagamento } from "@/types";
import Link from "next/link";

const statusLabels: Record<StatusPagamento, string> = {
  [StatusPagamento.PAGO]: "Pago",
  [StatusPagamento.PENDENTE]: "Pendente",
  [StatusPagamento.ATRASADO]: "Atrasado",
  [StatusPagamento.CANCELADO]: "Cancelado",
};

const statusColors: Record<StatusPagamento, string> = {
  [StatusPagamento.PAGO]: "bg-green-100 text-green-700",
  [StatusPagamento.PENDENTE]: "bg-yellow-100 text-yellow-700",
  [StatusPagamento.ATRASADO]: "bg-red-100 text-red-700",
  [StatusPagamento.CANCELADO]: "bg-slate-100 text-slate-600",
};

export default function FinanceiroPage() {
  const [mesAtual, setMesAtual] = useState(new Date());
  const [transacaoParaExcluir, setTransacaoParaExcluir] = useState<{ id: string; descricao: string } | null>(null);
  const { user } = useAuth();
  const { data: transacoes, isLoading } = useTransacoesMes(mesAtual);
  const { data: dashboard } = useDashboardFinanceiro(mesAtual);
  const { data: debitosVencidos = [] } = useDebitosVencidos();
  const { data: todosDebitos = [] } = useTodosDebitos({ status: ["pendente", "parcial", "vencido"] });
  const sincronizarAgendamentos = useSincronizarAgendamentos();
  const gerarDespesasFixas = useGerarDespesasFixasMes();
  const deleteTransacao = useDeleteTransacao();

  const handleDeleteTransacao = (id: string, descricao: string) => {
    setTransacaoParaExcluir({ id, descricao });
  };

  const confirmarExclusao = () => {
    if (transacaoParaExcluir) {
      deleteTransacao.mutate(transacaoParaExcluir.id);
      setTransacaoParaExcluir(null);
    }
  };

  const mesAnterior = () => setMesAtual(subMonths(mesAtual, 1));
  const proximoMes = () => setMesAtual(addMonths(mesAtual, 1));

  const handleSincronizar = () => {
    if (user?.id) {
      sincronizarAgendamentos.mutate(user.id);
    }
  };

  // Gerar despesas fixas automaticamente quando o mês mudar
  useEffect(() => {
    if (user?.id && !gerarDespesasFixas.isPending && !gerarDespesasFixas.isSuccess) {
      gerarDespesasFixas.mutate({ mes: mesAtual, createdBy: user.id });
    }
  }, [mesAtual.getMonth(), mesAtual.getFullYear(), user?.id]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  // Calcular totais de débitos
  const totalDebitosPendentes = todosDebitos.reduce((acc, d) => acc + d.valorPendente, 0);
  const totalDebitosVencidos = debitosVencidos.reduce((acc, d) => acc + d.valorPendente, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-3 text-2xl">
              <span className="rounded-2xl bg-green-100 p-3 text-green-600">
                <DollarSign className="h-5 w-5" />
              </span>
              Controle Financeiro
            </CardTitle>
            <CardDescription>Gestão completa de receitas e despesas</CardDescription>
          </div>
          <div className="flex gap-2 sm:flex-shrink-0">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="rounded-full">
                  <Settings className="mr-2 h-4 w-4" />
                  Configurações
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild className="cursor-pointer">
                  <Link href="/financeiro/configuracoes/despesas-fixas">
                    <Receipt className="mr-2 h-4 w-4" />
                    Despesas Fixas
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="cursor-pointer">
                  <Link href="/financeiro/configuracoes/meios-pagamento">
                    <CreditCard className="mr-2 h-4 w-4" />
                    Meios de Pagamento
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="outline"
              className="rounded-full"
              onClick={handleSincronizar}
              disabled={sincronizarAgendamentos.isPending}
            >
              {sincronizarAgendamentos.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="mr-2 h-4 w-4" />
              )}
              Sincronizar
            </Button>
            <Button className="rounded-full" asChild>
              <Link href="/financeiro/receita/nova">
                <ArrowUpCircle className="mr-2 h-4 w-4" />
                Nova Receita
              </Link>
            </Button>
            <Button variant="outline" className="rounded-full" asChild>
              <Link href="/financeiro/despesa/nova">
                <ArrowDownCircle className="mr-2 h-4 w-4" />
                Nova Despesa
              </Link>
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Seletor de Mês */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={mesAnterior} className="h-9 w-9">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-2 min-w-[200px] justify-center">
            <Calendar className="h-4 w-4 text-slate-500" />
            <span className="font-semibold capitalize">
              {format(mesAtual, "MMMM 'de' yyyy", { locale: ptBR })}
            </span>
          </div>
          <Button variant="outline" size="icon" onClick={proximoMes} className="h-9 w-9">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Cards de Resumo */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receitas Recebidas</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(dashboard?.totalReceitasPagas || 0)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {dashboard?.quantidadeReceitas || 0} transações
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receitas Pendentes</CardTitle>
            <ArrowUpCircle className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {formatCurrency(dashboard?.totalReceitasPendentes || 0)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">A receber</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Despesas Pagas</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatCurrency(dashboard?.totalDespesasPagas || 0)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {dashboard?.quantidadeDespesas || 0} transações
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saldo do Mês</CardTitle>
            <DollarSign className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${(dashboard?.saldoRealizado || 0) >= 0 ? "text-green-600" : "text-red-600"}`}>
              {formatCurrency(dashboard?.saldoRealizado || 0)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Previsto: {formatCurrency(dashboard?.saldoPrevisto || 0)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-orange-200 bg-orange-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Débitos Pacientes</CardTitle>
            <ArrowUpCircle className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {formatCurrency(totalDebitosPendentes)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {debitosVencidos.length > 0 && (
                <span className="text-red-600 font-medium">
                  {debitosVencidos.length} vencido(s)
                </span>
              )}
              {debitosVencidos.length === 0 && `${todosDebitos.length} débito(s)`}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Débitos Vencidos - Alerta */}
      {debitosVencidos.length > 0 && (
        <Card className="border-red-200 bg-red-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700">
              <AlertCircle className="h-5 w-5" />
              Atenção: {debitosVencidos.length} Débito(s) Vencido(s)
            </CardTitle>
            <CardDescription className="text-red-600">
              Total vencido: {formatCurrency(totalDebitosVencidos)}
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Lista de Transações e Débitos */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Receitas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ArrowUpCircle className="h-5 w-5 text-green-600" />
              Receitas do Mês
            </CardTitle>
            <CardDescription>
              {transacoes?.filter((t) => t.tipo === TipoTransacao.RECEITA).length || 0} transações
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : transacoes && transacoes.filter((t) => t.tipo === TipoTransacao.RECEITA).length > 0 ? (
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {transacoes
                  .filter((t) => t.tipo === TipoTransacao.RECEITA)
                  .map((transacao) => (
                    <div
                      key={transacao.id}
                      className="rounded-lg border p-3 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="font-medium text-sm">{transacao.descricao}</p>
                          <p className="text-xs text-slate-500 mt-1">
                            Vencimento: {format(transacao.dataVencimento, "dd/MM/yyyy")}
                          </p>
                        </div>
                        <div className="text-right flex items-start gap-2">
                          <div>
                            <p className="font-bold text-green-600">
                              {formatCurrency(transacao.valor)}
                            </p>
                            <Badge className={`mt-1 text-xs ${statusColors[transacao.status]}`}>
                              {statusLabels[transacao.status]}
                            </Badge>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => handleDeleteTransacao(transacao.id, transacao.descricao)}
                          >
                            <Trash2 className="h-3 w-3 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500">
                <p>Nenhuma receita registrada neste mês</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Despesas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ArrowDownCircle className="h-5 w-5 text-red-600" />
              Despesas do Mês
            </CardTitle>
            <CardDescription>
              {transacoes?.filter((t) => t.tipo === TipoTransacao.DESPESA).length || 0} transações
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : transacoes && transacoes.filter((t) => t.tipo === TipoTransacao.DESPESA).length > 0 ? (
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {transacoes
                  .filter((t) => t.tipo === TipoTransacao.DESPESA)
                  .map((transacao) => (
                    <div
                      key={transacao.id}
                      className="rounded-lg border p-3 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="font-medium text-sm">{transacao.descricao}</p>
                          <p className="text-xs text-slate-500 mt-1">
                            Vencimento: {format(transacao.dataVencimento, "dd/MM/yyyy")}
                          </p>
                        </div>
                        <div className="text-right flex items-start gap-2">
                          <div>
                            <p className="font-bold text-red-600">
                              {formatCurrency(transacao.valor)}
                            </p>
                            <Badge className={`mt-1 text-xs ${statusColors[transacao.status]}`}>
                              {statusLabels[transacao.status]}
                            </Badge>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => handleDeleteTransacao(transacao.id, transacao.descricao)}
                          >
                            <Trash2 className="h-3 w-3 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500">
                <p>Nenhuma despesa registrada neste mês</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Débitos de Pacientes */}
        <Card className="border-orange-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-orange-600" />
              Débitos de Pacientes
            </CardTitle>
            <CardDescription>
              {todosDebitos.length} débito(s) pendente(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : todosDebitos.length > 0 ? (
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {todosDebitos.slice(0, 10).map((debito) => (
                  <div
                    key={debito.id}
                    className={`rounded-lg border p-3 transition-colors ${
                      debito.status === "vencido"
                        ? "bg-red-50 border-red-200"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="font-medium text-sm">{debito.descricao}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          Vencimento: {format(
                            debito.dataVencimento instanceof Date
                              ? debito.dataVencimento
                              : new Date(debito.dataVencimento),
                            "dd/MM/yyyy"
                          )}
                        </p>
                        {debito.parcelado && (
                          <p className="text-xs text-blue-600 mt-1">
                            Parcelado em {debito.numeroParcelas}x
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-orange-600">
                          {formatCurrency(debito.valorPendente)}
                        </p>
                        <Badge
                          className={`mt-1 text-xs ${
                            debito.status === "vencido"
                              ? "bg-red-100 text-red-700"
                              : debito.status === "parcial"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {debito.status === "vencido"
                            ? "Vencido"
                            : debito.status === "parcial"
                            ? "Parcial"
                            : "Pendente"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
                {todosDebitos.length > 10 && (
                  <p className="text-xs text-center text-muted-foreground py-2">
                    + {todosDebitos.length - 10} débitos não exibidos
                  </p>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500">
                <p>Nenhum débito pendente</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modal de Confirmação de Exclusão */}
      <AlertDialog open={!!transacaoParaExcluir} onOpenChange={() => setTransacaoParaExcluir(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Transação</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir a transação "{transacaoParaExcluir?.descricao}"?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmarExclusao}
              className="bg-red-600 hover:bg-red-700"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
