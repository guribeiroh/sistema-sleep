import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
} from "firebase/auth";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, auth, storage } from "@/config/firebase";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { useAuth } from "./useAuth";

interface UpdatePerfilData {
  nome?: string;
  sobrenome?: string;
  email?: string;
  telefone?: string;
  endereco?: string;
  cidade?: string;
  estado?: string;
  cep?: string;
  registro?: string;
}

interface AlterarSenhaData {
  senhaAtual: string;
  novaSenha: string;
}

// Hook para atualizar dados do perfil
export function useUpdatePerfil() {
  const queryClient = useQueryClient();
  const { user, refreshUser } = useAuth();

  return useMutation({
    mutationFn: async (data: UpdatePerfilData) => {
      if (!user?.id) throw new Error("Usuário não autenticado");

      const userRef = doc(db, COLLECTIONS.USERS, user.id);

      // Remover campos undefined
      const updateData: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };

      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== "") {
          updateData[key] = value;
        }
      });

      await updateDoc(userRef, updateData);

      // Atualizar contexto de autenticação
      if (refreshUser) {
        await refreshUser();
      }

      return updateData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user"] });
    },
  });
}

// Hook para alterar senha
export function useAlterarSenha() {
  return useMutation({
    mutationFn: async ({ senhaAtual, novaSenha }: AlterarSenhaData) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.email) {
        throw new Error("Usuário não autenticado");
      }

      // Reautenticar usuário com senha atual
      const credential = EmailAuthProvider.credential(
        currentUser.email,
        senhaAtual
      );

      try {
        await reauthenticateWithCredential(currentUser, credential);
      } catch (error) {
        throw new Error("Senha atual incorreta");
      }

      // Alterar para nova senha
      await updatePassword(currentUser, novaSenha);

      return true;
    },
  });
}

// Hook para upload de foto de perfil
export function useUploadFotoPerfil() {
  const queryClient = useQueryClient();
  const { user, refreshUser } = useAuth();

  return useMutation({
    mutationFn: async (file: File) => {
      if (!user?.id) throw new Error("Usuário não autenticado");

      // Validar arquivo
      if (!file.type.startsWith("image/")) {
        throw new Error("Arquivo deve ser uma imagem");
      }

      if (file.size > 5 * 1024 * 1024) {
        throw new Error("Imagem deve ter no máximo 5MB");
      }

      // Upload para Firebase Storage
      const fileExtension = file.name.split(".").pop();
      const fileName = `perfil/${user.id}/foto.${fileExtension}`;
      const storageRef = ref(storage, fileName);

      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);

      // Atualizar URL no documento do usuário
      const userRef = doc(db, COLLECTIONS.USERS, user.id);
      await updateDoc(userRef, {
        foto: downloadURL,
        updatedAt: serverTimestamp(),
      });

      // Atualizar contexto de autenticação
      if (refreshUser) {
        await refreshUser();
      }

      return downloadURL;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user"] });
    },
  });
}
