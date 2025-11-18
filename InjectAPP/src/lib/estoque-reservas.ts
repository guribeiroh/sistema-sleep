import {
  collection,
  doc,
  getDocs,
  getDoc,
  runTransaction,
  Timestamp,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { Lote, ReservaEstoque, PrescricaoAplicacaoPlanejada, Medicamento, TipoControleEstoque } from "@/types";
import { parseDoseToNumber } from "@/lib/utils";

/**
 * Calcula a quantidade total necessária para um protocolo de prescrição
 */
export function calcularQuantidadeTotalProtocolo(
  aplicacoesPlanejadas: PrescricaoAplicacaoPlanejada[]
): number {
  let total = 0;

  for (const aplicacao of aplicacoesPlanejadas) {
    if (aplicacao.cronogramaStatus !== "realizado") {
      const doseMg = parseDoseToNumber(aplicacao.dose);
      if (doseMg && doseMg > 0) {
        total += doseMg;
      }
    }
  }

  return Number(total.toFixed(3));
}

/**
 * Distribui a quantidade necessária entre os lotes disponíveis usando FIFO
 */
export function distribuirReservaEntreLotes(
  quantidadeNecessaria: number,
  lotesDisponiveis: Lote[]
): ReservaEstoque[] {
  // Ordenar lotes por validade (FIFO)
  const lotesOrdenados = [...lotesDisponiveis].sort((a, b) => {
    const dataA = a.dataValidade?.toDate?.() || new Date(a.dataValidade);
    const dataB = b.dataValidade?.toDate?.() || new Date(b.dataValidade);
    return dataA.getTime() - dataB.getTime();
  });

  const reservas: ReservaEstoque[] = [];
  let restante = quantidadeNecessaria;

  for (const lote of lotesOrdenados) {
    if (restante <= 0) break;

    // Calcula quanto está disponível para reserva (estoque real - já reservado)
    const disponivelParaReserva = Number(
      (lote.quantidadeAtual - (lote.quantidadeReservada || 0)).toFixed(3)
    );

    if (disponivelParaReserva <= 0) continue;

    const quantidadeReservar = Number(Math.min(restante, disponivelParaReserva).toFixed(3));

    if (quantidadeReservar > 0) {
      reservas.push({
        loteId: lote.id,
        quantidadeReservadaMg: quantidadeReservar,
      });

      restante = Number((restante - quantidadeReservar).toFixed(3));
    }
  }

  return reservas;
}

/**
 * Reserva estoque para uma prescrição
 * Suporta tanto produtos com controle de lote quanto produtos simples
 */
export async function reservarEstoqueParaPrescricao(
  prescricaoId: string,
  medicamentoId: string,
  aplicacoesPlanejadas: PrescricaoAplicacaoPlanejada[]
): Promise<{ reservas: ReservaEstoque[]; quantidadeTotal: number }> {
  // Calcular quantidade total necessária
  const quantidadeTotal = calcularQuantidadeTotalProtocolo(aplicacoesPlanejadas);

  if (quantidadeTotal <= 0) {
    return { reservas: [], quantidadeTotal: 0 };
  }

  // Buscar medicamento para verificar tipo de controle
  const medicamentoRef = doc(db, COLLECTIONS.MEDICAMENTOS, medicamentoId);
  const medicamentoSnap = await getDoc(medicamentoRef);

  if (!medicamentoSnap.exists()) {
    throw new Error("Medicamento não encontrado");
  }

  const medicamento = medicamentoSnap.data() as Medicamento;

  // Se for produto SIMPLES (sem controle de lote)
  if (medicamento.tipoControleEstoque === TipoControleEstoque.SIMPLES) {
    const quantidadeAtual = medicamento.quantidadeEstoqueSimples || 0;
    const quantidadeReservada = medicamento.quantidadeReservadaSimples || 0;
    const disponivel = quantidadeAtual - quantidadeReservada;

    if (disponivel < quantidadeTotal) {
      throw new Error(
        `Estoque insuficiente. Disponível: ${disponivel.toFixed(2)}mg, Necessário: ${quantidadeTotal.toFixed(2)}mg`
      );
    }

    // Atualizar quantidade reservada no medicamento
    await runTransaction(db, async (transaction) => {
      const novaQuantidadeReservada = Number((quantidadeReservada + quantidadeTotal).toFixed(3));

      transaction.update(medicamentoRef, {
        quantidadeReservadaSimples: novaQuantidadeReservada,
        updatedAt: serverTimestamp(),
      });
    });

    // Retorna reserva "virtual" sem lote específico
    return {
      reservas: [
        {
          loteId: medicamentoId, // Usa o próprio ID do medicamento
          quantidadeReservadaMg: quantidadeTotal,
        },
      ],
      quantidadeTotal,
    };
  }

  // Se for produto com CONTROLE DE LOTE
  // Buscar lotes disponíveis (ordenados por validade - FIFO)
  const lotesSnapshot = await getDocs(collection(db, COLLECTIONS.LOTES));
  const lotesDisponiveis = lotesSnapshot.docs
    .map((docSnap) => ({ ...(docSnap.data() as Lote), id: docSnap.id }))
    .filter((lote) => lote.medicamentoId === medicamentoId && lote.quantidadeAtual > 0);

  if (!lotesDisponiveis.length) {
    throw new Error("Nenhum lote disponível para este medicamento");
  }

  // Calcular total disponível para reserva
  const totalDisponivel = lotesDisponiveis.reduce((acc, lote) => {
    return acc + (lote.quantidadeAtual - (lote.quantidadeReservada || 0));
  }, 0);

  if (totalDisponivel < quantidadeTotal) {
    throw new Error(
      `Estoque insuficiente. Disponível: ${totalDisponivel.toFixed(2)}mg, Necessário: ${quantidadeTotal.toFixed(2)}mg`
    );
  }

  // Distribuir reserva entre lotes usando FIFO (primeiro a vencer)
  const reservas = distribuirReservaEntreLotes(quantidadeTotal, lotesDisponiveis);

  // Aplicar reservas nos lotes em uma transação
  await runTransaction(db, async (transaction) => {
    // IMPORTANTE: Firestore exige que TODAS as leituras aconteçam ANTES de qualquer escrita
    // Fase 1: Ler todos os lotes
    const lotesSnapshots: Array<{ ref: any; snap: any; reserva: ReservaEstoque }> = [];

    for (const reserva of reservas) {
      const loteRef = doc(db, COLLECTIONS.LOTES, reserva.loteId);
      const loteSnap = await transaction.get(loteRef);

      if (loteSnap.exists()) {
        lotesSnapshots.push({ ref: loteRef, snap: loteSnap, reserva });
      }
    }

    // Fase 2: Fazer todas as escritas
    for (const { ref, snap, reserva } of lotesSnapshots) {
      const loteAtual = snap.data() as Lote;
      const novaQuantidadeReservada = Number(
        ((loteAtual.quantidadeReservada || 0) + reserva.quantidadeReservadaMg).toFixed(3)
      );

      transaction.update(ref, {
        quantidadeReservada: novaQuantidadeReservada,
        updatedAt: serverTimestamp(),
      });
    }
  });

  return { reservas, quantidadeTotal };
}

/**
 * Libera reserva de estoque quando uma prescrição é inativada ou aplicação concluída
 */
export async function liberarReservaEstoque(reservas: ReservaEstoque[]): Promise<void> {
  if (!reservas || reservas.length === 0) return;

  await runTransaction(db, async (transaction) => {
    // Fase 1: Ler todos os lotes primeiro
    const lotesSnapshots: Array<{ ref: any; snap: any; reserva: ReservaEstoque }> = [];

    for (const reserva of reservas) {
      const loteRef = doc(db, COLLECTIONS.LOTES, reserva.loteId);
      const loteSnap = await transaction.get(loteRef);

      if (loteSnap.exists()) {
        lotesSnapshots.push({ ref: loteRef, snap: loteSnap, reserva });
      }
    }

    // Fase 2: Fazer todas as escritas
    for (const { ref, snap, reserva } of lotesSnapshots) {
      const loteAtual = snap.data() as Lote;
      const novaQuantidadeReservada = Number(
        Math.max(0, (loteAtual.quantidadeReservada || 0) - reserva.quantidadeReservadaMg).toFixed(3)
      );

      transaction.update(ref, {
        quantidadeReservada: novaQuantidadeReservada,
        updatedAt: serverTimestamp(),
      });
    }
  });
}

/**
 * Ajusta reserva quando uma aplicação é concluída
 * Diminui a reserva e debita do estoque real
 */
export async function ajustarReservaAposConclusao(
  prescricaoId: string,
  reservasAtuais: ReservaEstoque[],
  quantidadeConsumida: number
): Promise<ReservaEstoque[]> {
  if (!reservasAtuais || reservasAtuais.length === 0) {
    return [];
  }

  const novasReservas: ReservaEstoque[] = [];
  let restanteParaLiberar = quantidadeConsumida;

  await runTransaction(db, async (transaction) => {
    // Fase 1: Ler todos os lotes primeiro
    const lotesSnapshots: Array<{ ref: any; snap: any; reserva: ReservaEstoque }> = [];

    for (const reserva of reservasAtuais) {
      const loteRef = doc(db, COLLECTIONS.LOTES, reserva.loteId);
      const loteSnap = await transaction.get(loteRef);

      if (loteSnap.exists()) {
        lotesSnapshots.push({ ref: loteRef, snap: loteSnap, reserva });
      }
    }

    // Fase 2: Processar e fazer todas as escritas
    for (const { ref, snap, reserva } of lotesSnapshots) {
      if (restanteParaLiberar <= 0) {
        // Se já liberou tudo que precisava, mantém a reserva atual
        novasReservas.push(reserva);
        continue;
      }

      const loteAtual = snap.data() as Lote;
      const quantidadeALiberar = Number(Math.min(restanteParaLiberar, reserva.quantidadeReservadaMg).toFixed(3));

      // Nova quantidade reservada para este lote
      const novaQuantidadeReservadaLote = Number(
        Math.max(0, (loteAtual.quantidadeReservada || 0) - quantidadeALiberar).toFixed(3)
      );

      transaction.update(ref, {
        quantidadeReservada: novaQuantidadeReservadaLote,
        updatedAt: serverTimestamp(),
      });

      const novaReservaParaEsseLote = Number((reserva.quantidadeReservadaMg - quantidadeALiberar).toFixed(3));

      if (novaReservaParaEsseLote > 0) {
        novasReservas.push({
          loteId: reserva.loteId,
          quantidadeReservadaMg: novaReservaParaEsseLote,
        });
      }

      restanteParaLiberar = Number((restanteParaLiberar - quantidadeALiberar).toFixed(3));
    }
  });

  return novasReservas;
}
