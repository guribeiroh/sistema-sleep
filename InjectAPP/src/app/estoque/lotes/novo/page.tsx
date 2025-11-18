"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useCreateLote } from "@/hooks/useEstoque";
import { LoteForm } from "@/components/forms/LoteForm";
import { Button } from "@/components/ui/button";
import type { LoteInput } from "@/lib/validations/schemas";

export default function NovoLotePage() {
  const router = useRouter();
  const [error, setError] = useState<string>("");
  const createMutation = useCreateLote();

  const handleSubmit = async (data: LoteInput) => {
    try {
      setError("");
      await createMutation.mutateAsync(data as any);
      router.push("/estoque/lotes");
    } catch (err: any) {
      setError(err.message || "Erro ao registrar entrada de lote");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Link href="/estoque/lotes">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Entrada de Lote</h1>
          <p className="text-gray-600">Registre a entrada de um novo lote no estoque</p>
        </div>
      </div>

      <LoteForm onSubmit={handleSubmit} isLoading={createMutation.isPending} error={error} />
    </div>
  );
}
