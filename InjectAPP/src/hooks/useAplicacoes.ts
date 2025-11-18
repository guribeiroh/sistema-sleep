import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  Timestamp,
  serverTimestamp,
  runTransaction,
  type DocumentSnapshot,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/lib/firebase/collections";
import {
  Aplicacao,
  AplicacaoEstoqueMovimentacao,
  ChecklistCincoC,
  Lote,
  Medicamento,
  MovimentacaoEstoque,
  Prescricao,
  StatusAplicacao,
  ViaAdministracao,
} from "@/types";
import { createAuditLog } from "@/lib/firebase/firestore-helpers";
import { useAuth } from "./useAuth";
import { AplicacaoInput } from "@/lib/validations/schemas";
import { parseDoseToNumber } from "@/lib/utils";
import { ajustarReservaAposConclusao } from "@/lib/estoque-reservas";
import { calcularDosagemComSugestaoSeringa } from "@/lib/calculos-dosagem";
import { TipoTransacao, CategoriaReceita, FormaPagamento, StatusPagamento } from "@/types";

const toAplicacao = (
  snapshot: QueryDocumentSnapshot<Record<string, unknown>> | DocumentSnapshot<Record<string, unknown>>
) => {
  const data = snapshot.data() as Aplicacao & {
    dataAgendada?: Timestamp | Date;
    dataRealizacao?: Timestamp | Date;
  };

  const dataAgendada =
    data?.dataAgendada instanceof Timestamp
      ? data.dataAgendada.toDate()
      : (data?.dataAgendada as Date | undefined) || new Date();

  return {
    ...data,
    id: snapshot.id,
    dataAgendada,
    dataRealizacao:
      data?.dataRealizacao instanceof Timestamp
        ? data.dataRealizacao
        : (data?.dataRealizacao as Timestamp | undefined),
    estoqueMovimentacoes: data?.estoqueMovimentacoes || [],
  } as Aplicacao;
};

const emptyChecklist = (userId?: string): ChecklistCincoC => ({
  pacienteCerto: { verificado: false, metodo: "verificacao_dupla", timestamp: null, verificadoPor: userId },
  medicamentoCerto: {
    verificado: false,
    codigoBarrasLido: false,
    loteId: "",
    timestamp: null,
    verificadoPor: userId,
  },
  doseCerta: { verificada: false, doseCalculada: null, timestamp: null, verificadoPor: userId },
  viaCerta: { verificada: false, via: ViaAdministracao.INTRAMUSCULAR, timestamp: null, verificadoPor: userId },
  horaCerta: { verificada: false, dentroJanelaTerapeutica: true, timestamp: null, verificadoPor: userId },
});

const finalizeAgendamento = async (agendamentoId: string | undefined, aplicacaoId: string) => {
  if (!agendamentoId) return;
  const agendamentoRef = doc(db, COLLECTIONS.AGENDAMENTOS, agendamentoId);
  await updateDoc(agendamentoRef, {
    status: "realizado",
    aplicacaoId,
    updatedAt: serverTimestamp(),
  });
};

const marcarCronogramaComoConcluido = async ({
  prescricaoId,
  cronogramaId,
  agendamentoId,
  aplicacaoId,
}: {
  prescricaoId: string;
  cronogramaId?: string;
  agendamentoId?: string;
  aplicacaoId: string;
}) => {
  if (!cronogramaId) return;
  const prescricaoRef = doc(db, COLLECTIONS.PRESCRICOES, prescricaoId);
  const prescricaoSnap = await getDoc(prescricaoRef);
  if (!prescricaoSnap.exists()) return;

  const prescricaoData = prescricaoSnap.data() as Prescricao;
  const now = Timestamp.now();
  const aplicacoesPlanejadas = (prescricaoData.aplicacoesPlanejadas || []).map((item) =>
    item.id === cronogramaId
      ? {
          ...item,
          cronogramaStatus: "realizado",
          agendamentoId: agendamentoId || item.agendamentoId,
          aplicacaoId,
          concluidaEm: now,
        }
      : item
  );

  await updateDoc(prescricaoRef, {
    aplicacoesPlanejadas,
    updatedAt: now,
  });
};

