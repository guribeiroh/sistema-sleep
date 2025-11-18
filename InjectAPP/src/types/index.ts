import { Timestamp } from "firebase/firestore";

// ==================== USER & AUTH ====================

export enum UserRole {
  ADMIN = "admin",
  MEDICO = "medico",
  ENFERMEIRO = "enfermeiro",
  RECEPCIONISTA = "recepcionista",
}

export interface User {
  id: string;
  email: string;
  nome: string;
  sobrenome: string;
  cpf: string;
  crm?: string; // Para médicos
  coren?: string; // Para enfermeiros
  role: UserRole;
  telefone: string;
  foto?: string;
  ativo: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ==================== PACIENTE ====================

export interface Alergia {
  substancia: string;
  tipo: "medicamento" | "alimento" | "outro";
  gravidade: "leve" | "moderada" | "grave";
  observacoes?: string;
}

export interface Comorbidade {
  condicao: string;
  diagnosticadoEm: Date;
  observacoes?: string;
}

export interface Paciente {
  id: string;
  nome: string;
  sobrenome: string;
  cpf: string;
  dataNascimento: Date;
  telefone: string;
  email?: string;
  foto?: string;
  endereco: {
    cep: string;
    logradouro: string;
    numero: string;
    complemento?: string;
    bairro: string;
    cidade: string;
    estado: string;
  };
  alergias: Alergia[];
  comorbidades: Comorbidade[];
  observacoes?: string;
  qrCode?: string; // QR Code único para identificação rápida
  ativo: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string; // User ID
}

// ==================== MEDICAMENTO ====================

export enum ViaAdministracao {
  INTRAMUSCULAR = "IM",
  SUBCUTANEA = "SC",
  INTRAVENOSA = "IV",
  INTRADERMICA = "ID",
  ORAL = "VO",
}

export enum CategoriaRisco {
  BAIXO = "baixo",
  MEDIO = "medio",
  ALTO = "alto",
}

export enum TipoControleEstoque {
  LOTE = "lote", // Controla por lote (validade, número de lote, rastreabilidade)
  SIMPLES = "simples", // Controle simples (apenas quantidade total)
}

export enum TipoSeringa {
  INSULINA_0_3ML = "insulina_0.3ml", // 0,3 mL = 30 UI
  INSULINA_0_5ML = "insulina_0.5ml", // 0,5 mL = 50 UI
  INSULINA_1ML = "insulina_1ml",     // 1,0 mL = 100 UI
  COMUM_1ML = "comum_1ml",           // Seringa comum de 1 mL
  COMUM_3ML = "comum_3ml",           // Seringa comum de 3 mL
  COMUM_5ML = "comum_5ml",           // Seringa comum de 5 mL
  COMUM_10ML = "comum_10ml",         // Seringa comum de 10 mL
  COMUM_20ML = "comum_20ml",         // Seringa comum de 20 mL
  COMUM_50ML = "comum_50ml",         // Seringa comum de 50 mL
}

export interface ConfiguracaoSeringa {
  tipoSeringa: TipoSeringa;
  volumeMaximoMl: number; // Volume máximo da seringa em mL
  unidadesMaximas?: number; // Para seringas de insulina (ex: 50 UI)
}

export interface Medicamento {
  id: string;
  nome: string;
  nomeGenerico?: string;
  laboratorio: string;
  apresentacao: string; // Ex: "1ml", "10mg/ml"
  concentracaoMg: number; // Quantidade total de fármaco na apresentação (ex: 90mg)
  volumeMl: number; // Volume total da apresentação (ex: 3.6mL)
  codigoBarras?: string;
  tipoControleEstoque: TipoControleEstoque; // Define se controla por lote ou quantidade simples
  categoriaRisco: CategoriaRisco;
  viasAdministracao: ViaAdministracao[];
  seringaRecomendada?: ConfiguracaoSeringa; // Seringa recomendada para aplicação
  temperaturaArmazenamento: {
    min: number;
    max: number;
  };
  exigeDiluicao: boolean;
  diluicaoInfo?: {
    diluente: string;
    proporcao: string;
    observacoes?: string;
  };
  bula?: string; // URL para a bula
  alergenos?: string[];
  medicamentoLASA?: boolean; // Look-Alike Sound-Alike
  guiasAplicacao?: {
    dose: string; // Ex: "7.5 mg"
    seringa: string; // Ex: "Seringa de 1 ml"
    volumeRetirado: string; // Ex: "0.75 ml"
    observacoes?: string;
  }[];
  // Para produtos com controle simples (sem lote)
  quantidadeEstoqueSimples?: number; // Quantidade total em estoque
  quantidadeReservadaSimples?: number; // Quantidade reservada

