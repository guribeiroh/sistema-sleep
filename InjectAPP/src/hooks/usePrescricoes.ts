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
  writeBatch,
  serverTimestamp,
  Timestamp,
  type DocumentSnapshot,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { Prescricao, PrescricaoAplicacaoPlanejada } from "@/types";
import { createAuditLog } from "@/lib/firebase/firestore-helpers";
import { useAuth } from "./useAuth";
import { reservarEstoqueParaPrescricao, liberarReservaEstoque } from "@/lib/estoque-reservas";

const generateScheduleId = () => {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2, 11);
};

const toPrescricao = (
  snapshot: QueryDocumentSnapshot<Record<string, unknown>> | DocumentSnapshot<Record<string, unknown>>
) => {
  const data = snapshot.data() as Prescricao & {
    dataInicio?: Date | Timestamp;
    dataFim?: Date | Timestamp;
    aplicacoesPlanejadas?: (PrescricaoAplicacaoPlanejada & {
      dataPrevista?: Date | Timestamp;
    })[];
  };

  const dataInicio =
    data?.dataInicio instanceof Timestamp
      ? data.dataInicio.toDate()
      : (data?.dataInicio as Date | undefined) || new Date();

  const dataFim =
    data?.dataFim instanceof Timestamp ? data.dataFim.toDate() : (data?.dataFim as Date | undefined);

  const aplicacoesPlanejadas =
    data?.aplicacoesPlanejadas
      ?.map((item, index) => {
        const dataPrevista =
          item?.dataPrevista instanceof Timestamp
            ? item.dataPrevista.toDate()
            : (item?.dataPrevista as Date | undefined) || new Date();
        const concluidaEm =
          item?.concluidaEm instanceof Timestamp
            ? item.concluidaEm.toDate()
            : (item?.concluidaEm as Date | undefined);

        return {
          ...item,
          id: item?.id || generateScheduleId(),
          ordem: item?.ordem ?? index + 1,
          dataPrevista,
          duracaoMinutos: item?.duracaoMinutos ?? 30,
          concluidaEm,
        };
      })
      .sort((a, b) => a.ordem - b.ordem) || [];

  return {
    ...data,
    id: snapshot.id,
    dataInicio,
    dataFim,
    aplicacoesPlanejadas,
  } as Prescricao;
};

