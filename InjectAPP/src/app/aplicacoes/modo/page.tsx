"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Syringe,
  Clock,
  Activity,
  Loader2,
  CheckCircle2,
  Maximize2,
  Calendar,
  User,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAgendamentos } from "@/hooks/useAgendamentos";
import { usePacientes } from "@/hooks/usePacientes";
import { usePrescricoes } from "@/hooks/usePrescricoes";
import { useMedicamentos } from "@/hooks/useMedicamentos";
import { IniciarAplicacaoDialog } from "@/components/dialogs/IniciarAplicacaoDialog";
import { Agendamento } from "@/types";

export default function ModoAplicacaoPage() {
  const router = useRouter();
  const { data: agendamentos, isLoading } = useAgendamentos();
  const { data: pacientes } = usePacientes();
  const { data: prescricoes } = usePrescricoes();
  const { data: medicamentos } = useMedicamentos();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [agendamentoSelecionado, setAgendamentoSelecionado] = useState<Agendamento | null>(null);

  // Filtra agendamentos do dia (horário de São Paulo)
  const agendamentosDoDia = useMemo(() => {
    if (!agendamentos) return [];

    const hoje = new Date();
    const opcoes: Intl.DateTimeFormatOptions = {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    };

    const partesSP = new Intl.DateTimeFormat('en-US', opcoes).formatToParts(hoje);
    const ano = partesSP.find(p => p.type === 'year')!.value;
    const mes = partesSP.find(p => p.type === 'month')!.value;
    const dia = partesSP.find(p => p.type === 'day')!.value;
    const dataHojeSP = `${ano}-${mes}-${dia}`;

    console.log('📅 Filtrando agendamentos para:', dataHojeSP);

    return agendamentos.filter((agendamento) => {
      const dataAgendamento = new Date(agendamento.dataHora);
      const partesAgend = new Intl.DateTimeFormat('en-US', opcoes).formatToParts(dataAgendamento);
      const anoAgend = partesAgend.find(p => p.type === 'year')!.value;
      const mesAgend = partesAgend.find(p => p.type === 'month')!.value;
      const diaAgend = partesAgend.find(p => p.type === 'day')!.value;
      const dataAgendSP = `${anoAgend}-${mesAgend}-${diaAgend}`;

      const isHoje = dataAgendSP === dataHojeSP;

      if (isHoje) {
        console.log('✅ Agendamento do dia:', {
          id: agendamento.id,
          data: dataAgendSP,
          hora: format(dataAgendamento, 'HH:mm'),
          status: agendamento.status
        });
      }

      return isHoje;
    });
  }, [agendamentos]);

  const pacientesMap = useMemo(() => {
    return (pacientes || []).reduce<Record<string, string>>((acc, paciente) => {
      acc[paciente.id] = `${paciente.nome} ${paciente.sobrenome}`;
      return acc;
    }, {});
  }, [pacientes]);

  const prescricoesMap = useMemo(() => {
    return (prescricoes || []).reduce<Record<string, any>>((acc, prescricao) => {
      acc[prescricao.id] = prescricao;
      return acc;
    }, {});
  }, [prescricoes]);

  const medicamentosMap = useMemo(() => {
    return (medicamentos || []).reduce<Record<string, string>>((acc, medicamento) => {
      acc[medicamento.id] = medicamento.nome;
      return acc;
    }, {});
  }, [medicamentos]);

  const statusCounts = useMemo(() => {
    return agendamentosDoDia.reduce((acc, agend) => {
      acc[agend.status] = (acc[agend.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }, [agendamentosDoDia]);

  const pendentes = agendamentosDoDia.filter(a => a.status === 'agendado' || a.status === 'confirmado');
  const realizados = agendamentosDoDia.filter(a => a.status === 'realizado');
  const progressoPercentual = agendamentosDoDia.length > 0
    ? Math.round((realizados.length / agendamentosDoDia.length) * 100)
    : 0;

  // Dados para o diálogo
  const dadosDialog = useMemo(() => {
    if (!agendamentoSelecionado) return null;

    const prescricao = agendamentoSelecionado.prescricaoId
      ? prescricoesMap[agendamentoSelecionado.prescricaoId]
      : null;

    const medicamentoNome = prescricao?.medicamentoId
      ? medicamentosMap[prescricao.medicamentoId]
      : agendamentoSelecionado.titulo || "Não especificado";

    let numeroAplicacao = null;
    let totalAplicacoes = null;
    let doseAtualMg = prescricao?.dose;
    let proximasAplicacoes: Array<{ id: string; titulo: string; dose: string }> = [];

    if (prescricao && agendamentoSelecionado.cronogramaId) {
      const aplicacoesPlanejadas = prescricao.aplicacoesPlanejadas || [];
      totalAplicacoes = aplicacoesPlanejadas.length;
      const indice = aplicacoesPlanejadas.findIndex(ap => ap.id === agendamentoSelecionado.cronogramaId);

      if (indice !== -1) {
        numeroAplicacao = indice + 1;
        // Dose da aplicação atual
        doseAtualMg = aplicacoesPlanejadas[indice].dose;

        // Próximas aplicações (se não for a última)
        if (indice < aplicacoesPlanejadas.length - 1) {
          proximasAplicacoes = aplicacoesPlanejadas
            .slice(indice + 1)
            .map(ap => ({
              id: ap.id,
              titulo: ap.titulo,
              dose: ap.dose,
            }));
        }
      }
    }

    return {
      pacienteNome: pacientesMap[agendamentoSelecionado.pacienteId] || "Paciente não identificado",
      medicamentoNome,
      prescricaoId: agendamentoSelecionado.prescricaoId,
      medicamentoId: prescricao?.medicamentoId,
      numeroAplicacao,
      totalAplicacoes,
      doseAtualMg,
      proximasAplicacoes,
    };
  }, [agendamentoSelecionado, prescricoesMap, medicamentosMap, pacientesMap]);

  return (
    <div className="space-y-6">
      {/* Header do Modo Aplicação */}
      <div className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              <span className="mr-2">🎯</span>
              Modo Aplicação
            </h1>
            <p className="text-sm text-slate-500">
              Foco total • {format(new Date(), "dd 'de' MMMM", { locale: ptBR })}
            </p>
          </div>

          {/* Progresso do dia */}
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Progresso do dia</p>
              <p className="text-2xl font-bold text-slate-900">{progressoPercentual}%</p>
            </div>
            <div className="h-16 w-16 rounded-full border-4 border-slate-200 bg-gradient-to-br from-emerald-400 to-emerald-600 p-3 text-white shadow-lg">
              <CheckCircle2 className="h-full w-full" />
            </div>
          </div>
        </div>
      </div>

      {/* Resumo de Cards */}
      <div>
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="border-2 border-white/60 bg-white/80 shadow-lg backdrop-blur">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-blue-500/10 p-3 text-blue-600">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Total</p>
                    <p className="text-3xl font-bold text-slate-900">{agendamentosDoDia.length}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-white/60 bg-white/80 shadow-lg backdrop-blur">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Pendentes</p>
                    <p className="text-3xl font-bold text-slate-900">{pendentes.length}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-white/60 bg-white/80 shadow-lg backdrop-blur">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Realizados</p>
                    <p className="text-3xl font-bold text-slate-900">{realizados.length}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-white/60 bg-white/80 shadow-lg backdrop-blur">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-purple-500/10 p-3 text-purple-600">
                    <Activity className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Progresso</p>
                    <p className="text-3xl font-bold text-slate-900">{progressoPercentual}%</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Agendamentos Pendentes */}
        <div className="mt-8">
          <Card className="border-2 border-white/60 bg-white/80 shadow-xl backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-2xl">
                <span className="rounded-2xl bg-amber-500/10 p-3 text-amber-600">
                  <Clock className="h-6 w-6" />
                </span>
                Agendamentos Pendentes
              </CardTitle>
              <CardDescription>
                {isLoading
                  ? "Sincronizando dados em tempo real..."
                  : `${pendentes.length} agendamentos aguardando atendimento`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading ? (
                <div className="flex items-center gap-3 text-slate-500">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Carregando agendamentos do dia...
                </div>
              ) : pendentes.length > 0 ? (
                pendentes.map((agendamento) => {
                  const pacienteNome = pacientesMap[agendamento.pacienteId] || "Paciente não identificado";
                  const prescricao = agendamento.prescricaoId ? prescricoesMap[agendamento.prescricaoId] : null;
                  const medicamentoNome = prescricao?.medicamentoId
                    ? medicamentosMap[prescricao.medicamentoId]
                    : agendamento.titulo || "Não especificado";

                  // Encontra qual aplicação é esta na sequência do cronograma
                  let numeroAplicacao = null;
                  let totalAplicacoes = null;
                  if (prescricao && agendamento.cronogramaId) {
                    const aplicacoesPlanejadas = prescricao.aplicacoesPlanejadas || [];
                    totalAplicacoes = aplicacoesPlanejadas.length;
                    const indice = aplicacoesPlanejadas.findIndex(ap => ap.id === agendamento.cronogramaId);
                    if (indice !== -1) {
                      numeroAplicacao = indice + 1; // Índice começa em 0, então +1 para mostrar 1ª, 2ª, etc
                    }
                  }

                  return (
                    <div
                      key={agendamento.id}
                      className="rounded-[26px] border-2 border-white/70 bg-gradient-to-br from-white to-slate-50 p-6 shadow-lg transition hover:shadow-xl"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="mb-3 flex items-center gap-3">
                            <User className="h-5 w-5 text-slate-400" />
                            <h3 className="text-xl font-bold text-slate-900">{pacienteNome}</h3>
                            <Badge className="bg-amber-50 text-amber-700">
                              {agendamento.status === 'confirmado' ? 'Confirmado' : 'Agendado'}
                            </Badge>
                            {numeroAplicacao && (
                              <Badge className="bg-blue-50 text-blue-700">
                                {numeroAplicacao}ª de {totalAplicacoes}
                              </Badge>
                            )}
                          </div>
                          <div className="mb-4 flex items-center gap-2">
                            <Syringe className="h-4 w-4 text-slate-400" />
                            <p className="text-lg text-slate-600">{medicamentoNome}</p>
                            {numeroAplicacao && (
                              <span className="text-sm font-semibold text-blue-600">
                                ({numeroAplicacao}ª aplicação)
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
                            <span className="flex items-center gap-2">
                              <Clock className="h-4 w-4" />
                              {format(agendamento.dataHora, "HH:mm", { locale: ptBR })}
                            </span>
                            <span className="flex items-center gap-2">
                              <Activity className="h-4 w-4" />
                              {agendamento.duracao} minutos
                            </span>
                          </div>
                          {agendamento.observacoes && (
                            <p className="mt-3 text-sm text-slate-500">
                              {agendamento.observacoes}
                            </p>
                          )}
                        </div>
                        <Button
                          size="lg"
                          className="rounded-2xl px-8 py-6 text-base font-semibold shadow-lg"
                          onClick={() => {
                            setAgendamentoSelecionado(agendamento);
                            setDialogOpen(true);
                          }}
                        >
                          Iniciar Aplicação
                          <Syringe className="ml-2 h-5 w-5" />
                        </Button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="rounded-[26px] bg-white/70 p-12 text-center text-slate-500 shadow-inner">
                  <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-emerald-500" />
                  <p className="text-lg font-semibold">Todos os agendamentos foram realizados!</p>
                  <p className="text-sm">Excelente trabalho hoje.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Agendamentos Realizados */}
        {realizados.length > 0 && (
          <div className="mt-8">
            <Card className="border-2 border-white/60 bg-white/80 shadow-xl backdrop-blur">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-xl">
                  <span className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600">
                    <CheckCircle2 className="h-5 w-5" />
                  </span>
                  Agendamentos Realizados Hoje
                </CardTitle>
                <CardDescription>
                  {realizados.length} agendamentos finalizados com sucesso
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 md:grid-cols-2">
                  {realizados.map((agendamento) => (
                    <div
                      key={agendamento.id}
                      className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-slate-900">
                            {pacientesMap[agendamento.pacienteId]}
                          </p>
                          <p className="text-sm text-slate-600">
                            {agendamento.titulo || 'Aplicação'}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-slate-500">Realizado</p>
                          <p className="text-sm font-semibold text-emerald-600">
                            {format(agendamento.dataHora, "HH:mm")}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Diálogo de Iniciar Aplicação */}
      {dadosDialog && (
        <IniciarAplicacaoDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          agendamento={agendamentoSelecionado}
          pacienteNome={dadosDialog.pacienteNome}
          medicamentoNome={dadosDialog.medicamentoNome}
          prescricaoId={dadosDialog.prescricaoId}
          medicamentoId={dadosDialog.medicamentoId}
          numeroAplicacao={dadosDialog.numeroAplicacao}
          totalAplicacoes={dadosDialog.totalAplicacoes}
          doseAtualMg={dadosDialog.doseAtualMg}
          proximasAplicacoes={dadosDialog.proximasAplicacoes}
        />
      )}
    </div>
  );
}
