import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { DebitoPaciente, ParcelaDebito, StatusDebito } from "@/types";
import { toast } from "sonner";

const COLLECTION = COLLECTIONS.DEBITOS;

// ==================== QUERIES ====================

/**
 * Hook para buscar débitos de um paciente específico
 */
export function useDebitosPaciente(pacienteId: string | null) {
  return useQuery({
    queryKey: ["debitos", "paciente", pacienteId],
    queryFn: async () => {
      if (!pacienteId) return [];

      const q = query(
        collection(db, COLLECTION),
        where("pacienteId", "==", pacienteId),
        orderBy("createdAt", "desc")
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as DebitoPaciente[];
    },
    enabled: !!pacienteId,
  });
}

/**
 * Hook para buscar débitos pendentes de um paciente
 */
export function useDebitosPendentes(pacienteId: string | null) {
  return useQuery({
    queryKey: ["debitos", "pendentes", pacienteId],
    queryFn: async () => {
      if (!pacienteId) return [];

      const q = query(
        collection(db, COLLECTION),
        where("pacienteId", "==", pacienteId),
        where("status", "in", ["pendente", "vencido", "parcial"]),
        orderBy("dataVencimento", "asc")
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as DebitoPaciente[];
    },
    enabled: !!pacienteId,
  });
}

/**
 * Hook para buscar um débito específico
 */
export function useDebito(id: string | null) {
  return useQuery({
    queryKey: ["debito", id],
    queryFn: async () => {
      if (!id) return null;

      const docRef = doc(db, COLLECTION, id);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error("Débito não encontrado");
      }

      return {
        id: docSnap.id,
        ...docSnap.data(),
      } as DebitoPaciente;
    },
    enabled: !!id,
  });
}

/**
 * Hook para buscar todos os débitos (para dashboard)
 */
export function useTodosDebitos(filtros?: {
  status?: StatusDebito[];
  dataInicio?: Date;
  dataFim?: Date;
}) {
  return useQuery({
    queryKey: ["debitos", "todos", filtros],
    queryFn: async () => {
      let q = query(collection(db, COLLECTION), orderBy("createdAt", "desc"));

      // Se tiver filtro de status
      if (filtros?.status && filtros.status.length > 0) {
        q = query(
          collection(db, COLLECTION),
          where("status", "in", filtros.status),
          orderBy("createdAt", "desc")
        );
      }

      const snapshot = await getDocs(q);
      let debitos = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as DebitoPaciente[];

      // Filtrar por data no cliente (se necessário)
      if (filtros?.dataInicio || filtros?.dataFim) {
        debitos = debitos.filter((debito) => {
          const dataVencimento = debito.dataVencimento instanceof Timestamp
            ? debito.dataVencimento.toDate()
            : new Date(debito.dataVencimento);

          if (filtros.dataInicio && dataVencimento < filtros.dataInicio) return false;
          if (filtros.dataFim && dataVencimento > filtros.dataFim) return false;
          return true;
        });
      }

      return debitos;
    },
  });
}

/**
 * Hook para buscar débitos vencidos
 */
export function useDebitosVencidos() {
  return useQuery({
    queryKey: ["debitos", "vencidos"],
    queryFn: async () => {
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);

      const q = query(
        collection(db, COLLECTION),
        where("status", "in", ["pendente", "parcial"]),
        orderBy("dataVencimento", "asc")
      );

      const snapshot = await getDocs(q);
      const debitos = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as DebitoPaciente[];

      // Filtrar apenas vencidos
      return debitos.filter((debito) => {
        const dataVencimento = debito.dataVencimento instanceof Timestamp
          ? debito.dataVencimento.toDate()
          : new Date(debito.dataVencimento);
        return dataVencimento < hoje;
      });
    },
  });
}

// ==================== MUTATIONS ====================

/**
 * Hook para criar um novo débito
 */
export function useCreateDebito() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<DebitoPaciente, "id" | "createdAt" | "updatedAt">) => {
      console.log("💾 Criando débito:", data);

      const debitoData = {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, COLLECTION), debitoData);
      console.log("✅ Débito criado com ID:", docRef.id);

      return docRef.id;
    },
    onSuccess: (id, variables) => {
      queryClient.invalidateQueries({ queryKey: ["debitos"] });
      queryClient.invalidateQueries({ queryKey: ["debitos", "paciente", variables.pacienteId] });
      toast.success("Débito criado com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao criar débito:", error);
      toast.error("Erro ao criar débito");
    },
  });
}

/**
 * Hook para atualizar um débito
 */
export function useUpdateDebito() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<DebitoPaciente>;
    }) => {
      const docRef = doc(db, COLLECTION, id);
      await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp(),
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["debitos"] });
      queryClient.invalidateQueries({ queryKey: ["debito", variables.id] });
      toast.success("Débito atualizado com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao atualizar débito:", error);
      toast.error("Erro ao atualizar débito");
    },
  });
}

