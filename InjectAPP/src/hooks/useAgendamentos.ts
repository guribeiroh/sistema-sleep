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
  type DocumentSnapshot,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { Agendamento } from "@/types";
import { AgendamentoInput } from "@/lib/validations/schemas";
import { useAuth } from "./useAuth";
import { createAuditLog } from "@/lib/firebase/firestore-helpers";
import { useConverterOrcamentoEmPendente } from "./useSaldoPaciente";

const toAgendamento = (
  snapshot: QueryDocumentSnapshot<Record<string, unknown>> | DocumentSnapshot<Record<string, unknown>>
) => {
  const data = snapshot.data() as Omit<Agendamento, "dataHora"> & {
    dataHora?: Timestamp | Date;
  };

  const dataHora =
    data?.dataHora instanceof Timestamp
      ? data.dataHora.toDate()
      : (data?.dataHora as Date | undefined) || new Date();

  return {
    ...data,
    id: snapshot.id,
    dataHora,
  } as Agendamento;
};

export function useAgendamentos(status?: Agendamento["status"]) {
  return useQuery({
    queryKey: ["agendamentos", status],
    queryFn: async () => {
      // Buscar todos os agendamentos e filtrar no client-side para evitar necessidade de índices
      const snapshot = await getDocs(collection(db, COLLECTIONS.AGENDAMENTOS));
      let agendamentos = snapshot.docs.map((docSnap) => toAgendamento(docSnap));

      // Filtrar por status se necessário
      if (status) {
        agendamentos = agendamentos.filter(ag => ag.status === status);
      }

      // Ordenar por dataHora
      agendamentos.sort((a, b) => new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime());

      return agendamentos;
    },
  });
}

export function useAgendamento(id: string | undefined) {
  return useQuery({
    queryKey: ["agendamento", id],
    queryFn: async () => {
      if (!id) return null;
      const docRef = doc(db, COLLECTIONS.AGENDAMENTOS, id);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) return null;
      return toAgendamento(docSnap);
    },
    enabled: !!id,
  });
}

export function useCreateAgendamento() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: AgendamentoInput & {
      valorDebito?: number;
      descricaoDebito?: string;
      protocoloId?: string;
    }) => {
      const { addDoc, collection: firestoreCollection } = await import("firebase/firestore");

      const docRef = doc(collection(db, COLLECTIONS.AGENDAMENTOS));
      const payload = {
        ...data,
        status: "agendado" as Agendamento["status"],
        dataHora: Timestamp.fromDate(data.dataHora),
        lembreteEnviado: false,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        createdBy: user?.id || "",
      };

      await setDoc(docRef, payload);

      if (user) {
        await createAuditLog(user.id, "criar", "Agendamento", docRef.id, undefined, payload);
      }

      // Gerar débito automaticamente se tiver valor
      if (data.valorDebito && data.valorDebito > 0 && data.pacienteId) {
        const debitoData: Record<string, unknown> = {
          pacienteId: data.pacienteId,
          agendamentoId: docRef.id,
          descricao: data.descricaoDebito || data.titulo || "Procedimento",
          valorTotal: parseFloat(data.valorDebito.toFixed(2)),
          valorPago: 0,
          valorPendente: parseFloat(data.valorDebito.toFixed(2)),
          formaPagamento: "pix",
          parcelado: false,
          status: "pendente",
          dataVencimento: Timestamp.fromDate(data.dataHora),
          observacoes: `Débito gerado automaticamente pelo agendamento`,
          comprovantes: [],
          createdBy: user?.id || "",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        // Adicionar campos opcionais apenas se tiverem valor
        if (data.prescricaoId) {
          debitoData.prescricaoId = data.prescricaoId;
        }
        if (data.protocoloId) {
          debitoData.protocoloId = data.protocoloId;
        }

        const debitoRef = await addDoc(firestoreCollection(db, COLLECTIONS.DEBITOS), debitoData);

        // Atualizar saldo do paciente
        const saldoRef = doc(db, COLLECTIONS.SALDOS_PACIENTES, data.pacienteId);
        const saldoSnap = await getDoc(saldoRef);

        const saldoData = saldoSnap.exists()
          ? saldoSnap.data()
          : {
              pacienteId: data.pacienteId,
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
        const movimentacaoData: Record<string, unknown> = {
          pacienteId: data.pacienteId,
          tipo: "agendamento",
          status: "pendente",
          valor: data.valorDebito,
          saldoAnterior: saldoPendenteAnterior,
          saldoAtual: saldoPendenteAnterior + data.valorDebito,
          agendamentoId: docRef.id,
          debitoId: debitoRef.id,
          descricao: data.descricaoDebito || data.titulo || "Agendamento criado",
          createdBy: user?.id || "",
          createdAt: serverTimestamp(),
        };

        // Adicionar campos opcionais
        if (data.prescricaoId) {
          movimentacaoData.prescricaoId = data.prescricaoId;
        }

        await addDoc(firestoreCollection(db, COLLECTIONS.MOVIMENTACOES_FINANCEIRAS), movimentacaoData);

        // Atualizar saldo
        await setDoc(saldoRef, {
          ...saldoData,
          totalPendente: saldoPendenteAnterior + data.valorDebito,
          quantidadePendentes: (saldoData.quantidadePendentes || 0) + 1,
          ultimaMovimentacao: serverTimestamp(),
          updatedAt: serverTimestamp(),
          createdAt: saldoData.createdAt || serverTimestamp(),
        }, { merge: true });

        // Invalidar queries de débitos
        queryClient.invalidateQueries({ queryKey: ["debitos"] });
        queryClient.invalidateQueries({ queryKey: ["saldo-paciente"] });
      }

      queryClient.invalidateQueries({ queryKey: ["agendamentos"] });

      return {
        id: docRef.id,
        ...data,
        status: payload.status,
        dataHora: data.dataHora,
        lembreteEnviado: false,
        createdAt: payload.createdAt,
        updatedAt: payload.updatedAt,
        createdBy: payload.createdBy,
      } as Agendamento;
    },
  });
}