const syncCronogramaAgendamentos = async ({
  prescricaoId,
  pacienteId,
  aplicacoesPlanejadas,
  createdBy,
  protocoloId,
  valorTotal,
}: {
  prescricaoId: string;
  pacienteId: string;
  aplicacoesPlanejadas: PrescricaoAplicacaoPlanejada[];
  createdBy?: string;
  protocoloId?: string;
  valorTotal?: number;
}) => {
  if (!prescricaoId || !pacienteId || !aplicacoesPlanejadas?.length) {
    return;
  }

  const agendamentosRef = collection(db, COLLECTIONS.AGENDAMENTOS);
  const agendamentosSnapshot = await getDocs(query(agendamentosRef, where("prescricaoId", "==", prescricaoId)));

  const managedAgendamentos = new Map<string, QueryDocumentSnapshot<Record<string, unknown>>>();
  agendamentosSnapshot.docs.forEach((docSnap) => {
    const data = docSnap.data() as { cronogramaId?: string };
    if (data.cronogramaId) {
      managedAgendamentos.set(data.cronogramaId, docSnap);
    }
  });

  const batch = writeBatch(db);
  const now = Timestamp.now();
  const handled = new Set<string>();

  for (const item of aplicacoesPlanejadas) {
    const cronogramaId = item.id || generateScheduleId();
    handled.add(cronogramaId);
    const dataPrevista =
      item.dataPrevista instanceof Date ? item.dataPrevista : new Date(item.dataPrevista as Date);

    const basePayload = {
      pacienteId,
      prescricaoId,
      cronogramaId,
      titulo: item.titulo,
      dataHora: Timestamp.fromDate(dataPrevista),
      duracao: item.duracaoMinutos ?? 30,
      observacoes: item.observacoes ?? "",
      lembreteEnviado: false,
      updatedAt: now,
    };

    const existing = managedAgendamentos.get(cronogramaId);
    if (existing) {
      batch.update(existing.ref, basePayload);
      managedAgendamentos.delete(cronogramaId);
    } else {
      const newAgendamentoRef = doc(collection(db, COLLECTIONS.AGENDAMENTOS));
      batch.set(newAgendamentoRef, {
        ...basePayload,
        status: "agendado",
        createdAt: now,
        createdBy: createdBy || "system",
      });
    }
  }

  managedAgendamentos.forEach((docSnap) => {
    batch.delete(docSnap.ref);
  });

  await batch.commit();

  // Gerar UM débito para a prescrição completa (não por agendamento)
  if (valorTotal && valorTotal > 0) {
    // Verificar se já existe débito para esta prescrição
    const debitosRef = collection(db, COLLECTIONS.DEBITOS);
    const debitosSnapshot = await getDocs(
      query(debitosRef, where("prescricaoId", "==", prescricaoId))
    );

    // Só criar se não existir débito para esta prescrição
    if (debitosSnapshot.empty) {
      // Pegar a primeira data de vencimento (primeiro agendamento)
      const primeiraAplicacao = aplicacoesPlanejadas[0];
      const dataVencimento = primeiraAplicacao.dataPrevista instanceof Date
        ? primeiraAplicacao.dataPrevista
        : new Date(primeiraAplicacao.dataPrevista as Date);

      // Criar débito único para a prescrição
      const debitoData = {
        pacienteId,
        prescricaoId,
        protocoloId,
        descricao: `Protocolo - ${aplicacoesPlanejadas.length} aplicação(ões)`,
        valorTotal: parseFloat(valorTotal.toFixed(2)),
        valorPago: 0,
        valorPendente: parseFloat(valorTotal.toFixed(2)),
        formaPagamento: "pix",
        parcelado: false,
        status: "pendente",
        dataVencimento: Timestamp.fromDate(dataVencimento),
        observacoes: `Débito gerado automaticamente pela prescrição`,
        comprovantes: [],
        createdBy: createdBy || "system",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const debitoRef = doc(collection(db, COLLECTIONS.DEBITOS));
      await setDoc(debitoRef, debitoData);

      // Atualizar saldo do paciente
      const saldoRef = doc(db, COLLECTIONS.SALDOS_PACIENTES, pacienteId);
      const saldoSnap = await getDoc(saldoRef);

      const saldoData = saldoSnap.exists()
        ? saldoSnap.data()
        : {
            pacienteId,
            totalOrcamentos: 0,
            totalPendente: 0,
            totalPago: 0,
            totalCancelado: 0,
            quantidadeOrcamentos: 0,
            quantidadePendentes: 0,
            quantidadePagos: 0,
          };

      const saldoPendenteAnterior = saldoData.totalPendente || 0;

      // Registrar movimentação financeira
      const movimentacaoRef = doc(collection(db, COLLECTIONS.MOVIMENTACOES_FINANCEIRAS));
      await setDoc(movimentacaoRef, {
        pacienteId,
        tipo: "agendamento",
        status: "pendente",
        valor: valorTotal,
        saldoAnterior: saldoPendenteAnterior,
        saldoAtual: saldoPendenteAnterior + valorTotal,
        prescricaoId,
        debitoId: debitoRef.id,
        descricao: `Prescrição - ${aplicacoesPlanejadas.length} aplicação(ões)`,
        createdBy: createdBy || "system",
        createdAt: serverTimestamp(),
      });

      // Atualizar saldo
      await setDoc(saldoRef, {
        ...saldoData,
        totalPendente: saldoPendenteAnterior + valorTotal,
        quantidadePendentes: (saldoData.quantidadePendentes || 0) + 1,
        ultimaMovimentacao: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdAt: saldoData.createdAt || serverTimestamp(),
      }, { merge: true });
    }
  }
};

export function usePrescricoes(pacienteId?: string) {
  return useQuery({
    queryKey: ["prescricoes", pacienteId],
    queryFn: async () => {
      const constraints = pacienteId
        ? [where("pacienteId", "==", pacienteId), orderBy("createdAt", "desc")]
        : [orderBy("createdAt", "desc")];

      const snapshot = await getDocs(query(collection(db, COLLECTIONS.PRESCRICOES), ...constraints));
      return snapshot.docs.map((docSnap) => toPrescricao(docSnap));
    },
  });
}

export function usePrescricoesAtivas(pacienteId?: string) {
  return useQuery({
    queryKey: ["prescricoes-ativas", pacienteId],
    queryFn: async () => {
      const snapshot = await getDocs(query(collection(db, COLLECTIONS.PRESCRICOES), orderBy("createdAt", "desc")));

      const prescricoes = snapshot.docs
        .map((docSnap) => toPrescricao(docSnap))
        .filter((prescricao) => prescricao.ativa);

      return pacienteId ? prescricoes.filter((prescricao) => prescricao.pacienteId === pacienteId) : prescricoes;
    },
  });
}

export function usePrescricao(id: string | undefined) {
  return useQuery({
    queryKey: ["prescricao", id],
    queryFn: async () => {
      if (!id) return null;
      const docRef = doc(db, COLLECTIONS.PRESCRICOES, id);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) return null;
      return toPrescricao(docSnap);
    },
    enabled: !!id,
  });
}