export function useAplicacoes(status?: StatusAplicacao) {
  return useQuery({
    queryKey: ["aplicacoes", status],
    queryFn: async () => {
      const aplicacoesRef = collection(db, COLLECTIONS.APLICACOES);
      const constraints = status
        ? [where("status", "==", status), orderBy("dataAgendada", "asc")]
        : [orderBy("dataAgendada", "asc")];

      const snapshot = await getDocs(query(aplicacoesRef, ...constraints));
      return snapshot.docs.map((docSnap) => toAplicacao(docSnap));
    },
  });
}

export function useAplicacoesDodia() {
  return useQuery({
    queryKey: ["aplicacoes", "hoje"],
    queryFn: async () => {
      const aplicacoesRef = collection(db, COLLECTIONS.APLICACOES);

      // Busca TODAS as aplicações ordenadas por data
      const snapshot = await getDocs(query(aplicacoesRef, orderBy("dataAgendada", "asc")));
      const todasAplicacoes = snapshot.docs.map((docSnap) => toAplicacao(docSnap));

      // Obtém hoje em São Paulo usando toLocaleString
      const hoje = new Date();
      const opcoes: Intl.DateTimeFormatOptions = {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      };

      const partesSP = new Intl.DateTimeFormat('en-US', opcoes).formatToParts(hoje);
      const ano = partesSP.find(p => p.type === 'year')!.value;
      const mes = partesSP.find(p => p.type === 'month')!.value;
      const dia = partesSP.find(p => p.type === 'day')!.value;

      // Cria início e fim do dia em string ISO no fuso de São Paulo
      const inicioDiaSPString = `${ano}-${mes}-${dia}T00:00:00.000-03:00`;
      const fimDiaSPString = `${ano}-${mes}-${dia}T23:59:59.999-03:00`;

      const inicioDiaUTC = new Date(inicioDiaSPString);
      const fimDiaUTC = new Date(fimDiaSPString);

      console.log('🔍 Debug Modo Aplicação:', {
        totalAplicacoes: todasAplicacoes.length,
        inicioDiaUTC: inicioDiaUTC.toISOString(),
        fimDiaUTC: fimDiaUTC.toISOString(),
        saoPauloTime: saoPauloTime.toISOString()
      });

      // Log de TODAS as aplicações para debug
      todasAplicacoes.forEach((app, index) => {
        console.log(`📋 Aplicação ${index + 1}:`, {
          id: app.id,
          dataAgendada: new Date(app.dataAgendada).toISOString(),
          status: app.status,
          pacienteId: app.pacienteId
        });
      });

      // Filtra apenas as aplicações do dia atual (em São Paulo)
      const aplicacoesDoDia = todasAplicacoes.filter((aplicacao) => {
        const dataAplicacao = new Date(aplicacao.dataAgendada);
        const dentroIntervalo = dataAplicacao >= inicioDiaUTC && dataAplicacao <= fimDiaUTC;

        console.log(`🔎 Verificando aplicação:`, {
          id: aplicacao.id,
          dataAplicacao: dataAplicacao.toISOString(),
          inicioDiaUTC: inicioDiaUTC.toISOString(),
          fimDiaUTC: fimDiaUTC.toISOString(),
          dentroIntervalo,
          comparacoes: {
            maiorQueInicio: dataAplicacao >= inicioDiaUTC,
            menorQueFim: dataAplicacao <= fimDiaUTC
          }
        });

        if (dentroIntervalo) {
          console.log('✅ Aplicação do dia:', {
            id: aplicacao.id,
            dataAgendada: dataAplicacao.toISOString(),
            pacienteId: aplicacao.pacienteId
          });
        }

        return dentroIntervalo;
      });

      console.log('📊 Total aplicações do dia:', aplicacoesDoDia.length);

      return aplicacoesDoDia;
    },
  });
}

