"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useLotes, useLotesProximosVencimento, useLotesEstoqueBaixo } from "@/hooks/useEstoque";
import { useMedicamentos } from "@/hooks/useMedicamentos";
import { Pill, Package, AlertTriangle, TrendingUp, Plus, ArrowRight } from "lucide-react";
import { formatMg } from "@/lib/utils";

export default function EstoquePage() {
  const { data: medicamentos } = useMedicamentos(true);
  const { data: lotes } = useLotes();
  const { data: lotesVencimento } = useLotesProximosVencimento(30);
  const { data: lotesEstoqueBaixo } = useLotesEstoqueBaixo(5);

  const totalMg = lotes?.reduce((acc, lote) => acc + lote.quantidadeAtual, 0) || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Controle de Estoque</h1>
        <p className="text-gray-600">Gestão completa de medicamentos e lotes</p>
      </div>

      {/* Métricas */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Medicamentos Cadastrados</CardTitle>
            <Pill className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{medicamentos?.length || 0}</div>
            <p className="text-xs text-muted-foreground">No catálogo</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Lotes em Estoque</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {lotes?.filter((l) => l.quantidadeAtual > 0).length || 0}
            </div>
            <p className="text-xs text-muted-foreground">{formatMg(totalMg)} disponíveis</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Próximos ao Vencimento</CardTitle>
            <AlertTriangle className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-warning">
              {lotesVencimento?.length || 0}
            </div>
            <p className="text-xs text-muted-foreground">Nos próximos 30 dias</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Estoque Baixo</CardTitle>
            <TrendingUp className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {lotesEstoqueBaixo?.length || 0}
            </div>
            <p className="text-xs text-muted-foreground">Lotes abaixo de 5 mg</p>
          </CardContent>
        </Card>
      </div>

      {/* Ações Rápidas */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Pill className="h-5 w-5" />
              Medicamentos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">
              Gerencie o catálogo de medicamentos injetáveis disponíveis para uso
            </p>
            <div className="flex gap-2">
              <Link href="/estoque/medicamentos" className="flex-1">
                <Button variant="outline" className="w-full">
                  Ver Medicamentos
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/estoque/medicamentos/novo">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Novo
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Lotes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">
              Controle de lotes com rastreabilidade completa e alertas de validade
            </p>
            <div className="flex gap-2">
              <Link href="/estoque/lotes" className="flex-1">
                <Button variant="outline" className="w-full">
                  Ver Lotes
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/estoque/lotes/novo">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Entrada
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alertas */}
      {(lotesVencimento && lotesVencimento.length > 0) ||
      (lotesEstoqueBaixo && lotesEstoqueBaixo.length > 0) ? (
        <Card className="border-warning">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-warning">
              <AlertTriangle className="h-5 w-5" />
              Alertas de Estoque
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {lotesVencimento && lotesVencimento.length > 0 && (
              <div className="rounded-lg border border-warning/20 bg-warning/10 p-3">
                <p className="font-medium text-warning">
                  {lotesVencimento.length} lote(s) próximo(s) ao vencimento
                </p>
                <p className="text-sm text-gray-700">
                  Verifique os lotes que vencem nos próximos 30 dias
                </p>
                <Link href="/estoque/lotes">
                  <Button variant="link" className="mt-2 p-0 h-auto text-warning">
                    Ver lotes →
                  </Button>
                </Link>
              </div>
            )}

            {lotesEstoqueBaixo && lotesEstoqueBaixo.length > 0 && (
              <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3">
                <p className="font-medium text-destructive">
                  {lotesEstoqueBaixo.length} lote(s) com estoque baixo
                </p>
                <p className="text-sm text-gray-700">Providencie reposição de estoque</p>
                <Link href="/estoque/lotes">
                  <Button variant="link" className="mt-2 p-0 h-auto text-destructive">
                    Ver lotes →
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
