import { z } from "zod";
import { UserRole, ViaAdministracao, CategoriaRisco } from "@/types";

// ==================== USER SCHEMAS ====================

export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(8, "A senha deve ter no mínimo 8 caracteres"),
});

export const userSchema = z.object({
  email: z.string().email("Email inválido"),
  nome: z.string().min(2, "Nome deve ter no mínimo 2 caracteres"),
  sobrenome: z.string().min(2, "Sobrenome deve ter no mínimo 2 caracteres"),
  cpf: z.string().regex(/^\d{11}$/, "CPF inválido (somente números)"),
  role: z.nativeEnum(UserRole),
  telefone: z.string().regex(/^\d{10,11}$/, "Telefone inválido"),
  crm: z.string().optional(),
  coren: z.string().optional(),
  foto: z.string().url().optional(),
});

// ==================== PACIENTE SCHEMAS ====================

export const alergiaSchema = z.object({
  substancia: z.string().min(2, "Nome da substância é obrigatório"),
  tipo: z.enum(["medicamento", "alimento", "outro"]),
  gravidade: z.enum(["leve", "moderada", "grave"]),
  observacoes: z.string().optional(),
});

export const comorbidadeSchema = z.object({
  condicao: z.string().min(2, "Nome da condição é obrigatório"),
  diagnosticadoEm: z.date(),
  observacoes: z.string().optional(),
});

export const pacienteSchema = z.object({
  nome: z.string().min(2, "Nome deve ter no mínimo 2 caracteres"),
  sobrenome: z.string().min(2, "Sobrenome deve ter no mínimo 2 caracteres"),
  cpf: z.string().regex(/^\d{11}$/, "CPF inválido (somente números)"),
  dataNascimento: z.date({
    required_error: "Data de nascimento é obrigatória",
  }),
  telefone: z.string().regex(/^\d{10,11}$/, "Telefone inválido"),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  foto: z.string().url().optional(),
  endereco: z.object({
    cep: z.string().regex(/^\d{8}$/, "CEP inválido (somente números)"),
    logradouro: z.string().min(3, "Logradouro é obrigatório"),
    numero: z.string().min(1, "Número é obrigatório"),
    complemento: z.string().optional(),
    bairro: z.string().min(2, "Bairro é obrigatório"),
    cidade: z.string().min(2, "Cidade é obrigatória"),
    estado: z.string().length(2, "Use a sigla do estado (2 letras)"),
  }),
  alergias: z.array(alergiaSchema).default([]),
  comorbidades: z.array(comorbidadeSchema).default([]),
  observacoes: z.string().optional(),
});

// ==================== MEDICAMENTO SCHEMAS ====================

export const medicamentoSchema = z.object({
  nome: z.string().min(2, "Nome do medicamento é obrigatório"),
  nomeGenerico: z.string().optional(),
  laboratorio: z.string().min(2, "Laboratório é obrigatório"),
  apresentacao: z.string().min(1, "Apresentação é obrigatória"),
  concentracaoMg: z
    .number({
      required_error: "Informe a concentração total em mg (ex: 90mg)",
    })
    .positive("Concentração deve ser maior que zero")
    .min(0.01, "Concentração deve ser maior que zero"),
  volumeMl: z
    .number({
      required_error: "Informe o volume total em mL (ex: 3.6mL)",
    })
    .positive("Volume deve ser maior que zero")
    .min(0.01, "Volume deve ser maior que zero"),
  codigoBarras: z.string().optional(),
  categoriaRisco: z.nativeEnum(CategoriaRisco),
  viasAdministracao: z.array(z.nativeEnum(ViaAdministracao)).min(1, "Selecione ao menos uma via"),
  temperaturaArmazenamento: z.object({
    min: z.number(),
    max: z.number(),
  }),
  exigeDiluicao: z.boolean(),
  diluicaoInfo: z
    .object({
      diluente: z.string(),
      proporcao: z.string(),
      observacoes: z.string().optional(),
    })
    .optional(),
  bula: z.string().url().optional().or(z.literal("")),
  alergenos: z.array(z.string()).optional(),
  medicamentoLASA: z.boolean().default(false),
  guiasAplicacao: z
    .array(
      z.object({
        dose: z.string().min(1, "Informe a dose"),
        seringa: z.string().min(1, "Informe a seringa recomendada"),
        volumeRetirado: z.string().min(1, "Informe o volume a ser retirado"),
        observacoes: z.string().optional(),
      })
    )
    .optional(),
  precoCusto: z.number().min(0, "Preço de custo não pode ser negativo").optional(),
  precoVenda: z.number().min(0, "Preço de venda não pode ser negativo").optional(),
  margemLucro: z.number().min(0).max(100, "Margem deve ser entre 0 e 100%").optional(),
  observacoes: z.string().optional(),
});

// ==================== ESTOQUE SCHEMAS ====================

export const loteSchema = z.object({
  medicamentoId: z.string().min(1, "Selecione um medicamento"),
  numeroLote: z.string().min(1, "Número do lote é obrigatório"),
  dataFabricacao: z.date({
    required_error: "Data de fabricação é obrigatória",
  }),
  dataValidade: z.date({
    required_error: "Data de validade é obrigatória",
  }),
  quantidadeInicial: z.number().min(1, "Quantidade deve ser maior que zero"),
  fornecedor: z.string().min(2, "Fornecedor é obrigatório"),
  notaFiscal: z.string().optional(),
  valorUnitario: z.number().min(0).optional(),
  observacoes: z.string().optional(),
}).refine((data) => data.dataValidade > data.dataFabricacao, {
  message: "Data de validade deve ser posterior à data de fabricação",
  path: ["dataValidade"],
});

