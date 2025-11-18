import { ConfiguracaoSeringa, TipoSeringa } from "@/types";

/**
 * Configurações padrão de seringas
 */
export const SERINGAS_PADRAO: Record<TipoSeringa, ConfiguracaoSeringa> = {
  [TipoSeringa.INSULINA_0_3ML]: {
    tipoSeringa: TipoSeringa.INSULINA_0_3ML,
    volumeMaximoMl: 0.3,
    unidadesMaximas: 30,
  },
  [TipoSeringa.INSULINA_0_5ML]: {
    tipoSeringa: TipoSeringa.INSULINA_0_5ML,
    volumeMaximoMl: 0.5,
    unidadesMaximas: 50,
  },
  [TipoSeringa.INSULINA_1ML]: {
    tipoSeringa: TipoSeringa.INSULINA_1ML,
    volumeMaximoMl: 1.0,
    unidadesMaximas: 100,
  },
  [TipoSeringa.COMUM_1ML]: {
    tipoSeringa: TipoSeringa.COMUM_1ML,
    volumeMaximoMl: 1.0,
  },
  [TipoSeringa.COMUM_3ML]: {
    tipoSeringa: TipoSeringa.COMUM_3ML,
    volumeMaximoMl: 3.0,
  },
  [TipoSeringa.COMUM_5ML]: {
    tipoSeringa: TipoSeringa.COMUM_5ML,
    volumeMaximoMl: 5.0,
  },
  [TipoSeringa.COMUM_10ML]: {
    tipoSeringa: TipoSeringa.COMUM_10ML,
    volumeMaximoMl: 10.0,
  },
  [TipoSeringa.COMUM_20ML]: {
    tipoSeringa: TipoSeringa.COMUM_20ML,
    volumeMaximoMl: 20.0,
  },
  [TipoSeringa.COMUM_50ML]: {
    tipoSeringa: TipoSeringa.COMUM_50ML,
    volumeMaximoMl: 50.0,
  },
};

export interface ResultadoCalculoDosagem {
  doseMg: number;
  volumeMl: number;
  unidadesInsulinaUI?: number;
  seringa: ConfiguracaoSeringa;
  passos: {
    passo1_mg_para_ml: {
      concentracaoTotalMg: number;
      volumeTotalMl: number;
      doseMg: number;
      volumeCalculadoMl: number;
      formula: string;
    };
    passo2_ml_para_ui?: {
      volumeSeringaMl: number;
      unidadesSeringaUI: number;
      volumeCalculadoMl: number;
      unidadesCalculadasUI: number;
      formula: string;
    };
  };
}

/**
 * Calcula a dosagem usando regra de três
 *
 * Exemplo do cálculo:
 *
 * Medicamento: 90mg em 3,6mL
 * Dose desejada: 2,5mg
 * Seringa: 0,5mL = 50 UI
 *
 * 1️⃣ Primeiro: mg → mL
 *    90 mg  ----  3,6 mL
 *    2,5 mg ----   x mL
 *    x = (2,5 × 3,6) ÷ 90 = 0,1 mL
 *
 * 2️⃣ Segundo: mL → UI (para seringa de insulina)
 *    0,5 mL  ----  50 UI
 *    0,1 mL  ----   x UI
 *    x = (0,1 × 50) ÷ 0,5 = 10 UI
 *
 * @param doseMg Dose desejada em miligramas (ex: 2.5)
 * @param concentracaoTotalMg Concentração total do medicamento em mg (ex: 90)
 * @param volumeTotalMl Volume total da apresentação em mL (ex: 3.6)
 * @param seringa Configuração da seringa a ser usada
 * @returns Resultado completo do cálculo
 */
