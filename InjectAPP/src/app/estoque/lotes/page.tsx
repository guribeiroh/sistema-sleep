"use client";

import { useState } from "react";
import Link from "next/link";
import { useLotes, useLotesProximosVencimento } from "@/hooks/useEstoque";
import { useMedicamentos } from "@/hooks/useMedicamentos";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Package, AlertTriangle, Calendar, Eye } from "lucide-react";
import { formatDate, daysUntil, formatMg } from "@/lib/utils";

export default function LotesPage() {
  const { data: lotes, isLoading } = useLotes();
  const { data: lotesVencimento } = useLotesProximosVencimento(30);
  const { data: medicamentos } = useMedicamentos(true);

  const getMedicamentoNome = (medicamentoId: string) => {
    const med = medicamentos?.find((m) => m.id === medicamentoId);
    return med ? `${med.nome} - ${med.apresentacao}` : "Medicamento";
  };

  const getStatusValidade = (dataValidade: Date) => {
    const dias = daysUntil(dataValidade);
    if (dias < 0) return { label: "Vencido", variant: "destructive" as const };
    if (dias <= 7) return { label: `${dias} dias`, variant: "destructive" as const };
    if (dias <= 30) return { label: `${dias} dias`, variant: "warning" as const };
    return { label: `${dias} dias`, variant: "secondary" as const };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Controle de Lotes</h1>
          <p className="text-gray-600">Rastreabilidade e validade de medicamentos</p>
        </div>
        <Link href="/estoque/lotes/novo">
          <Button size="lg">
            <Plus className="mr-2 h-5 w-5" />
            Entrada de Lote
          </Button>
        </Link>
      </div>

      {/* Alertas de Vencimento */}
      {lotesVencimento && lotesVencimento.length > 0 && (
        <Card className="border-warning">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-warning">
              <AlertTriangle className="h-5 w-5" />
              Lotes Próximos ao Vencimento ({lotesVencimento.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {lotesVencimento.slice(0, 5).map((lote) => (
                <div
                  key={lote.id}
                  className="flex items-center justify-between rounded-lg border border-warning/20 bg-warning/10 p-3"
                >
                  <div>
                    <p className="font-medium">{getMedicamentoNome(lote.medicamentoId)}</p>
                      <p className="text-sm text-gray-600">
                        Lote: {lote.numeroLote} • {formatMg(lote.quantidadeAtual)}
                      </p>
                  </div>
                  <Badge variant="warning">
                    Vence em {daysUntil(new Date(lote.dataValidade.toDate()))} dias
                  </Badge>
                </div>
              ))}
              {lotesVencimento.length > 5 && (
                <p className="text-sm text-center text-gray-500 pt-2">
                  + {lotesVencimento.length - 5} lotes próximos ao vencimento
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Lista de Lotes */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="mt-4 text-gray-600">Carregando lotes...</p>
        </div>
      ) : lotes && lotes.length > 0 ? (
        <div className="grid gap-4">
          {lotes.map((lote) => {
            const statusValidade = getStatusValidade(new Date(lote.dataValidade.toDate()));
            return (
              <Card key={lote.id} className={lote.quantidadeAtual === 0 ? "opacity-60" : ""}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-start gap-3">
                        <Package className="h-5 w-5 text-primary mt-1" />
                        <div>
                          <h3 className="font-semibold text-lg">
                            {getMedicamentoNome(lote.medicamentoId)}
                          </h3>
                          <p className="text-sm text-gray-600">Lote: {lote.numeroLote}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 text-sm">
                        <div>
                          <p className="text-gray-500">Estoque Atual</p>
                          <p className="font-medium">
                            {formatMg(lote.quantidadeAtual)} / {formatMg(lote.quantidadeInicial)}
                          </p>
                          {lote.quantidadeReservada > 0 && (
                            <p className="text-xs text-warning">
                              Reservado: {formatMg(lote.quantidadeReservada)}
                            </p>
                          )}
                          {lote.quantidadeReservada > 0 && (
                            <p className="text-xs text-success font-medium">
                              Disponível: {formatMg(lote.quantidadeAtual - (lote.quantidadeReservada || 0))}
                            </p>
                          )}
                        </div>
                        <div>
                          <p className="text-gray-500">Fornecedor</p>
                          <p className="font-medium">{lote.fornecedor}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Fabricação</p>
                          <p className="font-medium">
                            {formatDate(new Date(lote.dataFabricacao.toDate()))}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500">Validade</p>
                          <p className="font-medium">
                            {formatDate(new Date(lote.dataValidade.toDate()))}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <Badge variant={statusValidade.variant}>{statusValidade.label}</Badge>
                      {lote.quantidadeAtual === 0 && <Badge variant="secondary">Esgotado</Badge>}
                      <Link href={`/estoque/lotes/${lote.id}`}>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <Package className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">Nenhum lote cadastrado</h3>
            <p className="mt-2 text-sm text-gray-500">
              Comece registrando a entrada de um novo lote
            </p>
            <Link href="/estoque/lotes/novo">
              <Button className="mt-4">
                <Plus className="mr-2 h-4 w-4" />
                Entrada de Lote
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Estatísticas */}
      {lotes && lotes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Estatísticas de Estoque</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div>
                <p className="text-sm text-gray-600">Total de Lotes</p>
                <p className="text-2xl font-bold">{lotes.length}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Em Estoque</p>
                <p className="text-2xl font-bold text-success">
                  {lotes.filter((l) => l.quantidadeAtual > 0).length}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Próx. Vencimento</p>
                <p className="text-2xl font-bold text-warning">
                  {lotesVencimento?.length || 0}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Esgotados</p>
                <p className="text-2xl font-bold text-gray-400">
                  {lotes.filter((l) => l.quantidadeAtual === 0).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
