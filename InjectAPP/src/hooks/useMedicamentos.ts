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
  deleteDoc,
  Timestamp,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { Medicamento, CategoriaRisco } from "@/types";
import { createAuditLog } from "@/lib/firebase/firestore-helpers";
import { useAuth } from "./useAuth";

// Buscar todos os medicamentos
export function useMedicamentos(ativo?: boolean) {
  return useQuery({
    queryKey: ["medicamentos", ativo],
    queryFn: async () => {
      const medicamentosRef = collection(db, COLLECTIONS.MEDICAMENTOS);

      // Buscar todos os documentos sem filtro complexo
      const snapshot = await getDocs(medicamentosRef);

      // Mapear documentos para objetos
      let medicamentos = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Medicamento[];

      // Filtrar por ativo no client-side se necessário
      if (ativo !== undefined) {
        medicamentos = medicamentos.filter(m => m.ativo === ativo);
      }

      // Ordenar por nome no client-side
      medicamentos.sort((a, b) => a.nome.localeCompare(b.nome));

      return medicamentos;
    },
    staleTime: 10 * 60 * 1000, // 10 minutos
  });
}

// Buscar medicamento por ID
export function useMedicamento(id: string | undefined) {
  return useQuery({
    queryKey: ["medicamento", id],
    queryFn: async () => {
      if (!id) return null;

      const docRef = doc(db, COLLECTIONS.MEDICAMENTOS, id);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        return {
          id: docSnap.id,
          ...docSnap.data(),
        } as Medicamento;
      }

      return null;
    },
    enabled: !!id,
  });
}

// Buscar medicamentos por categoria de risco
export function useMedicamentosPorCategoria(categoria: CategoriaRisco) {
  return useQuery({
    queryKey: ["medicamentos-categoria", categoria],
    queryFn: async () => {
      // Buscar todos os medicamentos
      const snapshot = await getDocs(collection(db, COLLECTIONS.MEDICAMENTOS));

      // Filtrar e ordenar no client-side
      const medicamentos = snapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Medicamento[];

      return medicamentos
        .filter(m => m.categoriaRisco === categoria && m.ativo === true)
        .sort((a, b) => a.nome.localeCompare(b.nome));
    },
  });
}

// Buscar medicamentos LASA (Look-Alike Sound-Alike)
export function useMedicamentosLASA() {
  return useQuery({
    queryKey: ["medicamentos-lasa"],
    queryFn: async () => {
      // Buscar todos os medicamentos
      const snapshot = await getDocs(collection(db, COLLECTIONS.MEDICAMENTOS));

      // Filtrar e ordenar no client-side
      const medicamentos = snapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Medicamento[];

      return medicamentos
        .filter(m => m.medicamentoLASA === true && m.ativo === true)
        .sort((a, b) => a.nome.localeCompare(b.nome));
    },
  });
}

// Buscar medicamentos (com busca)
export function useBuscarMedicamentos(searchTerm: string) {
  return useQuery({
    queryKey: ["buscar-medicamentos", searchTerm],
    queryFn: async () => {
      if (!searchTerm || searchTerm.length < 2) return [];

      const medicamentosRef = collection(db, COLLECTIONS.MEDICAMENTOS);
      const snapshot = await getDocs(medicamentosRef);

      const medicamentos = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Medicamento[];

      // Filtro client-side para busca
      const searchLower = searchTerm.toLowerCase();
      return medicamentos.filter(
        (m) =>
          m.nome.toLowerCase().includes(searchLower) ||
          m.nomeGenerico?.toLowerCase().includes(searchLower) ||
          m.laboratorio.toLowerCase().includes(searchLower) ||
          m.codigoBarras?.includes(searchTerm)
      );
    },
    enabled: searchTerm?.length >= 2,
  });
}

// Criar medicamento
export function useCreateMedicamento() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: Omit<Medicamento, "id" | "createdAt" | "updatedAt">) => {
      const docRef = doc(collection(db, COLLECTIONS.MEDICAMENTOS));
      const medicamentoId = docRef.id;

      const medicamento: Omit<Medicamento, "id"> = {
        ...data,
        ativo: true,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };

      await setDoc(docRef, medicamento);

      // Log de auditoria
      if (user) {
        await createAuditLog(
          user.id,
          "criar",
          "Medicamento",
          medicamentoId,
          undefined,
          medicamento as any
        );
      }

      return { id: medicamentoId, ...medicamento };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["medicamentos"] });
    },
  });
}

// Atualizar medicamento
export function useUpdateMedicamento() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Medicamento> }) => {
      const docRef = doc(db, COLLECTIONS.MEDICAMENTOS, id);

      // Buscar dados anteriores para auditoria
      const docSnap = await getDoc(docRef);
      const dadosAnteriores = docSnap.data();

      const updateData = {
        ...data,
        updatedAt: serverTimestamp(),
      };

      await updateDoc(docRef, updateData);

      // Log de auditoria
      if (user) {
        await createAuditLog(
          user.id,
          "atualizar",
          "Medicamento",
          id,
          dadosAnteriores,
          updateData
        );
      }

      return { id, ...updateData };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["medicamentos"] });
      queryClient.invalidateQueries({ queryKey: ["medicamento", variables.id] });
    },
  });
}

// Deletar medicamento (soft delete)
export function useDeleteMedicamento() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (id: string) => {
      const docRef = doc(db, COLLECTIONS.MEDICAMENTOS, id);

      await updateDoc(docRef, {
        ativo: false,
        updatedAt: serverTimestamp(),
      });

      // Log de auditoria
      if (user) {
        await createAuditLog(user.id, "deletar", "Medicamento", id);
      }

      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["medicamentos"] });
    },
  });
}
