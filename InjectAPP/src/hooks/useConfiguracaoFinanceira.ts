import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/lib/firebase/collections";
import {
  DespesaFixa,
  MeioPagamento,
  GatewayPagamento,
  MeioPagamentoDireto,
  TipoTransacao,
  StatusPagamento,
  FormaPagamento,
  FrequenciaDespesa
} from "@/types";
import { toast } from "sonner";
import { startOfMonth, endOfMonth, addDays, addWeeks, setDate, getDate } from "date-fns";

const DESPESAS_FIXAS_COLLECTION = COLLECTIONS.DESPESAS_FIXAS;
const MEIOS_PAGAMENTO_COLLECTION = COLLECTIONS.MEIOS_PAGAMENTO;
const GATEWAYS_COLLECTION = COLLECTIONS.GATEWAYS_PAGAMENTO;
const MEIOS_DIRETO_COLLECTION = COLLECTIONS.MEIOS_PAGAMENTO_DIRETO;

// ==================== DESPESAS FIXAS ====================

/**
 * Hook para listar todas as despesas fixas
 */
export function useDespesasFixas(apenasAtivas?: boolean) {
  return useQuery({
    queryKey: ["despesas-fixas", apenasAtivas],
    queryFn: async () => {
      let q = query(
        collection(db, DESPESAS_FIXAS_COLLECTION),
        orderBy("nome", "asc")
      );

      const snapshot = await getDocs(q);
      let despesas = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as DespesaFixa[];

      if (apenasAtivas) {
        despesas = despesas.filter((d) => d.ativa);
      }

      return despesas;
    },
  });
}

/**
 * Hook para buscar uma despesa fixa específica
 */
export function useDespesaFixa(id: string | null) {
  return useQuery({
    queryKey: ["despesa-fixa", id],
    queryFn: async () => {
      if (!id) return null;

      const docRef = doc(db, DESPESAS_FIXAS_COLLECTION, id);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error("Despesa fixa não encontrada");
      }

      return {
        id: docSnap.id,
        ...docSnap.data(),
      } as DespesaFixa;
    },
    enabled: !!id,
  });
}

/**
 * Hook para criar uma despesa fixa
 */
export function useCreateDespesaFixa() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<DespesaFixa, "id" | "createdAt" | "updatedAt">) => {
      const despesaData = {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, DESPESAS_FIXAS_COLLECTION), despesaData);
      return docRef.id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["despesas-fixas"] });
      toast.success("Despesa fixa criada com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao criar despesa fixa:", error);
      toast.error("Erro ao criar despesa fixa");
    },
  });
}

/**
 * Hook para atualizar uma despesa fixa
 */
export function useUpdateDespesaFixa() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<DespesaFixa>;
    }) => {
      const docRef = doc(db, DESPESAS_FIXAS_COLLECTION, id);
      await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp(),
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["despesas-fixas"] });
      queryClient.invalidateQueries({ queryKey: ["despesa-fixa", variables.id] });
      toast.success("Despesa fixa atualizada com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao atualizar despesa fixa:", error);
      toast.error("Erro ao atualizar despesa fixa");
    },
  });
}

/**
 * Hook para deletar uma despesa fixa
 */
export function useDeleteDespesaFixa() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const docRef = doc(db, DESPESAS_FIXAS_COLLECTION, id);
      await deleteDoc(docRef);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["despesas-fixas"] });
      toast.success("Despesa fixa removida com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao remover despesa fixa:", error);
      toast.error("Erro ao remover despesa fixa");
    },
  });
}

// ==================== MEIOS DE PAGAMENTO ====================

/**
 * Hook para listar todos os meios de pagamento
 */
export function useMeiosPagamento(apenasAtivos?: boolean) {
  return useQuery({
    queryKey: ["meios-pagamento", apenasAtivos],
    queryFn: async () => {
      let q = query(
        collection(db, MEIOS_PAGAMENTO_COLLECTION),
        orderBy("nome", "asc")
      );

      const snapshot = await getDocs(q);
      let meios = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as MeioPagamento[];

      if (apenasAtivos) {
        meios = meios.filter((m) => m.ativo);
      }

      return meios;
    },
  });
}

/**
 * Hook para buscar um meio de pagamento específico
 */