export const movimentacaoEstoqueSchema = z.object({
  loteId: z.string().min(1, "Selecione um lote"),
  tipo: z.enum(["entrada", "saida", "ajuste", "descarte"]),
  quantidade: z.number().min(0.01, "Quantidade deve ser maior que zero"),
  motivo: z.string().min(3, "Motivo é obrigatório"),
  observacoes: z.string().optional(),
});

// ==================== PRESCRIÇÃO SCHEMAS ====================

export const prescricaoAplicacaoPlanejadaSchema = z.object({
  titulo: z.string().min(2, "Informe um título para a aplicação"),
  intervalo: z.string().min(1, "Informe o intervalo/tempo"),
  dataPrevista: z.date({
    required_error: "Informe data e hora previstas",
  }),
  medicamentoId: z.string().min(1, "Selecione um medicamento"),
  dose: z.string().min(1, "Dose é obrigatória"),
  via: z.nativeEnum(ViaAdministracao),
  duracaoMinutos: z
    .number({ required_error: "Informe a duração estimada" })
    .min(5, "Mínimo de 5 minutos")
    .max(480, "Máximo de 8 horas"),
  observacoes: z.string().optional(),
});

export const prescricaoSchema = z.object({
  pacienteId: z.string().min(1, "Selecione um paciente"),
  medicamentoId: z.string().min(1, "Selecione um medicamento"),
  dose: z.string().min(1, "Dose é obrigatória"),
  via: z.nativeEnum(ViaAdministracao),
  frequencia: z.string().min(1, "Frequência é obrigatória"),
  duracaoTratamento: z.string().min(1, "Duração do tratamento é obrigatória"),
  dataInicio: z.date({
    required_error: "Data de início é obrigatória",
  }),
  dataFim: z.date().optional(),
  observacoes: z.string().optional(),
  protocoloId: z.string().optional(),
  aplicacoesPlanejadas: z
    .array(prescricaoAplicacaoPlanejadaSchema)
    .min(1, "Adicione ao menos uma aplicação planejada"),
});

export const protocoloTratamentoSchema = z.object({
  nome: z.string().min(3, "Nome do protocolo é obrigatório"),
  descricao: z.string().min(10, "Descrição deve ter no mínimo 10 caracteres"),
  medicamentos: z
    .array(
      z.object({
        medicamentoId: z.string(),
        dose: z.string(),
        via: z.nativeEnum(ViaAdministracao),
        frequencia: z.string(),
        duracaoTratamento: z.string(),
        observacoes: z.string().optional(),
      })
    )
    .min(1, "Adicione ao menos um medicamento"),
  indicacoes: z.array(z.string()).min(1, "Adicione ao menos uma indicação"),
  contraindicacoes: z.array(z.string()).optional(),
});

// ==================== APLICAÇÃO SCHEMAS ====================

export const aplicacaoSchema = z.object({
  pacienteId: z.string().min(1, "Selecione um paciente"),
  prescricaoId: z.string().min(1, "Selecione uma prescrição"),
  medicamentoId: z.string().min(1, "Selecione um medicamento"),
  loteId: z.string().min(1, "Selecione um lote"),
  dataAgendada: z.date({
    required_error: "Data agendada é obrigatória",
  }),
  observacoes: z.string().optional(),
  agendamentoId: z.string().optional(),
  cronogramaId: z.string().optional(),
});

export const localAplicacaoSchema = z.object({
  regiao: z.string().min(2, "Região é obrigatória"),
  coordenadas: z
    .object({
      x: z.number().min(0).max(100),
      y: z.number().min(0).max(100),
    })
    .optional(),
  foto: z.string().url().optional(),
  observacoes: z.string().optional(),
});

// ==================== EVENTO ADVERSO SCHEMAS ====================

export const eventoAdversoSchema = z.object({
  aplicacaoId: z.string().min(1, "ID da aplicação é obrigatório"),
  tipo: z.enum(["local", "sistemico"]),
  gravidade: z.enum(["leve", "moderado", "grave"]),
  descricao: z.string().min(10, "Descrição deve ter no mínimo 10 caracteres"),
  sintomas: z.array(z.string()).min(1, "Adicione ao menos um sintoma"),
  condutas: z.array(z.string()).min(1, "Adicione ao menos uma conduta tomada"),
  fotos: z.array(z.string().url()).optional(),
  observacoes: z.string().optional(),
});

// ==================== AGENDAMENTO SCHEMAS ====================

export const agendamentoSchema = z.object({
  pacienteId: z.string().min(1, "Selecione um paciente"),
  prescricaoId: z.string().optional(),
  dataHora: z.date({
    required_error: "Data e hora são obrigatórias",
  }),
  duracao: z.number().min(5, "Duração mínima é 5 minutos").max(480, "Duração máxima é 8 horas"),
  titulo: z.string().optional(),
  observacoes: z.string().optional(),
  vezesReagendado: z.number().optional(),
  agendamentoOriginalId: z.string().optional(),
});

// ==================== EXPORT TYPES ====================

export type LoginInput = z.infer<typeof loginSchema>;
export type UserInput = z.infer<typeof userSchema>;
export type PacienteInput = z.infer<typeof pacienteSchema>;
export type MedicamentoInput = z.infer<typeof medicamentoSchema>;
export type LoteInput = z.infer<typeof loteSchema>;
export type PrescricaoInput = z.infer<typeof prescricaoSchema>;
export type AplicacaoInput = z.infer<typeof aplicacaoSchema>;
export type EventoAdversoInput = z.infer<typeof eventoAdversoSchema>;
export type AgendamentoInput = z.infer<typeof agendamentoSchema>;
