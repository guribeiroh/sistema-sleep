"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useCreateMedicamento } from "@/hooks/useMedicamentos";
import { MedicamentoForm } from "@/components/forms/MedicamentoForm";
import { Button } from "@/components/ui/button";
import type { MedicamentoInput } from "@/lib/validations/schemas";

export default function NovoMedicamentoPage() {
  const router = useRouter();
  const [error, setError] = useState<string>("");
  const createMutation = useCreateMedicamento();

  const handleSubmit = async (data: MedicamentoInput) => {
    try {
      setError("");
      await createMutation.mutateAsync(data as any);
      router.push("/estoque/medicamentos");
    } catch (err: any) {
      setError(err.message || "Erro ao cadastrar medicamento");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Link href="/estoque/medicamentos">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Novo Medicamento</h1>
          <p className="text-gray-600">Cadastre um novo medicamento no catálogo</p>
        </div>
      </div>

      <MedicamentoForm
        onSubmit={handleSubmit}
        isLoading={createMutation.isPending}
        error={error}
      />
    </div>
  );
}
