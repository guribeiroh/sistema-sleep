"use client";

import { useState } from "react";
import Link from "next/link";
import { useMedicamentos, useDeleteMedicamento } from "@/hooks/useMedicamentos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Pill, Edit, Eye, Trash2, AlertTriangle } from "lucide-react";
import { CategoriaRisco } from "@/types";

export default function MedicamentosPage() {
  const [showInactive, setShowInactive] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const { data: medicamentos, isLoading } = useMedicamentos(showInactive ? undefined : true);
  const deleteMutation = useDeleteMedicamento();

  const filteredMedicamentos = medicamentos?.filter((m) => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      m.nome.toLowerCase().includes(search) ||
      m.nomeGenerico?.toLowerCase().includes(search) ||
      m.laboratorio.toLowerCase().includes(search)
    );
  });

  const getRiscoColor = (risco: CategoriaRisco) => {
    switch (risco) {
      case CategoriaRisco.ALTO:
        return "destructive";
      case CategoriaRisco.MEDIO:
        return "warning";
      default:
        return "secondary";
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Tem certeza que deseja desativar este medicamento?")) {
      await deleteMutation.mutateAsync(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Medicamentos</h1>
          <p className="text-gray-600">Catálogo de medicamentos injetáveis</p>
        </div>
        <Link href="/estoque/medicamentos/novo">
          <Button size="lg">
            <Plus className="mr-2 h-5 w-5" />
            Novo Medicamento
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
                placeholder="Buscar por nome, genérico ou laboratório..."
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

      {/* Lista de Medicamentos */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="mt-4 text-gray-600">Carregando medicamentos...</p>
        </div>
      ) : filteredMedicamentos && filteredMedicamentos.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredMedicamentos.map((medicamento) => (
            <Card
              key={medicamento.id}
              className={`transition-all hover:shadow-lg ${
                !medicamento.ativo ? "opacity-60" : ""
              } ${medicamento.medicamentoLASA ? "border-l-4 border-l-warning" : ""}`}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Pill className="h-5 w-5" />
                      {medicamento.nome}
                    </CardTitle>
                    {medicamento.nomeGenerico && (
                      <p className="text-sm text-gray-500 mt-1">{medicamento.nomeGenerico}</p>
                    )}
                  </div>
                  {!medicamento.ativo && <Badge variant="destructive">Inativo</Badge>}
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="space-y-2 text-sm">
                  <p className="font-medium text-gray-700">{medicamento.laboratorio}</p>
                  <p className="text-gray-600">{medicamento.apresentacao}</p>

                  <div className="flex items-center gap-2">
                    <Badge variant={getRiscoColor(medicamento.categoriaRisco)}>
                      {medicamento.categoriaRisco === CategoriaRisco.ALTO
                        ? "Alto Risco"
                        : medicamento.categoriaRisco === CategoriaRisco.MEDIO
                          ? "Médio Risco"
                          : "Baixo Risco"}
                    </Badge>
                    {medicamento.medicamentoLASA && (
                      <Badge variant="warning">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        LASA
                      </Badge>
                    )}
                  </div>

                  <div className="text-xs text-gray-600">
                    <p>
                      Temperatura: {medicamento.temperaturaArmazenamento.min}°C a{" "}
                      {medicamento.temperaturaArmazenamento.max}°C
                    </p>
                    <p>Vias: {medicamento.viasAdministracao.join(", ")}</p>
                  </div>

                  {medicamento.exigeDiluicao && (
                    <div className="rounded-md bg-blue-50 border border-blue-200 p-2">
                      <p className="text-xs font-medium text-blue-900">
                        ⚗️ Exige diluição antes da aplicação
                      </p>
                    </div>
                  )}
                </div>

                {/* Ações */}
                <div className="flex items-center justify-between border-t pt-3">
                  <div className="flex space-x-1">
                    <Link href={`/estoque/medicamentos/${medicamento.id}`}>
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link href={`/estoque/medicamentos/${medicamento.id}/editar`}>
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>

                  {medicamento.ativo && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(medicamento.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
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
              Nenhum medicamento encontrado
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              {searchTerm
                ? "Tente ajustar os filtros de busca"
                : "Comece cadastrando seu primeiro medicamento"}
            </p>
            {!searchTerm && (
              <Link href="/estoque/medicamentos/novo">
                <Button className="mt-4">
                  <Plus className="mr-2 h-4 w-4" />
                  Novo Medicamento
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      )}

      {/* Estatísticas */}
      {medicamentos && medicamentos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Estatísticas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div>
                <p className="text-sm text-gray-600">Total</p>
                <p className="text-2xl font-bold">{medicamentos.length}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Alto Risco</p>
                <p className="text-2xl font-bold text-destructive">
                  {medicamentos.filter((m) => m.categoriaRisco === CategoriaRisco.ALTO).length}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">LASA</p>
                <p className="text-2xl font-bold text-warning">
                  {medicamentos.filter((m) => m.medicamentoLASA).length}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Exigem Diluição</p>
                <p className="text-2xl font-bold text-blue-600">
                  {medicamentos.filter((m) => m.exigeDiluicao).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
