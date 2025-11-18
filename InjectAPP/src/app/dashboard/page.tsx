"use client";

import { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useAplicacoes, useAplicacoesDodia } from "@/hooks/useAplicacoes";
import { useAgendamentos } from "@/hooks/useAgendamentos";
import { usePacientes } from "@/hooks/usePacientes";
import { useLotesProximosVencimento, useLotesEstoqueBaixo } from "@/hooks/useEstoque";
import { Users, Syringe, AlertTriangle, Calendar, Package, Plus, Sparkles, ShieldCheck, Loader2 } from "lucide-react";
import Link from "next/link";
import { StatusAplicacao } from "@/types";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function DashboardPage() {
  const { user } = useAuth();

  // Buscar dados reais
  const { data: aplicacoesHoje, isLoading: loadingAplicacoesHoje } = useAplicacoesDodia();
  const { data: todasAplicacoes } = useAplicacoes();
  const { data: agendamentos, isLoading: loadingAgendamentos } = useAgendamentos("agendado");
  const { data: pacientes, isLoading: loadingPacientes } = usePacientes(true); // Apenas pacientes ativos
  const { data: lotesVencendo, isLoading: loadingLotesVencendo } = useLotesProximosVencimento(30);
  const { data: lotesEstoqueBaixo, isLoading: loadingEstoqueBaixo } = useLotesEstoqueBaixo(50);

  // Calcular métricas
  const metrics = useMemo(() => {
    const aplicacoesHojeTotal = aplicacoesHoje?.length || 0;
    const aplicacoesConcluidasHoje = aplicacoesHoje?.filter(a => a.status === StatusAplicacao.CONCLUIDA).length || 0;

    // Filtrar agendamentos apenas de hoje
    const hoje = new Date();
    const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 0, 0, 0);
    const fimHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 23, 59, 59);

    const agendamentosHoje = agendamentos?.filter(a => {
      const dataAgendamento = new Date(a.dataHora);
      return dataAgendamento >= inicioHoje && dataAgendamento <= fimHoje;
    }).length || 0;

    const totalPacientes = pacientes?.length || 0;
    const alertasEstoque = (lotesEstoqueBaixo?.length || 0) + (lotesVencendo?.length || 0);

    // Calcular aplicações de ontem para comparação
    const ontem = new Date();
    ontem.setDate(ontem.getDate() - 1);
    const aplicacoesOntem = todasAplicacoes?.filter(a => {
      const dataAplicacao = new Date(a.dataAgendada);
      return dataAplicacao.toDateString() === ontem.toDateString() && a.status === StatusAplicacao.CONCLUIDA;
    }).length || 0;

    const diferencaOntem = aplicacoesConcluidasHoje - aplicacoesOntem;

    return {
      aplicacoesHojeTotal,
      aplicacoesConcluidasHoje,
      agendamentosHoje,
      totalPacientes,
      alertasEstoque,
      diferencaOntem,
      lotesVencendo: lotesVencendo?.length || 0,
      lotesEstoqueBaixo: lotesEstoqueBaixo?.length || 0,
    };
  }, [aplicacoesHoje, agendamentos, pacientes, lotesEstoqueBaixo, lotesVencendo, todasAplicacoes]);

  const isLoading = loadingAplicacoesHoje || loadingAgendamentos || loadingPacientes;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <Card className="overflow-hidden border-none bg-gradient-to-br from-[#0A84FF] via-[#5AC8FA] to-[#c7d2fe] text-white">
        <CardContent className="flex flex-col gap-6 p-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <Badge variant="glass" className="bg-white/20 text-white">
              Painel Assistencial
            </Badge>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight">
              Olá, {user?.nome || "time"} — todos os indicadores estão sincronizados.
            </h1>
            <p className="mt-2 text-white/80">
              Acompanhe aplicações, pacientes e estoque com a mesma fluidez de um dispositivo Apple.
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-sm text-white/80">
              <span className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                Checklist inteligente ativo
              </span>
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" />
                LGPD & auditoria em tempo real
              </span>
            </div>
          </div>

          <div className="grid gap-3 rounded-[28px] bg-white/15 p-4 text-sm backdrop-blur-lg">
            <div className="flex items-center justify-between">
              <span>Aplicações hoje</span>
              <span className="text-lg font-semibold">
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : metrics.aplicacoesConcluidasHoje}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Estoque crítico</span>
              <span className="text-lg font-semibold text-amber-200">
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : `${metrics.alertasEstoque} ${metrics.alertasEstoque === 1 ? 'alerta' : 'alertas'}`}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Agendamentos</span>
              <span className="text-lg font-semibold">
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : `${metrics.agendamentosHoje} ${metrics.agendamentosHoje === 1 ? 'pendente' : 'pendentes'}`}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Métricas Rápidas */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aplicações Hoje</CardTitle>
            <Syringe className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : metrics.aplicacoesConcluidasHoje}
            </div>
            <p className="text-xs text-muted-foreground">
              {!isLoading && metrics.diferencaOntem !== 0 && (
                <span className={metrics.diferencaOntem > 0 ? "text-green-600" : "text-red-600"}>
                  {metrics.diferencaOntem > 0 ? '+' : ''}{metrics.diferencaOntem}
                </span>
              )}{' '}
              em relação a ontem
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Agendamentos</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : metrics.agendamentosHoje}
            </div>
            <p className="text-xs text-muted-foreground">Pendentes para hoje</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Pacientes</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : metrics.totalPacientes}
            </div>
            <p className="text-xs text-muted-foreground">Cadastrados no sistema</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alertas de Estoque</CardTitle>
            <AlertTriangle className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${metrics.alertasEstoque > 0 ? 'text-warning' : ''}`}>
              {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : metrics.alertasEstoque}
            </div>
            <p className="text-xs text-muted-foreground">
              {metrics.lotesEstoqueBaixo} baixo, {metrics.lotesVencendo} vencendo
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Alertas e Ações Rápidas */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Alertas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Alertas Importantes
            </CardTitle>
            <CardDescription>Itens que requerem atenção</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loadingLotesVencendo || loadingEstoqueBaixo || loadingAgendamentos ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <>
                {metrics.lotesVencendo > 0 && (
                  <Link href="/estoque/lotes">
                    <div className="flex items-start justify-between rounded-lg border border-warning/20 bg-warning/10 p-3 hover:bg-warning/20 transition-colors cursor-pointer">
                      <div className="flex-1">
                        <p className="font-medium text-sm">{metrics.lotesVencendo} {metrics.lotesVencendo === 1 ? 'lote próximo' : 'lotes próximos'} ao vencimento</p>
                        <p className="text-xs text-slate-500">Vencimento em menos de 30 dias</p>
                      </div>
                      <Badge variant="warning">Urgente</Badge>
                    </div>
                  </Link>
                )}

                {metrics.lotesEstoqueBaixo > 0 && (
                  <Link href="/estoque/lotes">
                    <div className="flex items-start justify-between rounded-lg border p-3 hover:bg-slate-50 transition-colors cursor-pointer">
                      <div className="flex-1">
                        <p className="font-medium text-sm">{metrics.lotesEstoqueBaixo} {metrics.lotesEstoqueBaixo === 1 ? 'lote com' : 'lotes com'} estoque baixo</p>
                        <p className="text-xs text-slate-500">Menos de 50mg disponíveis</p>
                      </div>
                      <Badge variant="secondary">Atenção</Badge>
                    </div>
                  </Link>
                )}

                {metrics.agendamentosHoje > 0 && (
                  <Link href="/agendamentos">
                    <div className="flex items-start justify-between rounded-lg border p-3 hover:bg-slate-50 transition-colors cursor-pointer">
                      <div className="flex-1">
                        <p className="font-medium text-sm">{metrics.agendamentosHoje} {metrics.agendamentosHoje === 1 ? 'agendamento pendente' : 'agendamentos pendentes'}</p>
                        <p className="text-xs text-slate-500">Para hoje</p>
                      </div>
                      <Badge variant="secondary">Pendente</Badge>
                    </div>
                  </Link>
                )}

                {metrics.lotesVencendo === 0 && metrics.lotesEstoqueBaixo === 0 && metrics.agendamentosHoje === 0 && (
                  <div className="py-8 text-center text-sm text-slate-500">
                    <ShieldCheck className="mx-auto mb-2 h-8 w-8 text-green-500" />
                    <p className="font-medium">Tudo certo!</p>
                    <p className="text-xs">Nenhum alerta no momento</p>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Ações Rápidas */}
        <Card>
          <CardHeader>
            <CardTitle>Ações Rápidas</CardTitle>
            <CardDescription>Acessos rápidos às funções principais</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <Link href="/aplicacoes/nova">
              <Button className="w-full justify-start" size="lg">
                <Syringe className="mr-2 h-5 w-5" />
                Nova Aplicação
              </Button>
            </Link>

            <Link href="/pacientes/novo">
              <Button className="w-full justify-start" variant="outline" size="lg">
                <Users className="mr-2 h-5 w-5" />
                Cadastrar Paciente
              </Button>
            </Link>

            <Link href="/estoque/lotes/novo">
              <Button className="w-full justify-start" variant="outline" size="lg">
                <Package className="mr-2 h-5 w-5" />
                Entrada de Estoque
              </Button>
            </Link>

            <Link href="/agendamentos">
              <Button className="w-full justify-start" variant="outline" size="lg">
                <Calendar className="mr-2 h-5 w-5" />
                Ver Agendamentos
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Aplicações Recentes */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Aplicações Recentes</CardTitle>
            <CardDescription>Últimas aplicações realizadas hoje</CardDescription>
          </div>
          <Link href="/aplicacoes">
            <Button variant="outline" size="sm">Ver todas</Button>
          </Link>
        </CardHeader>
        <CardContent>
          {loadingAplicacoesHoje ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : aplicacoesHoje && aplicacoesHoje.length > 0 ? (
            <div className="space-y-3">
              {aplicacoesHoje.slice(0, 5).map((aplicacao) => (
                <Link key={aplicacao.id} href={`/aplicacoes/${aplicacao.id}`}>
                  <div className="flex items-center justify-between rounded-lg border p-3 hover:bg-slate-50 transition-colors cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className={`rounded-full p-2 ${
                        aplicacao.status === StatusAplicacao.CONCLUIDA ? 'bg-green-100' :
                        aplicacao.status === StatusAplicacao.EM_PREPARACAO ? 'bg-blue-100' :
                        aplicacao.status === StatusAplicacao.AGUARDANDO_CHECAGEM ? 'bg-yellow-100' :
                        'bg-slate-100'
                      }`}>
                        <Syringe className={`h-4 w-4 ${
                          aplicacao.status === StatusAplicacao.CONCLUIDA ? 'text-green-600' :
                          aplicacao.status === StatusAplicacao.EM_PREPARACAO ? 'text-blue-600' :
                          aplicacao.status === StatusAplicacao.AGUARDANDO_CHECAGEM ? 'text-yellow-600' :
                          'text-slate-600'
                        }`} />
                      </div>
                      <div>
                        <p className="font-medium text-sm">
                          {format(new Date(aplicacao.dataAgendada), "HH:mm", { locale: ptBR })}
                        </p>
                        <p className="text-xs text-slate-500">
                          {aplicacao.doseCalculadaMg?.toFixed(2)}mg
                        </p>
                      </div>
                    </div>
                    <Badge variant={
                      aplicacao.status === StatusAplicacao.CONCLUIDA ? "success" :
                      aplicacao.status === StatusAplicacao.EM_PREPARACAO ? "default" :
                      aplicacao.status === StatusAplicacao.AGUARDANDO_CHECAGEM ? "warning" :
                      "secondary"
                    }>
                      {aplicacao.status === StatusAplicacao.CONCLUIDA ? 'Concluída' :
                       aplicacao.status === StatusAplicacao.EM_PREPARACAO ? 'Em preparação' :
                       aplicacao.status === StatusAplicacao.AGUARDANDO_CHECAGEM ? 'Aguardando' :
                       aplicacao.status === StatusAplicacao.AGENDADA ? 'Agendada' : 'Cancelada'}
                    </Badge>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-slate-500">
              <Syringe className="mx-auto mb-4 h-12 w-12 text-slate-400" />
              <p className="text-lg font-medium">Nenhuma aplicação hoje</p>
              <p className="text-sm mb-4">Comece registrando sua primeira aplicação do dia</p>
              <Link href="/aplicacoes/nova">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Nova Aplicação
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