  // Precificação
  precoCusto?: number; // Preço de custo por mg
  precoVenda?: number; // Preço de venda por aplicação
  margemLucro?: number; // Margem de lucro em %

  observacoes?: string;
  ativo: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ==================== ESTOQUE ====================

export interface Lote {
  id: string;
  medicamentoId: string;
  numeroLote: string;
  dataFabricacao: Date;
  dataValidade: Date;
  quantidadeInicial: number;
  quantidadeAtual: number;
  quantidadeReservada: number; // Quantidade reservada por prescrições ativas
  fornecedor: string;
  notaFiscal?: string;
  valorUnitario?: number;
  observacoes?: string;
  localizacao?: string;
  temperaturaRegistrada?: number[];
  alertaValidade: boolean; // True se está próximo ao vencimento
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
}

export interface MovimentacaoEstoque {
  id: string;
  loteId: string;
  medicamentoId: string;
  tipo: "entrada" | "saida" | "ajuste" | "descarte";
  quantidade: number;
  quantidadeAnterior: number;
  quantidadeNova: number;
  motivo: string;
  aplicacaoId?: string; // Se for saída por aplicação
  responsavelId: string;
  observacoes?: string;
  createdAt: Timestamp;
}

// ==================== PRESCRIÇÃO ====================

export interface PrescricaoAplicacaoPlanejada {
  id: string;
  ordem: number;
  titulo: string;
  intervalo: string;
  dataPrevista: Date;
  medicamentoId: string;
  dose: string;
  via: ViaAdministracao;
  duracaoMinutos: number;
  observacoes?: string;
  cronogramaStatus?: "pendente" | "realizado";
  agendamentoId?: string;
  aplicacaoId?: string;
  concluidaEm?: Date;
}

export interface ReservaEstoque {
  loteId: string;
  quantidadeReservadaMg: number;
}

export interface Prescricao {
  id: string;
  pacienteId: string;
  medicoId: string;
  medicamentoId: string;
  dose: string;
  via: ViaAdministracao;
  frequencia: string; // Ex: "1x ao dia", "a cada 7 dias"
  duracaoTratamento: string; // Ex: "30 dias", "12 semanas"
  dataInicio: Date;
  dataFim?: Date;
  observacoes?: string;
  protocoloId?: string; // Se faz parte de um protocolo padrão
  ativa: boolean;
  motivoInativacao?: string;
  dataInativacao?: Timestamp;
  aplicacoesPlanejadas: PrescricaoAplicacaoPlanejada[];
  reservasEstoque?: ReservaEstoque[]; // Reservas de estoque para este protocolo
  quantidadeTotalReservadaMg?: number; // Total reservado em mg
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ==================== PROTOCOLO (antiga seção Aplicações) ====================

export interface ProtocoloMedicamento {
  id: string; // ID único do item no protocolo
  ordem: number;
  medicamentoId: string;
  nomeMedicamento?: string; // Cache do nome para exibição
  dose: string; // Ex: "7.5mg", "1ml"
  doseMg?: number; // Dose convertida para mg
  via: ViaAdministracao;
  frequencia: string; // Ex: "1x ao dia", "a cada 7 dias"
  duracaoTratamento?: string; // Ex: "30 dias", "12 semanas"
  observacoes?: string;

