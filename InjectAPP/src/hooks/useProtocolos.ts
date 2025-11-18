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
  Timestamp,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { ProtocoloTratamento } from "@/types";
import { toast } from "sonner";

const COLLECTION = COLLECTIONS.PROTOCOLOS;

// ==================== QUERIES ====================

/**
 * Hook para buscar todos os protocolos
 */
export function useProtocolos(apenasAtivos = true) {
  return useQuery({
    queryKey: ["protocolos", apenasAtivos],
    queryFn: async () => {
      console.log('🔍 Buscando protocolos... apenasAtivos:', apenasAtivos);

      try {
        let q;

        if (apenasAtivos) {
          // Tentar com orderBy primeiro
          q = query(
            collection(db, COLLECTION),
            where("ativo", "==", true),
            orderBy("createdAt", "desc")
          );
        } else {
          q = query(collection(db, COLLECTION), orderBy("createdAt", "desc"));
        }

        const snapshot = await getDocs(q);
        const protocolos = snapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
          } as ProtocoloTratamento;
        });

        console.log('✅ Protocolos encontrados:', protocolos.length);
        console.log('📋 Protocolos:', protocolos);

        return protocolos;
      } catch (error: any) {
        console.error('❌ Erro ao buscar protocolos:', error);

        // Se falhar (provavelmente por falta de índice), tentar sem orderBy
        if (error.code === 'failed-precondition' || error.message?.includes('index')) {
          console.warn('⚠️ Índice não encontrado, buscando sem orderBy...');

          let q;
          if (apenasAtivos) {
            q = query(collection(db, COLLECTION), where("ativo", "==", true));
          } else {
            q = query(collection(db, COLLECTION));
          }

          const snapshot = await getDocs(q);
          const protocolos = snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
              id: doc.id,
              ...data,
            } as ProtocoloTratamento;
          });

          // Ordenar manualmente no cliente
          protocolos.sort((a, b) => {
            const dateA = a.createdAt?.toDate?.() || new Date(0);
            const dateB = b.createdAt?.toDate?.() || new Date(0);
            return dateB.getTime() - dateA.getTime();
          });

          console.log('✅ Protocolos encontrados (sem índice):', protocolos.length);
          return protocolos;
        }

        throw error;
      }
    },
  });
}

/**
 * Hook para buscar protocolos em destaque
 */
export function useProtocolosDestaque() {
  return useQuery({
    queryKey: ["protocolos", "destaque"],
    queryFn: async () => {
      const q = query(
        collection(db, COLLECTION),
        where("ativo", "==", true),
        where("destaque", "==", true),
        orderBy("vezesUtilizado", "desc")
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as ProtocoloTratamento[];
    },
  });
}

/**
 * Hook para buscar protocolos por categoria
 */
export function useProtocolosPorCategoria(categoria: string) {
  return useQuery({
    queryKey: ["protocolos", "categoria", categoria],
    queryFn: async () => {
      const q = query(
        collection(db, COLLECTION),
        where("ativo", "==", true),
        where("categoria", "==", categoria),
        orderBy("nome")
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as ProtocoloTratamento[];
    },
    enabled: !!categoria,
  });
}

/**
 * Hook para buscar um protocolo específico
 */
export function useProtocolo(id: string | null) {
  return useQuery({
    queryKey: ["protocolo", id],
    queryFn: async () => {
      if (!id) return null;

      const docRef = doc(db, COLLECTION, id);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error("Protocolo não encontrado");
      }

      return {
        id: docSnap.id,
        ...docSnap.data(),
      } as ProtocoloTratamento;
    },
    enabled: !!id,
  });
}

/**
 * Hook para buscar protocolos que usam um medicamento específico
 */
export function useProtocolosPorMedicamento(medicamentoId: string) {
  return useQuery({
    queryKey: ["protocolos", "medicamento", medicamentoId],
    queryFn: async () => {
      const q = query(
        collection(db, COLLECTION),
        where("ativo", "==", true)
      );

      const snapshot = await getDocs(q);
      const protocolos = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as ProtocoloTratamento[];

      // Filtrar protocolos que contêm o medicamento
      return protocolos.filter((protocolo) =>
        protocolo.medicamentos.some((m) => m.medicamentoId === medicamentoId)
      );
    },
    enabled: !!medicamentoId,
  });
}

// ==================== MUTATIONS ====================

/**
 * Hook para criar um novo protocolo
 */
export function useCreateProtocolo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<ProtocoloTratamento, "id" | "createdAt" | "updatedAt">) => {
      console.log('💾 Salvando protocolo:', data);

      const protocoloData = {
        ...data,
        vezesUtilizado: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      console.log('📤 Dados que serão salvos:', protocoloData);

      const docRef = await addDoc(collection(db, COLLECTION), protocoloData);

      console.log('✅ Protocolo salvo com ID:', docRef.id);

      return docRef.id;
    },
    onSuccess: (id) => {
      console.log('🎉 Sucesso! ID do protocolo:', id);
      queryClient.invalidateQueries({ queryKey: ["protocolos"] });
      toast.success("Protocolo criado com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao criar protocolo:", error);
      toast.error("Erro ao criar protocolo");
    },
  });
}

