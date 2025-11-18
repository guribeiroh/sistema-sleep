import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/lib/firebase/collections";
import {
  SaldoFinanceiroPaciente,
  MovimentacaoFinanceiraPaciente,
  TipoMovimentacaoFinanceira,
  StatusMovimentacaoFinanceira,
  DebitoPaciente,
  FormaPagamento,
  Prescricao,
} from "@/types";
import { toast } from "sonner";

const SALDOS_COLLECTION = COLLECTIONS.SALDOS_PACIENTES;
const MOVIMENTACOES_COLLECTION = COLLECTIONS.MOVIMENTACOES_FINANCEIRAS;

// ==================== QUERIES ====================

/**
 * Hook para buscar o saldo financeiro de um paciente
 */
export function useSaldoPaciente(pacienteId: string | null) {
  return useQuery({
    queryKey: ["saldo-paciente", pacienteId],
    queryFn: async () => {
      if (!pacienteId) return null;

      const docRef = doc(db, SALDOS_COLLECTION, pacienteId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        // Retorna saldo zerado se não existir
        return {
          id: pacienteId,
          pacienteId,
          totalOrcamentos: 0,
          totalPendente: 0,
          totalPago: 0,
          totalCancelado: 0,
          quantidadeOrcamentos: 0,
          quantidadePendentes: 0,
          quantidadePagos: 0,
        } as SaldoFinanceiroPaciente;
      }

      return {
        id: docSnap.id,
        ...docSnap.data(),
      } as SaldoFinanceiroPaciente;
    },
    enabled: !!pacienteId,
  });
}

/**
 * Hook para buscar movimentações financeiras de um paciente
 */
export function useMovimentacoesPaciente(pacienteId: string | null) {
  return useQuery({
    queryKey: ["movimentacoes-paciente", pacienteId],
    queryFn: async () => {
      if (!pacienteId) return [];

      const q = query(
        collection(db, MOVIMENTACOES_COLLECTION),
        where("pacienteId", "==", pacienteId),
        orderBy("createdAt", "desc")
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as MovimentacaoFinanceiraPaciente[];
    },
    enabled: !!pacienteId,
  });
}

/**
 * Hook para buscar resumo financeiro de um paciente (dados agregados)
 */
export function useResumoFinanceiroPaciente(pacienteId: string | null) {
  const { data: saldo } = useSaldoPaciente(pacienteId);
  const { data: movimentacoes } = useMovimentacoesPaciente(pacienteId);

  return useQuery({
    queryKey: ["resumo-financeiro-paciente", pacienteId, saldo, movimentacoes],
    queryFn: async () => {
      if (!pacienteId) return null;

      // Buscar débitos pendentes do paciente
      const debitosQuery = query(
        collection(db, COLLECTIONS.DEBITOS),
        where("pacienteId", "==", pacienteId),
        where("status", "in", ["pendente", "vencido", "parcial"]),
        orderBy("dataVencimento", "asc")
      );

      const debitosSnapshot = await getDocs(debitosQuery);
      const debitosPendentes = debitosSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as DebitoPaciente[];

      return {
        saldo: saldo || {
          totalOrcamentos: 0,
          totalPendente: 0,
          totalPago: 0,
          totalCancelado: 0,
        },
        movimentacoes: movimentacoes || [],
        debitosPendentes,
      };
    },
    enabled: !!pacienteId,
  });
}

// ==================== MUTATIONS ====================

/**
 * Hook para criar/atualizar saldo do paciente
 */
export function useAtualizarSaldo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      pacienteId,
      tipo,
      valor,
    }: {
      pacienteId: string;
      tipo: "orcamento" | "pendente" | "pago" | "cancelado";
      valor: number;
    }) => {
      const docRef = doc(db, SALDOS_COLLECTION, pacienteId);
      const docSnap = await getDoc(docRef);

      let saldo: Partial<SaldoFinanceiroPaciente>;

      if (!docSnap.exists()) {
        // Criar novo saldo
        saldo = {
          pacienteId,
          totalOrcamentos: 0,
          totalPendente: 0,
          totalPago: 0,
          totalCancelado: 0,
          quantidadeOrcamentos: 0,
          quantidadePendentes: 0,
          quantidadePagos: 0,
          createdAt: serverTimestamp() as Timestamp,
        };
      } else {
        saldo = docSnap.data() as SaldoFinanceiroPaciente;
      }

      // Atualizar conforme o tipo
      switch (tipo) {
        case "orcamento":
          saldo.totalOrcamentos = (saldo.totalOrcamentos || 0) + valor;
          saldo.quantidadeOrcamentos = (saldo.quantidadeOrcamentos || 0) + 1;
          break;
        case "pendente":
          saldo.totalPendente = (saldo.totalPendente || 0) + valor;
          saldo.quantidadePendentes = (saldo.quantidadePendentes || 0) + 1;
          break;
        case "pago":
          saldo.totalPago = (saldo.totalPago || 0) + valor;
          saldo.totalPendente = Math.max(0, (saldo.totalPendente || 0) - valor);
          saldo.quantidadePagos = (saldo.quantidadePagos || 0) + 1;
          break;
        case "cancelado":
          saldo.totalCancelado = (saldo.totalCancelado || 0) + valor;
          saldo.totalPendente = Math.max(0, (saldo.totalPendente || 0) - valor);
          break;
      }

      saldo.ultimaMovimentacao = serverTimestamp() as Timestamp;
      saldo.updatedAt = serverTimestamp() as Timestamp;

      if (!docSnap.exists()) {
        await updateDoc(docRef, saldo).catch(async () => {
          // Se falhar, é porque não existe, então cria
          const { default: setDoc } = await import("firebase/firestore").then(m => ({ default: m.setDoc }));
          await setDoc(docRef, saldo);
        });
      } else {
        await updateDoc(docRef, saldo);
      }

      return saldo;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["saldo-paciente", variables.pacienteId] });
    },
  });
}