export function useMeioPagamento(id: string | null) {
  return useQuery({
    queryKey: ["meio-pagamento", id],
    queryFn: async () => {
      if (!id) return null;

      const docRef = doc(db, MEIOS_PAGAMENTO_COLLECTION, id);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error("Meio de pagamento não encontrado");
      }

      return {
        id: docSnap.id,
        ...docSnap.data(),
      } as MeioPagamento;
    },
    enabled: !!id,
  });
}

/**
 * Hook para criar um meio de pagamento
 */
export function useCreateMeioPagamento() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<MeioPagamento, "id" | "createdAt" | "updatedAt">) => {
      const meioData = {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, MEIOS_PAGAMENTO_COLLECTION), meioData);
      return docRef.id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meios-pagamento"] });
      toast.success("Meio de pagamento criado com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao criar meio de pagamento:", error);
      toast.error("Erro ao criar meio de pagamento");
    },
  });
}

/**
 * Hook para atualizar um meio de pagamento
 */
export function useUpdateMeioPagamento() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<MeioPagamento>;
    }) => {
      const docRef = doc(db, MEIOS_PAGAMENTO_COLLECTION, id);
      await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp(),
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["meios-pagamento"] });
      queryClient.invalidateQueries({ queryKey: ["meio-pagamento", variables.id] });
      toast.success("Meio de pagamento atualizado com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao atualizar meio de pagamento:", error);
      toast.error("Erro ao atualizar meio de pagamento");
    },
  });
}

/**
 * Hook para deletar um meio de pagamento
 */
export function useDeleteMeioPagamento() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const docRef = doc(db, MEIOS_PAGAMENTO_COLLECTION, id);
      await deleteDoc(docRef);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meios-pagamento"] });
      toast.success("Meio de pagamento removido com sucesso!");
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao remover meio de pagamento:", error);
      toast.error("Erro ao remover meio de pagamento");
    },
  });
}

/**
 * Calcular valor líquido após taxas
 */
export function calcularValorLiquido(valorBruto: number, meio: MeioPagamento): number {
  const taxaPercentual = (valorBruto * meio.taxaPercentual) / 100;
  const taxaFixa = meio.taxaFixa || 0;
  return valorBruto - taxaPercentual - taxaFixa;
}

/**
 * Calcular taxa total
 */
export function calcularTaxaTotal(valorBruto: number, meio: MeioPagamento): number {
  const taxaPercentual = (valorBruto * meio.taxaPercentual) / 100;
  const taxaFixa = meio.taxaFixa || 0;
  return taxaPercentual + taxaFixa;
}

// ==================== GERAÇÃO DE TRANSAÇÕES ====================

/**
 * Hook para gerar transações de despesas fixas para um mês específico
 */