export function useUpdateAgendamentoStatus() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      id,
      status,
      gerarDebito = false,
      valorDebito,
      descricaoDebito,
    }: {
      id: string;
      status: Agendamento["status"];
      gerarDebito?: boolean;
      valorDebito?: number;
      descricaoDebito?: string;
    }) => {
      const docRef = doc(db, COLLECTIONS.AGENDAMENTOS, id);

      // Buscar dados do agendamento
      const agendamentoSnap = await getDoc(docRef);
      if (!agendamentoSnap.exists()) {
        throw new Error("Agendamento não encontrado");
      }

      const agendamento = agendamentoSnap.data() as Agendamento;

      // Atualizar status do agendamento
      await updateDoc(docRef, {
        status,
        updatedAt: serverTimestamp(),
      });

      if (user) {
        await createAuditLog(user.id, "alterar_status", "Agendamento", id, undefined, { status });
      }

      // Se status for "confirmado" e gerarDebito for true, criar débito
      if (status === "confirmado" && gerarDebito && valorDebito && valorDebito > 0) {
        const { addDoc, collection: firestoreCollection, writeBatch } = await import("firebase/firestore");

        const debitoData = {
          pacienteId: agendamento.pacienteId,
          agendamentoId: id,
          prescricaoId: agendamento.prescricaoId, // Prescrição associada
          protocoloId: agendamento.prescricaoId, // Se tiver prescrição associada
          descricao: descricaoDebito || agendamento.titulo || "Procedimento",
          valorTotal: parseFloat(valorDebito.toFixed(2)),
          valorPago: 0,
          valorPendente: parseFloat(valorDebito.toFixed(2)),
          formaPagamento: "pix", // Padrão, pode ser alterado depois
          parcelado: false,
          status: "pendente",
          dataVencimento: agendamento.dataHora,
          observacoes: `Débito gerado automaticamente pelo agendamento ${id}`,
          comprovantes: [],
          createdBy: user?.id || "",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        const debitoRef = await addDoc(firestoreCollection(db, COLLECTIONS.DEBITOS), debitoData);

        // Atualizar saldo do paciente
        const saldoRef = doc(db, COLLECTIONS.SALDOS_PACIENTES, agendamento.pacienteId);
        const saldoSnap = await getDoc(saldoRef);

        const saldoData = saldoSnap.exists()
          ? saldoSnap.data()
          : {
              pacienteId: agendamento.pacienteId,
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
        const movimentacaoData = {
          pacienteId: agendamento.pacienteId,
          tipo: "agendamento",
          status: "pendente",
          valor: valorDebito,
          saldoAnterior: saldoPendenteAnterior,
          saldoAtual: saldoPendenteAnterior + valorDebito,
          agendamentoId: id,
          prescricaoId: agendamento.prescricaoId,
          debitoId: debitoRef.id,
          descricao: descricaoDebito || agendamento.titulo || "Agendamento confirmado",
          createdBy: user?.id || "",
          createdAt: serverTimestamp(),
        };

        await addDoc(firestoreCollection(db, COLLECTIONS.MOVIMENTACOES_FINANCEIRAS), movimentacaoData);

        // Atualizar saldo
        await setDoc(saldoRef, {
          ...saldoData,
          totalPendente: saldoPendenteAnterior + valorDebito,
          quantidadePendentes: (saldoData.quantidadePendentes || 0) + 1,
          ultimaMovimentacao: serverTimestamp(),
          updatedAt: serverTimestamp(),
          createdAt: saldoData.createdAt || serverTimestamp(),
        }, { merge: true });

        if (user) {
          await createAuditLog(
            user.id,
            "criar",
            "Debito",
            debitoRef.id,
            undefined,
            { via: "agendamento_confirmado", agendamentoId: id }
          );
        }
      }

      return { id, status };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agendamentos"] });
      queryClient.invalidateQueries({ queryKey: ["debitos"] });
      queryClient.invalidateQueries({ queryKey: ["saldo-paciente"] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes-paciente"] });
    },
  });
}

export function useUpdateAgendamento() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Agendamento> }) => {
      const docRef = doc(db, COLLECTIONS.AGENDAMENTOS, id);
      const payload: Record<string, unknown> = {
        ...data,
        updatedAt: serverTimestamp(),
      };

      if (data.dataHora) {
        payload.dataHora = Timestamp.fromDate(new Date(data.dataHora));
      }

      await updateDoc(docRef, payload);

      if (user) {
        await createAuditLog(user.id, "atualizar", "Agendamento", id, undefined, payload);
      }

      return { id, ...data };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["agendamentos"] });
      queryClient.invalidateQueries({ queryKey: ["agendamento", variables.id] });
    },
  });
}

export function useDeleteAgendamento() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (id: string) => {
      await deleteDoc(doc(db, COLLECTIONS.AGENDAMENTOS, id));

      if (user) {
        await createAuditLog(user.id, "deletar", "Agendamento", id);
      }

      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agendamentos"] });
    },
  });
}


