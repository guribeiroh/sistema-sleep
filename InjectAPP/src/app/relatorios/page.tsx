"use client";

import { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { usePacientes } from "@/hooks/usePacientes";
import { useMedicamentos } from "@/hooks/useMedicamentos";
import { useLotesEstoqueBaixo, useLotesProximosVencimento } from "@/hooks/useEstoque";
import { daysUntil, formatDate, formatMg } from "@/lib/utils";
import { Activity, AlertTriangle, BarChart3, Package, ShieldAlert, Syringe, Users } from "lucide-react";

type WithToDate = { toDate: () => Date };

const hasToDate = (value: unknown): value is WithToDate =>
  typeof value === "object" && value !== null && "toDate" in value && typeof (value as WithToDate).toDate === "function";

const resolveDate = (value: unknown): Date | null => {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  if (hasToDate(value)) {
    return value.toDate();
  }
  return null;
};

const LoadingValue = () => <div className="h-8 w-16 animate-pulse rounded bg-muted" />;

export default function RelatoriosPage() {
  const { data: pacientes, isLoading: pacientesLoading } = usePacientes();
  const { data: medicamentos, isLoading: medicamentosLoading } = useMedicamentos();
  const { data: lotesVencimento, isLoading: vencimentoLoading } = useLotesProximosVencimento(45);
  const { data: estoqueBaixo, isLoading: estoqueBaixoLoading } = useLotesEstoqueBaixo(5);

  const {
    totalPacientes,
    pacientesAtivos,
    pacientesComAlergia,
    medicamentosAtivos,
    medicamentosLasa,
    lotesCriticos,
    estoqueCritico,
    pacientesComAlergiaDetalhes,
  } = useMemo(() => {
    const totalPac = pacientes?.length ?? 0;
    const ativos = pacientes?.filter((paciente) => paciente.ativo).length ?? 0;
    const alergicos = pacientes?.filter((paciente) => (paciente.alergias?.length ?? 0) > 0).length ?? 0;

    const medsAtivos = medicamentos?.filter((med) => med.ativo).length ?? 0;
    const medsLasa = medicamentos?.filter((med) => med.medicamentoLASA).length ?? 0;

    const lotesComCriticidade =
      lotesVencimento
        ?.map((lote) => {
          const validade = resolveDate((lote as Record<string, unknown>).dataValidade);
          return {
            ...lote,
            validade,
            diasRestantes: validade ? daysUntil(validade) : null,
          };
        })
        .sort((a, b) => (a.diasRestantes ?? Infinity) - (b.diasRestantes ?? Infinity)) ?? [];

    const estoqueCriticoList =
      estoqueBaixo
        ?.map((lote) => ({
          ...lote,
          validade: resolveDate((lote as Record<string, unknown>).dataValidade),
        }))
        .sort((a, b) => (a.quantidadeAtual ?? 0) - (b.quantidadeAtual ?? 0)) ?? [];

    const pacientesAlergiaDetalhes =
      pacientes
        ?.filter((paciente) => (paciente.alergias?.length ?? 0) > 0)
        .sort((a, b) => (b.alergias?.length ?? 0) - (a.alergias?.length ?? 0)) ?? [];

    return {
      totalPacientes: totalPac,
      pacientesAtivos: ativos,
      pacientesComAlergia: alergicos,
      medicamentosAtivos: medsAtivos,
      medicamentosLasa: medsLasa,
      lotesCriticos: lotesComCriticidade.slice(0, 5),
      estoqueCritico: estoqueCriticoList.slice(0, 5),
      pacientesComAlergiaDetalhes: pacientesAlergiaDetalhes.slice(0, 5),
    };
  }, [pacientes, medicamentos, lotesVencimento, estoqueBaixo]);

  const getMedicamentoNome = (medicamentoId: string | undefined) =>
    medicamentos?.find((med) => med.id === medicamentoId)?.nome || "Medicamento sem nome";

  const isGlobalLoading = pacientesLoading || medicamentosLoading || vencimentoLoading || estoqueBaixoLoading;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-primary">
          <BarChart3 className="h-4 w-4" />
          Inteligência Operacional
        </div>
        <h1 className="text-3xl font-bold text-gray-900">Relatórios e Insights</h1>
        <p className="text-gray-600">
          Monitoramento em tempo real de pacientes, estoque e segurança assistencial.
        </p>
      </div>

      {/* Métricas principais */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pacientes Ativos</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {pacientesLoading ? (
              <LoadingValue />
            ) : (
              <div className="text-3xl font-bold">{pacientesAtivos}</div>
            )}
            <p className="text-xs text-muted-foreground">{totalPacientes} cadastrados</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alergias Vigilância</CardTitle>
            <ShieldAlert className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            {pacientesLoading ? (
              <LoadingValue />
            ) : (
              <div className="text-3xl font-bold text-warning">{pacientesComAlergia}</div>
            )}
            <p className="text-xs text-muted-foreground">Pacientes com alergias registradas</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Medicamentos Ativos</CardTitle>
            <Syringe className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {medicamentosLoading ? (
              <LoadingValue />
            ) : (
              <div className="text-3xl font-bold">{medicamentosAtivos}</div>
            )}
            <p className="text-xs text-muted-foreground">{medicamentosLasa} sinalizados como LASA</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alertas de Estoque</CardTitle>
            <Activity className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            {vencimentoLoading || estoqueBaixoLoading ? (
              <LoadingValue />
            ) : (
              <div className="text-3xl font-bold text-destructive">
                {(lotesCriticos?.length ?? 0) + (estoqueCritico?.length ?? 0)}
              </div>
            )}
            <p className="text-xs text-muted-foreground">Itens com criticidade imediata</p>
          </CardContent>
        </Card>
      </div>

      {/* Seções detalhadas */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-warning/40">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-warning" />
                  Lotes próximos ao vencimento
                </CardTitle>
                <CardDescription>Monitoramento dos próximos 45 dias</CardDescription>
              </div>
              <Badge variant="warning">{lotesCriticos.length} lotes</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {vencimentoLoading && !lotesCriticos.length ? (
              <p className="text-sm text-muted-foreground">Carregando dados...</p>
            ) : lotesCriticos.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum lote crítico encontrado.</p>
            ) : (
              lotesCriticos.map((lote) => {
                const diasRestantes = lote.diasRestantes ?? 0;
                return (
                  <div key={lote.id} className="rounded-lg border border-warning/30 p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold">{getMedicamentoNome(lote.medicamentoId)}</p>
                        <p className="text-xs text-muted-foreground">
                          Lote {lote.numeroLote} • Vence em {diasRestantes} {diasRestantes === 1 ? "dia" : "dias"}
                        </p>
                      </div>
                      <Badge variant={diasRestantes <= 7 ? "destructive" : "warning"}>
                        {formatDate(lote.validade ?? new Date())}
                      </Badge>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                      <span>Quantidade atual: {formatMg(lote.quantidadeAtual)}</span>
                      <span>Inicial: {formatMg(lote.quantidadeInicial)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-destructive" />
                  Estoque abaixo do mínimo
                </CardTitle>
                <CardDescription>Sinaliza lotes com ≤ 5 mg</CardDescription>
              </div>
              <Badge variant="destructive">{estoqueCritico.length} monitorados</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {estoqueBaixoLoading && !estoqueCritico.length ? (
              <p className="text-sm text-muted-foreground">Carregando dados...</p>
            ) : estoqueCritico.length === 0 ? (
              <p className="text-sm text-muted-foreground">Estoque saudável no momento.</p>
            ) : (
              estoqueCritico.map((lote) => (
                <div key={lote.id} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">{getMedicamentoNome(lote.medicamentoId)}</p>
                      <p className="text-xs text-muted-foreground">Lote {lote.numeroLote}</p>
                    </div>
                      <Badge variant="outline">{formatMg(lote.quantidadeAtual)}</Badge>
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground">
                    Validade: {lote.validade ? formatDate(lote.validade) : "—"}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Pacientes com alergias críticas</CardTitle>
                <CardDescription>Priorize conferências para estes pacientes</CardDescription>
              </div>
              <Badge variant="info">{pacientesComAlergia} registrado(s)</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {pacientesLoading && !pacientesComAlergiaDetalhes.length ? (
              <p className="text-sm text-muted-foreground">Carregando pacientes...</p>
            ) : pacientesComAlergiaDetalhes.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma alergia registrada.</p>
            ) : (
              pacientesComAlergiaDetalhes.map((paciente) => (
                <div key={paciente.id} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">
                        {paciente.nome} {paciente.sobrenome}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {(paciente.alergias?.length ?? 0)} alergia(s) • Última atualização{" "}
                        {paciente.updatedAt ? formatDate(resolveDate(paciente.updatedAt) ?? new Date()) : "—"}
                      </p>
                    </div>
                    <Badge variant="warning">Monitorar</Badge>
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground break-words">
                    {(paciente.alergias ?? []).map((alergia) => alergia.substancia).join(", ")}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Medicamentos LASA</CardTitle>
                <CardDescription>Itens com maior risco de confusão</CardDescription>
              </div>
              <Badge variant="secondary">{medicamentosLasa} sinalizado(s)</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {medicamentosLoading && medicamentosLasa === 0 ? (
              <p className="text-sm text-muted-foreground">Carregando medicamentos...</p>
            ) : medicamentosLasa === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum medicamento marcado como LASA até o momento.
              </p>
            ) : (
              medicamentos
                ?.filter((med) => med.medicamentoLASA)
                .slice(0, 6)
                .map((med) => (
                  <div key={med.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <p className="text-sm font-semibold">{med.nome}</p>
                      <p className="text-xs text-muted-foreground">{med.laboratorio}</p>
                    </div>
                    <Badge variant="destructive">LASA</Badge>
                  </div>
                ))
            )}
          </CardContent>
        </Card>
      </div>

      {isGlobalLoading && (
        <div className="text-center text-xs text-muted-foreground">
          Atualizando indicadores em tempo real…
        </div>
      )}
    </div>
  );
}