/**
 * Hook para registrar movimentação financeira
 */
export function useRegistrarMovimentacao() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<MovimentacaoFinanceiraPaciente, "id" | "createdAt">) => {
      const movimentacaoData = {
        ...data,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, MOVIMENTACOES_COLLECTION), movimentacaoData);

      return docRef.id;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["movimentacoes-paciente", variables.pacienteId] });
    },
  });
}

/**
 * Hook principal para registrar orçamento (quando prescrição é criada)
 */
export function useRegistrarOrcamento() {
  const queryClient = useQueryClient();
  const registrarMovimentacao = useRegistrarMovimentacao();
  const atualizarSaldo = useAtualizarSaldo();

  return useMutation({
    mutationFn: async ({
      pacienteId,
      prescricaoId,
      descricao,
      valor,
      createdBy,
    }: {
      pacienteId: string;
      prescricaoId: string;
      descricao: string;
      valor: number;
      createdBy: string;
    }) => {
      // Buscar saldo atual
      const saldoDoc = await getDoc(doc(db, SALDOS_COLLECTION, pacienteId));
      const saldoAtual = saldoDoc.exists() ? (saldoDoc.data() as SaldoFinanceiroPaciente).totalOrcamentos || 0 : 0;

      // Registrar movimentação
      await registrarMovimentacao.mutateAsync({
        pacienteId,
        tipo: TipoMovimentacaoFinanceira.ORCAMENTO,
        status: StatusMovimentacaoFinanceira.ORCAMENTO,
        valor,
        saldoAnterior: saldoAtual,
        saldoAtual: saldoAtual + valor,
        prescricaoId,
        descricao,
        createdBy,
      });

      // Atualizar saldo
      await atualizarSaldo.mutateAsync({
        pacienteId,
        tipo: "orcamento",
        valor,
      });

      return { pacienteId, prescricaoId, valor };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saldo-paciente"] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes-paciente"] });
    },
  });
}

/**
 * Hook para converter orçamento em saldo pendente (quando agenda)
 */
export function useConverterOrcamentoEmPendente() {
  const queryClient = useQueryClient();
  const registrarMovimentacao = useRegistrarMovimentacao();

  return useMutation({
    mutationFn: async ({
      pacienteId,
      agendamentoId,
      prescricaoId,
      debitoId,
      descricao,
      valor,
      createdBy,
    }: {
      pacienteId: string;
      agendamentoId: string;
      prescricaoId?: string;
      debitoId: string;
      descricao: string;
      valor: number;
      createdBy: string;
    }) => {
      const batch = writeBatch(db);

      // Buscar saldo atual
      const saldoRef = doc(db, SALDOS_COLLECTION, pacienteId);
      const saldoDoc = await getDoc(saldoRef);

      let saldoData: Partial<SaldoFinanceiroPaciente>;

      if (saldoDoc.exists()) {
        saldoData = saldoDoc.data() as SaldoFinanceiroPaciente;
      } else {
        saldoData = {
          pacienteId,
          totalOrcamentos: 0,
          totalPendente: 0,
          totalPago: 0,
          totalCancelado: 0,
          quantidadeOrcamentos: 0,
          quantidadePendentes: 0,
          quantidadePagos: 0,
        };
      }

      const saldoPendenteAnterior = saldoData.totalPendente || 0;

      // Registrar movimentação
      const movimentacaoRef = doc(collection(db, MOVIMENTACOES_COLLECTION));
      batch.set(movimentacaoRef, {
        pacienteId,
        tipo: TipoMovimentacaoFinanceira.AGENDAMENTO,
        status: StatusMovimentacaoFinanceira.PENDENTE,
        valor,
        saldoAnterior: saldoPendenteAnterior,
        saldoAtual: saldoPendenteAnterior + valor,
        agendamentoId,
        prescricaoId,
        debitoId,
        descricao,
        createdBy,
        createdAt: serverTimestamp(),
      });

      // Atualizar saldo
      batch.set(saldoRef, {
        ...saldoData,
        totalPendente: saldoPendenteAnterior + valor,
        quantidadePendentes: (saldoData.quantidadePendentes || 0) + 1,
        ultimaMovimentacao: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdAt: saldoData.createdAt || serverTimestamp(),
      }, { merge: true });

      await batch.commit();

      return { pacienteId, agendamentoId, debitoId, valor };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["saldo-paciente", variables.pacienteId] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes-paciente", variables.pacienteId] });
      queryClient.invalidateQueries({ queryKey: ["debitos"] });
    },
  });
}

