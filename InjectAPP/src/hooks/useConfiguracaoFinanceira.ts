import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { DespesaFixa, MeioPagamento } from "@/types";
import { toast } from "sonner";

const DESPESAS_FIXAS_COLLECTION = "despesas_fixas";
const MEIOS_PAGAMENTO_COLLECTION = "meios_pagamento";

// ==================== DESPESAS FIXAS ====================

/**
 * Hook para listar todas as despesas fixas
 */
export function useDespesasFixas(apenasAtivas?: boolean) {
  return useQuery({
    queryKey: ["despesas-fixas", apenasAtivas],
    queryFn: async () => {
      let q = query(
        collection(db, DESPESAS_FIXAS_COLLECTION),
        orderBy("nome", "asc")
      );

      const snapshot = await getDocs(q);
      let despesas = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as DespesaFixa[];

      if (apenasAtivas) {
        despesas = despesas.filter((d) => d.ativa);
      }

      return despesas;
    },
  });
}

/**
 * Hook para buscar uma despesa fixa específica
 */
export function useDespesaFixa(id: string | null) {
  return useQuery({
    queryKey: ["despesa-fixa", id],
    queryFn: async () => {
      if (!id) return null;

      const docRef = doc(db, DESPESAS_FIXAS_COLLECTION, id);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error("Despesa fixa não encontrada");
      }

      return {
        id: docSnap.id,
        ...docSnap.data(),
      } as DespesaFixa;
    },
    enabled: !!id,
  });
}

/**
 * Hook para criar uma despesa fixa
 */
export function useCreateDespesaFixa() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<DespesaFixa, "id" | "createdAt" | "updatedAt">) => {
      const despesaData = {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, DESPESAS_FIXAS_COLLECTION), despesaData);
      return docRef.id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["despesas-fixas"] });
      toast.success("Despesa fixa criada com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao criar despesa fixa:", error);
      toast.error("Erro ao criar despesa fixa");
    },
  });
}

/**
 * Hook para atualizar uma despesa fixa
 */
export function useUpdateDespesaFixa() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<DespesaFixa>;
    }) => {
      const docRef = doc(db, DESPESAS_FIXAS_COLLECTION, id);
      await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp(),
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["despesas-fixas"] });
      queryClient.invalidateQueries({ queryKey: ["despesa-fixa", variables.id] });
      toast.success("Despesa fixa atualizada com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao atualizar despesa fixa:", error);
      toast.error("Erro ao atualizar despesa fixa");
    },
  });
}

/**
 * Hook para deletar uma despesa fixa
 */
export function useDeleteDespesaFixa() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const docRef = doc(db, DESPESAS_FIXAS_COLLECTION, id);
      await deleteDoc(docRef);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["despesas-fixas"] });
      toast.success("Despesa fixa removida com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao remover despesa fixa:", error);
      toast.error("Erro ao remover despesa fixa");
    },
  });
}

// ==================== MEIOS DE PAGAMENTO ====================

/**
 * Hook para listar todos os meios de pagamento
 */
export function useMeiosPagamento(apenasAtivos?: boolean) {
  return useQuery({
    queryKey: ["meios-pagamento", apenasAtivos],
    queryFn: async () => {
      let q = query(
        collection(db, MEIOS_PAGAMENTO_COLLECTION),
        orderBy("nome", "asc")
      );

      const snapshot = await getDocs(q);
      let meios = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as MeioPagamento[];

      if (apenasAtivos) {
        meios = meios.filter((m) => m.ativo);
      }

      return meios;
    },
  });
}

/**
 * Hook para buscar um meio de pagamento específico
 */
export function useMeioPagamento(id: string | null) {
  return useQuery({
    queryKey: ["meio-pagamento", id],
    queryFn: async () => {
      if (!id) return null;

      const docRef = doc(db, MEIOS_PAGAMENTO_COLLECTION, id);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error("Meio de pagamento não encontrado");
      }

      return {
        id: docSnap.id,
        ...docSnap.data(),
      } as MeioPagamento;
    },
    enabled: !!id,
  });
}

/**
 * Hook para criar um meio de pagamento
 */
export function useCreateMeioPagamento() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<MeioPagamento, "id" | "createdAt" | "updatedAt">) => {
      const meioData = {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, MEIOS_PAGAMENTO_COLLECTION), meioData);
      return docRef.id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meios-pagamento"] });
      toast.success("Meio de pagamento criado com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao criar meio de pagamento:", error);
      toast.error("Erro ao criar meio de pagamento");
    },
  });
}

/**
 * Hook para atualizar um meio de pagamento
 */
export function useUpdateMeioPagamento() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<MeioPagamento>;
    }) => {
      const docRef = doc(db, MEIOS_PAGAMENTO_COLLECTION, id);
      await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp(),
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["meios-pagamento"] });
      queryClient.invalidateQueries({ queryKey: ["meio-pagamento", variables.id] });
      toast.success("Meio de pagamento atualizado com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao atualizar meio de pagamento:", error);
      toast.error("Erro ao atualizar meio de pagamento");
    },
  });
}

/**
 * Hook para deletar um meio de pagamento
 */
export function useDeleteMeioPagamento() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const docRef = doc(db, MEIOS_PAGAMENTO_COLLECTION, id);
      await deleteDoc(docRef);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meios-pagamento"] });
      toast.success("Meio de pagamento removido com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao remover meio de pagamento:", error);
      toast.error("Erro ao remover meio de pagamento");
    },
  });
}

/**
 * Calcular valor líquido após taxas
 */
export function calcularValorLiquido(valorBruto: number, meio: MeioPagamento): number {
  const taxaPercentual = (valorBruto * meio.taxaPercentual) / 100;
  const taxaFixa = meio.taxaFixa || 0;
  return valorBruto - taxaPercentual - taxaFixa;
}

/**
 * Calcular taxa total
 */
export function calcularTaxaTotal(valorBruto: number, meio: MeioPagamento): number {
  const taxaPercentual = (valorBruto * meio.taxaPercentual) / 100;
  const taxaFixa = meio.taxaFixa || 0;
  return taxaPercentual + taxaFixa;
}
