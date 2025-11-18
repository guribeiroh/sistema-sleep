"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

import { PrescricaoForm } from "@/components/forms/PrescricaoForm";
import { Button } from "@/components/ui/button";
import { useMedicamentos } from "@/hooks/useMedicamentos";
import { usePacientes } from "@/hooks/usePacientes";
import { usePrescricao, useUpdatePrescricao } from "@/hooks/usePrescricoes";
import { PrescricaoInput } from "@/lib/validations/schemas";

function LoadingState() {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="text-center">
        <div className="mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
        <p className="text-gray-600">Carregando dados da prescrição...</p>
      </div>
    </div>
  );
}

function NotFoundState() {
  return (
    <div className="text-center py-12">
      <p className="text-lg font-medium text-gray-900">Prescrição não encontrada</p>
      <p className="mt-2 text-sm text-gray-500">
        Verifique se o endereço está correto ou volte para a lista.
      </p>
      <Link href="/prescricoes">
        <Button className="mt-4">Voltar para prescrições</Button>
      </Link>
    </div>
  );
}

export default function EditarPrescricaoPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const router = useRouter();
  const { data: prescricao, isLoading } = usePrescricao(id);
  const { data: pacientes, isLoading: loadingPacientes } = usePacientes(true);
  const { data: medicamentos, isLoading: loadingMedicamentos } = useMedicamentos(true);
  const updatePrescricao = useUpdatePrescricao();
  const [formError, setFormError] = useState<string | null>(null);

  if (isLoading || loadingPacientes || loadingMedicamentos) {
    return <LoadingState />;
  }

  if (!prescricao) {
    return <NotFoundState />;
  }

  const handleSubmit = async (values: PrescricaoInput) => {
    setFormError(null);
    try {
      await updatePrescricao.mutateAsync({
        id: prescricao.id,
        data: {
          ...values,
          dataFim: values.dataFim ?? null,
          observacoes: values.observacoes ?? "",
        },
      });

      toast.success("Prescrição atualizada!", {
        description: "As alterações foram salvas com sucesso.",
      });
      router.push(`/prescricoes/${prescricao.id}`);
    } catch (error) {
      console.error("Erro ao atualizar prescrição:", error);
      setFormError(
        error instanceof Error ? error.message : "Não foi possível atualizar a prescrição."
      );
      toast.error("Erro ao atualizar prescrição", {
        description: "Verifique os campos e tente novamente.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/prescricoes/${prescricao.id}`}>
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Editar Prescrição</h1>
          <p className="text-gray-600">
            Atualize dose, frequência ou datas desta prescrição.
          </p>
        </div>
      </div>

      <PrescricaoForm
        pacientes={pacientes}
        medicamentos={medicamentos}
        defaultValues={prescricao}
        onSubmit={handleSubmit}
        isSubmitting={updatePrescricao.isPending}
        error={formError}
        submitLabel="Salvar alterações"
      />
    </div>
  );
}