/**
 * Hook para registrar pagamento de débito
 */
export function useRegistrarPagamento() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      valorPago,
      dataPagamento,
      formaPagamento,
      comprovante,
    }: {
      id: string;
      valorPago: number;
      dataPagamento: Date;
      formaPagamento?: string;
      comprovante?: string;
    }) => {
      const docRef = doc(db, COLLECTION, id);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error("Débito não encontrado");
      }

      const debito = docSnap.data() as DebitoPaciente;
      const novoValorPago = parseFloat((debito.valorPago + valorPago).toFixed(2));
      const novoValorPendente = parseFloat((debito.valorTotal - novoValorPago).toFixed(2));

      let novoStatus: StatusDebito;
      if (novoValorPendente <= 0) {
        novoStatus = "pago";
      } else if (novoValorPago > 0 && novoValorPendente > 0) {
        novoStatus = "parcial";
      } else {
        novoStatus = debito.status;
      }

      const comprovantes = comprovante
        ? [...(debito.comprovantes || []), comprovante]
        : debito.comprovantes;

      await updateDoc(docRef, {
        valorPago: novoValorPago,
        valorPendente: novoValorPendente,
        status: novoStatus,
        comprovantes,
        updatedAt: serverTimestamp(),
      });

      return { novoStatus, novoValorPago, novoValorPendente };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["debitos"] });
      queryClient.invalidateQueries({ queryKey: ["debito", variables.id] });
      toast.success("Pagamento registrado com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao registrar pagamento:", error);
      toast.error("Erro ao registrar pagamento");
    },
  });
}

/**
 * Hook para pagar parcela específica
 */
export function usePagarParcela() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      debitoId,
      parcelaId,
      dataPagamento,
      formaPagamento,
    }: {
      debitoId: string;
      parcelaId: string;
      dataPagamento: Date;
      formaPagamento?: string;
    }) => {
      const docRef = doc(db, COLLECTION, debitoId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error("Débito não encontrado");
      }

      const debito = docSnap.data() as DebitoPaciente;

      if (!debito.parcelas) {
        throw new Error("Débito não tem parcelas");
      }

      // Atualizar parcela
      const parcelas = debito.parcelas.map((p) => {
        if (p.id === parcelaId) {
          return {
            ...p,
            status: "pago" as StatusDebito,
            dataPagamento,
            formaPagamento,
          };
        }
        return p;
      });

      // Recalcular valores
      const valorPago = parcelas
        .filter((p) => p.status === "pago")
        .reduce((acc, p) => acc + p.valor, 0);

      const valorPendente = parseFloat((debito.valorTotal - valorPago).toFixed(2));

      // Verificar se todas foram pagas
      const todasPagas = parcelas.every((p) => p.status === "pago");
      const novoStatus: StatusDebito = todasPagas
        ? "pago"
        : valorPago > 0
        ? "parcial"
        : "pendente";

      await updateDoc(docRef, {
        parcelas,
        valorPago: parseFloat(valorPago.toFixed(2)),
        valorPendente,
        status: novoStatus,
        updatedAt: serverTimestamp(),
      });

      return { novoStatus, valorPago, valorPendente };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["debitos"] });
      queryClient.invalidateQueries({ queryKey: ["debito", variables.debitoId] });
      toast.success("Parcela paga com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao pagar parcela:", error);
      toast.error("Erro ao pagar parcela");
    },
  });
}

/**
 * Hook para cancelar débito
 */
export function useCancelarDebito() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, motivo }: { id: string; motivo?: string }) => {
      const docRef = doc(db, COLLECTION, id);
      await updateDoc(docRef, {
        status: "cancelado",
        observacoes: motivo || "",
        updatedAt: serverTimestamp(),
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["debitos"] });
      queryClient.invalidateQueries({ queryKey: ["debito", variables.id] });
      toast.success("Débito cancelado com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao cancelar débito:", error);
      toast.error("Erro ao cancelar débito");
    },
  });
}

/**
 * Hook para verificar e atualizar débitos vencidos
 */
export function useAtualizarDebitosVencidos() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);

      const q = query(
        collection(db, COLLECTION),
        where("status", "==", "pendente")
      );

      const snapshot = await getDocs(q);
      const updates: Promise<void>[] = [];

      snapshot.docs.forEach((docSnap) => {
        const debito = docSnap.data() as DebitoPaciente;
        const dataVencimento = debito.dataVencimento instanceof Timestamp
          ? debito.dataVencimento.toDate()
          : new Date(debito.dataVencimento);

        if (dataVencimento < hoje) {
          const docRef = doc(db, COLLECTION, docSnap.id);
          updates.push(
            updateDoc(docRef, {
              status: "vencido",
              updatedAt: serverTimestamp(),
            })
          );
        }
      });

      await Promise.all(updates);
      return updates.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ["debitos"] });
      if (count > 0) {
        toast.info(`${count} débito(s) marcado(s) como vencido(s)`);
      }
    },
  });
}