export function useGerarDespesasFixasMes() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      mes,
      createdBy,
    }: {
      mes: Date;
      createdBy: string;
    }) => {
      // Buscar despesas fixas ativas que devem gerar automaticamente
      const despesasQuery = query(
        collection(db, DESPESAS_FIXAS_COLLECTION),
        where("ativa", "==", true),
        where("gerarAutomaticamente", "==", true)
      );

      const despesasSnapshot = await getDocs(despesasQuery);
      const despesas = despesasSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as DespesaFixa[];

      if (despesas.length === 0) {
        return { criadas: 0, ignoradas: 0, erros: 0 };
      }

      // Verificar transações já existentes para este mês
      const inicioMes = startOfMonth(mes);
      const fimMes = endOfMonth(mes);

      // Buscar todas as transações e filtrar no cliente para evitar índice composto
      const transacoesSnapshot = await getDocs(collection(db, COLLECTIONS.TRANSACOES));
      const transacoesExistentes = transacoesSnapshot.docs
        .map((doc) => doc.data())
        .filter((t: any) => {
          if (t.tipo !== TipoTransacao.DESPESA) return false;
          const dataVencimento = t.dataVencimento instanceof Timestamp
            ? t.dataVencimento.toDate()
            : new Date(t.dataVencimento);
          return dataVencimento >= inicioMes && dataVencimento <= fimMes;
        });

      // Criar mapa de despesas já geradas (despesaFixaId + data)
      const despesasJaGeradas = new Set(
        transacoesExistentes
          .filter((t: any) => t.despesaFixaId)
          .map((t: any) => {
            const data = t.dataVencimento instanceof Timestamp
              ? t.dataVencimento.toDate()
              : new Date(t.dataVencimento);
            return `${t.despesaFixaId}_${data.getDate()}`;
          })
      );

      let criadas = 0;
      let ignoradas = 0;
      let erros = 0;

      for (const despesa of despesas) {
        try {
          // Calcular datas de vencimento baseado na frequência
          const datasVencimento = calcularDatasVencimento(despesa, mes);

          for (const dataVencimento of datasVencimento) {
            // Verificar se já foi gerada para esta data específica
            const chave = `${despesa.id}_${dataVencimento.getDate()}`;
            if (despesasJaGeradas.has(chave)) {
              ignoradas++;
              continue;
            }

            // Criar transação de despesa
            await addDoc(collection(db, COLLECTIONS.TRANSACOES), {
              tipo: TipoTransacao.DESPESA,
              categoria: despesa.categoria,
              descricao: despesa.nome,
              valor: despesa.valor,
              formaPagamento: FormaPagamento.PIX, // Padrão, pode ser alterado depois
              status: StatusPagamento.PENDENTE,
              dataVencimento: Timestamp.fromDate(dataVencimento),
              despesaFixaId: despesa.id, // Referência à despesa fixa
              observacoes: despesa.descricao || `Despesa fixa: ${despesa.nome}`,
              createdBy,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });

            criadas++;

            // Adicionar ao set para evitar duplicata no mesmo ciclo
            despesasJaGeradas.add(chave);
          }
        } catch (error) {
          console.error(`Erro ao gerar transação para ${despesa.nome}:`, error);
          erros++;
        }
      }

      return { criadas, ignoradas, erros };
    },
    onSuccess: (result) => {
      console.log("📊 Resultado geração despesas:", result);

      queryClient.invalidateQueries({ queryKey: ["transacoes"] });
      queryClient.invalidateQueries({ queryKey: ["transacoes-mes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-financeiro"] });
      queryClient.invalidateQueries({ queryKey: ["despesas-fixas"] });

      if (result.criadas > 0) {
        toast.success(`${result.criadas} despesa(s) gerada(s) com sucesso!`);
      }
      // Não mostrar toast para ignoradas ou zero - é automático

      if (result.erros > 0) {
        toast.error(`${result.erros} erro(s) ao gerar despesas`);
      }
    },
    onError: (error: Error) => {
      console.error("❌ Erro ao gerar despesas fixas:", error);
      toast.error("Erro ao gerar despesas fixas");
    },
  });
}

/**
 * Calcula as datas de vencimento para uma despesa fixa em um mês
 */
function calcularDatasVencimento(despesa: DespesaFixa, mes: Date): Date[] {
  const datas: Date[] = [];
  const inicioMes = startOfMonth(mes);
  const fimMes = endOfMonth(mes);

  switch (despesa.frequencia) {
    case FrequenciaDespesa.MENSAL: {
      // Uma vez no mês, no dia configurado
      let dataVencimento = setDate(inicioMes, Math.min(despesa.diaVencimento, getDate(fimMes)));
      datas.push(dataVencimento);
      break;
    }

    case FrequenciaDespesa.SEMANAL: {
      // Uma vez por semana (aproximadamente 4 vezes no mês)
      let dataAtual = setDate(inicioMes, despesa.diaVencimento <= 7 ? despesa.diaVencimento : 1);
      while (dataAtual <= fimMes) {
        if (dataAtual >= inicioMes) {
          datas.push(new Date(dataAtual));
        }
        dataAtual = addWeeks(dataAtual, 1);
      }
      break;
    }

    case FrequenciaDespesa.QUINZENAL: {
      // Duas vezes no mês
      const primeiroDia = Math.min(despesa.diaVencimento, 15);
      const segundoDia = Math.min(despesa.diaVencimento + 15, getDate(fimMes));

      datas.push(setDate(inicioMes, primeiroDia));
      if (segundoDia !== primeiroDia) {
        datas.push(setDate(inicioMes, segundoDia));
      }
      break;
    }

    case FrequenciaDespesa.ANUAL: {
      // Apenas se for o mês correto (baseado no diaVencimento como dia do ano)
      // Simplificando: gera no mês atual se diaVencimento <= 12 (representando o mês)
      const mesAtual = mes.getMonth() + 1;
      if (despesa.diaVencimento === mesAtual || despesa.diaVencimento > 12) {
        datas.push(setDate(inicioMes, 1)); // Primeiro dia do mês
      }
      break;
    }

    case FrequenciaDespesa.UNICA: {
      // Despesa única não gera automaticamente todo mês
      break;
    }
  }

  return datas;
}