// Criar prescrição
export function useCreatePrescricao() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: Omit<Prescricao, "id" | "createdAt" | "updatedAt">) => {
      const docRef = doc(collection(db, COLLECTIONS.PRESCRICOES));
      const prescricaoId = docRef.id;
      const now = Timestamp.now();

      const aplicacoesPlanejadas = (data.aplicacoesPlanejadas || []).map((item, index) => {
        const aplicacao: any = {
          ...item,
          id: item.id || generateScheduleId(),
          ordem: item.ordem ?? index + 1,
          cronogramaStatus: item.cronogramaStatus || "pendente",
        };

        // Adiciona campos opcionais apenas se tiverem valor
        if (item.agendamentoId) aplicacao.agendamentoId = item.agendamentoId;
        if (item.aplicacaoId) aplicacao.aplicacaoId = item.aplicacaoId;
        if (item.concluidaEm) aplicacao.concluidaEm = item.concluidaEm;

        return aplicacao;
      });

      // Reservar estoque para o protocolo
      let reservasEstoque: any[] = [];
      let quantidadeTotalReservadaMg: number = 0;

      try {
        const resultado = await reservarEstoqueParaPrescricao(
          prescricaoId,
          data.medicamentoId,
          aplicacoesPlanejadas
        );
        reservasEstoque = resultado.reservas;
        quantidadeTotalReservadaMg = resultado.quantidadeTotal;
      } catch (error) {
        // Se não conseguir reservar, lança o erro para o usuário saber
        throw error;
      }

      const prescricao: any = {
        ...data,
        aplicacoesPlanejadas,
        reservasEstoque,
        quantidadeTotalReservadaMg,
        ativa: true, // Nova prescrição sempre começa ativa
        createdAt: now,
        updatedAt: now,
      };

      // Remove campos undefined do objeto principal (Firestore não aceita undefined)
      Object.keys(prescricao).forEach((key) => {
        if (prescricao[key] === undefined) {
          delete prescricao[key];
        }
      });

      await setDoc(docRef, prescricao);

      // Buscar valor do protocolo se existir
      let valorTotal = 0;
      if (data.protocoloId) {
        const protocoloRef = doc(db, COLLECTIONS.PROTOCOLOS_TRATAMENTO, data.protocoloId);
        const protocoloSnap = await getDoc(protocoloRef);
        if (protocoloSnap.exists()) {
          const protocoloData = protocoloSnap.data();
          valorTotal = protocoloData.precificacao?.precoVenda || 0;
        }
      }

      await syncCronogramaAgendamentos({
        prescricaoId,
        pacienteId: data.pacienteId,
        aplicacoesPlanejadas,
        createdBy: user?.id,
        protocoloId: data.protocoloId,
        valorTotal,
      });

      // Log de auditoria
      if (user) {
        await createAuditLog(
          user.id,
          "criar",
          "Prescricao",
          prescricaoId,
          undefined,
          prescricao as any
        );
      }

      return { id: prescricaoId, ...prescricao };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prescricoes"] });
      queryClient.invalidateQueries({ queryKey: ["prescricoes-ativas"] });
      queryClient.invalidateQueries({ queryKey: ["lotes"] });
      queryClient.invalidateQueries({ queryKey: ["debitos"] });
      queryClient.invalidateQueries({ queryKey: ["saldo-paciente"] });
      queryClient.invalidateQueries({ queryKey: ["agendamentos"] });
    },
  });
}

