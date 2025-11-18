import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  Timestamp,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { Lote, MovimentacaoEstoque } from "@/types";
import { createAuditLog } from "@/lib/firebase/firestore-helpers";
import { useAuth } from "./useAuth";
import { daysUntil } from "@/lib/utils";

// Buscar todos os lotes
export function useLotes(medicamentoId?: string) {
  return useQuery({
    queryKey: ["lotes", medicamentoId],
    queryFn: async () => {
      const lotesRef = collection(db, COLLECTIONS.LOTES);

      // Buscar todos os lotes sem filtro complexo
      const snapshot = await getDocs(lotesRef);

      let lotes = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Lote[];

      // Filtrar por medicamentoId no client-side se necessário
      if (medicamentoId) {
        lotes = lotes.filter(l => l.medicamentoId === medicamentoId);
      }

      // Ordenar por dataValidade no client-side
      lotes.sort((a, b) => {
        const dateA = a.dataValidade?.toDate?.() || new Date(a.dataValidade);
        const dateB = b.dataValidade?.toDate?.() || new Date(b.dataValidade);
        return dateA.getTime() - dateB.getTime();
      });

      // Calcular alerta de validade (30 dias)
      return lotes.map((lote) => {
        const dataValidade = lote.dataValidade?.toDate?.() || new Date(lote.dataValidade);
        return {
          ...lote,
          alertaValidade: daysUntil(dataValidade) <= 30,
        };
      });
    },
    staleTime: 2 * 60 * 1000, // 2 minutos
  });
}

// Buscar lote por ID
export function useLote(id: string | undefined) {
  return useQuery({
    queryKey: ["lote", id],
    queryFn: async () => {
      if (!id) return null;

      const docRef = doc(db, COLLECTIONS.LOTES, id);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const lote = {
          id: docSnap.id,
          ...docSnap.data(),
        } as Lote;

        return {
          ...lote,
          alertaValidade: daysUntil(new Date(lote.dataValidade.toDate())) <= 30,
        };
      }

      return null;
    },
    enabled: !!id,
  });
}

// Buscar lotes próximos ao vencimento
export function useLotesProximosVencimento(dias: number = 30) {
  return useQuery({
    queryKey: ["lotes-vencimento", dias],
    queryFn: async () => {
      const dataLimite = new Date();
      dataLimite.setDate(dataLimite.getDate() + dias);

      // Buscar todos os lotes
      const snapshot = await getDocs(collection(db, COLLECTIONS.LOTES));

      // Filtrar e ordenar no client-side
      const lotes = snapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Lote[];

      return lotes
        .filter(l => {
          const dataValidade = l.dataValidade?.toDate?.() || new Date(l.dataValidade);
          return dataValidade <= dataLimite && l.quantidadeAtual > 0;
        })
        .sort((a, b) => {
          const dateA = a.dataValidade?.toDate?.() || new Date(a.dataValidade);
          const dateB = b.dataValidade?.toDate?.() || new Date(b.dataValidade);
          return dateA.getTime() - dateB.getTime();
        });
    },
  });
}

// Buscar lotes com estoque baixo
export function useLotesEstoqueBaixo(quantidadeMinima: number = 5) {
  return useQuery({
    queryKey: ["lotes-estoque-baixo", quantidadeMinima],
    queryFn: async () => {
      // Buscar todos os lotes
      const snapshot = await getDocs(collection(db, COLLECTIONS.LOTES));

      // Filtrar e ordenar no client-side
      const lotes = snapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Lote[];

      return lotes
        .filter(l => l.quantidadeAtual <= quantidadeMinima && l.quantidadeAtual > 0)
        .sort((a, b) => a.quantidadeAtual - b.quantidadeAtual);
    },
  });
}

// Buscar lote mais antigo por medicamento (FIFO)
export function useLoteMaisAntigo(medicamentoId: string) {
  return useQuery({
    queryKey: ["lote-mais-antigo", medicamentoId],
    queryFn: async () => {
      // Buscar todos os lotes
      const snapshot = await getDocs(collection(db, COLLECTIONS.LOTES));

      // Filtrar e ordenar no client-side
      const lotes = snapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Lote[];

      const lotesFiltrados = lotes
        .filter(l => l.medicamentoId === medicamentoId && l.quantidadeAtual > 0)
        .sort((a, b) => {
          const dateA = a.dataValidade?.toDate?.() || new Date(a.dataValidade);
          const dateB = b.dataValidade?.toDate?.() || new Date(b.dataValidade);
          return dateA.getTime() - dateB.getTime();
        });

      return lotesFiltrados[0] || null;
    },
    enabled: !!medicamentoId,
  });
}

