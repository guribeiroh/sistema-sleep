import { Medicamento, Lote } from "@/types";

/**
 * Calcula o custo por mg de um medicamento baseado no preço de custo
 */
export function calcularCustoPorMg(medicamento: Medicamento): number {
  if (!medicamento.precoCusto || !medicamento.concentracaoMg) {
    return 0;
  }

  // Preço de custo já deve ser por mg
  return medicamento.precoCusto;
}

/**
 * Calcula o custo de uma dose específica em mg
 */
export function calcularCustoDose(
  medicamento: Medicamento,
  doseMg: number
): number {
  const custoPorMg = calcularCustoPorMg(medicamento);
  return custoPorMg * doseMg;
}

/**
 * Converte dose em string (ex: "7.5mg", "100UI", "2,5mg") para mg
 */
export function converterDoseParaMg(
  dose: string,
  medicamento: Medicamento
): number {
  // Normalizar: trocar vírgula por ponto e remover outros caracteres
  const doseNormalizada = dose.replace(',', '.').replace(/[^0-9.]/g, "");
  const doseNumero = parseFloat(doseNormalizada);

  if (isNaN(doseNumero)) {
    return 0;
  }

  // Se a dose já está em mg
  if (dose.toLowerCase().includes("mg")) {
    return doseNumero;
  }

  // Se está em ml, converter baseado na concentração
  if (dose.toLowerCase().includes("ml")) {
    // concentracaoMg / volumeMl = mg por ml
    const mgPorMl = medicamento.concentracaoMg / medicamento.volumeMl;
    return doseNumero * mgPorMl;
  }

  // Se está em UI (unidades internacionais) - normalmente para insulina
  if (dose.toLowerCase().includes("ui")) {
    // Geralmente 1 UI = concentração em mg / volume total
    // Exemplo: 100UI em 1ml = 100mg em 1ml = 1mg por UI
    const mgPorUI = medicamento.concentracaoMg / 100; // Assumindo 100UI padrão
    return doseNumero * mgPorUI;
  }

  // Default: assumir que é mg
  return doseNumero;
}

/**
 * Interface para distribuição FIFO
 */
export interface DistribuicaoLote {
  loteId: string;
  numeroLote: string;
  quantidadeUtilizada: number;
  quantidadeDisponivel: number;
  dataFabricacao: Date;
  dataValidade: Date;
}

/**
 * Distribui a dose necessária entre os lotes usando FIFO (First In, First Out)
 * Prioriza lotes mais antigos (data de fabricação) e próximos ao vencimento
 */
export function distribuirDosePorFIFO(
  medicamento: Medicamento,
  lotes: Lote[],
  doseMg: number
): {
  disponivel: boolean;
  quantidadeDisponivel: number;
  distribuicao: DistribuicaoLote[];
  lotesUtilizados: number;
} {
  if (!lotes || lotes.length === 0) {
    return {
      disponivel: false,
      quantidadeDisponivel: 0,
      distribuicao: [],
      lotesUtilizados: 0,
    };
  }

  // Filtrar lotes válidos do medicamento
  const lotesValidos = lotes.filter((lote) => {
    const mesmoMedicamento = lote.medicamentoId === medicamento.id;
    const temQuantidade = lote.quantidadeAtual > 0;

    // Tratar diferentes formatos de data
    let dataValidade: Date;
    if (lote.dataValidade?.toDate) {
      dataValidade = lote.dataValidade.toDate();
    } else if (lote.dataValidade instanceof Date) {
      dataValidade = lote.dataValidade;
    } else {
      dataValidade = new Date(lote.dataValidade);
    }

    const naoVencido = dataValidade > new Date();

    return mesmoMedicamento && temQuantidade && naoVencido;
  });

  // Ordenar por FIFO: primeiro pela data de fabricação (mais antigo primeiro),
  // depois pela data de validade (vence primeiro)
  const lotesOrdenados = lotesValidos.sort((a, b) => {
    // Converter datas
    const dataFabA = a.dataFabricacao?.toDate ? a.dataFabricacao.toDate() : new Date(a.dataFabricacao);
    const dataFabB = b.dataFabricacao?.toDate ? b.dataFabricacao.toDate() : new Date(b.dataFabricacao);

    const dataValA = a.dataValidade?.toDate ? a.dataValidade.toDate() : new Date(a.dataValidade);
    const dataValB = b.dataValidade?.toDate ? b.dataValidade.toDate() : new Date(b.dataValidade);

    // Primeiro: data de fabricação (mais antigo primeiro)
    const diffFab = dataFabA.getTime() - dataFabB.getTime();
    if (diffFab !== 0) return diffFab;

    // Segundo: data de validade (vence primeiro)
    return dataValA.getTime() - dataValB.getTime();
  });

  // Calcular quantidade total disponível
  const quantidadeTotal = lotesOrdenados.reduce(
    (total, lote) => total + lote.quantidadeAtual,
    0
  );

  // Distribuir a dose entre os lotes usando FIFO
  const distribuicao: DistribuicaoLote[] = [];
  let doseRestante = doseMg;

  for (const lote of lotesOrdenados) {
    if (doseRestante <= 0) break;

    const quantidadeUtilizada = Math.min(lote.quantidadeAtual, doseRestante);

    distribuicao.push({
      loteId: lote.id,
      numeroLote: lote.numeroLote,
      quantidadeUtilizada,
      quantidadeDisponivel: lote.quantidadeAtual,
      dataFabricacao: lote.dataFabricacao?.toDate ? lote.dataFabricacao.toDate() : new Date(lote.dataFabricacao),
      dataValidade: lote.dataValidade?.toDate ? lote.dataValidade.toDate() : new Date(lote.dataValidade),
    });

    doseRestante -= quantidadeUtilizada;
  }

  console.log('🔍 FIFO - Distribuição de dose:', {
    medicamento: medicamento.nome,
    doseNecessaria: doseMg,
    quantidadeTotal,
    lotesUtilizados: distribuicao.length,
    distribuicao: distribuicao.map(d => ({
      lote: d.numeroLote,
      utilizado: d.quantidadeUtilizada,
      disponivel: d.quantidadeDisponivel,
    })),
  });

  return {
    disponivel: quantidadeTotal >= doseMg,
    quantidadeDisponivel: quantidadeTotal,
    distribuicao,
    lotesUtilizados: distribuicao.length,
  };
}