/**
 * Hook para registrar pagamento e atualizar saldo
 */
export function useRegistrarPagamentoSaldo() {
  const queryClient = useQueryClient();
  const registrarMovimentacao = useRegistrarMovimentacao();

  return useMutation({
    mutationFn: async ({
      pacienteId,
      debitoId,
      valor,
      formaPagamento,
      descricao,
      createdBy,
    }: {
      pacienteId: string;
      debitoId: string;
      valor: number;
      formaPagamento: FormaPagamento;
      descricao: string;
      createdBy: string;
    }) => {
      const batch = writeBatch(db);

      // Buscar saldo atual
      const saldoRef = doc(db, SALDOS_COLLECTION, pacienteId);
      const saldoDoc = await getDoc(saldoRef);

      const saldoData = saldoDoc.exists()
        ? saldoDoc.data() as SaldoFinanceiroPaciente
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

      const saldoPagoAnterior = saldoData.totalPago || 0;

      // Registrar movimentação
      const movimentacaoRef = doc(collection(db, MOVIMENTACOES_COLLECTION));
      batch.set(movimentacaoRef, {
        pacienteId,
        tipo: TipoMovimentacaoFinanceira.PAGAMENTO,
        status: StatusMovimentacaoFinanceira.PAGO,
        valor,
        saldoAnterior: saldoPagoAnterior,
        saldoAtual: saldoPagoAnterior + valor,
        debitoId,
        descricao,
        formaPagamento,
        createdBy,
        createdAt: serverTimestamp(),
      });

      // Atualizar saldo
      batch.set(saldoRef, {
        ...saldoData,
        totalPago: saldoPagoAnterior + valor,
        totalPendente: Math.max(0, (saldoData.totalPendente || 0) - valor),
        quantidadePagos: (saldoData.quantidadePagos || 0) + 1,
        ultimaMovimentacao: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdAt: saldoData.createdAt || serverTimestamp(),
      }, { merge: true });

      await batch.commit();

      return { pacienteId, debitoId, valor };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["saldo-paciente", variables.pacienteId] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes-paciente", variables.pacienteId] });
      queryClient.invalidateQueries({ queryKey: ["debitos"] });
      toast.success("Pagamento registrado com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao registrar pagamento:", error);
      toast.error("Erro ao registrar pagamento");
    },
  });
}

/**
 * Hook para cancelar débito e atualizar saldo
 */