export function calcularDosagemInjetavel(
  doseMg: number,
  concentracaoTotalMg: number,
  volumeTotalMl: number,
  seringa: ConfiguracaoSeringa
): ResultadoCalculoDosagem {
  // Validações básicas
  if (doseMg <= 0 || concentracaoTotalMg <= 0 || volumeTotalMl <= 0) {
    throw new Error("Valores devem ser maiores que zero");
  }

  if (doseMg > concentracaoTotalMg) {
    throw new Error(
      `Dose solicitada (${doseMg}mg) excede concentração total do medicamento (${concentracaoTotalMg}mg)`
    );
  }

  // 1️⃣ Primeira regra de três: mg → mL
  // concentracaoTotalMg : volumeTotalMl = doseMg : volumeCalculadoMl
  // volumeCalculadoMl = (doseMg × volumeTotalMl) ÷ concentracaoTotalMg
  const volumeCalculadoMl = Number(((doseMg * volumeTotalMl) / concentracaoTotalMg).toFixed(4));

  const passo1_mg_para_ml = {
    concentracaoTotalMg,
    volumeTotalMl,
    doseMg,
    volumeCalculadoMl,
    formula: `(${doseMg} × ${volumeTotalMl}) ÷ ${concentracaoTotalMg} = ${volumeCalculadoMl} mL`,
  };

  // Verificar se o volume cabe na seringa
  if (volumeCalculadoMl > seringa.volumeMaximoMl) {
    throw new Error(
      `Volume calculado (${volumeCalculadoMl}mL) excede capacidade da seringa (${seringa.volumeMaximoMl}mL). Use uma seringa maior.`
    );
  }

  // 2️⃣ Conversão mL → UI (somente para seringas de insulina)
  // REGRA FIXA: 1 mL = 100 UI (não depende do tamanho da seringa!)
  let unidadesCalculadasUI: number | undefined;
  let passo2_ml_para_ui:
    | {
        volumeCalculadoMl: number;
        unidadesCalculadasUI: number;
        formula: string;
      }
    | undefined;

  if (seringa.unidadesMaximas) {
    // Conversão fixa: 1 mL = 100 UI
    unidadesCalculadasUI = Number((volumeCalculadoMl * 100).toFixed(1));

    passo2_ml_para_ui = {
      volumeCalculadoMl,
      unidadesCalculadasUI,
      formula: `${volumeCalculadoMl} mL × 100 = ${unidadesCalculadasUI} UI`,
    };
  }

  return {
    doseMg,
    volumeMl: volumeCalculadoMl,
    unidadesInsulinaUI: unidadesCalculadasUI,
    seringa,
    passos: {
      passo1_mg_para_ml,
      passo2_ml_para_ui,
    },
  };
}

/**
 * Formata o resultado do cálculo para exibição
 */
export function formatarResultadoCalculo(resultado: ResultadoCalculoDosagem): string {
  let texto = `✅ Para aplicar ${resultado.doseMg}mg:\n\n`;

  texto += `1️⃣ Aspirar: ${resultado.volumeMl} mL\n`;

  if (resultado.unidadesInsulinaUI) {
    texto += `2️⃣ Na seringa de insulina: ${resultado.unidadesInsulinaUI} UI\n`;
  }

  return texto;
}

/**
 * Sugere a melhor seringa baseada no volume calculado
 */
export function sugerirSeringa(volumeMl: number, preferirInsulina: boolean = true): ConfiguracaoSeringa {
  // Se preferir insulina e o volume couber
  if (preferirInsulina) {
    if (volumeMl <= 0.3) return SERINGAS_PADRAO[TipoSeringa.INSULINA_0_3ML];
    if (volumeMl <= 0.5) return SERINGAS_PADRAO[TipoSeringa.INSULINA_0_5ML];
    if (volumeMl <= 1.0) return SERINGAS_PADRAO[TipoSeringa.INSULINA_1ML];
  }

  // Seringas comuns
  if (volumeMl <= 1.0) return SERINGAS_PADRAO[TipoSeringa.COMUM_1ML];
  if (volumeMl <= 3.0) return SERINGAS_PADRAO[TipoSeringa.COMUM_3ML];
  if (volumeMl <= 5.0) return SERINGAS_PADRAO[TipoSeringa.COMUM_5ML];
  if (volumeMl <= 10.0) return SERINGAS_PADRAO[TipoSeringa.COMUM_10ML];
  if (volumeMl <= 20.0) return SERINGAS_PADRAO[TipoSeringa.COMUM_20ML];
  if (volumeMl <= 50.0) return SERINGAS_PADRAO[TipoSeringa.COMUM_50ML];

  throw new Error(`Volume muito grande (${volumeMl.toFixed(2)}mL). Verifique a concentração do medicamento ou divida a aplicação em múltiplas doses.`);
}

/**
 * Calcula e sugere automaticamente a melhor seringa
 */
export function calcularDosagemComSugestaoSeringa(
  doseMg: number,
  concentracaoTotalMg: number,
  volumeTotalMl: number,
  seringaPreferida?: ConfiguracaoSeringa
): ResultadoCalculoDosagem {
  // Primeiro calcula o volume necessário para sugerir a seringa
  const volumeCalculado = (doseMg * volumeTotalMl) / concentracaoTotalMg;

  // Se volume for muito grande, retorna erro mais informativo
  if (volumeCalculado > 50) {
    throw new Error(
      `Volume calculado (${volumeCalculado.toFixed(2)}mL) excede o máximo de 50mL. ` +
      `Dose: ${doseMg}mg, Concentração: ${concentracaoTotalMg}mg/${volumeTotalMl}mL. ` +
      `Verifique se a concentração está correta ou divida em múltiplas aplicações.`
    );
  }

  // Se não tiver seringa preferida, sugere uma
  const seringa = seringaPreferida || sugerirSeringa(volumeCalculado, true);

  // Calcula com a seringa escolhida
  return calcularDosagemInjetavel(doseMg, concentracaoTotalMg, volumeTotalMl, seringa);
}