  // Precificação por medicamento
  custoPorDose: number; // Custo do medicamento nesta dose
  custoAdicional?: number; // Custos adicionais (materiais, etc)
}

export interface MedicamentoAplicacao {
  medicamentoId: string;
  nomeMedicamento?: string;
  dose: string;
  doseMg?: number;
  via: ViaAdministracao;
  custoPorDose: number;
  custoAdicional?: number;
  observacoes?: string;
}

export interface ProtocoloAplicacaoPlanejada {
  id: string;
  ordem: number;
  titulo: string; // Ex: "1ª Aplicação", "Dose de Manutenção"
  descricao?: string;
  intervalo: string; // Ex: "Imediato", "7 dias após anterior"
  diasIntervalo?: number; // Intervalo em dias
  medicamentos: MedicamentoAplicacao[]; // Medicamentos desta aplicação específica
  duracaoMinutos: number; // Tempo estimado
}

export interface ProtocoloPrecificacao {
  // Custos
  custoMedicamentos: number; // Soma dos custos de todos medicamentos
  custoMateriais: number; // Seringas, agulhas, algodão, etc
  custoMaoObra: number; // Custo do profissional
  custosAdicionais: number; // Outros custos
  custoTotal: number; // Soma de todos os custos

  // Preço de venda
  margemLucro: number; // % de margem
  precoVenda: number; // Preço final

  // Descontos
  descontoMaximo?: number; // % máximo de desconto permitido
  precoMinimo?: number; // Preço mínimo para não ter prejuízo
}

export interface ProtocoloTratamento {
  id: string;
  codigo?: string; // Código único do protocolo (ex: "PROT-001")
  nome: string;
  descricao: string;
  categoria?: string; // Ex: "Estética", "Terapêutico", "Preventivo"

  // Medicamentos do protocolo
  medicamentos: ProtocoloMedicamento[];

  // Cronograma de aplicações
  aplicacoesPlanejadas: ProtocoloAplicacaoPlanejada[];

  // Informações clínicas
  indicacoes: string[];
  contraindicacoes?: string[];
  cuidadosPrevios?: string[];
  cuidadosPosteriores?: string[];
  efeitosEsperados?: string[];

  // Precificação
  precificacao: ProtocoloPrecificacao;

  // Duração e frequência
  duracaoTotal?: string; // Ex: "3 meses", "1 ano"
  numeroAplicacoes: number; // Total de aplicações no protocolo
  intervaloAplicacoes?: string; // Ex: "Semanal", "Quinzenal"

  // Materiais necessários
  materiaisNecessarios?: {
    item: string;
    quantidade: number;
    observacoes?: string;
  }[];

  // Anexos e recursos
  imagemProtocolo?: string; // URL da imagem do protocolo
  documentosAnexos?: string[]; // PDFs, guias, etc
  videoInstrucional?: string; // URL do vídeo

  // Status e metadados
  ativo: boolean;
  destaque?: boolean; // Protocolo em destaque
  tags?: string[]; // Tags para busca

  // Estatísticas
  vezesUtilizado?: number; // Quantas vezes foi usado
  avaliacaoMedia?: number; // Avaliação média (1-5)

  // Auditoria
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
  updatedBy?: string;
}

// ==================== APLICAÇÃO ====================

export enum StatusAplicacao {
  AGENDADA = "agendada",
  EM_PREPARACAO = "em_preparacao",
  AGUARDANDO_CHECAGEM = "aguardando_checagem",
  CONCLUIDA = "concluida",
  CANCELADA = "cancelada",
}

export interface ChecklistCincoC {
  pacienteCerto: {
    verificado: boolean;
    metodo: "qrcode" | "verificacao_dupla" | "biometria";
    timestamp?: Timestamp | null;
    verificadoPor?: string;
  };
  medicamentoCerto: {
    verificado: boolean;
    codigoBarrasLido: boolean;
    loteId: string;
    timestamp?: Timestamp | null;
    verificadoPor?: string;
  };
  doseCerta: {
    verificada: boolean;
    doseCalculada?: string;
    timestamp?: Timestamp | null;
    verificadoPor?: string;
  };
  viaCerta: {
    verificada: boolean;
    via: ViaAdministracao;
    timestamp?: Timestamp | null;
    verificadoPor?: string;
  };
  horaCerta: {
    verificada: boolean;
    dentroJanelaTerapeutica: boolean;
    timestamp?: Timestamp | null;
    verificadoPor?: string;
  };
}

export interface LocalAplicacao {
  regiao: string; // Ex: "Deltóide Direito", "Abdômen Superior Esquerdo"
  coordenadas?: {
    x: number;
    y: number;
  }; // Coordenadas no mapa corporal
  foto?: string;
  observacoes?: string;
}

export interface AplicacaoEstoqueMovimentacao {
  loteId: string;
  movimentacaoId: string;
  quantidadeConsumidaMg: number;
  quantidadeAnteriorMg: number;
  quantidadeAtualMg: number;
}

export interface Aplicacao {
  id: string;
  pacienteId: string;
  prescricaoId: string;
  agendamentoId?: string;
  cronogramaId?: string;
  medicamentoId: string;
  loteId: string;
  status: StatusAplicacao;
  dataAgendada: Date;
  dataRealizacao?: Timestamp;
  doseCalculadaMg?: number;
  volumeCalculadoMl?: number;
  unidadesCalculadas?: number;
  checklist: ChecklistCincoC;
  localAplicacao?: LocalAplicacao;
  duplaChecagem?: {
    necessaria: boolean;
    realizadaPor?: string;
    timestamp?: Timestamp;
  };
  aplicadoPor?: string; // User ID
  observacoes?: string;
  estoqueMovimentacoes?: AplicacaoEstoqueMovimentacao[];

