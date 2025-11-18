import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  Timestamp,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { Notificacao } from "@/types";
import { useAuth } from "./useAuth";
import { useLotesProximosVencimento, useLotesEstoqueBaixo } from "./useEstoque";
import { useAgendamentos } from "./useAgendamentos";
import { useMemo, useState, useEffect } from "react";
import { isSameDay, isAfter, addHours } from "date-fns";

// Chave para localStorage das notificações lidas
const NOTIFICACOES_LIDAS_KEY = "notificacoes_lidas";

// Funções auxiliares para localStorage
const getNotificacoesLidas = (): Set<string> => {
  if (typeof window === "undefined") return new Set();
  try {
    const stored = localStorage.getItem(NOTIFICACOES_LIDAS_KEY);
    return stored ? new Set(JSON.parse(stored)) : new Set();
  } catch {
    return new Set();
  }
};

const addNotificacaoLida = (id: string) => {
  if (typeof window === "undefined") return;
  const lidas = getNotificacoesLidas();
  lidas.add(id);
  localStorage.setItem(NOTIFICACOES_LIDAS_KEY, JSON.stringify([...lidas]));
};

const addTodasNotificacoesLidas = (ids: string[]) => {
  if (typeof window === "undefined") return;
  const lidas = getNotificacoesLidas();
  ids.forEach(id => lidas.add(id));
  localStorage.setItem(NOTIFICACOES_LIDAS_KEY, JSON.stringify([...lidas]));
};

// Buscar notificações do Firebase
export function useNotificacoesFirebase() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["notificacoes", user?.id],
    queryFn: async () => {
      const notificacoesRef = collection(db, COLLECTIONS.NOTIFICACOES);
      const snapshot = await getDocs(notificacoesRef);

      let notificacoes = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Notificacao[];

      // Filtrar notificações do usuário ou globais
      notificacoes = notificacoes.filter(
        (n) => !n.userId || n.userId === user?.id
      );

      // Ordenar por data (mais recentes primeiro)
      notificacoes.sort((a, b) => {
        const dateA = a.createdAt?.toDate?.() || new Date(a.createdAt);
        const dateB = b.createdAt?.toDate?.() || new Date(b.createdAt);
        return dateB.getTime() - dateA.getTime();
      });

      return notificacoes;
    },
    enabled: !!user,
    staleTime: 60 * 1000, // 1 minuto
  });
}

// Gerar notificações em tempo real baseadas nos dados atuais
export function useNotificacoesTempoReal() {
  const { data: lotesVencendo } = useLotesProximosVencimento(30);
  const { data: lotesEstoqueBaixo } = useLotesEstoqueBaixo(50);
  const { data: agendamentos } = useAgendamentos("agendado");

  const notificacoesTempoReal = useMemo(() => {
    const notificacoes: Omit<Notificacao, "id" | "createdAt">[] = [];
    const agora = new Date();

    // Alertas de lotes vencendo
    lotesVencendo?.forEach((lote) => {
      const dataValidade = lote.dataValidade?.toDate?.() || new Date(lote.dataValidade);
      const diasRestantes = Math.ceil((dataValidade.getTime() - agora.getTime()) / (1000 * 60 * 60 * 24));

      notificacoes.push({
        tipo: "lote_vencendo",
        titulo: "Lote próximo ao vencimento",
        mensagem: `Lote ${lote.numeroLote} vence em ${diasRestantes} dias`,
        lida: false,
        entidadeId: lote.id,
        entidadeTipo: "lote",
        link: "/estoque/lotes",
      });
    });

    // Alertas de estoque baixo
    lotesEstoqueBaixo?.forEach((lote) => {
      notificacoes.push({
        tipo: "alerta_estoque",
        titulo: "Estoque baixo",
        mensagem: `Lote ${lote.numeroLote} com apenas ${lote.quantidadeAtual.toFixed(0)}mg`,
        lida: false,
        entidadeId: lote.id,
        entidadeTipo: "lote",
        link: "/estoque/lotes",
      });
    });

    // Agendamentos próximos (nas próximas 2 horas)
    const duasHorasDepois = addHours(agora, 2);
    agendamentos?.forEach((ag) => {
      const dataAgendamento = new Date(ag.dataHora);

      if (
        isSameDay(dataAgendamento, agora) &&
        isAfter(dataAgendamento, agora) &&
        dataAgendamento <= duasHorasDepois
      ) {
        const minutosRestantes = Math.round(
          (dataAgendamento.getTime() - agora.getTime()) / (1000 * 60)
        );

        notificacoes.push({
          tipo: "agendamento_proximo",
          titulo: "Agendamento próximo",
          mensagem: `Agendamento em ${minutosRestantes} minutos`,
          lida: false,
          entidadeId: ag.id,
          entidadeTipo: "agendamento",
          link: "/agendamentos",
        });
      }
    });

    return notificacoes;
  }, [lotesVencendo, lotesEstoqueBaixo, agendamentos]);

  return notificacoesTempoReal;
}

