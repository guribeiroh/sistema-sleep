"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { usePaciente, useUpdatePaciente } from "@/hooks/usePacientes";
import { PacienteForm } from "@/components/forms/PacienteForm";
import { Button } from "@/components/ui/button";
import type { PacienteInput } from "@/lib/validations/schemas";

export default function EditarPacientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [error, setError] = useState<string>("");

  const { data: paciente, isLoading } = usePaciente(id);
  const updateMutation = useUpdatePaciente();

  const handleSubmit = async (data: PacienteInput) => {
    try {
      setError("");
      await updateMutation.mutateAsync({ id, data: data as any });
      router.push(`/pacientes/${id}`);
    } catch (err: any) {
      setError(err.message || "Erro ao atualizar paciente");
    }
  };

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
        <h3 className="text-lg font-medium">Paciente não encontrado</h3>
        <Link href="/pacientes">
          <Button className="mt-4">Voltar para Pacientes</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Link href={`/pacientes/${id}`}>
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Editar Paciente</h1>
          <p className="text-gray-600">
            {paciente.nome} {paciente.sobrenome}
          </p>
        </div>
      </div>

      {/* Formulário */}
      <PacienteForm
        defaultValues={paciente}
        onSubmit={handleSubmit}
        isLoading={updateMutation.isPending}
        error={error}
      />
    </div>
  );
}
