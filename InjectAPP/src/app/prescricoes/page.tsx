"use client";

import { useState } from "react";
import Link from "next/link";
import { usePrescricoes, useDesativarPrescricao } from "@/hooks/usePrescricoes";
import { usePacientes } from "@/hooks/usePacientes";
import { useMedicamentos } from "@/hooks/useMedicamentos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import {
  Plus,
  Search,
  Pill,
  User,
  Calendar,
  Clock,
  Eye,
  Ban,
  CheckCircle,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { useConfirm } from "@/hooks/useConfirm";

export default function PrescricoesPage() {
  const [showInactive, setShowInactive] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const { confirm, confirmState, handleCancel } = useConfirm();

  const { data: prescricoes, isLoading } = usePrescricoes();
  const { data: pacientes } = usePacientes();
  const { data: medicamentos } = useMedicamentos();
  const desativarMutation = useDesativarPrescricao();

  // Criar mapa de pacientes e medicamentos para lookup rápido
  const pacientesMap = pacientes?.reduce((acc, p) => {
    acc[p.id] = `${p.nome} ${p.sobrenome}`;
    return acc;
  }, {} as Record<string, string>);

  const medicamentosMap = medicamentos?.reduce((acc, m) => {
    acc[m.id] = m.nome;
    return acc;
  }, {} as Record<string, string>);

  const filteredPrescricoes = prescricoes
    ?.filter((p) => (showInactive ? true : p.ativa))
    ?.filter((p) => {
      if (!searchTerm) return true;
      const search = searchTerm.toLowerCase();
      const pacienteNome = pacientesMap?.[p.pacienteId]?.toLowerCase() || "";
      const medicamentoNome = medicamentosMap?.[p.medicamentoId]?.toLowerCase() || "";
      return pacienteNome.includes(search) || medicamentoNome.includes(search);
    });

  const handleDesativar = async (id: string, pacienteNome: string) => {
    const confirmed = await confirm({
      title: "Desativar Prescrição",
      description: `Tem certeza que deseja desativar a prescrição do paciente ${pacienteNome}?`,
      confirmText: "Sim, desativar",
      cancelText: "Cancelar",
      variant: "destructive",
    });

    if (confirmed) {
      try {
        await desativarMutation.mutateAsync({
          id,
          motivo: "Desativação manual",
        });
        toast.success("Prescrição desativada", {
          description: "A prescrição foi desativada com sucesso.",
        });
      } catch (error) {
        toast.error("Erro ao desativar", {
          description: "Não foi possível desativar a prescrição.",
        });
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Prescrições</h1>
          <p className="text-gray-600">Gerencie as prescrições médicas</p>
        </div>
        <Link href="/prescricoes/novo">
          <Button size="lg">
            <Plus className="mr-2 h-5 w-5" />
            Nova Prescrição
          </Button>
        </Link>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Buscar por paciente ou medicamento..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="flex items-center space-x-2">
              <label className="flex items-center space-x-2 text-sm">
                <input
                  type="checkbox"
                  checked={showInactive}
                  onChange={(e) => setShowInactive(e.target.checked)}
                  className="rounded"
                />
                <span>Mostrar inativas</span>
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Prescrições */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="mt-4 text-gray-600">Carregando prescrições...</p>
        </div>
      ) : filteredPrescricoes && filteredPrescricoes.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredPrescricoes.map((prescricao) => (
            <Card
              key={prescricao.id}
              className={`transition-all hover:shadow-lg ${!prescricao.ativa ? "opacity-60" : ""}`}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-primary">
                      <Pill className="h-6 w-6" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">
                        {medicamentosMap?.[prescricao.medicamentoId] || "Medicamento"}
                      </CardTitle>
                      <p className="text-sm text-gray-500">
                        {prescricao.dose} - {prescricao.via}
                      </p>
                    </div>
                  </div>
                  {prescricao.ativa ? (
                    <Badge className="bg-green-100 text-green-800">Ativa</Badge>
                  ) : (
                    <Badge variant="destructive">Inativa</Badge>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center text-gray-600">
                    <User className="mr-2 h-4 w-4" />
                    <span>{pacientesMap?.[prescricao.pacienteId] || "Paciente"}</span>
                  </div>

                  <div className="flex items-center text-gray-600">
                    <Clock className="mr-2 h-4 w-4" />
                    <span>{prescricao.frequencia}</span>
                  </div>

                  <div className="flex items-center text-gray-600">
                    <Calendar className="mr-2 h-4 w-4" />
                    <span>
                      {formatDate(prescricao.dataInicio)}
                      {prescricao.dataFim && ` - ${formatDate(prescricao.dataFim)}`}
                    </span>
                  </div>
                </div>

                {/* Duração */}
                <div className="rounded-md bg-blue-50 border border-blue-200 p-2">
                  <p className="text-xs font-medium text-blue-800">
                    📅 Duração: {prescricao.duracaoTratamento}
                  </p>
                </div>

                {prescricao.aplicacoesPlanejadas && prescricao.aplicacoesPlanejadas.length > 0 && (
                  <div className="rounded-md bg-purple-50 border border-purple-200 p-2">
                    <p className="text-xs font-medium text-purple-800">
                      📋 {prescricao.aplicacoesPlanejadas.length} aplicação
                      {prescricao.aplicacoesPlanejadas.length > 1 ? "s" : ""} planejada
                      {prescricao.aplicacoesPlanejadas.length > 1 ? "s" : ""}
                    </p>
                    {(() => {
                      const [nextAplicacao] = [...prescricao.aplicacoesPlanejadas].sort(
                        (a, b) =>
                          new Date(a.dataPrevista).getTime() - new Date(b.dataPrevista).getTime()
                      );
                      return (
                        <p className="text-[11px] text-purple-700">
                          Próxima: {nextAplicacao.intervalo} • {nextAplicacao.dose} •{" "}
                          {formatDate(nextAplicacao.dataPrevista, "dd/MM HH:mm")}
                        </p>
                      );
                    })()}
                  </div>
                )}

                {/* Observações */}
                {prescricao.observacoes && (
                  <div className="rounded-md bg-yellow-50 border border-yellow-200 p-2">
                    <p className="text-xs text-yellow-800">
                      💡 {prescricao.observacoes}
                    </p>
                  </div>
                )}

                {/* Ações */}
                <div className="flex items-center justify-between border-t pt-3">
                  <div className="flex space-x-1">
                    <Link href={`/prescricoes/${prescricao.id}`}>
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>

                  {prescricao.ativa && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        handleDesativar(
                          prescricao.id,
                          pacientesMap?.[prescricao.pacienteId] || "paciente"
                        )
                      }
                      disabled={desativarMutation.isPending}
                    >
                      <Ban className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <Pill className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">
              Nenhuma prescrição encontrada
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              {searchTerm
                ? "Tente ajustar os filtros de busca"
                : "Comece criando uma nova prescrição"}
            </p>
            {!searchTerm && (
              <Link href="/prescricoes/novo">
                <Button className="mt-4">
                  <Plus className="mr-2 h-4 w-4" />
                  Nova Prescrição
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      )}

      {/* Estatísticas */}
      {prescricoes && prescricoes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Estatísticas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              <div>
                <p className="text-sm text-gray-600">Total</p>
                <p className="text-2xl font-bold">{prescricoes.length}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Ativas</p>
                <p className="text-2xl font-bold text-green-600">
                  {prescricoes.filter((p) => p.ativa).length}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Inativas</p>
                <p className="text-2xl font-bold text-gray-400">
                  {prescricoes.filter((p) => !p.ativa).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Diálogo de Confirmação */}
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
