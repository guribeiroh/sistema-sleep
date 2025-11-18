import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  addDoc,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { User } from "@/types";
import { Permission, Role } from "@/lib/permissions";

// Buscar todos os usuários da equipe
export function useEquipe() {
  return useQuery({
    queryKey: ["equipe"],
    queryFn: async () => {
      const snapshot = await getDocs(collection(db, COLLECTIONS.USERS));
      const usuarios = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as User[];

      // Ordenar por nome
      return usuarios.sort((a, b) => a.nome.localeCompare(b.nome));
    },
  });
}

// Atualizar cargo e permissões de um usuário
export function useUpdateUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      role,
      permissions,
      ativo,
    }: {
      userId: string;
      role?: Role;
      permissions?: Permission[];
      ativo?: boolean;
    }) => {
      const userRef = doc(db, COLLECTIONS.USERS, userId);

      const updateData: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };

      if (role !== undefined) {
        updateData.role = role;
      }

      if (permissions !== undefined) {
        updateData.permissions = permissions;
      }

      if (ativo !== undefined) {
        updateData.ativo = ativo;
      }

      await updateDoc(userRef, updateData);

      return { userId, ...updateData };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipe"] });
    },
  });
}

// Remover usuário da equipe (soft delete)
export function useRemoverUsuario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      const userRef = doc(db, COLLECTIONS.USERS, userId);

      await updateDoc(userRef, {
        ativo: false,
        removidoEm: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return userId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipe"] });
    },
  });
}

// Reativar usuário
export function useReativarUsuario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      const userRef = doc(db, COLLECTIONS.USERS, userId);

      await updateDoc(userRef, {
        ativo: true,
        removidoEm: null,
        updatedAt: serverTimestamp(),
      });

      return userId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipe"] });
    },
  });
}

// Criar convite para novo membro
export function useConvidarMembro() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      email,
      nome,
      role,
      permissions,
    }: {
      email: string;
      nome: string;
      role: Role;
      permissions?: Permission[];
    }) => {
      // Criar documento de convite
      const conviteRef = await addDoc(collection(db, COLLECTIONS.CONVITES), {
        email,
        nome,
        role,
        permissions: permissions || [],
        status: "pendente",
        createdAt: serverTimestamp(),
        expiresAt: Timestamp.fromDate(
          new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 dias
        ),
      });

      // TODO: Enviar email de convite

      return { id: conviteRef.id, email, nome, role };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["convites"] });
    },
  });
}

// Buscar convites pendentes
export function useConvitesPendentes() {
  return useQuery({
    queryKey: ["convites"],
    queryFn: async () => {
      const snapshot = await getDocs(collection(db, COLLECTIONS.CONVITES));
      const convites = snapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
        .filter((c: any) => c.status === "pendente");

      return convites;
    },
  });
}

// Cancelar convite
export function useCancelarConvite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (conviteId: string) => {
      await deleteDoc(doc(db, COLLECTIONS.CONVITES, conviteId));
      return conviteId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["convites"] });
    },
  });
}