export function useCancelarDebitoSaldo() {
  const queryClient = useQueryClient();
  const registrarMovimentacao = useRegistrarMovimentacao();

  return useMutation({
    mutationFn: async ({
      pacienteId,
      debitoId,
      valor,
      motivo,
      createdBy,
    }: {
      pacienteId: string;
      debitoId: string;
      valor: number;
      motivo?: string;
      createdBy: string;
    }) => {
      const batch = writeBatch(db);

      // Buscar saldo atual
      const saldoRef = doc(db, SALDOS_COLLECTION, pacienteId);
      const saldoDoc = await getDoc(saldoRef);

      const saldoData = saldoDoc.exists()
        ? saldoDoc.data() as SaldoFinanceiroPaciente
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

      const saldoCanceladoAnterior = saldoData.totalCancelado || 0;

      // Registrar movimentação
      const movimentacaoRef = doc(collection(db, MOVIMENTACOES_COLLECTION));
      batch.set(movimentacaoRef, {
        pacienteId,
        tipo: TipoMovimentacaoFinanceira.CANCELAMENTO,
        status: StatusMovimentacaoFinanceira.CANCELADO,
        valor,
        saldoAnterior: saldoCanceladoAnterior,
        saldoAtual: saldoCanceladoAnterior + valor,
        debitoId,
        descricao: motivo || "Débito cancelado",
        createdBy,
        createdAt: serverTimestamp(),
      });

      // Atualizar saldo
      batch.set(saldoRef, {
        ...saldoData,
        totalCancelado: saldoCanceladoAnterior + valor,
        totalPendente: Math.max(0, (saldoData.totalPendente || 0) - valor),
        ultimaMovimentacao: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdAt: saldoData.createdAt || serverTimestamp(),
      }, { merge: true });

      await batch.commit();

      return { pacienteId, debitoId, valor };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["saldo-paciente", variables.pacienteId] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes-paciente", variables.pacienteId] });
      queryClient.invalidateQueries({ queryKey: ["debitos"] });
      toast.success("Débito cancelado com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao cancelar débito:", error);
      toast.error("Erro ao cancelar débito");
    },
  });
}

/**
 * Hook para recalcular saldo do paciente baseado em todos os débitos
 */