export function useAplicacao(id: string | undefined) {
  return useQuery({
    queryKey: ["aplicacao", id],
    queryFn: async () => {
      if (!id) return null;
      const docRef = doc(db, COLLECTIONS.APLICACOES, id);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) return null;
      return toAplicacao(docSnap);
    },
    enabled: !!id,
  });
}

export function useCreateAplicacao() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: AplicacaoInput) => {
      const docRef = doc(collection(db, COLLECTIONS.APLICACOES));
      const checklist = emptyChecklist(user?.id);

      const prescricaoSnap = await getDoc(doc(db, COLLECTIONS.PRESCRICOES, data.prescricaoId));
      if (!prescricaoSnap.exists()) {
        throw new Error("Prescrição vinculada não foi encontrada.");
      }
      const prescricaoData = prescricaoSnap.data() as Prescricao;

      const cronogramaDose =
        data.cronogramaId &&
        prescricaoData.aplicacoesPlanejadas?.find((item) => item.id === data.cronogramaId)?.dose;

      const doseCalculadaMg =
        parseDoseToNumber(cronogramaDose) ?? parseDoseToNumber(prescricaoData.dose);

      if (!doseCalculadaMg || doseCalculadaMg <= 0) {
        throw new Error(
          "Não foi possível interpretar a dose em mg para esta prescrição. Verifique o cadastro."
        );
      }

      const medicamentoSnap = await getDoc(doc(db, COLLECTIONS.MEDICAMENTOS, data.medicamentoId));
      if (!medicamentoSnap.exists()) {
        throw new Error("Medicamento selecionado não existe mais.");
      }

      const medicamento = medicamentoSnap.data() as Medicamento;

      // Usar novo cálculo com regra de três
      let volumeCalculadoMl: number | null = null;
      let unidadesCalculadas: number | null = null;
      let calculoDetalhado = null;

      try {
        const resultado = calcularDosagemComSugestaoSeringa(
          doseCalculadaMg,
          medicamento.concentracaoMg,
          medicamento.volumeMl,
          medicamento.seringaRecomendada
        );

        volumeCalculadoMl = resultado.volumeMl;
        unidadesCalculadas = resultado.unidadesInsulinaUI || null;
        calculoDetalhado = resultado;
      } catch (error) {
        console.error("Erro ao calcular dosagem:", error);
        // Fallback para cálculo simples se houver erro
        const mgPorMl =
          medicamento.volumeMl > 0 ? medicamento.concentracaoMg / medicamento.volumeMl : null;
        volumeCalculadoMl =
          mgPorMl && mgPorMl > 0 ? Number((doseCalculadaMg / mgPorMl).toFixed(3)) : null;
      }

      const lotesSnapshot = await getDocs(collection(db, COLLECTIONS.LOTES));
      const lotesDisponiveis = lotesSnapshot.docs
        .map((docSnap) => ({ ...(docSnap.data() as Lote), id: docSnap.id }))
        .filter((lote) => lote.medicamentoId === data.medicamentoId && lote.quantidadeAtual > 0);

      if (!lotesDisponiveis.length) {
        throw new Error("Nenhum lote com estoque disponível para este medicamento.");
      }

      const preferencialId = data.loteId;
      const ordenarPorValidade = (a: Lote, b: Lote) => {
        const dataA = a.dataValidade?.toDate?.() || new Date(a.dataValidade);
        const dataB = b.dataValidade?.toDate?.() || new Date(b.dataValidade);
        return dataA.getTime() - dataB.getTime();
      };

      const lotesOrdenados = [
        ...lotesDisponiveis.filter((lote) => lote.id === preferencialId),
        ...lotesDisponiveis.filter((lote) => lote.id !== preferencialId).sort(ordenarPorValidade),
      ];

      // Calcula o total de mg disponível nos lotes
      // quantidadeAtual já está em mg (não precisa multiplicar por concentração)
      const totalDisponivelMg = lotesOrdenados.reduce(
        (acc, lote) => acc + (lote.quantidadeAtual || 0),
        0
      );

      if (totalDisponivelMg < doseCalculadaMg) {
        throw new Error(
          `Estoque insuficiente. Disponível: ${totalDisponivelMg.toFixed(2)}mg, Necessário: ${doseCalculadaMg.toFixed(2)}mg`
        );
      }

      const createdAt = Timestamp.now();
      const updatedAt = Timestamp.now();

      const firestorePayload: Record<string, unknown> = {
        ...data,
        status: StatusAplicacao.AGENDADA,
        dataAgendada: Timestamp.fromDate(data.dataAgendada),
        dataRealizacao: null,
        checklist,
        criadoPor: user?.id || null,
        createdAt,
        updatedAt,
        doseCalculadaMg,
        volumeCalculadoMl,
        unidadesCalculadas,
        estoqueMovimentacoes: [], // Inicialmente vazio, será preenchido quando marcar como concluída
      };

      Object.keys(firestorePayload).forEach((key) => {
        if (firestorePayload[key] === undefined) {
          delete firestorePayload[key];
        }
      });

      // Não debita do estoque na criação, apenas cria o registro da aplicação
      await runTransaction(db, async (transaction) => {
        transaction.set(docRef, firestorePayload);
      });

      await Promise.all([
        finalizeAgendamento(data.agendamentoId, docRef.id),
        marcarCronogramaComoConcluido({
          prescricaoId: data.prescricaoId,
          cronogramaId: data.cronogramaId,
          agendamentoId: data.agendamentoId,
          aplicacaoId: docRef.id,
        }),
      ]);

      if (user) {
        await createAuditLog(user.id, "criar", "Aplicacao", docRef.id, undefined, firestorePayload);
      }

      queryClient.invalidateQueries({ queryKey: ["aplicacoes"] });

      return {
        id: docRef.id,
        ...data,
        status: StatusAplicacao.AGENDADA,
        checklist,
        dataAgendada: data.dataAgendada,
        createdAt,
        updatedAt,
        doseCalculadaMg,
        volumeCalculadoMl,
        unidadesCalculadas,
        estoqueMovimentacoes: [],
      } as Aplicacao;
    },
  });
}

