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
import { Transacao, TipoTransacao, StatusPagamento } from "@/types";
import { useAuth } from "./useAuth";
import { startOfMonth, endOfMonth } from "date-fns";

// Converter snapshot para Transacao
const toTransacao = (snapshot: any) => {
  const data = snapshot.data() as Transacao & {
    dataVencimento?: Timestamp | Date;
    dataPagamento?: Timestamp | Date;
  };

  return {
    ...data,
    id: snapshot.id,
    dataVencimento:
      data?.dataVencimento instanceof Timestamp
        ? data.dataVencimento.toDate()
        : (data?.dataVencimento as Date) || new Date(),
    dataPagamento:
      data?.dataPagamento instanceof Timestamp
        ? data.dataPagamento.toDate()
        : (data?.dataPagamento as Date | undefined),
  } as Transacao;
};

// Listar todas as transações
export function useTransacoes(tipo?: TipoTransacao, status?: StatusPagamento) {
  return useQuery({
    queryKey: ["transacoes", tipo, status],
    queryFn: async () => {
      const ref = collection(db, COLLECTIONS.TRANSACOES);
      let constraints: any[] = [orderBy("dataVencimento", "desc")];

      if (tipo) constraints.push(where("tipo", "==", tipo));
      if (status) constraints.push(where("status", "==", status));

      const snapshot = await getDocs(query(ref, ...constraints));
      return snapshot.docs.map(toTransacao);
    },
  });
}

// Listar transações do mês
export function useTransacoesMes(mes: Date) {
  return useQuery({
    queryKey: ["transacoes-mes", mes.toISOString()],
    queryFn: async () => {
      const ref = collection(db, COLLECTIONS.TRANSACOES);
      const inicio = Timestamp.fromDate(startOfMonth(mes));
      const fim = Timestamp.fromDate(endOfMonth(mes));

      const snapshot = await getDocs(
        query(
          ref,
          where("dataVencimento", ">=", inicio),
          where("dataVencimento", "<=", fim),
          orderBy("dataVencimento", "asc")
        )
      );
      return snapshot.docs.map(toTransacao);
    },
  });
}

// Buscar uma transação
export function useTransacao(id: string | undefined) {
  return useQuery({
    queryKey: ["transacao", id],
    queryFn: async () => {
      if (!id) return null;
      const docRef = doc(db, COLLECTIONS.TRANSACOES, id);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) return null;
      return toTransacao(docSnap);
    },
    enabled: !!id,
  });
}

// Criar transação
export function useCreateTransacao() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: Omit<Transacao, "id" | "createdAt" | "updatedAt" | "createdBy">) => {
      const docRef = doc(collection(db, COLLECTIONS.TRANSACOES));

      const transacao = {
        ...data,
        dataVencimento: Timestamp.fromDate(data.dataVencimento),
        dataPagamento: data.dataPagamento ? Timestamp.fromDate(data.dataPagamento) : null,
        createdBy: user?.id || "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      // Remove campos undefined
      Object.keys(transacao).forEach((key) => {
        if (transacao[key as keyof typeof transacao] === undefined) {
          delete transacao[key as keyof typeof transacao];
        }
      });

      await setDoc(docRef, transacao);
      return { id: docRef.id, ...data };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transacoes"] });
      queryClient.invalidateQueries({ queryKey: ["transacoes-mes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-financeiro"] });
    },
  });
}

// Atualizar transação
export function useUpdateTransacao() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Transacao> }) => {
      const docRef = doc(db, COLLECTIONS.TRANSACOES, id);

      const updateData: any = {
        ...data,
        updatedAt: serverTimestamp(),
      };

      if (data.dataVencimento) {
        updateData.dataVencimento = Timestamp.fromDate(data.dataVencimento);
      }

      if (data.dataPagamento) {
        updateData.dataPagamento = Timestamp.fromDate(data.dataPagamento);
      }

      // Remove campos undefined
      Object.keys(updateData).forEach((key) => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });

      await updateDoc(docRef, updateData);
      return { id, ...data };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transacoes"] });
      queryClient.invalidateQueries({ queryKey: ["transacao"] });
      queryClient.invalidateQueries({ queryKey: ["transacoes-mes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-financeiro"] });
    },
  });
}

