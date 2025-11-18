"use client";
import Link from "next/link";
import { usePaciente } from "@/hooks/usePacientes";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Edit,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  AlertTriangle,
  FileText,
  QrCode,
  DollarSign,
} from "lucide-react";
import { formatCPF, formatPhone, formatCEP, calculateAge, formatDate } from "@/lib/utils";
import { SaldoPacienteCard } from "@/components/financeiro/SaldoPacienteCard";

export default function PacienteDetalhesPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const { data: paciente, isLoading } = usePaciente(id);

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="text-gray-600">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!paciente) {
    return (
      <div className="text-center py-12">
        <User className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-4 text-lg font-medium">Paciente não encontrado</h3>
        <Link href="/pacientes">
          <Button className="mt-4">Voltar para Pacientes</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/pacientes">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {paciente.nome} {paciente.sobrenome}
            </h1>
            <p className="text-gray-600">
              {calculateAge(new Date(paciente.dataNascimento))} anos • {formatCPF(paciente.cpf)}
            </p>
          </div>
          {!paciente.ativo && <Badge variant="destructive">Inativo</Badge>}
        </div>
        <Link href={`/pacientes/${id}/editar`}>
          <Button>
            <Edit className="mr-2 h-4 w-4" />
            Editar
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Coluna Principal */}
        <div className="space-y-6 md:col-span-2">
          {/* Dados Pessoais */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Dados Pessoais
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">Nome Completo</p>
                  <p className="text-base">
                    {paciente.nome} {paciente.sobrenome}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">CPF</p>
                  <p className="text-base">{formatCPF(paciente.cpf)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Data de Nascimento</p>
                  <p className="text-base">
                    {formatDate(new Date(paciente.dataNascimento))} (
                    {calculateAge(new Date(paciente.dataNascimento))} anos)
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Telefone</p>
                  <p className="text-base">{formatPhone(paciente.telefone)}</p>
                </div>
                {paciente.email && (
                  <div className="col-span-2">
                    <p className="text-sm font-medium text-gray-500">Email</p>
                    <p className="text-base">{paciente.email}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Endereço */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Endereço
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-base">
                {paciente.endereco.logradouro}, {paciente.endereco.numero}
                {paciente.endereco.complemento && ` - ${paciente.endereco.complemento}`}
              </p>
              <p className="text-base">
                {paciente.endereco.bairro} - {paciente.endereco.cidade}/{paciente.endereco.estado}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                CEP: {formatCEP(paciente.endereco.cep)}
              </p>
            </CardContent>
          </Card>

          {/* Alergias */}
          {paciente.alergias.length > 0 && (
            <Card className="border-warning">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-warning">
                  <AlertTriangle className="h-5 w-5" />
                  Alergias ({paciente.alergias.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {paciente.alergias.map((alergia, index) => (
                  <div key={index} className="rounded-lg border border-warning/20 bg-warning/10 p-3">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-medium">{alergia.substancia}</p>
                      <Badge
                        variant={
                          alergia.gravidade === "grave"
                            ? "destructive"
                            : alergia.gravidade === "moderada"
                              ? "warning"
                              : "secondary"
                        }
                      >
                        {alergia.gravidade}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600">Tipo: {alergia.tipo}</p>
                    {alergia.observacoes && (
                      <p className="text-sm text-gray-600 mt-1">{alergia.observacoes}</p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Comorbidades */}
          {paciente.comorbidades.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Comorbidades ({paciente.comorbidades.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {paciente.comorbidades.map((comorbidade, index) => (
                  <div key={index} className="rounded-lg border p-3">
                    <p className="font-medium">{comorbidade.condicao}</p>
                    <p className="text-sm text-gray-600">
                      Diagnosticado em: {formatDate(new Date(comorbidade.diagnosticadoEm))}
                    </p>
                    {comorbidade.observacoes && (
                      <p className="text-sm text-gray-600 mt-1">{comorbidade.observacoes}</p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Observações */}
          {paciente.observacoes && (
            <Card>
              <CardHeader>
                <CardTitle>Observações Gerais</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 whitespace-pre-wrap">{paciente.observacoes}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Coluna Lateral */}
        <div className="space-y-6">
          {/* Card Financeiro */}
          <SaldoPacienteCard
            pacienteId={id}
            pacienteNome={`${paciente.nome} ${paciente.sobrenome}`}
            compact={true}
          />

          {/* QR Code */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <QrCode className="h-4 w-4" />
                QR Code do Paciente
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg border p-4 text-center">
                <div className="mx-auto h-48 w-48 bg-gray-100 flex items-center justify-center">
                  <QrCode className="h-12 w-12 text-gray-400" />
                  <p className="text-xs text-gray-500 mt-2">QR Code será gerado aqui</p>
                </div>
                <p className="mt-3 text-xs text-gray-500">
                  Use este QR Code para identificação rápida durante aplicações
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Histórico */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Histórico de Aplicações</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-center text-sm text-gray-500 py-4">
                Nenhuma aplicação registrada
              </p>
            </CardContent>
          </Card>

          {/* Informações do Sistema */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Informações do Sistema</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-gray-600">
              <div>
                <p className="font-medium">Cadastrado em:</p>
                <p>{formatDate(new Date(paciente.createdAt.toDate()))}</p>
              </div>
              <div>
                <p className="font-medium">Última atualização:</p>
                <p>{formatDate(new Date(paciente.updatedAt.toDate()))}</p>
              </div>
              <div>
                <p className="font-medium">Status:</p>
                <Badge variant={paciente.ativo ? "success" : "destructive"} className="text-xs">
                  {paciente.ativo ? "Ativo" : "Inativo"}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
