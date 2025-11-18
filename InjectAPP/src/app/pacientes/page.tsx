"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePacientes, useDeletePaciente, useReativarPaciente } from "@/hooks/usePacientes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import {
  Plus,
  Search,
  User,
  Phone,
  Mail,
  Calendar,
  Trash2,
  Edit,
  Eye,
  RefreshCw,
  DollarSign,
} from "lucide-react";
import { formatCPF, formatPhone, calculateAge, formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { useConfirm } from "@/hooks/useConfirm";

export default function PacientesPage() {
  const router = useRouter();
  const [showInactive, setShowInactive] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const { confirm, confirmState, handleCancel } = useConfirm();

  const { data: pacientes, isLoading } = usePacientes(showInactive ? undefined : true);
  const deleteMutation = useDeletePaciente();
  const reativarMutation = useReativarPaciente();

  const filteredPacientes = pacientes?.filter((p) => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      p.nome.toLowerCase().includes(search) ||
      p.sobrenome.toLowerCase().includes(search) ||
      p.cpf.includes(searchTerm)
    );
  });

  const handleDelete = async (id: string, nome: string) => {
    const confirmed = await confirm({
      title: "Desativar Paciente",
      description: `Tem certeza que deseja desativar o paciente ${nome}? Esta ação pode ser revertida posteriormente.`,
      confirmText: "Sim, desativar",
      cancelText: "Cancelar",
      variant: "destructive",
    });

    if (confirmed) {
      try {
        await deleteMutation.mutateAsync(id);
        toast.success("Paciente desativado", {
          description: `${nome} foi desativado com sucesso.`,
        });
      } catch (error) {
        toast.error("Erro ao desativar", {
          description: "Não foi possível desativar o paciente. Tente novamente.",
        });
      }
    }
  };

  const handleReativar = async (id: string, nome: string) => {
    try {
      await reativarMutation.mutateAsync(id);
      toast.success("Paciente reativado", {
        description: `${nome} foi reativado com sucesso.`,
      });
    } catch (error) {
      toast.error("Erro ao reativar", {
        description: "Não foi possível reativar o paciente. Tente novamente.",
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Pacientes</h1>
          <p className="text-gray-600">Gerencie o cadastro de pacientes</p>
        </div>
        <Link href="/pacientes/novo">
          <Button size="lg">
            <Plus className="mr-2 h-5 w-5" />
            Novo Paciente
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
                placeholder="Buscar por nome ou CPF..."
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
                <span>Mostrar inativos</span>
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Pacientes */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="mt-4 text-gray-600">Carregando pacientes...</p>
        </div>
      ) : filteredPacientes && filteredPacientes.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredPacientes.map((paciente) => (
            <Card
              key={paciente.id}
              className={`transition-all hover:shadow-lg ${!paciente.ativo ? "opacity-60" : ""}`}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    {paciente.foto ? (
                      <img
                        src={paciente.foto}
                        alt={paciente.nome}
                        className="h-12 w-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-primary">
                        <User className="h-6 w-6" />
                      </div>
                    )}
                    <div>
                      <CardTitle className="text-lg">
                        {paciente.nome} {paciente.sobrenome}
                      </CardTitle>
                      <p className="text-sm text-gray-500">
                        {calculateAge(paciente.dataNascimento)} anos
                      </p>
                    </div>
                  </div>
                  {!paciente.ativo && <Badge variant="destructive">Inativo</Badge>}
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center text-gray-600">
                    <User className="mr-2 h-4 w-4" />
                    <span>{formatCPF(paciente.cpf)}</span>
                  </div>

                  <div className="flex items-center text-gray-600">
                    <Phone className="mr-2 h-4 w-4" />
                    <span>{formatPhone(paciente.telefone)}</span>
                  </div>

                  {paciente.email && (
                    <div className="flex items-center text-gray-600">
                      <Mail className="mr-2 h-4 w-4" />
                      <span className="truncate">{paciente.email}</span>
                    </div>
                  )}

                  <div className="flex items-center text-gray-600">
                    <Calendar className="mr-2 h-4 w-4" />
                    <span>{formatDate(paciente.dataNascimento)}</span>
                  </div>
                </div>

                {/* Alertas */}
                {paciente.alergias.length > 0 && (
                  <div className="rounded-md bg-warning/10 border border-warning/20 p-2">
                    <p className="text-xs font-medium text-warning">
                      ⚠️ {paciente.alergias.length} alergia(s) registrada(s)
                    </p>
                  </div>
                )}

                {/* Ações */}
                <div className="flex items-center justify-between border-t pt-3">
                  <div className="flex space-x-1">
                    <Link href={`/pacientes/${paciente.id}`}>
                      <Button variant="outline" size="sm" title="Ver detalhes">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link href={`/pacientes/${paciente.id}/editar`}>
                      <Button variant="outline" size="sm" title="Editar">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link href={`/pacientes/${paciente.id}/financeiro`}>
                      <Button variant="outline" size="sm" title="Financeiro">
                        <DollarSign className="h-4 w-4 text-green-600" />
                      </Button>
                    </Link>
                  </div>

                  {paciente.ativo ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(paciente.id, `${paciente.nome} ${paciente.sobrenome}`)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleReativar(paciente.id, `${paciente.nome} ${paciente.sobrenome}`)}
                      disabled={reativarMutation.isPending}
                    >
                      <RefreshCw className="h-4 w-4 text-success" />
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
            <User className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">Nenhum paciente encontrado</h3>
            <p className="mt-2 text-sm text-gray-500">
              {searchTerm
                ? "Tente ajustar os filtros de busca"
                : "Comece cadastrando seu primeiro paciente"}
            </p>
            {!searchTerm && (
              <Link href="/pacientes/novo">
                <Button className="mt-4">
                  <Plus className="mr-2 h-4 w-4" />
                  Novo Paciente
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      )}

      {/* Estatísticas */}
      {pacientes && pacientes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Estatísticas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div>
                <p className="text-sm text-gray-600">Total de Pacientes</p>
                <p className="text-2xl font-bold">{pacientes.length}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Ativos</p>
                <p className="text-2xl font-bold text-success">
                  {pacientes.filter((p) => p.ativo).length}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Inativos</p>
                <p className="text-2xl font-bold text-gray-400">
                  {pacientes.filter((p) => !p.ativo).length}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Com Alergias</p>
                <p className="text-2xl font-bold text-warning">
                  {pacientes.filter((p) => p.alergias.length > 0).length}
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
