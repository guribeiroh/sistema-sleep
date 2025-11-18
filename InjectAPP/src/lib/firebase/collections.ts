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
};