// Atualizar prescrição
export function useUpdatePrescricao() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Prescricao> }) => {
      const docRef = doc(db, COLLECTIONS.PRESCRICOES, id);

      // Buscar dados anteriores para auditoria
      const docSnap = await getDoc(docRef);
      const dadosAnteriores = docSnap.data();

      const updateData: Record<string, any> = {
        ...data,
        updatedAt: serverTimestamp(),
      };

      // Remove campos undefined (Firestore não aceita undefined)
      Object.keys(updateData).forEach((key) => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });

      if (data.aplicacoesPlanejadas) {
        updateData.aplicacoesPlanejadas = data.aplicacoesPlanejadas.map((item, index) => {
          const planejada: any = {
            ...item,
            id: item.id || generateScheduleId(),
            ordem: item.ordem ?? index + 1,
            cronogramaStatus: item.cronogramaStatus || "pendente",
          };

          // Adiciona campos opcionais apenas se não forem undefined
          if (item.agendamentoId !== undefined) planejada.agendamentoId = item.agendamentoId;
          if (item.aplicacaoId !== undefined) planejada.aplicacaoId = item.aplicacaoId;
          if (item.concluidaEm !== undefined) planejada.concluidaEm = item.concluidaEm;

          return planejada;
        });
      }

      await updateDoc(docRef, updateData);

      if (updateData.aplicacoesPlanejadas) {
        const pacienteId = data.pacienteId ?? (dadosAnteriores?.pacienteId as string);
        if (pacienteId) {
          await syncCronogramaAgendamentos({
            prescricaoId: id,
            pacienteId,
            aplicacoesPlanejadas: updateData.aplicacoesPlanejadas as PrescricaoAplicacaoPlanejada[],
            createdBy: user?.id,
          });
        }
      }

      // Log de auditoria
      if (user) {
        await createAuditLog(
          user.id,
          "atualizar",
          "Prescricao",
          id,
          dadosAnteriores,
          updateData
        );
      }

      return { id, ...updateData };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["prescricoes"] });
      queryClient.invalidateQueries({ queryKey: ["prescricoes-ativas"] });
      queryClient.invalidateQueries({ queryKey: ["prescricao", variables.id] });
    },
  });
}

// Desativar prescrição
export function useDesativarPrescricao() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ id, motivo }: { id: string; motivo?: string }) => {
      const docRef = doc(db, COLLECTIONS.PRESCRICOES, id);

      // Buscar dados da prescrição para liberar reservas
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const prescricao = docSnap.data() as Prescricao;

        // Liberar reservas de estoque
        if (prescricao.reservasEstoque && prescricao.reservasEstoque.length > 0) {
          await liberarReservaEstoque(prescricao.reservasEstoque);
        }
      }

      await updateDoc(docRef, {
        ativa: false,
        motivoInativacao: motivo,
        dataInativacao: Timestamp.now(),
        reservasEstoque: [], // Limpa as reservas
        quantidadeTotalReservadaMg: 0,
        updatedAt: serverTimestamp(),
      });

      // Log de auditoria
      if (user) {
        await createAuditLog(user.id, "desativar", "Prescricao", id);
      }

      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prescricoes"] });
      queryClient.invalidateQueries({ queryKey: ["prescricoes-ativas"] });
      queryClient.invalidateQueries({ queryKey: ["lotes"] });
    },
  });
}

// Reativar prescrição
export function useReativarPrescricao() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (id: string) => {
      const docRef = doc(db, COLLECTIONS.PRESCRICOES, id);

      await updateDoc(docRef, {
        ativa: true,
        updatedAt: serverTimestamp(),
      });

      // Log de auditoria
      if (user) {
        await createAuditLog(user.id, "reativar", "Prescricao", id);
      }

      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prescricoes"] });
      queryClient.invalidateQueries({ queryKey: ["prescricoes-ativas"] });
    },
  });
}