/**
 * Hook para atualizar um protocolo
 */
export function useUpdateProtocolo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<ProtocoloTratamento>;
    }) => {
      const docRef = doc(db, COLLECTION, id);
      await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp(),
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["protocolos"] });
      queryClient.invalidateQueries({ queryKey: ["protocolo", variables.id] });
      toast.success("Protocolo atualizado com sucesso!");
    },
    onError: (error: Error) => {
      console.error("Erro ao atualizar protocolo:", error);
      toast.error("Erro ao atualizar protocolo");
    },
  });
}

/**
 * Hook para deletar um protocolo (soft delete)
 */
export function useDeleteProtocolo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const docRef = doc(db, COLLECTION, id);
      await updateDoc(docRef, {
        ativo: false,
        updatedAt: serverTimestamp(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["protocolos"] });
      toast.success("Protocolo desativado com sucesso!");
    },
    onError: (error: Error) => {
      console.error("Erro ao desativar protocolo:", error);
      toast.error("Erro ao desativar protocolo");
    },
  });
}

/**
 * Hook para duplicar um protocolo
 */
export function useDuplicarProtocolo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const docRef = doc(db, COLLECTION, id);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error("Protocolo não encontrado");
      }

      const protocoloOriginal = docSnap.data() as ProtocoloTratamento;

      const novoDados = {
        ...protocoloOriginal,
        nome: `${protocoloOriginal.nome} (Cópia)`,
        codigo: undefined, // Gerar novo código
        vezesUtilizado: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const novoDocRef = await addDoc(collection(db, COLLECTION), novoDados);
      return novoDocRef.id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["protocolos"] });
      toast.success("Protocolo duplicado com sucesso!");
    },
    onError: (error: Error) => {
      console.error("Erro ao duplicar protocolo:", error);
      toast.error("Erro ao duplicar protocolo");
    },
  });
}

/**
 * Hook para incrementar o contador de uso do protocolo
 */
export function useIncrementarUsoProtocolo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const docRef = doc(db, COLLECTION, id);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const vezesUtilizado = (docSnap.data().vezesUtilizado || 0) + 1;
        await updateDoc(docRef, {
          vezesUtilizado,
          updatedAt: serverTimestamp(),
        });
      }
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["protocolo", id] });
      queryClient.invalidateQueries({ queryKey: ["protocolos"] });
    },
  });
}

/**
 * Hook para atualizar a avaliação de um protocolo
 */
export function useAvaliarProtocolo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, avaliacao }: { id: string; avaliacao: number }) => {
      const docRef = doc(db, COLLECTION, id);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const avaliacaoAtual = docSnap.data().avaliacaoMedia || 0;
        const vezesUtilizado = docSnap.data().vezesUtilizado || 0;

        // Calcular nova média
        const novaMedia =
          vezesUtilizado > 0
            ? (avaliacaoAtual * vezesUtilizado + avaliacao) / (vezesUtilizado + 1)
            : avaliacao;

        await updateDoc(docRef, {
          avaliacaoMedia: novaMedia,
          updatedAt: serverTimestamp(),
        });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["protocolo", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["protocolos"] });
      toast.success("Avaliação registrada!");
    },
  });
}
