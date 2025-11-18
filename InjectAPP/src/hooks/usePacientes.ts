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
import { Paciente } from "@/types";
import { createAuditLog } from "@/lib/firebase/firestore-helpers";
import { useAuth } from "./useAuth";

// Gerar QR Code único para o paciente
const generateQRCode = (pacienteId: string) => {
  return JSON.stringify({
    type: "paciente",
    id: pacienteId,
    timestamp: Date.now(),
  });
};

// Buscar todos os pacientes
export function usePacientes(ativo?: boolean) {
  return useQuery({
    queryKey: ["pacientes", ativo],
    queryFn: async () => {
      const pacientesRef = collection(db, COLLECTIONS.PACIENTES);

      // Buscar todos os documentos sem filtro complexo para evitar necessidade de índices
      const snapshot = await getDocs(pacientesRef);

      // Mapear documentos para objetos
      let pacientes = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Paciente[];

      // Filtrar por ativo no client-side se necessário
      if (ativo !== undefined) {
        pacientes = pacientes.filter(p => p.ativo === ativo);
      }

      // Ordenar por nome no client-side
      pacientes.sort((a, b) => a.nome.localeCompare(b.nome));

      return pacientes;
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}

// Buscar paciente por ID
export function usePaciente(id: string | undefined) {
  return useQuery({
    queryKey: ["paciente", id],
    queryFn: async () => {
      if (!id) return null;

      const docRef = doc(db, COLLECTIONS.PACIENTES, id);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        return {
          id: docSnap.id,
          ...docSnap.data(),
        } as Paciente;
      }

      return null;
    },
    enabled: !!id,
  });
}

// Buscar pacientes por CPF
export function usePacientesPorCPF(cpf: string) {
  return useQuery({
    queryKey: ["pacientes-cpf", cpf],
    queryFn: async () => {
      if (!cpf || cpf.length !== 11) return [];

      const q = query(
        collection(db, COLLECTIONS.PACIENTES),
        where("cpf", "==", cpf)
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Paciente[];
    },
    enabled: cpf?.length === 11,
  });
}

// Buscar pacientes por nome (busca)
export function useBuscarPacientes(searchTerm: string) {
  return useQuery({
    queryKey: ["buscar-pacientes", searchTerm],
    queryFn: async () => {
      if (!searchTerm || searchTerm.length < 2) return [];

      const pacientesRef = collection(db, COLLECTIONS.PACIENTES);
      const snapshot = await getDocs(pacientesRef);

      const pacientes = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Paciente[];

      // Filtro client-side para busca por nome
      const searchLower = searchTerm.toLowerCase();
      return pacientes.filter(
        (p) =>
          p.nome.toLowerCase().includes(searchLower) ||
          p.sobrenome.toLowerCase().includes(searchLower) ||
          p.cpf.includes(searchTerm)
      );
    },
    enabled: searchTerm?.length >= 2,
  });
}

// Criar paciente
export function useCreatePaciente() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: Omit<Paciente, "id" | "createdAt" | "updatedAt" | "qrCode">) => {
      const docRef = doc(collection(db, COLLECTIONS.PACIENTES));
      const pacienteId = docRef.id;

      const paciente: Omit<Paciente, "id"> = {
        ...data,
        qrCode: generateQRCode(pacienteId),
        ativo: true,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        createdBy: user?.id || "",
      };

      await setDoc(docRef, paciente);

      // Log de auditoria
      if (user) {
        await createAuditLog(
          user.id,
          "criar",
          "Paciente",
          pacienteId,
          undefined,
          paciente as any
        );
      }

      return { id: pacienteId, ...paciente };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pacientes"] });
    },
  });
}

// Atualizar paciente
export function useUpdatePaciente() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Paciente> }) => {
      const docRef = doc(db, COLLECTIONS.PACIENTES, id);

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
          "Paciente",
          id,
          dadosAnteriores,
          updateData
        );
      }

      return { id, ...updateData };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["pacientes"] });
      queryClient.invalidateQueries({ queryKey: ["paciente", variables.id] });
    },
  });
}

// Deletar paciente (soft delete)
export function useDeletePaciente() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (id: string) => {
      const docRef = doc(db, COLLECTIONS.PACIENTES, id);

      await updateDoc(docRef, {
        ativo: false,
        updatedAt: serverTimestamp(),
      });

      // Log de auditoria
      if (user) {
        await createAuditLog(user.id, "deletar", "Paciente", id);
      }

      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pacientes"] });
    },
  });
}

// Reativar paciente
export function useReativarPaciente() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (id: string) => {
      const docRef = doc(db, COLLECTIONS.PACIENTES, id);

      await updateDoc(docRef, {
        ativo: true,
        updatedAt: serverTimestamp(),
      });

      // Log de auditoria
      if (user) {
        await createAuditLog(user.id, "reativar", "Paciente", id);
      }

      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pacientes"] });
    },
  });
}