// Marcar como pago
export function useMarcarComoPago() {
  const updateTransacao = useUpdateTransacao();

  return useMutation({
    mutationFn: async ({ id, dataPagamento }: { id: string; dataPagamento?: Date }) => {
      return updateTransacao.mutateAsync({
        id,
        data: {
          status: StatusPagamento.PAGO,
          dataPagamento: dataPagamento || new Date(),
        },
      });
    },
  });
}

// Deletar transação
export function useDeleteTransacao() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const docRef = doc(db, COLLECTIONS.TRANSACOES, id);
      await deleteDoc(docRef);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transacoes"] });
      queryClient.invalidateQueries({ queryKey: ["transacoes-mes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-financeiro"] });
    },
  });
}

// Dashboard financeiro
export function useDashboardFinanceiro(mes: Date) {
  return useQuery({
    queryKey: ["dashboard-financeiro", mes.toISOString()],
    queryFn: async () => {
      const inicio = Timestamp.fromDate(startOfMonth(mes));
      const fim = Timestamp.fromDate(endOfMonth(mes));

      // Buscar transações do mês
      const transacoesRef = collection(db, COLLECTIONS.TRANSACOES);
      const transacoesSnapshot = await getDocs(
        query(
          transacoesRef,
          where("dataVencimento", ">=", inicio),
          where("dataVencimento", "<=", fim),
          orderBy("dataVencimento", "asc")
        )
      );
      const transacoes = transacoesSnapshot.docs.map(toTransacao);

      // Buscar débitos do mês (baseado na data de vencimento)
      const debitosRef = collection(db, COLLECTIONS.DEBITOS);
      const debitosSnapshot = await getDocs(debitosRef);
      const debitos = debitosSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })).filter((debito: any) => {
        const dataVencimento = debito.dataVencimento instanceof Timestamp
          ? debito.dataVencimento.toDate()
          : new Date(debito.dataVencimento);
        return dataVencimento >= startOfMonth(mes) && dataVencimento <= endOfMonth(mes);
      });

      // Calcular totais de transações
      const receitas = transacoes.filter((t) => t.tipo === TipoTransacao.RECEITA);
      const despesas = transacoes.filter((t) => t.tipo === TipoTransacao.DESPESA);

      const receitasPagas = receitas.filter((t) => t.status === StatusPagamento.PAGO);
      const receitasPendentes = receitas.filter((t) => t.status === StatusPagamento.PENDENTE);
      const despesasPagas = despesas.filter((t) => t.status === StatusPagamento.PAGO);
      const despesasPendentes = despesas.filter((t) => t.status === StatusPagamento.PENDENTE);

      // Totais de transações
      let totalReceitasPagas = receitasPagas.reduce((acc, t) => acc + t.valor, 0);
      let totalReceitasPendentes = receitasPendentes.reduce((acc, t) => acc + t.valor, 0);
      const totalDespesasPagas = despesasPagas.reduce((acc, t) => acc + t.valor, 0);
      const totalDespesasPendentes = despesasPendentes.reduce((acc, t) => acc + t.valor, 0);

      // Adicionar débitos de pacientes às receitas
      const debitosPagos = debitos.filter((d: any) => d.status === "pago");
      const debitosPendentes = debitos.filter((d: any) =>
        d.status === "pendente" || d.status === "vencido" || d.status === "parcial"
      );

      const totalDebitosPagos = debitosPagos.reduce((acc, d: any) => acc + (d.valorPago || d.valorTotal), 0);
      const totalDebitosPendentes = debitosPendentes.reduce((acc, d: any) => acc + d.valorPendente, 0);

      // Somar débitos às receitas
      totalReceitasPagas += totalDebitosPagos;
      totalReceitasPendentes += totalDebitosPendentes;

      const saldoRealizado = totalReceitasPagas - totalDespesasPagas;
      const saldoPrevisto = totalReceitasPagas + totalReceitasPendentes - (totalDespesasPagas + totalDespesasPendentes);

      return {
        totalReceitasPagas,
        totalReceitasPendentes,
        totalDespesasPagas,
        totalDespesasPendentes,
        saldoRealizado,
        saldoPrevisto,
        quantidadeReceitas: receitas.length + debitosPagos.length,
        quantidadeDespesas: despesas.length,
        // Dados adicionais dos débitos
        totalDebitosPagos,
        totalDebitosPendentes,
        quantidadeDebitos: debitos.length,
      };
    },
  });
}
