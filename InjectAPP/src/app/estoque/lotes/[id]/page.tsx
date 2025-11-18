"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Package,
  Calendar,
  TrendingDown,
  AlertTriangle,
  Factory,
  ClipboardList,
  Activity,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLote, useMovimentacoesEstoque } from "@/hooks/useEstoque";
import { useMedicamento } from "@/hooks/useMedicamentos";
import { formatDate, daysUntil, formatMg } from "@/lib/utils";

const tipoLabels = {
  entrada: "Entrada",
  saida: "Saída",
  ajuste: "Ajuste",
  descarte: "Descarte",
};

const tipoVariants = {
  entrada: "success" as const,
  saida: "destructive" as const,
  ajuste: "secondary" as const,
  descarte: "warning" as const,
};

function LoadingState() {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="text-center">
        <div className="mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
        <p className="text-gray-600">Carregando lote...</p>
      </div>
    </div>
  );
}

function NotFoundState() {
  return (
    <div className="text-center py-12">
      <Package className="mx-auto h-12 w-12 text-gray-400" />
      <h3 className="mt-4 text-lg font-medium text-gray-900">Lote não encontrado</h3>
      <p className="mt-2 text-sm text-gray-500">
        O lote solicitado não existe ou foi removido.
      </p>
      <Link href="/estoque/lotes">
        <Button className="mt-4">Voltar para lotes</Button>
      </Link>
    </div>
  );
}

