"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "@/config/firebase";
import { User, UserRole } from "@/types";
import { COLLECTIONS } from "@/lib/firebase/collections";

interface AuthContextType {
  user: User | null;
  firebaseUser: FirebaseUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, userData: Partial<User>) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Buscar dados do usuário no Firestore
  const fetchUserData = async (firebaseUser: FirebaseUser): Promise<User | null> => {
    try {
      const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, firebaseUser.uid));

      if (userDoc.exists()) {
        const userData = userDoc.data() as User;

        // Validar que todos os campos obrigatórios existem
        if (!userData.email || !userData.nome || !userData.role || userData.ativo === undefined) {
          console.error("Documento do usuário está incompleto:", {
            hasEmail: !!userData.email,
            hasNome: !!userData.nome,
            hasRole: !!userData.role,
            hasAtivo: userData.ativo !== undefined
          });
          return null;
        }

        return {
          ...userData,
          id: firebaseUser.uid,
        };
      }

      console.warn("Documento do usuário não existe no Firestore:", firebaseUser.uid);
      return null;
    } catch (error: any) {
      console.error("Erro ao buscar dados do usuário:", error);

      // Detalhar erros de permissão
      if (error.code === 'permission-denied') {
        console.error("ERRO DE PERMISSÃO: Verifique se o documento existe e se as regras do Firestore estão corretas");
      }

      return null;
    }
  };

  // Monitorar estado de autenticação
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setFirebaseUser(firebaseUser);

      if (firebaseUser) {
        const userData = await fetchUserData(firebaseUser);
        setUser(userData);
      } else {
        setUser(null);
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Login
  const login = async (email: string, password: string) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const userData = await fetchUserData(userCredential.user);

      if (!userData) {
        await signOut(auth);
        throw new Error(
          "Perfil de usuário não encontrado no sistema. " +
          "Por favor, execute 'npm run verify-admin' para verificar sua conta."
        );
      }

      if (!userData.ativo) {
        await signOut(auth);
        throw new Error("Usuário inativo. Entre em contato com o administrador.");
      }

      setUser(userData);
    } catch (error: any) {
      console.error("Erro no login:", error);

      // Mensagens de erro amigáveis
      if (error.code === "auth/user-not-found") {
        throw new Error("Usuário não encontrado");
      } else if (error.code === "auth/wrong-password") {
        throw new Error("Senha incorreta");
      } else if (error.code === "auth/invalid-email") {
        throw new Error("Email inválido");
      } else if (error.code === "auth/user-disabled") {
        throw new Error("Usuário desabilitado");
      } else if (error.code === "auth/too-many-requests") {
        throw new Error("Muitas tentativas. Tente novamente mais tarde.");
      } else if (error.code === "auth/invalid-credential") {
        throw new Error("Credenciais inválidas. Verifique email e senha.");
      }

      throw error;
    }
  };

  // Registro
  const register = async (email: string, password: string, userData: Partial<User>) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const { uid } = userCredential.user;

      // Atualizar perfil do Firebase Auth
      await updateProfile(userCredential.user, {
        displayName: `${userData.nome} ${userData.sobrenome}`,
      });

      // Criar documento do usuário no Firestore
      const newUser: User = {
        id: uid,
        email,
        nome: userData.nome || "",
        sobrenome: userData.sobrenome || "",
        cpf: userData.cpf || "",
        role: userData.role || UserRole.RECEPCIONISTA,
        telefone: userData.telefone || "",
        crm: userData.crm,
        coren: userData.coren,
        foto: userData.foto,
        ativo: true,
        createdAt: new Date() as any,
        updatedAt: new Date() as any,
      };

      await setDoc(doc(db, COLLECTIONS.USERS, uid), newUser);
      setUser(newUser);
    } catch (error: any) {
      console.error("Erro no registro:", error);

      if (error.code === "auth/email-already-in-use") {
        throw new Error("Email já cadastrado");
      } else if (error.code === "auth/weak-password") {
        throw new Error("Senha fraca. Use no mínimo 8 caracteres.");
      } else if (error.code === "auth/invalid-email") {
        throw new Error("Email inválido");
      }

      throw error;
    }
  };

  // Logout
  const logout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setFirebaseUser(null);
    } catch (error) {
      console.error("Erro no logout:", error);
      throw error;
    }
  };

  // Recuperar senha
  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error: any) {
      console.error("Erro ao enviar email de recuperação:", error);

      if (error.code === "auth/user-not-found") {
        throw new Error("Email não encontrado");
      } else if (error.code === "auth/invalid-email") {
        throw new Error("Email inválido");
      }

      throw error;
    }
  };

  // Atualizar dados do usuário
  const refreshUser = async () => {
    if (firebaseUser) {
      const userData = await fetchUserData(firebaseUser);
      setUser(userData);
    }
  };

  const value: AuthContextType = {
    user,
    firebaseUser,
    loading,
    login,
    register,
    logout,
    resetPassword,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook personalizado para usar o contexto
export function useAuth() {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useAuth deve ser usado dentro de um AuthProvider");
  }

  return context;
}

// Hook para verificar role do usuário
export function useRole(allowedRoles: UserRole[]) {
  const { user } = useAuth();

  if (!user) return false;

  return allowedRoles.includes(user.role);
}

// Hook para verificar se é admin
export function useIsAdmin() {
  const { user } = useAuth();
  return user?.role === UserRole.ADMIN;
}

// Hook para verificar se é médico
export function useIsMedico() {
  const { user } = useAuth();
  return user?.role === UserRole.MEDICO;
}

// Hook para verificar se é enfermeiro
export function useIsEnfermeiro() {
  const { user } = useAuth();
  return user?.role === UserRole.ENFERMEIRO;
}