  // Financeiro
  valorCobrado?: number; // Valor cobrado do paciente
  transacaoId?: string; // ID da transação financeira gerada

  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ==================== EVENTO ADVERSO ====================

export enum GravidadeEventoAdverso {
  LEVE = "leve",
  MODERADO = "moderado",
  GRAVE = "grave",
}

export enum TipoEventoAdverso {
  LOCAL = "local",
  SISTEMICO = "sistemico",
}

export interface EventoAdverso {
  id: string;
  aplicacaoId: string;
  pacienteId: string;
  medicamentoId: string;
  tipo: TipoEventoAdverso;
  gravidade: GravidadeEventoAdverso;
  descricao: string;
  sintomas: string[];
  dataOcorrencia: Timestamp;
  condutas: string[];
  fotos?: string[];
  relatadoPor: string; // User ID
  observacoes?: string;
  createdAt: Timestamp;
}

// ==================== AGENDAMENTO ====================

export interface Agendamento {
  id: string;
  pacienteId: string;
  prescricaoId?: string;
  cronogramaId?: string;
  titulo?: string;
  aplicacaoId?: string;
  dataHora: Date;
  duracao: number; // minutos
  status: "agendado" | "confirmado" | "realizado" | "cancelado" | "faltou";
  observacoes?: string;
  lembreteEnviado: boolean;
  vezesReagendado?: number; // Contador de quantas vezes foi reagendado
  agendamentoOriginalId?: string; // ID do agendamento que originou este (se for reagendamento)
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
}

// ==================== NOTIFICAÇÕES ====================

export type TipoNotificacao = "alerta_estoque" | "agendamento_proximo" | "lote_vencendo" | "sistema";

export interface Notificacao {
  id: string;
  tipo: TipoNotificacao;
  titulo: string;
  mensagem: string;
  lida: boolean;
  userId?: string; // Se for para usuário específico, senão é global
  entidadeId?: string; // ID do lote, agendamento, etc.
  entidadeTipo?: string; // "lote", "agendamento", etc.
  link?: string; // URL para navegar ao clicar
  createdAt: Timestamp;
  lidaEm?: Timestamp;
}

// ==================== AUDITORIA ====================

export interface LogAuditoria {
  id: string;
  userId: string;
  acao: string;
  entidade: string; // Ex: "Paciente", "Aplicacao", "Estoque"
  entidadeId: string;
  dadosAnteriores?: Record<string, unknown>;
  dadosNovos?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Timestamp;
}

// ==================== FINANCEIRO ====================

export enum TipoTransacao {
  RECEITA = "receita",
  DESPESA = "despesa",
}

export enum CategoriaReceita {
  APLICACAO = "aplicacao",
  CONSULTA = "consulta",
  PROCEDIMENTO = "procedimento",
  OUTRO = "outro",
}

export enum CategoriaDespesa {
  ESTOQUE = "estoque",
  PESSOAL = "pessoal",
  ALUGUEL = "aluguel",
  EQUIPAMENTO = "equipamento",
  MARKETING = "marketing",
  ADMINISTRATIVO = "administrativo",
  OUTRO = "outro",
}

export enum FormaPagamento {
  DINHEIRO = "dinheiro",
  PIX = "pix",
  CARTAO_CREDITO = "cartao_credito",
  CARTAO_DEBITO = "cartao_debito",
  TRANSFERENCIA = "transferencia",
  BOLETO = "boleto",
}

export enum StatusPagamento {
  PENDENTE = "pendente",
  PAGO = "pago",
  ATRASADO = "atrasado",
  CANCELADO = "cancelado",
}

export interface Transacao {
  id: string;
  tipo: TipoTransacao;
  categoria: CategoriaReceita | CategoriaDespesa;
  descricao: string;
  valor: number;
  formaPagamento: FormaPagamento;
  status: StatusPagamento;
  dataVencimento: Date;
  dataPagamento?: Date;

