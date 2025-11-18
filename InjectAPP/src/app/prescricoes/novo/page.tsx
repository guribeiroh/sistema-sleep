"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

import { PrescricaoForm } from "@/components/forms/PrescricaoForm";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useMedicamentos } from "@/hooks/useMedicamentos";
import { usePacientes } from "@/hooks/usePacientes";
import { useCreatePrescricao } from "@/hooks/usePrescricoes";
import { PrescricaoInput } from "@/lib/validations/schemas";

function LoadingState() {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="text-center">
        <div className="mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
        <p className="text-gray-600">Carregando dados para nova prescrição...</p>
      </div>
    </div>
  );
}

export default function NovaPrescricaoPage() {
  const router = useRouter();
  const { user } = useAuth();
  const createPrescricao = useCreatePrescricao();
  const { data: pacientes, isLoading: loadingPacientes } = usePacientes(true);
  const { data: medicamentos, isLoading: loadingMedicamentos } = useMedicamentos(true);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (values: PrescricaoInput) => {
    if (!user) {
      toast.error("Você precisa estar logado para criar uma prescrição.");
      return;
    }

    setFormError(null);
    try {
      await createPrescricao.mutateAsync({
        ...values,
        medicoId: user.id,
        ativa: true,
      });

      toast.success("Prescrição criada com sucesso!", {
        description: "Você será redirecionado para a lista de prescrições.",
      });
      router.push("/prescricoes");
    } catch (error) {
      console.error("Erro ao criar prescrição:", error);
      setFormError(
        error instanceof Error ? error.message : "Não foi possível criar a prescrição. Tente novamente."
      );
      toast.error("Erro ao criar prescrição", {
        description: "Não foi possível criar a prescrição. Tente novamente.",
      });
    }
  };

  if (loadingPacientes || loadingMedicamentos) {
    return <LoadingState />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/prescricoes">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Nova Prescrição</h1>
          <p className="text-gray-600">Preencha os dados clínicos e vincule paciente e medicamento.</p>
        </div>
      </div>

      <PrescricaoForm
        pacientes={pacientes}
        medicamentos={medicamentos}
        onSubmit={handleSubmit}
        isSubmitting={createPrescricao.isPending}
        error={formError}
        submitLabel="Criar prescrição"
      />
    </div>
  );
}


