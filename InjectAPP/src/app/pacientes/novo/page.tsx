"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useCreatePaciente } from "@/hooks/usePacientes";
import { PacienteForm } from "@/components/forms/PacienteForm";
import { Button } from "@/components/ui/button";
import type { PacienteInput } from "@/lib/validations/schemas";

export default function NovoPacientePage() {
  const router = useRouter();
  const [error, setError] = useState<string>("");
  const createMutation = useCreatePaciente();

  const handleSubmit = async (data: PacienteInput) => {
    try {
      setError("");
      await createMutation.mutateAsync(data as any);
      router.push("/pacientes");
    } catch (err: any) {
      setError(err.message || "Erro ao cadastrar paciente");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Link href="/pacientes">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Novo Paciente</h1>
          <p className="text-gray-600">Cadastre um novo paciente no sistema</p>
        </div>
      </div>

      {/* Formulário */}
      <PacienteForm
        onSubmit={handleSubmit}
        isLoading={createMutation.isPending}
        error={error}
      />
    </div>
  );
}
