"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { MedicamentoForm } from "@/components/forms/MedicamentoForm";
import { Button } from "@/components/ui/button";
import { useMedicamento, useUpdateMedicamento } from "@/hooks/useMedicamentos";
import type { MedicamentoInput } from "@/lib/validations/schemas";

function LoadingState() {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="text-center">
        <div className="mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
        <p className="text-gray-600">Carregando dados do medicamento...</p>
      </div>
    </div>
  );
}

function NotFoundState() {
  return (
    <div className="text-center py-12">
      <h3 className="mt-4 text-lg font-medium text-gray-900">Medicamento não encontrado</h3>
      <p className="mt-2 text-sm text-gray-500">
        Verifique se o endereço está correto ou volte para a lista de medicamentos.
      </p>
      <Link href="/estoque/medicamentos">
        <Button className="mt-4">Voltar para medicamentos</Button>
      </Link>
    </div>
  );
}

export default function EditarMedicamentoPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const router = useRouter();
  const { data: medicamento, isLoading } = useMedicamento(id);
  const updateMutation = useUpdateMedicamento();
  const [error, setError] = useState<string | null>(null);

  if (isLoading) {
    return <LoadingState />;
  }

  if (!medicamento) {
    return <NotFoundState />;
  }

  const handleSubmit = async (values: MedicamentoInput) => {
    setError(null);

    try {
      await updateMutation.mutateAsync({
        id,
        data: values,
      });
      router.push(`/estoque/medicamentos/${id}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao atualizar medicamento";
      setError(message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/estoque/medicamentos/${id}`}>
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Editar medicamento</h1>
          <p className="text-gray-600">Atualize as informações do medicamento no catálogo.</p>
        </div>
      </div>

      <MedicamentoForm
        defaultValues={medicamento}
        onSubmit={handleSubmit}
        isLoading={updateMutation.isPending}
        error={error ?? undefined}
      />
    </div>
  );
}