// ==================== GATEWAYS DE PAGAMENTO ====================

/**
 * Hook para listar todos os gateways de pagamento
 */
export function useGatewaysPagamento(apenasAtivos?: boolean) {
  return useQuery({
    queryKey: ["gateways-pagamento", apenasAtivos],
    queryFn: async () => {
      const q = query(
        collection(db, GATEWAYS_COLLECTION),
        orderBy("nome", "asc")
      );

      const snapshot = await getDocs(q);
      let gateways = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as GatewayPagamento[];

      if (apenasAtivos) {
        gateways = gateways.filter((g) => g.ativo);
      }

      return gateways;
    },
  });
}

/**
 * Hook para criar um gateway de pagamento
 */
export function useCreateGatewayPagamento() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<GatewayPagamento, "id" | "createdAt" | "updatedAt">) => {
      const docRef = await addDoc(collection(db, GATEWAYS_COLLECTION), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { id: docRef.id, ...data };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gateways-pagamento"] });
      toast.success("Gateway criado com sucesso");
    },
    onError: (error: Error) => {
      toast.error(`Erro ao criar gateway: ${error.message}`);
    },
  });
}

/**
 * Hook para atualizar um gateway de pagamento
 */
export function useUpdateGatewayPagamento() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<GatewayPagamento> }) => {
      const docRef = doc(db, GATEWAYS_COLLECTION, id);
      await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp(),
      });
      return { id, ...data };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gateways-pagamento"] });
      toast.success("Gateway atualizado com sucesso");
    },
    onError: (error: Error) => {
      toast.error(`Erro ao atualizar gateway: ${error.message}`);
    },
  });
}

/**
 * Hook para deletar um gateway de pagamento
 */
export function useDeleteGatewayPagamento() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await deleteDoc(doc(db, GATEWAYS_COLLECTION, id));
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gateways-pagamento"] });
      toast.success("Gateway excluído com sucesso");
    },
    onError: (error: Error) => {
      toast.error(`Erro ao excluir gateway: ${error.message}`);
    },
  });
}

// ==================== MEIOS DE PAGAMENTO DIRETO ====================

/**
 * Hook para listar todos os meios de pagamento direto
 */
export function useMeiosPagamentoDireto(apenasAtivos?: boolean) {
  return useQuery({
    queryKey: ["meios-pagamento-direto", apenasAtivos],
    queryFn: async () => {
      const q = query(
        collection(db, MEIOS_DIRETO_COLLECTION),
        orderBy("nome", "asc")
      );

      const snapshot = await getDocs(q);
      let meios = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as MeioPagamentoDireto[];

      if (apenasAtivos) {
        meios = meios.filter((m) => m.ativo);
      }

      return meios;
    },
  });
}

/**
 * Hook para criar um meio de pagamento direto
 */
export function useCreateMeioPagamentoDireto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<MeioPagamentoDireto, "id" | "createdAt" | "updatedAt">) => {
      const docRef = await addDoc(collection(db, MEIOS_DIRETO_COLLECTION), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { id: docRef.id, ...data };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meios-pagamento-direto"] });
      toast.success("Meio de pagamento criado com sucesso");
    },
    onError: (error: Error) => {
      toast.error(`Erro ao criar meio de pagamento: ${error.message}`);
    },
  });
}

/**
 * Hook para atualizar um meio de pagamento direto
 */
export function useUpdateMeioPagamentoDireto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<MeioPagamentoDireto> }) => {
      const docRef = doc(db, MEIOS_DIRETO_COLLECTION, id);
      await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp(),
      });
      return { id, ...data };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meios-pagamento-direto"] });
      toast.success("Meio de pagamento atualizado com sucesso");
    },
    onError: (error: Error) => {
      toast.error(`Erro ao atualizar meio de pagamento: ${error.message}`);
    },
  });
}

/**
 * Hook para deletar um meio de pagamento direto
 */
export function useDeleteMeioPagamentoDireto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await deleteDoc(doc(db, MEIOS_DIRETO_COLLECTION, id));
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meios-pagamento-direto"] });
      toast.success("Meio de pagamento excluído com sucesso");
    },
    onError: (error: Error) => {
      toast.error(`Erro ao excluir meio de pagamento: ${error.message}`);
    },
  });
}