// Hook principal que combina notificações do Firebase e tempo real
export function useNotificacoes() {
  const { data: notificacoesFirebase, isLoading } = useNotificacoesFirebase();
  const notificacoesTempoReal = useNotificacoesTempoReal();
  const [lidasLocal, setLidasLocal] = useState<Set<string>>(new Set());

  // Carregar notificações lidas do localStorage
  useEffect(() => {
    setLidasLocal(getNotificacoesLidas());
  }, []);

  const todasNotificacoes = useMemo(() => {
    // Combinar notificações, priorizando as de tempo real
    const firebase = notificacoesFirebase || [];

    // Criar ID único baseado no tipo e entidadeId para notificações em tempo real
    const tempoReal = notificacoesTempoReal.map((n) => {
      const id = `${n.tipo}-${n.entidadeId}`;
      return {
        ...n,
        id,
        lida: lidasLocal.has(id),
        createdAt: Timestamp.now(),
      };
    }) as Notificacao[];

    // Remover duplicatas baseado em entidadeId
    const idsTempoReal = new Set(tempoReal.map((n) => n.entidadeId));
    const firebaseFiltrado = firebase.filter((n) => !idsTempoReal.has(n.entidadeId));

    return [...tempoReal, ...firebaseFiltrado];
  }, [notificacoesFirebase, notificacoesTempoReal, lidasLocal]);

  const naoLidas = todasNotificacoes.filter((n) => !n.lida).length;

  // Função para atualizar estado local após marcar como lida
  const atualizarLidasLocal = (id: string) => {
    setLidasLocal(prev => new Set([...prev, id]));
  };

  const atualizarTodasLidasLocal = (ids: string[]) => {
    setLidasLocal(prev => new Set([...prev, ...ids]));
  };

  return {
    notificacoes: todasNotificacoes,
    naoLidas,
    isLoading,
    atualizarLidasLocal,
    atualizarTodasLidasLocal,
  };
}

// Marcar notificação como lida
export function useMarcarComoLida() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificacaoId: string) => {
      // Salvar no localStorage para notificações em tempo real
      addNotificacaoLida(notificacaoId);

      // Se não for notificação em tempo real, atualizar no Firebase também
      if (!notificacaoId.includes("-") || notificacaoId.length > 30) {
        try {
          const docRef = doc(db, COLLECTIONS.NOTIFICACOES, notificacaoId);
          await updateDoc(docRef, {
            lida: true,
            lidaEm: serverTimestamp(),
          });
        } catch (error) {
          // Ignora erro se documento não existir (notificação em tempo real)
          console.log("Notificação em tempo real marcada como lida");
        }
      }

      return notificacaoId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notificacoes"] });
    },
  });
}

// Marcar todas como lidas
export function useMarcarTodasComoLidas() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (idsParaMarcar: string[]) => {
      // Salvar todas no localStorage
      addTodasNotificacoesLidas(idsParaMarcar);

      // Atualizar no Firebase as que existirem lá
      const notificacoesRef = collection(db, COLLECTIONS.NOTIFICACOES);
      const snapshot = await getDocs(notificacoesRef);

      const batch = writeBatch(db);
      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data();
        if (!data.lida && (!data.userId || data.userId === user?.id)) {
          batch.update(docSnap.ref, {
            lida: true,
            lidaEm: serverTimestamp(),
          });
        }
      });

      await batch.commit();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notificacoes"] });
    },
  });
}

// Limpar notificações antigas (mais de 7 dias)
export function useLimparNotificacoesAntigas() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const seteDiasAtras = new Date();
      seteDiasAtras.setDate(seteDiasAtras.getDate() - 7);

      const notificacoesRef = collection(db, COLLECTIONS.NOTIFICACOES);
      const snapshot = await getDocs(notificacoesRef);

      const batch = writeBatch(db);
      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data();
        const createdAt = data.createdAt?.toDate?.() || new Date(data.createdAt);
        if (createdAt < seteDiasAtras && data.lida) {
          batch.delete(docSnap.ref);
        }
      });

      await batch.commit();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notificacoes"] });
    },
  });
}
