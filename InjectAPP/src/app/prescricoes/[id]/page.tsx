"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Ban,
  Calendar,
  ClipboardList,
  Clock,
  Edit,
  Info,
  Pill,
  RefreshCw,
  User,
  ListChecks,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import {
  useDesativarPrescricao,
  usePrescricao,
  useReativarPrescricao,
} from "@/hooks/usePrescricoes";
import { usePaciente } from "@/hooks/usePacientes";
import { useMedicamento, useMedicamentos } from "@/hooks/useMedicamentos";
import { useConfirm } from "@/hooks/useConfirm";
import { calculateAge, formatCPF, formatDate, formatPhone } from "@/lib/utils";
import { ViaAdministracao } from "@/types";

const viaLabels: Record<ViaAdministracao, string> = {
  [ViaAdministracao.INTRAMUSCULAR]: "Intramuscular (IM)",
  [ViaAdministracao.SUBCUTANEA]: "Subcutânea (SC)",
  [ViaAdministracao.INTRAVENOSA]: "Intravenosa (IV)",
  [ViaAdministracao.INTRADERMICA]: "Intradérmica (ID)",
  [ViaAdministracao.ORAL]: "Via Oral (VO)",
};

function LoadingState() {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="text-center">
        <div className="mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
        <p className="text-gray-600">Carregando detalhes da prescrição...</p>
      </div>
    </div>
  );
}

function NotFoundState() {
  return (
    <div className="text-center py-12">
      <ClipboardList className="mx-auto h-12 w-12 text-gray-400" />
      <h3 className="mt-4 text-lg font-medium">Prescrição não encontrada</h3>
      <p className="mt-2 text-sm text-gray-500">
        A prescrição solicitada não existe ou foi removida.
      </p>
      <Link href="/prescricoes">
        <Button className="mt-4">Voltar para prescrições</Button>
      </Link>
    </div>
  );
}