export default function LoteDetalhesPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const { data: lote, isLoading: isLoadingLote } = useLote(id);
  const { data: medicamento, isLoading: isLoadingMed } = useMedicamento(
    lote?.medicamentoId
  );
  const { data: movimentacoes, isLoading: isLoadingMov } = useMovimentacoesEstoque(id);

  if (isLoadingLote || isLoadingMed) {
    return <LoadingState />;
  }

  if (!lote) {
    return <NotFoundState />;
  }

  const dataValidade = new Date(lote.dataValidade.toDate());
  const dataFabricacao = new Date(lote.dataFabricacao.toDate());
  const diasRestantes = daysUntil(dataValidade);

  const getStatusValidade = () => {
    if (diasRestantes < 0) return { label: "Vencido", variant: "destructive" as const };
    if (diasRestantes <= 7) return { label: `${diasRestantes} dias`, variant: "destructive" as const };
    if (diasRestantes <= 30) return { label: `${diasRestantes} dias`, variant: "warning" as const };
    return { label: `${diasRestantes} dias`, variant: "secondary" as const };
  };

  const statusValidade = getStatusValidade();
  const percentualUsado = ((lote.quantidadeInicial - lote.quantidadeAtual) / lote.quantidadeInicial) * 100;
  const quantidadeDisponivel = lote.quantidadeAtual - (lote.quantidadeReservada || 0);
  const percentualReservado = (lote.quantidadeReservada || 0) / lote.quantidadeAtual * 100;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <Link href="/estoque/lotes">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Lote {lote.numeroLote}</h1>
            {medicamento && (
              <p className="text-lg text-gray-600">
                {medicamento.nome} - {medicamento.apresentacao}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={statusValidade.variant}>{statusValidade.label}</Badge>
          {lote.quantidadeAtual === 0 && <Badge variant="secondary">Esgotado</Badge>}
          {lote.alertaValidade && diasRestantes > 0 && (
            <Badge variant="warning">
              <AlertTriangle className="h-3 w-3 mr-1" />
              Próximo ao vencimento
            </Badge>
          )}
        </div>
      </div>

      {/* Cards de Informação Principal */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Package className="h-5 w-5 text-primary" />
              Quantidade em Estoque
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-primary">
                  {formatMg(lote.quantidadeAtual)}
                </span>
                <span className="text-sm text-gray-500">
                  de {formatMg(lote.quantidadeInicial)}
                </span>
              </div>

              {/* Barra de progresso com reserva */}
              <div className="space-y-1">
                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden flex">
                  <div
                    className="bg-success h-3 transition-all"
                    style={{ width: `${((lote.quantidadeAtual - (lote.quantidadeReservada || 0)) / lote.quantidadeInicial) * 100}%` }}
                    title="Disponível"
                  />
                  <div
                    className="bg-warning h-3 transition-all"
                    style={{ width: `${((lote.quantidadeReservada || 0) / lote.quantidadeInicial) * 100}%` }}
                    title="Reservado"
                  />
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">{percentualUsado.toFixed(1)}% utilizado</span>
                  {lote.quantidadeReservada > 0 && (
                    <span className="text-warning">{percentualReservado.toFixed(1)}% reservado</span>
                  )}
                </div>
              </div>

              {/* Detalhamento */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                <div className="space-y-1">
                  <p className="text-xs text-gray-500">Disponível</p>
                  <p className="text-lg font-semibold text-success">
                    {formatMg(quantidadeDisponivel)}
                  </p>
                </div>
                {lote.quantidadeReservada > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs text-gray-500">Reservado</p>
                    <p className="text-lg font-semibold text-warning">
                      {formatMg(lote.quantidadeReservada)}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Calendar className="h-5 w-5 text-primary" />
              Validade
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-2xl font-bold">
                {formatDate(dataValidade)}
              </p>
              <p className="text-sm text-gray-600">
                Fabricação: {formatDate(dataFabricacao)}
              </p>
              {diasRestantes >= 0 ? (
                <p className="text-sm font-medium text-gray-900">
                  {diasRestantes} dias restantes
                </p>
              ) : (
                <p className="text-sm font-medium text-destructive">
                  Vencido há {Math.abs(diasRestantes)} dias
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Factory className="h-5 w-5 text-primary" />
              Fornecedor
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-xl font-semibold">{lote.fornecedor}</p>
              {lote.notaFiscal && (
                <p className="text-sm text-gray-600">
                  NF: {lote.notaFiscal}
                </p>
              )}
              {lote.valorUnitario && (
                <p className="text-sm text-gray-600">
                  Valor unitário: R$ {lote.valorUnitario.toFixed(2)}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Informações Adicionais */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Detalhes do Lote</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-gray-500">Número do Lote</p>
              <p className="font-medium text-lg">{lote.numeroLote}</p>
            </div>
            {medicamento && (
              <div>
                <p className="text-gray-500">Medicamento</p>
                <p className="font-medium">
                  {medicamento.nome}
                  {medicamento.nomeGenerico && (
                    <span className="text-gray-600"> ({medicamento.nomeGenerico})</span>
                  )}
                </p>
                <p className="text-sm text-gray-600">{medicamento.apresentacao}</p>
                <p className="text-sm text-gray-600">
                  Laboratório: {medicamento.laboratorio}
                </p>
              </div>
            )}
            <div>
              <p className="text-gray-500">Quantidade Inicial</p>
              <p className="font-medium">{formatMg(lote.quantidadeInicial)}</p>
            </div>
            <div>
              <p className="text-gray-500">Quantidade Atual</p>
              <p className="font-medium">{formatMg(lote.quantidadeAtual)}</p>
            </div>
            {lote.localizacao && (
              <div>
                <p className="text-gray-500">Localização</p>
                <p className="font-medium">{lote.localizacao}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Informações Complementares</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {lote.observacoes && (
              <div>
                <p className="text-gray-500">Observações</p>
                <p className="font-medium">{lote.observacoes}</p>
              </div>
            )}
            <div>
              <p className="text-gray-500">Cadastrado em</p>
              <p className="font-medium">{formatDate(lote.createdAt)}</p>
            </div>
            <div>
              <p className="text-gray-500">Última atualização</p>
              <p className="font-medium">{formatDate(lote.updatedAt)}</p>
            </div>
            {lote.valorUnitario && (
              <div>
                <p className="text-gray-500">Valor Total Inicial</p>
                <p className="font-medium text-lg">
                  R$ {(lote.valorUnitario * lote.quantidadeInicial).toFixed(2)}
                </p>
              </div>
            )}
            {lote.valorUnitario && lote.quantidadeAtual > 0 && (
              <div>
                <p className="text-gray-500">Valor em Estoque</p>
                <p className="font-medium text-lg">
                  R$ {(lote.valorUnitario * lote.quantidadeAtual).toFixed(2)}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Histórico de Movimentações */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Histórico de Movimentações
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoadingMov ? (
            <div className="text-center py-8">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-primary border-r-transparent"></div>
              <p className="mt-2 text-sm text-gray-600">Carregando movimentações...</p>
            </div>
          ) : movimentacoes && movimentacoes.length > 0 ? (
            <div className="space-y-3">
              {movimentacoes.map((mov) => (
                <div
                  key={mov.id}
                  className="flex items-start justify-between border-l-4 border-primary/20 bg-gray-50 p-4 rounded-r-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant={tipoVariants[mov.tipo]}>
                        {tipoLabels[mov.tipo]}
                      </Badge>
                      <span className="text-sm font-medium">
                        {mov.tipo === "entrada" ? "+" : "-"}{formatMg(mov.quantidade)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700">{mov.motivo}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {formatMg(mov.quantidadeAnterior)} → {formatMg(mov.quantidadeNova)}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="text-gray-600">
                      {formatDate(mov.createdAt.toDate())}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <ClipboardList className="mx-auto h-12 w-12 text-gray-300 mb-2" />
              <p>Nenhuma movimentação registrada</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