export function useRecalcularSaldo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (pacienteId: string) => {
      // Buscar todos os débitos do paciente
      const debitosQuery = query(
        collection(db, COLLECTIONS.DEBITOS),
        where("pacienteId", "==", pacienteId)
      );

      const debitosSnapshot = await getDocs(debitosQuery);
      const debitos = debitosSnapshot.docs.map((doc) => doc.data() as DebitoPaciente);

      // Calcular totais
      let totalOrcamentos = 0;
      let totalPendente = 0;
      let totalPago = 0;
      let totalCancelado = 0;
      let quantidadeOrcamentos = 0;
      let quantidadePendentes = 0;
      let quantidadePagos = 0;

      debitos.forEach((debito) => {
        totalOrcamentos += debito.valorTotal;
        quantidadeOrcamentos++;

        switch (debito.status) {
          case "pendente":
          case "vencido":
            totalPendente += debito.valorPendente;
            quantidadePendentes++;
            break;
          case "parcial":
            totalPendente += debito.valorPendente;
            totalPago += debito.valorPago;
            quantidadePendentes++;
            break;
          case "pago":
            totalPago += debito.valorTotal;
            quantidadePagos++;
            break;
          case "cancelado":
            totalCancelado += debito.valorTotal;
            break;
        }
      });

      // Atualizar saldo
      const saldoRef = doc(db, SALDOS_COLLECTION, pacienteId);
      await updateDoc(saldoRef, {
        totalOrcamentos,
        totalPendente,
        totalPago,
        totalCancelado,
        quantidadeOrcamentos,
        quantidadePendentes,
        quantidadePagos,
        updatedAt: serverTimestamp(),
      }).catch(async () => {
        // Se não existir, criar
        const { setDoc } = await import("firebase/firestore");
        await setDoc(saldoRef, {
          pacienteId,
          totalOrcamentos,
          totalPendente,
          totalPago,
          totalCancelado,
          quantidadeOrcamentos,
          quantidadePendentes,
          quantidadePagos,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      return {
        totalOrcamentos,
        totalPendente,
        totalPago,
        totalCancelado,
      };
    },
    onSuccess: (_, pacienteId) => {
      queryClient.invalidateQueries({ queryKey: ["saldo-paciente", pacienteId] });
      toast.success("Saldo recalculado com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao recalcular saldo:", error);
      toast.error("Erro ao recalcular saldo");
    },
  });
}

/**
 * Hook para sincronizar agendamentos existentes e gerar débitos
 * Busca o valor do protocolo de tratamento associado
 */
export function useSincronizarAgendamentos() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (createdBy: string) => {
      // Buscar todos os agendamentos confirmados ou realizados que não têm débito
      const agendamentosQuery = query(
        collection(db, COLLECTIONS.AGENDAMENTOS),
        where("status", "in", ["confirmado", "realizado", "agendado"])
      );

      const agendamentosSnapshot = await getDocs(agendamentosQuery);
      const agendamentos = agendamentosSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      // Buscar débitos existentes para não duplicar
      const debitosSnapshot = await getDocs(collection(db, COLLECTIONS.DEBITOS));
      const agendamentosComDebito = new Set(
        debitosSnapshot.docs
          .map((doc) => doc.data().agendamentoId)
          .filter(Boolean)
      );

      // Buscar todos os protocolos para pegar os preços
      const protocolosSnapshot = await getDocs(collection(db, COLLECTIONS.PROTOCOLOS));
      const protocolosMap = new Map(
        protocolosSnapshot.docs.map((doc) => [
          doc.id,
          doc.data(),
        ])
      );

      // Buscar todas as prescrições para pegar os protocolos associados
      const prescricoesSnapshot = await getDocs(collection(db, COLLECTIONS.PRESCRICOES));
      const prescricoesMap = new Map(
        prescricoesSnapshot.docs.map((doc) => [
          doc.id,
          doc.data(),
        ])
      );

      let criados = 0;
      let ignorados = 0;
      const erros: string[] = [];

      for (const agendamento of agendamentos) {
        // Pular se já tem débito
        if (agendamentosComDebito.has(agendamento.id)) {
          ignorados++;
          continue;
        }

        // Buscar valor do protocolo
        let valor = 0;
        let descricao = (agendamento as any).titulo || "Procedimento";

        // Tentar buscar da prescrição
        const prescricaoId = (agendamento as any).prescricaoId;
        if (prescricaoId) {
          const prescricao = prescricoesMap.get(prescricaoId);
          if (prescricao) {
            const protocoloId = (prescricao as any).protocoloId;
            if (protocoloId) {
              const protocolo = protocolosMap.get(protocoloId);
              if (protocolo && (protocolo as any).precificacao) {
                valor = (protocolo as any).precificacao.precoVenda || 0;
                descricao = (protocolo as any).nome || descricao;
              }
            }
          }
        }

        // Se não encontrou valor, pular
        if (valor <= 0) {
          // Tentar valor padrão de 100 para não deixar zerado
          valor = 100;
        }

        const pacienteId = (agendamento as any).pacienteId;
        if (!pacienteId) {
          erros.push(`Agendamento ${agendamento.id} sem paciente`);
          continue;
        }

        try {
          // Criar débito
          const debitoRef = await addDoc(collection(db, COLLECTIONS.DEBITOS), {
            pacienteId,
            agendamentoId: agendamento.id,
            prescricaoId: prescricaoId || null,
            descricao,
            valorTotal: valor,
            valorPago: 0,
            valorPendente: valor,
            formaPagamento: "pix",
            parcelado: false,
            status: "pendente",
            dataVencimento: (agendamento as any).dataHora || new Date(),
            observacoes: `Débito gerado pela sincronização automática`,
            comprovantes: [],
            createdBy,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          // Atualizar saldo do paciente
          const saldoRef = doc(db, SALDOS_COLLECTION, pacienteId);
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

          // Registrar movimentação
          await addDoc(collection(db, MOVIMENTACOES_COLLECTION), {
            pacienteId,
            tipo: TipoMovimentacaoFinanceira.AGENDAMENTO,
            status: StatusMovimentacaoFinanceira.PENDENTE,
            valor,
            saldoAnterior: saldoPendenteAnterior,
            saldoAtual: saldoPendenteAnterior + valor,
            agendamentoId: agendamento.id,
            prescricaoId: prescricaoId || null,
            debitoId: debitoRef.id,
            descricao: `Sincronização - ${descricao}`,
            createdBy,
            createdAt: serverTimestamp(),
          });

          // Atualizar saldo
          const { setDoc } = await import("firebase/firestore");
          await setDoc(saldoRef, {
            ...saldoData,
            totalPendente: saldoPendenteAnterior + valor,
            quantidadePendentes: (saldoData.quantidadePendentes || 0) + 1,
            ultimaMovimentacao: serverTimestamp(),
            updatedAt: serverTimestamp(),
            createdAt: saldoData.createdAt || serverTimestamp(),
          }, { merge: true });

          criados++;
        } catch (error) {
          erros.push(`Erro no agendamento ${agendamento.id}: ${(error as Error).message}`);
        }
      }

      return { criados, ignorados, erros, total: agendamentos.length };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["debitos"] });
      queryClient.invalidateQueries({ queryKey: ["saldo-paciente"] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes-paciente"] });
      queryClient.invalidateQueries({ queryKey: ["agendamentos"] });

      if (result.criados > 0) {
        toast.success(`Sincronização concluída!`, {
          description: `${result.criados} débito(s) criado(s), ${result.ignorados} já existente(s)`,
        });
      } else if (result.ignorados > 0) {
        toast.info("Todos os agendamentos já possuem débitos");
      } else {
        toast.info("Nenhum agendamento encontrado para sincronizar");
      }

      if (result.erros.length > 0) {
        console.error("Erros na sincronização:", result.erros);
      }
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao sincronizar agendamentos:", error);
      toast.error("Erro ao sincronizar agendamentos");
    },
  });
}
