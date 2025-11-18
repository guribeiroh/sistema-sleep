"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Edit,
  Thermometer,
  AlertTriangle,
  ClipboardList,
  Printer,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMedicamento } from "@/hooks/useMedicamentos";
import { formatDate } from "@/lib/utils";
import { CategoriaRisco, ViaAdministracao } from "@/types";

const viaLabels: Record<ViaAdministracao, string> = {
  [ViaAdministracao.INTRAMUSCULAR]: "Intramuscular",
  [ViaAdministracao.SUBCUTANEA]: "Subcutânea",
  [ViaAdministracao.INTRAVENOSA]: "Intravenosa",
  [ViaAdministracao.INTRADERMICA]: "Intradérmica",
  [ViaAdministracao.ORAL]: "Via Oral",
};

const riscoInfo: Record<
  CategoriaRisco,
  { label: string; variant: "success" | "warning" | "destructive" }
> = {
  [CategoriaRisco.BAIXO]: { label: "Baixo risco", variant: "success" },
  [CategoriaRisco.MEDIO]: { label: "Médio risco", variant: "warning" },
  [CategoriaRisco.ALTO]: { label: "Alto risco", variant: "destructive" },
};

function LoadingState() {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="text-center">
        <div className="mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
        <p className="text-gray-600">Carregando medicamento...</p>
      </div>
    </div>
  );
}

function NotFoundState() {
  return (
    <div className="text-center py-12">
      <ClipboardList className="mx-auto h-12 w-12 text-gray-400" />
      <h3 className="mt-4 text-lg font-medium text-gray-900">Medicamento não encontrado</h3>
      <p className="mt-2 text-sm text-gray-500">
        O medicamento solicitado não existe ou foi removido.
      </p>
      <Link href="/estoque/medicamentos">
        <Button className="mt-4">Voltar para medicamentos</Button>
      </Link>
    </div>
  );
}

export default function MedicamentoDetalhesPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const { data: medicamento, isLoading } = useMedicamento(id);

  if (isLoading) {
    return <LoadingState />;
  }

  if (!medicamento) {
    return <NotFoundState />;
  }

  const risk = riscoInfo[medicamento.categoriaRisco];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/estoque/medicamentos">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{medicamento.nome}</h1>
            {medicamento.nomeGenerico && (
              <p className="text-sm text-gray-500">{medicamento.nomeGenerico}</p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={medicamento.ativo ? "success" : "destructive"}>
            {medicamento.ativo ? "Ativo" : "Inativo"}
          </Badge>
          <Badge variant={risk.variant}>{risk.label}</Badge>
          {medicamento.medicamentoLASA && <Badge variant="warning">LASA</Badge>}
          <Link href={`/estoque/medicamentos/${id}/editar`}>
            <Button variant="secondary">
              <Edit className="mr-2 h-4 w-4" />
              Editar
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Informações básicas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-gray-700">
            <p>
              <span className="font-medium text-gray-900">Laboratório:</span> {medicamento.laboratorio}
            </p>
            <p>
              <span className="font-medium text-gray-900">Apresentação:</span> {medicamento.apresentacao}
            </p>
            {medicamento.codigoBarras && (
              <p>
                <span className="font-medium text-gray-900">Código de barras:</span>{" "}
                {medicamento.codigoBarras}
              </p>
            )}
            {medicamento.bula && (
              <p>
                <span className="font-medium text-gray-900">Bula:</span>{" "}
                <a
                  href={medicamento.bula}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary underline"
                >
                  Abrir bula
                </a>
              </p>
            )}
            <p>
              <span className="font-medium text-gray-900">Vias permitidas:</span>{" "}
              {medicamento.viasAdministracao.map((via) => viaLabels[via]).join(", ")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Administração</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-gray-700">
            <p>
              <span className="font-medium text-gray-900">Categoria de risco:</span> {risk.label}
            </p>
            <p className="flex items-center gap-2">
              <Thermometer className="h-4 w-4 text-primary" />
              Temperatura:{" "}
              {medicamento.temperaturaArmazenamento.min}°C a{" "}
              {medicamento.temperaturaArmazenamento.max}°C
            </p>
            <p>
              <span className="font-medium text-gray-900">Diluído antes?</span>{" "}
              {medicamento.exigeDiluicao ? "Sim" : "Não"}
            </p>
            {medicamento.exigeDiluicao && medicamento.diluicaoInfo && (
              <div className="rounded-lg border border-dashed border-primary/40 p-3">
                <p>
                  <span className="font-medium text-gray-900">Diluente:</span>{" "}
                  {medicamento.diluicaoInfo.diluente}
                </p>
                <p>
                  <span className="font-medium text-gray-900">Proporção:</span>{" "}
                  {medicamento.diluicaoInfo.proporcao}
                </p>
                {medicamento.diluicaoInfo.observacoes && (
                  <p>
                    <span className="font-medium text-gray-900">Observações:</span>{" "}
                    {medicamento.diluicaoInfo.observacoes}
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Guias de aplicação</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-gray-700">
            {medicamento.guiasAplicacao && medicamento.guiasAplicacao.length > 0 ? (
              medicamento.guiasAplicacao.map((guia, index) => (
                <div key={index} className="rounded-lg border border-slate-200 p-4">
                  <p className="font-semibold text-slate-900">Dose: {guia.dose}</p>
                  <p>Seringa: {guia.seringa}</p>
                  <p>Volume retirado: {guia.volumeRetirado}</p>
                  {guia.observacoes && <p>Obs: {guia.observacoes}</p>}
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500">Nenhuma guia cadastrada.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Informações adicionais</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-gray-700">
            {medicamento.observacoes ? (
              <p>{medicamento.observacoes}</p>
            ) : (
              <p className="text-sm text-gray-500">Sem observações registradas.</p>
            )}
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Criado em</p>
              <p>{formatDate(medicamento.createdAt)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Atualizado em</p>
              <p>{formatDate(medicamento.updatedAt)}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