export function useUpdateAplicacao() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Aplicacao> }) => {
      const docRef = doc(db, COLLECTIONS.APLICACOES, id);
      const payload: Record<string, unknown> = {
        ...data,
        updatedAt: serverTimestamp(),
      };

      if (data.dataAgendada) {
        payload.dataAgendada = Timestamp.fromDate(new Date(data.dataAgendada));
      }

      await updateDoc(docRef, payload);

      if (user) {
        await createAuditLog(user.id, "atualizar", "Aplicacao", id, undefined, data as Record<string, unknown>);
      }

      return { id, ...data };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["aplicacoes"] });
      queryClient.invalidateQueries({ queryKey: ["aplicacao", variables.id] });
    },
  });
}

export function useUpdateAplicacaoStatus() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: StatusAplicacao }) => {
      const docRef = doc(db, COLLECTIONS.APLICACOES, id);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error("Aplicação não encontrada");
      }

      const aplicacaoAtual = docSnap.data() as Aplicacao;
      const statusAnterior = aplicacaoAtual.status;

      // Se está marcando como CONCLUÍDA e ainda não foi concluída antes
      if (status === StatusAplicacao.CONCLUIDA && statusAnterior !== StatusAplicacao.CONCLUIDA) {
        console.log("🔵 INICIANDO DÉBITO DE ESTOQUE", {
          aplicacaoId: id,
          statusAnterior,
          statusNovo: status
        });

        // Buscar dados necessários para o débito
        const doseCalculadaMg = aplicacaoAtual.doseCalculadaMg;
        const medicamentoId = aplicacaoAtual.medicamentoId;
        const lotePreferencialId = aplicacaoAtual.loteId;

        console.log("📊 Dados da aplicação:", {
          doseCalculadaMg,
          medicamentoId,
          lotePreferencialId
        });

        if (!doseCalculadaMg || doseCalculadaMg <= 0) {
          throw new Error("Dose calculada inválida para debitar do estoque");
        }

        // Buscar o medicamento para obter a concentração
        const medicamentoSnap = await getDoc(doc(db, COLLECTIONS.MEDICAMENTOS, medicamentoId));
        if (!medicamentoSnap.exists()) {
          throw new Error("Medicamento não encontrado");
        }
        const medicamento = medicamentoSnap.data() as Medicamento;

        // Buscar lotes disponíveis
        const lotesSnapshot = await getDocs(collection(db, COLLECTIONS.LOTES));
        const lotesDisponiveis = lotesSnapshot.docs
          .map((docSnap) => ({ ...(docSnap.data() as Lote), id: docSnap.id }))
          .filter((lote) => lote.medicamentoId === medicamentoId && lote.quantidadeAtual > 0);

        if (!lotesDisponiveis.length) {
          throw new Error("Nenhum lote com estoque disponível para este medicamento");
        }

        // Ordenar lotes (preferencial primeiro, depois por validade - FIFO)
        const ordenarPorValidade = (a: Lote, b: Lote) => {
          const dataA = a.dataValidade?.toDate?.() || new Date(a.dataValidade);
          const dataB = b.dataValidade?.toDate?.() || new Date(b.dataValidade);
          return dataA.getTime() - dataB.getTime();
        };

        const lotesOrdenados = [
          ...lotesDisponiveis.filter((lote) => lote.id === lotePreferencialId),
          ...lotesDisponiveis.filter((lote) => lote.id !== lotePreferencialId).sort(ordenarPorValidade),
        ];

        // Validar estoque disponível (quantidadeAtual já está em mg)
        const totalDisponivelMg = lotesOrdenados.reduce(
          (acc, lote) => acc + (lote.quantidadeAtual || 0),
          0
        );

        console.log("📦 Validação de estoque:", {
          totalDisponivelMg,
          doseCalculadaMg,
          lotesDisponiveis: lotesOrdenados.length
        });

        if (totalDisponivelMg < doseCalculadaMg) {
          throw new Error(
            `Estoque insuficiente para concluir. Disponível: ${totalDisponivelMg.toFixed(2)}mg, Necessário: ${doseCalculadaMg.toFixed(2)}mg`
          );
        }

        // Realizar débito do estoque em transação
        console.log("💉 Iniciando transação de débito...");
        await runTransaction(db, async (transaction) => {
          let restanteMg = doseCalculadaMg;
          const movimentacoesRegistradas: AplicacaoEstoqueMovimentacao[] = [];

          for (const loteBase of lotesOrdenados) {
            if (restanteMg <= 0) break;

            const loteRef = doc(db, COLLECTIONS.LOTES, loteBase.id);
            const loteSnap = await transaction.get(loteRef);
            if (!loteSnap.exists()) continue;

            const loteAtual = loteSnap.data() as Lote;
            if (loteAtual.medicamentoId !== medicamentoId) continue;

            // quantidadeAtual JÁ ESTÁ EM MG (não precisa converter!)
            const disponivelMg = loteAtual.quantidadeAtual || 0;
            if (disponivelMg <= 0) continue;

            // Quantidade em mg que será consumida deste lote
            const consumidaMg = Number(Math.min(restanteMg, disponivelMg).toFixed(3));
            if (consumidaMg <= 0) continue;

            const quantidadeAnteriorMg = disponivelMg;
            const quantidadeAtualMg = Number((disponivelMg - consumidaMg).toFixed(3));

            console.log(`💊 Debitando do lote ${loteBase.id}:`, {
              disponivelMg,
              consumidaMg,
              quantidadeAnteriorMg,
              quantidadeAtualMg,
              restanteMg
            });

            // Atualizar lote (em mg)
            transaction.update(loteRef, {
              quantidadeAtual: quantidadeAtualMg,
              updatedAt: serverTimestamp(),
            });

            // Registrar movimentação (em mg)
            const movimentacaoRef = doc(collection(db, COLLECTIONS.MOVIMENTACOES_ESTOQUE));
            const movimentacao: Omit<MovimentacaoEstoque, "id"> = {
              loteId: loteBase.id,
              medicamentoId,
              tipo: "saida",
              quantidade: consumidaMg,
              quantidadeAnterior: quantidadeAnteriorMg,
              quantidadeNova: quantidadeAtualMg,
              motivo: `Aplicação ${id} concluída - ${consumidaMg.toFixed(2)}mg`,
              aplicacaoId: id,
              responsavelId: user?.id || "",
              createdAt: Timestamp.now(),
            };

            transaction.set(movimentacaoRef, movimentacao);

            movimentacoesRegistradas.push({
              loteId: loteBase.id,
              movimentacaoId: movimentacaoRef.id,
              quantidadeConsumidaMg: consumidaMg,
              quantidadeAnteriorMg: quantidadeAnteriorMg,
              quantidadeAtualMg: quantidadeAtualMg,
            });

            restanteMg = Number((restanteMg - consumidaMg).toFixed(3));
          }

          if (restanteMg > 0.001) { // Tolerância para erros de arredondamento
            throw new Error(`Estoque insuficiente após tentativa de debitar múltiplos lotes. Faltam ${restanteMg.toFixed(2)}mg`);
          }

          console.log("✅ Débito concluído com sucesso!", {
            movimentacoesRegistradas: movimentacoesRegistradas.length,
            totalDebitadoMg: doseCalculadaMg
          });

          // Atualizar aplicação com movimentações e novo status
          transaction.update(docRef, {
            status,
            dataRealizacao: serverTimestamp(),
            updatedAt: serverTimestamp(),
            estoqueMovimentacoes: movimentacoesRegistradas,
          });
        });

        console.log("🎉 Transação finalizada!");

        // Ajustar reserva da prescrição após conclusão
        const prescricaoId = aplicacaoAtual.prescricaoId;
        if (prescricaoId) {
          const prescricaoRef = doc(db, COLLECTIONS.PRESCRICOES, prescricaoId);
          const prescricaoSnap = await getDoc(prescricaoRef);

          if (prescricaoSnap.exists()) {
            const prescricao = prescricaoSnap.data() as Prescricao;

            if (prescricao.reservasEstoque && prescricao.reservasEstoque.length > 0) {
              // Ajustar reserva liberando a quantidade consumida
              const novasReservas = await ajustarReservaAposConclusao(
                prescricaoId,
                prescricao.reservasEstoque,
                doseCalculadaMg
              );

              // Atualizar prescrição com novas reservas
              const novaQuantidadeTotal = novasReservas.reduce(
                (acc, r) => acc + r.quantidadeReservadaMg,
                0
              );

              await updateDoc(prescricaoRef, {
                reservasEstoque: novasReservas,
                quantidadeTotalReservadaMg: novaQuantidadeTotal,
                updatedAt: serverTimestamp(),
              });
            }
          }
        }

        // GERAR RECEITA AUTOMÁTICA se medicamento tiver preço configurado
        const medicamentoSnap2 = await getDoc(doc(db, COLLECTIONS.MEDICAMENTOS, aplicacaoAtual.medicamentoId));
        if (medicamentoSnap2.exists()) {
          const medicamentoData = medicamentoSnap2.data() as Medicamento;

          if (medicamentoData.precoVenda && medicamentoData.precoVenda > 0) {
            // Criar transação financeira (receita)
            const transacaoRef = doc(collection(db, COLLECTIONS.TRANSACOES));

            const transacao = {
              tipo: TipoTransacao.RECEITA,
              categoria: CategoriaReceita.APLICACAO,
              descricao: `Aplicação - ${medicamentoData.nome}`,
              valor: medicamentoData.precoVenda,
              formaPagamento: FormaPagamento.PIX, // Padrão, pode ser alterado depois
              status: StatusPagamento.PENDENTE, // Criado como pendente
              dataVencimento: serverTimestamp(),
              pacienteId: aplicacaoAtual.pacienteId,
              aplicacaoId: id,
              createdBy: user?.id || "",
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };

            await setDoc(transacaoRef, transacao);

            // Atualizar aplicação com o ID da transação
            await updateDoc(docRef, {
              transacaoId: transacaoRef.id,
              valorCobrado: medicamentoData.precoVenda,
            });

            console.log("💰 Receita automática criada:", transacaoRef.id);
          }
        }
      }

      if (status === StatusAplicacao.CANCELADA && statusAnterior === StatusAplicacao.CONCLUIDA) {
        // Se está cancelando uma aplicação que já foi concluída, fazer estorno
        const movimentacoesAnteriores = aplicacaoAtual.estoqueMovimentacoes || [];

        if (movimentacoesAnteriores.length > 0) {
          await runTransaction(db, async (transaction) => {
            for (const mov of movimentacoesAnteriores) {
              const loteRef = doc(db, COLLECTIONS.LOTES, mov.loteId);
              const loteSnap = await transaction.get(loteRef);

              if (!loteSnap.exists()) continue;

              const loteAtual = loteSnap.data() as Lote;

              // quantidadeAtual JÁ ESTÁ EM MG - apenas devolver
              const quantidadeEstornadaMg = mov.quantidadeConsumidaMg;
              const quantidadeAnteriorMg = loteAtual.quantidadeAtual || 0;
              const novaQuantidadeMg = Number((quantidadeAnteriorMg + quantidadeEstornadaMg).toFixed(3));

              // Devolver ao estoque (em mg)
              transaction.update(loteRef, {
                quantidadeAtual: novaQuantidadeMg,
                updatedAt: serverTimestamp(),
              });

              // Registrar movimentação de estorno (em mg)
              const movimentacaoRef = doc(collection(db, COLLECTIONS.MOVIMENTACOES_ESTOQUE));
              const movimentacao: Omit<MovimentacaoEstoque, "id"> = {
                loteId: mov.loteId,
                medicamentoId: aplicacaoAtual.medicamentoId,
                tipo: "entrada",
                quantidade: quantidadeEstornadaMg,
                quantidadeAnterior: quantidadeAnteriorMg,
                quantidadeNova: novaQuantidadeMg,
                motivo: `Estorno - Aplicação ${id} cancelada (${quantidadeEstornadaMg.toFixed(2)}mg)`,
                aplicacaoId: id,
                responsavelId: user?.id || "",
                createdAt: Timestamp.now(),
              };

              transaction.set(movimentacaoRef, movimentacao);
            }

            // Atualizar aplicação
            transaction.update(docRef, {
              status,
              dataRealizacao: null,
              updatedAt: serverTimestamp(),
              estoqueMovimentacoes: [],
            });
          });
        } else {
          // Se não há movimentações, apenas atualiza o status
          await updateDoc(docRef, {
            status,
            dataRealizacao: null,
            updatedAt: serverTimestamp(),
          });
        }
      } else {
        // Para outros casos, apenas atualiza o status
        console.log("📝 Atualizando status sem débito:", { status, statusAnterior });
        await updateDoc(docRef, {
          status,
          dataRealizacao: status === StatusAplicacao.CONCLUIDA ? serverTimestamp() : null,
          updatedAt: serverTimestamp(),
        });
      }

      if (user) {
        await createAuditLog(user.id, "alterar_status", "Aplicacao", id, { status: statusAnterior }, { status });
      }

      return { id, status };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["aplicacoes"] });
      queryClient.invalidateQueries({ queryKey: ["lotes"] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes"] });
    },
  });
}