// Criar lote (entrada de estoque)
export function useCreateLote() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: Omit<Lote, "id" | "createdAt" | "updatedAt" | "alertaValidade">) => {
      const docRef = doc(collection(db, COLLECTIONS.LOTES));
      const loteId = docRef.id;

      const lote: Omit<Lote, "id"> = {
        ...data,
        quantidadeAtual: data.quantidadeInicial,
        quantidadeReservada: 0, // Inicialmente sem reservas
        alertaValidade: daysUntil(new Date(data.dataValidade)) <= 30,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        createdBy: user?.id || "",
      };

      await setDoc(docRef, lote);

      // Criar movimentação de estoque (entrada)
      const movimentacaoRef = doc(collection(db, COLLECTIONS.MOVIMENTACOES_ESTOQUE));
      const movimentacao: Omit<MovimentacaoEstoque, "id"> = {
        loteId,
        medicamentoId: data.medicamentoId,
        tipo: "entrada",
        quantidade: data.quantidadeInicial,
        quantidadeAnterior: 0,
        quantidadeNova: data.quantidadeInicial,
        motivo: "Entrada de novo lote",
        responsavelId: user?.id || "",
        createdAt: Timestamp.now(),
      };
      await setDoc(movimentacaoRef, movimentacao);

      // Log de auditoria
      if (user) {
        await createAuditLog(
          user.id,
          "criar",
          "Lote",
          loteId,
          undefined,
          lote as any
        );
      }

      return { id: loteId, ...lote };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lotes"] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes"] });
    },
  });
}

// Atualizar quantidade do lote
export function useAtualizarQuantidadeLote() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      loteId,
      medicamentoId,
      quantidade,
      tipo,
      motivo,
      aplicacaoId,
    }: {
      loteId: string;
      medicamentoId: string;
      quantidade: number;
      tipo: "entrada" | "saida" | "ajuste" | "descarte";
      motivo: string;
      aplicacaoId?: string;
    }) => {
      const docRef = doc(db, COLLECTIONS.LOTES, loteId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error("Lote não encontrado");
      }

      const loteAtual = docSnap.data() as Lote;
      let novaQuantidade = loteAtual.quantidadeAtual;

      if (tipo === "entrada" || tipo === "ajuste") {
        novaQuantidade += quantidade;
      } else if (tipo === "saida" || tipo === "descarte") {
        novaQuantidade -= quantidade;
      }

      if (novaQuantidade < 0) {
        throw new Error("Quantidade em estoque insuficiente");
      }

      // Atualizar lote
      await updateDoc(docRef, {
        quantidadeAtual: novaQuantidade,
        updatedAt: serverTimestamp(),
      });

      // Criar movimentação
      const movimentacaoRef = doc(collection(db, COLLECTIONS.MOVIMENTACOES_ESTOQUE));
      const movimentacao: Omit<MovimentacaoEstoque, "id"> = {
        loteId,
        medicamentoId,
        tipo,
        quantidade,
        quantidadeAnterior: loteAtual.quantidadeAtual,
        quantidadeNova: novaQuantidade,
        motivo,
        aplicacaoId,
        responsavelId: user?.id || "",
        createdAt: Timestamp.now(),
      };
      await setDoc(movimentacaoRef, movimentacao);

      // Log de auditoria
      if (user) {
        await createAuditLog(
          user.id,
          tipo === "entrada" ? "adicionar_estoque" : "remover_estoque",
          "Lote",
          loteId,
          { quantidadeAtual: loteAtual.quantidadeAtual },
          { quantidadeAtual: novaQuantidade }
        );
      }

      return { loteId, quantidadeAnterior: loteAtual.quantidadeAtual, quantidadeNova: novaQuantidade };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lotes"] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes"] });
    },
  });
}

// Buscar movimentações de estoque
export function useMovimentacoesEstoque(loteId?: string, medicamentoId?: string) {
  return useQuery({
    queryKey: ["movimentacoes", loteId, medicamentoId],
    queryFn: async () => {
      const movimentacoesRef = collection(db, COLLECTIONS.MOVIMENTACOES_ESTOQUE);

      // Buscar todas as movimentações
      const snapshot = await getDocs(movimentacoesRef);

      let movimentacoes = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as MovimentacaoEstoque[];

      // Filtrar no client-side
      if (loteId) {
        movimentacoes = movimentacoes.filter(m => m.loteId === loteId);
      } else if (medicamentoId) {
        movimentacoes = movimentacoes.filter(m => m.medicamentoId === medicamentoId);
      }

      // Ordenar por data de criação (mais recentes primeiro)
      movimentacoes.sort((a, b) => {
        const dateA = a.createdAt?.toDate?.() || new Date(a.createdAt);
        const dateB = b.createdAt?.toDate?.() || new Date(b.createdAt);
        return dateB.getTime() - dateA.getTime();
      });

      return movimentacoes;
    },
  });
}

// Verificar disponibilidade de estoque
export function useVerificarEstoque(medicamentoId: string, quantidadeNecessaria: number) {
  return useQuery({
    queryKey: ["verificar-estoque", medicamentoId, quantidadeNecessaria],
    queryFn: async () => {
      // Buscar todos os lotes
      const snapshot = await getDocs(collection(db, COLLECTIONS.LOTES));

      // Filtrar e ordenar no client-side
      const lotes = snapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Lote[];

      const lotesFiltrados = lotes
        .filter(l => l.medicamentoId === medicamentoId && l.quantidadeAtual > 0)
        .sort((a, b) => {
          const dateA = a.dataValidade?.toDate?.() || new Date(a.dataValidade);
          const dateB = b.dataValidade?.toDate?.() || new Date(b.dataValidade);
          return dateA.getTime() - dateB.getTime();
        });

      const quantidadeTotal = lotesFiltrados.reduce((acc, lote) => acc + lote.quantidadeAtual, 0);

      return {
        disponivel: quantidadeTotal >= quantidadeNecessaria,
        quantidadeTotal,
        quantidadeNecessaria,
        lotes: lotesFiltrados,
      };
    },
    enabled: !!medicamentoId && quantidadeNecessaria > 0,
  });
}