export default function PrescricaoDetalhesPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const { data: prescricao, isLoading } = usePrescricao(id);
  const { data: paciente } = usePaciente(prescricao?.pacienteId);
  const { data: medicamento } = useMedicamento(prescricao?.medicamentoId);
  const { data: catalogoMedicamentos } = useMedicamentos();
  const desativarMutation = useDesativarPrescricao();
  const reativarMutation = useReativarPrescricao();
  const { confirm, confirmState, handleCancel } = useConfirm();

  const medicamentosMap = useMemo(() => {
    const map: Record<string, string> = {};
    catalogoMedicamentos?.forEach((med) => {
      map[med.id] = med.nome;
    });
    if (medicamento) {
      map[medicamento.id] = medicamento.nome;
    }
    return map;
  }, [catalogoMedicamentos, medicamento]);

  const viaLabel = prescricao ? viaLabels[prescricao.via] ?? prescricao.via : "";
  const statusBadge = prescricao?.ativa
    ? { variant: "success" as const, label: "Ativa" }
    : { variant: "destructive" as const, label: "Inativa" };

  const pacienteAlergias = paciente?.alergias ?? [];
  const hasAlergias = pacienteAlergias.length > 0;
  const pacienteNome = paciente ? `${paciente.nome} ${paciente.sobrenome}` : "Paciente não localizado";
  const medicamentoNome = medicamento?.nome ?? "Medicamento não localizado";

  const handleDesativar = async () => {
    if (!prescricao) return;
    const confirmed = await confirm({
      title: "Desativar prescrição",
      description:
        "Deseja desativar esta prescrição? Ela permanecerá disponível apenas para histórico.",
      confirmText: "Sim, desativar",
      variant: "destructive",
    });

    if (!confirmed) return;

    try {
      await desativarMutation.mutateAsync({
        id: prescricao.id,
        motivo: "Desativação manual via painel",
      });
      toast.success("Prescrição desativada", {
        description: "A prescrição foi marcada como inativa.",
      });
    } catch (error) {
      console.error(error);
      toast.error("Erro ao desativar", {
        description: "Não foi possível desativar a prescrição. Tente novamente.",
      });
    }
  };

  const handleReativar = async () => {
    if (!prescricao) return;
    const confirmed = await confirm({
      title: "Reativar prescrição",
      description: "Deseja reativar esta prescrição e permitir novas aplicações?",
      confirmText: "Sim, reativar",
    });

    if (!confirmed) return;

    try {
      await reativarMutation.mutateAsync(prescricao.id);
      toast.success("Prescrição reativada", {
        description: "A prescrição voltou a ficar ativa.",
      });
    } catch (error) {
      console.error(error);
      toast.error("Erro ao reativar", {
        description: "Não foi possível reativar a prescrição. Tente novamente.",
      });
    }
  };

  if (isLoading) {
    return <LoadingState />;
  }

  if (!prescricao) {
    return <NotFoundState />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-1 flex-wrap items-center gap-4">
          <Link href="/prescricoes">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="min-w-[240px]">
            <h1 className="text-2xl font-semibold text-gray-900">
              {medicamentoNome}
            </h1>
            <div className="text-sm text-gray-500">
              Prescrição vinculada a {pacienteNome}
            </div>
          </div>
          <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/prescricoes/${prescricao.id}/editar`}>
            <Button variant="secondary">
              <Edit className="mr-2 h-4 w-4" />
              Editar
            </Button>
          </Link>
          {prescricao.ativa ? (
            <Button
              variant="destructive"
              onClick={handleDesativar}
              disabled={desativarMutation.isPending}
            >
              <Ban className="mr-2 h-4 w-4" />
              Desativar
            </Button>
          ) : (
            <Button
              variant="success"
              onClick={handleReativar}
              disabled={reativarMutation.isPending}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Reativar
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-primary" />
                Parâmetros do tratamento
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-100 p-4">
                <p className="text-xs uppercase tracking-widest text-slate-400">Dose</p>
                <div className="mt-2 flex items-center gap-2 text-lg font-semibold">
                  <Pill className="h-5 w-5 text-primary" />
                  {prescricao.dose}
                </div>
                <p className="text-sm text-slate-500 mt-1">{viaLabel}</p>
              </div>

              <div className="rounded-2xl border border-slate-100 p-4">
                <p className="text-xs uppercase tracking-widest text-slate-400">Frequência</p>
                <div className="mt-2 flex items-center gap-2 text-lg font-semibold">
                  <Clock className="h-5 w-5 text-primary" />
                  {prescricao.frequencia}
                </div>
                <p className="text-sm text-slate-500 mt-1">Duração: {prescricao.duracaoTratamento}</p>
              </div>

              <div className="rounded-2xl border border-slate-100 p-4">
                <p className="text-xs uppercase tracking-widest text-slate-400">Data de início</p>
                <div className="mt-2 flex items-center gap-2 text-lg font-semibold">
                  <Calendar className="h-5 w-5 text-primary" />
                  {formatDate(prescricao.dataInicio)}
                </div>
                <p className="text-sm text-slate-500 mt-1">
                  {prescricao.dataFim ? `Fim previsto em ${formatDate(prescricao.dataFim)}` : "Tratamento contínuo"}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 p-4">
                <p className="text-xs uppercase tracking-widest text-slate-400">Status clínico</p>
                <div className="mt-2 flex items-center gap-2 text-lg font-semibold">
                  <Activity className="h-5 w-5 text-primary" />
                  {prescricao.ativa ? "Em andamento" : "Encerrada"}
                </div>
                {prescricao.motivoInativacao && (
                  <p className="text-sm text-slate-500 mt-1">
                    Motivo: {prescricao.motivoInativacao}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Observações clínicas</CardTitle>
            </CardHeader>
            <CardContent>
              {prescricao.observacoes ? (
                <p className="text-gray-700 whitespace-pre-wrap">{prescricao.observacoes}</p>
              ) : (
                <p className="text-sm text-gray-500">Nenhuma observação adicional registrada.</p>
              )}
            </CardContent>
          </Card>

          {prescricao.aplicacoesPlanejadas?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ListChecks className="h-5 w-5 text-primary" />
                  Plano de aplicações
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="space-y-4">
                  {[...prescricao.aplicacoesPlanejadas]
                    .sort((a, b) => a.ordem - b.ordem)
                    .map((aplicacao) => (
                      <li key={aplicacao.id} className="space-y-2 rounded-2xl border border-slate-200 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs uppercase tracking-[0.3em] text-slate-400">
                              {aplicacao.intervalo}
                            </p>
                            <p className="text-base font-semibold text-slate-900">{aplicacao.titulo}</p>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            Dose: {aplicacao.dose}
                          </Badge>
                        </div>
                        <div className="grid gap-2 text-sm text-slate-600 md:grid-cols-2">
                          <p>
                            <span className="font-medium text-slate-800">Medicamento:</span>{" "}
                            {medicamentosMap[aplicacao.medicamentoId] || medicamentoNome}
                          </p>
                          <p>
                            <span className="font-medium text-slate-800">Via:</span>{" "}
                            {viaLabels[aplicacao.via] || aplicacao.via}
                          </p>
                          <p>
                            <span className="font-medium text-slate-800">Data/Hora:</span>{" "}
                            {formatDate(aplicacao.dataPrevista, "dd/MM/yyyy HH:mm")}
                          </p>
                          <p>
                            <span className="font-medium text-slate-800">Duração estimada:</span>{" "}
                            {aplicacao.duracaoMinutos} min
                          </p>
                        </div>
                        {aplicacao.observacoes && (
                          <p className="text-sm text-slate-600">{aplicacao.observacoes}</p>
                        )}
                      </li>
                    ))}
                </ol>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                Paciente
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-gray-600">
              <div>
                <p className="text-base font-semibold text-gray-900">{pacienteNome}</p>
                {paciente && (
                  <p className="text-xs text-gray-500">
                    {calculateAge(paciente.dataNascimento)} anos • CPF {formatCPF(paciente.cpf)}
                  </p>
                )}
              </div>
              {paciente?.telefone && (
                <p>Telefone: {formatPhone(paciente.telefone)}</p>
              )}
              {paciente?.email && <p>Email: {paciente.email}</p>}
              <div>
                <span className="text-sm text-slate-600">Status: </span>
                <Badge variant={paciente?.ativo ? "success" : "warning"}>
                  {paciente?.ativo ? "Ativo" : "Inativo"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {hasAlergias && (
            <Alert variant="warning">
              <AlertTriangle className="h-5 w-5" />
              <AlertTitle>Alergias registradas</AlertTitle>
              <AlertDescription className="space-y-2">
                {pacienteAlergias.map((alergia, index) => (
                  <div key={`${alergia.substancia}-${index}`} className="flex flex-col">
                    <span className="font-medium">
                      {alergia.substancia} • {alergia.tipo}
                    </span>
                    <span className="text-xs text-slate-600">
                      Gravidade: {alergia.gravidade}
                      {alergia.observacoes ? ` - ${alergia.observacoes}` : ""}
                    </span>
                  </div>
                ))}
              </AlertDescription>
            </Alert>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Pill className="h-5 w-5 text-primary" />
                Medicamento
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-gray-600">
              <p className="text-base font-semibold text-gray-900">{medicamentoNome}</p>
              {medicamento?.apresentacao && <p>Apresentação: {medicamento.apresentacao}</p>}
              {medicamento?.categoriaRisco && (
                <p>
                  Risco:{" "}
                  <Badge variant={medicamento.categoriaRisco === "alto" ? "destructive" : "info"}>
                    {medicamento.categoriaRisco}
                  </Badge>
                </p>
              )}
              {medicamento?.viasAdministracao && (
                <p>Vias permitidas: {medicamento.viasAdministracao.join(", ")}</p>
              )}
              {medicamento?.medicamentoLASA && (
                <div className="flex items-center gap-1 text-xs text-rose-600">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Medicamento identificado como LASA
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="h-5 w-5 text-primary" />
                Informações do sistema
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-gray-600">
              <p>
                Criada em: <strong>{formatDate(prescricao.createdAt)}</strong>
              </p>
              <p>
                Atualizada em: <strong>{formatDate(prescricao.updatedAt)}</strong>
              </p>
              {!prescricao.ativa && prescricao.dataInativacao && (
                <p>
                  Inativada em: <strong>{formatDate(prescricao.dataInativacao)}</strong>
                </p>
              )}
              <p>ID da prescrição: {prescricao.id}</p>
              <p>Médico responsável: {prescricao.medicoId}</p>
              {prescricao.protocoloId && <p>Protocolo: {prescricao.protocoloId}</p>}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmationDialog
        open={confirmState.isOpen}
        onOpenChange={handleCancel}
        title={confirmState.title}
        description={confirmState.description}
        confirmText={confirmState.confirmText}
        cancelText={confirmState.cancelText}
        onConfirm={confirmState.onConfirm}
        variant={confirmState.variant}
      />
    </div>
  );
}