/**
 * Verifica se há estoque disponível para a dose (compatibilidade com código antigo)
 */
export function verificarEstoqueDisponivel(
  medicamento: Medicamento,
  lotes: Lote[],
  doseMg: number
): {
  disponivel: boolean;
  quantidadeDisponivel: number;
  lotesDisponiveis: Lote[];
  distribuicao?: DistribuicaoLote[];
  lotesUtilizados?: number;
} {
  const resultado = distribuirDosePorFIFO(medicamento, lotes, doseMg);

  // Filtrar lotes válidos para compatibilidade
  const lotesValidos = lotes.filter((lote) => {
    const mesmoMedicamento = lote.medicamentoId === medicamento.id;
    const temQuantidade = lote.quantidadeAtual > 0;

    let dataValidade: Date;
    if (lote.dataValidade?.toDate) {
      dataValidade = lote.dataValidade.toDate();
    } else if (lote.dataValidade instanceof Date) {
      dataValidade = lote.dataValidade;
    } else {
      dataValidade = new Date(lote.dataValidade);
    }

    const naoVencido = dataValidade > new Date();

    return mesmoMedicamento && temQuantidade && naoVencido;
  });

  return {
    disponivel: resultado.disponivel,
    quantidadeDisponivel: resultado.quantidadeDisponivel,
    lotesDisponiveis: lotesValidos,
    distribuicao: resultado.distribuicao,
    lotesUtilizados: resultado.lotesUtilizados,
  };
}

/**
 * Calcula o custo total de todos os medicamentos de um protocolo
 */
export function calcularCustoTotalMedicamentos(
  medicamentos: Array<{
    medicamentoId: string;
    doseMg: number;
    custoPorDose: number;
  }>
): number {
  return medicamentos.reduce((total, med) => total + med.custoPorDose, 0);
}

/**
 * Formata informações de estoque para exibição
 */
export function formatarInfoEstoque(
  quantidadeDisponivel: number,
  doseMg: number
): {
  status: "ok" | "baixo" | "insuficiente";
  mensagem: string;
  cor: string;
} {
  if (quantidadeDisponivel < doseMg) {
    return {
      status: "insuficiente",
      mensagem: `Estoque insuficiente (disponível: ${quantidadeDisponivel.toFixed(2)}mg)`,
      cor: "text-red-600",
    };
  }

  const aplicacoesPossiveis = Math.floor(quantidadeDisponivel / doseMg);

  if (aplicacoesPossiveis < 5) {
    return {
      status: "baixo",
      mensagem: `Estoque baixo (${aplicacoesPossiveis} aplicações possíveis)`,
      cor: "text-orange-600",
    };
  }

  return {
    status: "ok",
    mensagem: `Estoque OK (${aplicacoesPossiveis} aplicações possíveis)`,
    cor: "text-green-600",
  };
}

/**
 * Helper para sugerir margem de lucro baseada no tipo de medicamento
 */
export function sugerirMargemLucro(medicamento: Medicamento): number {
  // Margem sugerida baseada na categoria de risco e valor
  const custoTotal = medicamento.precoCusto || 0;

  if (custoTotal < 50) {
    return 80; // 80% para medicamentos mais baratos
  } else if (custoTotal < 200) {
    return 60; // 60% para medicamentos médios
  } else if (custoTotal < 500) {
    return 50; // 50% para medicamentos caros
  } else {
    return 40; // 40% para medicamentos muito caros
  }
}
