/**
 * Firebase Firestore Collections
 * Centralized collection references for type safety
 */

export const COLLECTIONS = {
  USERS: "users",
  PACIENTES: "pacientes",
  MEDICAMENTOS: "medicamentos",
  LOTES: "lotes",
  MOVIMENTACOES_ESTOQUE: "movimentacoes_estoque",
  PRESCRICOES: "prescricoes",
  PROTOCOLOS_TRATAMENTO: "protocolos_tratamento",
  APLICACOES: "aplicacoes",
  EVENTOS_ADVERSOS: "eventos_adversos",
  AGENDAMENTOS: "agendamentos",
  LOGS_AUDITORIA: "logs_auditoria",
  TRANSACOES: "transacoes",
  CONTAS_BANCARIAS: "contas_bancarias",
  CONFIGURACAO_FINANCEIRA: "configuracao_financeira",
  NOTIFICACOES: "notificacoes",
  // Financeiro de pacientes
  DEBITOS: "debitos",
  SALDOS_PACIENTES: "saldos_pacientes",
  MOVIMENTACOES_FINANCEIRAS: "movimentacoes_financeiras",
  // Configurações financeiras
  DESPESAS_FIXAS: "despesas_fixas",
  MEIOS_PAGAMENTO: "meios_pagamento",
  GATEWAYS_PAGAMENTO: "gateways_pagamento",
  MEIOS_PAGAMENTO_DIRETO: "meios_pagamento_direto",
  // Outros
  CONVITES: "convites",
  PROTOCOLOS: "protocolos",
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];

/**
 * Firestore indexes needed for queries
 * Add these to firestore.indexes.json
 */
export const FIRESTORE_INDEXES = {
  aplicacoes: [
    { fields: ["pacienteId", "dataAgendada"] },
    { fields: ["status", "dataAgendada"] },
    { fields: ["aplicadoPor", "dataRealizacao"] },
  ],
  lotes: [
    { fields: ["medicamentoId", "dataValidade"] },
    { fields: ["alertaValidade", "dataValidade"] },
  ],
  prescricoes: [
    { fields: ["pacienteId", "ativa"] },
    { fields: ["medicoId", "createdAt"] },
  ],
  agendamentos: [
    { fields: ["pacienteId", "dataHora"] },
    { fields: ["status", "dataHora"] },
  ],
  logs_auditoria: [
    { fields: ["userId", "timestamp"] },
    { fields: ["entidade", "entidadeId", "timestamp"] },
  ],
  transacoes: [
    { fields: ["tipo", "dataVencimento"] },
    { fields: ["status", "dataVencimento"] },
    { fields: ["pacienteId", "createdAt"] },
    { fields: ["tipo", "status", "dataVencimento"] },
  ],
  debitos: [
    { fields: ["pacienteId", "createdAt"] },
    { fields: ["pacienteId", "status"] },
    { fields: ["status", "dataVencimento"] },
  ],
  saldos_pacientes: [
    { fields: ["pacienteId"] },
  ],
  movimentacoes_financeiras: [
    { fields: ["pacienteId", "createdAt"] },
    { fields: ["tipo", "createdAt"] },
  ],
  despesas_fixas: [
    { fields: ["ativa", "nome"] },
    { fields: ["categoria", "nome"] },
  ],
  meios_pagamento: [
    { fields: ["ativo", "nome"] },
    { fields: ["tipo", "nome"] },
  ],
};