  // Relacionamentos opcionais
  pacienteId?: string;
  aplicacaoId?: string;
  prescricaoId?: string;
  fornecedor?: string;

  // Metadata
  observacoes?: string;
  anexos?: string[]; // URLs de comprovantes
  tags?: string[];

  // Auditoria
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ContaBancaria {
  id: string;
  nome: string;
  banco: string;
  agencia: string;
  conta: string;
  tipo: "corrente" | "poupanca";
  saldoInicial: number;
  saldoAtual: number;
  ativa: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ConfiguracaoFinanceira {
  id: string;
  // Receitas automáticas
  gerarReceitaAplicacao: boolean;
  valorPadraoAplicacao?: number;

  // Avisos
  diasAvisoVencimento: number;
  enviarNotificacoesPagamento: boolean;

  // Relatórios
  diaFechamentoMensal: number;

  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ==================== DÉBITOS DE PACIENTES ====================

export enum StatusDebito {
  PENDENTE = "pendente",
  PAGO = "pago",
  VENCIDO = "vencido",
  PARCIAL = "parcial",
  CANCELADO = "cancelado",
}

export enum FormaPagamentoDebito {
  DINHEIRO = "dinheiro",
  PIX = "pix",
  DEBITO = "debito",
  CREDITO_VISTA = "credito_vista",
  CREDITO_PARCELADO = "credito_parcelado",
}

export interface ParcelaDebito {
  id: string;
  numero: number; // 1, 2, 3...
  valor: number;
  dataVencimento: Date;
  dataPagamento?: Date;
  status: StatusDebito;
  formaPagamento?: FormaPagamento;
  observacoes?: string;
}

export interface DebitoPaciente {
  id: string;

  // Relacionamentos
  pacienteId: string;
  agendamentoId?: string; // Débito gerado por agendamento
  protocoloId?: string; // Se for protocolo completo
  aplicacaoId?: string; // Se for aplicação única
  prescricaoId?: string; // Prescrição associada

  // Informações do débito
  descricao: string;
  valorTotal: number;
  valorPago: number;
  valorPendente: number;

  // Pagamento
  formaPagamento: FormaPagamentoDebito;
  parcelado: boolean;
  numeroParcelas?: number;
  parcelas?: ParcelaDebito[]; // Apenas se parcelado

  // Status
  status: StatusDebito;
  dataVencimento: Date;

  // Metadata
  observacoes?: string;
  comprovantes?: string[]; // URLs dos comprovantes de pagamento

  // Auditoria
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ==================== SALDO FINANCEIRO DO PACIENTE ====================

export enum TipoMovimentacaoFinanceira {
  ORCAMENTO = "orcamento", // Prescrição gerada (estimativa)
  AGENDAMENTO = "agendamento", // Agendou - vira saldo pendente
  PAGAMENTO = "pagamento", // Pagou parcial ou total
  CANCELAMENTO = "cancelamento", // Agendamento/débito cancelado
  ESTORNO = "estorno", // Estorno de pagamento
  AJUSTE = "ajuste", // Ajuste manual
}

export enum StatusMovimentacaoFinanceira {
  ORCAMENTO = "orcamento", // Apenas orçamento (prescrição sem agendar)
  PENDENTE = "pendente", // Agendado, aguardando pagamento
  PARCIAL = "parcial", // Pago parcialmente
  PAGO = "pago", // Totalmente pago
  CANCELADO = "cancelado", // Cancelado
}

export interface MovimentacaoFinanceiraPaciente {
  id: string;
  pacienteId: string;

  // Tipo e status
  tipo: TipoMovimentacaoFinanceira;
  status: StatusMovimentacaoFinanceira;

  // Valores
  valor: number; // Valor da movimentação
  saldoAnterior: number; // Saldo antes desta movimentação
  saldoAtual: number; // Saldo após esta movimentação

  // Referências
  prescricaoId?: string;
  agendamentoId?: string;
  debitoId?: string;
  protocoloId?: string;

  // Detalhes
  descricao: string;
  formaPagamento?: FormaPagamento;
  observacoes?: string;

  // Auditoria
  createdBy: string;
  createdAt: Timestamp;
}

export interface SaldoFinanceiroPaciente {
  id: string;
  pacienteId: string;

  // Totais
  totalOrcamentos: number; // Total de orçamentos (prescrições)
  totalPendente: number; // Total a receber (agendado mas não pago)
  totalPago: number; // Total já recebido
  totalCancelado: number; // Total cancelado

  // Contadores
  quantidadeOrcamentos: number;
  quantidadePendentes: number;
  quantidadePagos: number;

  // Última atualização
  ultimaMovimentacao?: Timestamp;

  // Auditoria
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ResumoFinanceiroPaciente {
  pacienteId: string;
  pacienteNome: string;

  // Valores
  totalOrcado: number;
  totalPendente: number;
  totalPago: number;

  // Detalhes
  orcamentos: {
    prescricaoId: string;
    descricao: string;
    valor: number;
    data: Date;
    status: StatusMovimentacaoFinanceira;
  }[];

  debitosPendentes: DebitoPaciente[];
  historicoMovimentacoes: MovimentacaoFinanceiraPaciente[];
}

// ==================== CONFIGURAÇÕES FINANCEIRAS ====================

export enum FrequenciaDespesa {
  MENSAL = "mensal",
  SEMANAL = "semanal",
  QUINZENAL = "quinzenal",
  ANUAL = "anual",
  UNICA = "unica",
}

export interface DespesaFixa {
  id: string;
  nome: string;
  descricao?: string;
  categoria: CategoriaDespesa;
  valor: number;
  frequencia: FrequenciaDespesa;
  diaVencimento: number; // Dia do mês para vencimento
  ativa: boolean;

  // Controle de geração automática
  gerarAutomaticamente: boolean;
  ultimaGeracao?: Timestamp;

  // Auditoria
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Forma de pagamento dentro de um gateway
export interface FormaPagamentoGateway {
  tipo: FormaPagamento;
  ativo: boolean;

  // Taxas
  taxaPercentual: number;
  taxaFixa: number;
  diasParaRecebimento: number;

  // Parcelamento (para cartão de crédito)
  permiteParcelamento: boolean;
  maxParcelas?: number;
  parcelasSemJuros?: number;
  taxasPorParcela?: Record<number, number>;
}

// Gateway de pagamento (Stone, PagSeguro, Cielo, etc)
export interface GatewayPagamento {
  id: string;
  nome: string; // Ex: "Stone", "PagSeguro"
  ativo: boolean;

  // Formas de pagamento disponíveis neste gateway
  formasPagamento: FormaPagamentoGateway[];

  // Informações adicionais
  observacoes?: string;

  // Auditoria
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Meio de pagamento direto (Dinheiro, Transferência) - sem gateway
export interface MeioPagamentoDireto {
  id: string;
  nome: string;
  tipo: "dinheiro" | "transferencia" | "cheque";
  ativo: boolean;

  // Informações adicionais
  observacoes?: string;

  // Auditoria
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Mantido para compatibilidade (legado)
export interface MeioPagamento {
  id: string;
  nome: string;
  tipo: FormaPagamento;
  ativo: boolean;

  // Taxas
  taxaPercentual: number; // Ex: 2.5 para 2.5%
  taxaFixa: number; // Ex: 0.50 para R$ 0,50

  // Prazo de recebimento
  diasParaRecebimento: number; // Ex: 30 para cartão de crédito

  // Parcelamento (para cartão)
  permiteParcelamento: boolean;
  maxParcelas?: number;
  parcelasSemJuros?: number; // Até quantas parcelas sem juros (ex: 3)
  taxasPorParcela?: Record<number, number>; // Taxa específica por número de parcela (ex: { 2: 2.5, 3: 3.5, 4: 4.5 })

  // Informações adicionais
  observacoes?: string;
  cor?: string; // Cor para exibição
  icone?: string;

  // Auditoria
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
