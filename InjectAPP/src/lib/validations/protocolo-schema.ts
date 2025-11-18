import { z } from "zod";
import { ViaAdministracao } from "@/types";

// Schema para medicamento do protocolo
export const protocoloMedicamentoSchema = z.object({
  id: z.string().optional(),
  ordem: z.number().int().min(1, "Ordem deve ser maior que 0"),
  medicamentoId: z.string().min(1, "Selecione um medicamento"),
  nomeMedicamento: z.string().optional(),
  dose: z.string().min(1, "Informe a dose"),
  doseMg: z.number().min(0).optional(),
  via: z.nativeEnum(ViaAdministracao, {
    errorMap: () => ({ message: "Selecione uma via de administração" }),
  }),
  frequencia: z.string().min(1, "Informe a frequência"),
  duracaoTratamento: z.string().optional(),
  observacoes: z.string().optional(),
  custoPorDose: z.number().min(0, "Custo não pode ser negativo"),
  custoAdicional: z.number().min(0).optional().default(0),
});

// Schema para medicamento dentro de uma aplicação
export const medicamentoAplicacaoSchema = z.object({
  medicamentoId: z.string().min(1, "Selecione um medicamento"),
  nomeMedicamento: z.string().optional(),
  dose: z.string().min(1, "Informe a dose"),
  doseMg: z.number().min(0).optional(),
  via: z.nativeEnum(ViaAdministracao, {
    errorMap: () => ({ message: "Selecione uma via de administração" }),
  }),
  custoPorDose: z.number().min(0, "Custo não pode ser negativo"),
  custoAdicional: z.number().min(0).optional().default(0),
  observacoes: z.string().optional(),
});

// Schema para aplicação planejada (agora com medicamentos diretamente)
export const protocoloAplicacaoSchema = z.object({
  id: z.string().optional(),
  ordem: z.number().int().min(1, "Ordem deve ser maior que 0"),
  titulo: z.string().min(1, "Informe o título da aplicação"),
  descricao: z.string().optional(),
  intervalo: z.string().min(1, "Informe o intervalo"),
  diasIntervalo: z.number().int().min(0).optional(),
  medicamentos: z.array(medicamentoAplicacaoSchema).min(1, "Adicione pelo menos um medicamento"),
  duracaoMinutos: z.number().int().min(5, "Duração mínima de 5 minutos"),
});

// Schema para precificação
export const protocoloPrecificacaoSchema = z.object({
  custoMedicamentos: z.number().min(0, "Custo não pode ser negativo"),
  custoMateriais: z.number().min(0, "Custo não pode ser negativo"),
  custoMaoObra: z.number().min(0, "Custo não pode ser negativo"),
  custosAdicionais: z.number().min(0, "Custo não pode ser negativo").default(0),
  custoTotal: z.number().min(0),
  margemLucro: z.number().min(0, "Margem não pode ser negativa").max(1000, "Margem muito alta"),
  precoVenda: z.number().min(0, "Preço não pode ser negativo"),
  descontoMaximo: z.number().min(0).max(100).optional(),
  precoMinimo: z.number().min(0).optional(),
});

// Schema para materiais necessários
export const materialNecessarioSchema = z.object({
  item: z.string().min(1, "Informe o item"),
  quantidade: z.number().int().min(1, "Quantidade deve ser maior que 0"),
  observacoes: z.string().optional(),
});

// Schema principal do protocolo
export const protocoloSchema = z.object({
  codigo: z.string().optional(),
  nome: z.string().min(3, "Nome deve ter no mínimo 3 caracteres"),
  descricao: z.string().min(10, "Descrição deve ter no mínimo 10 caracteres"),
  categoria: z.string().optional(),

  medicamentos: z.array(protocoloMedicamentoSchema).optional().default([]),

  aplicacoesPlanejadas: z.array(protocoloAplicacaoSchema)
    .min(1, "Adicione pelo menos uma aplicação planejada"),

  indicacoes: z.array(z.string().min(1))
    .min(1, "Adicione pelo menos uma indicação"),
  contraindicacoes: z.array(z.string().min(1)).optional(),
  cuidadosPrevios: z.array(z.string().min(1)).optional(),
  cuidadosPosteriores: z.array(z.string().min(1)).optional(),
  efeitosEsperados: z.array(z.string().min(1)).optional(),

  precificacao: protocoloPrecificacaoSchema,

  duracaoTotal: z.string().optional(),
  numeroAplicacoes: z.number().int().min(1, "Mínimo de 1 aplicação"),
  intervaloAplicacoes: z.string().optional(),

  materiaisNecessarios: z.array(materialNecessarioSchema).optional(),

  imagemProtocolo: z.string().url().optional().or(z.literal("")),
  documentosAnexos: z.array(z.string().url()).optional(),
  videoInstrucional: z.string().url().optional().or(z.literal("")),

  ativo: z.boolean().default(true),
  destaque: z.boolean().optional().default(false),
  tags: z.array(z.string()).optional(),
});

// Schema para atualização (todos os campos opcionais exceto ID)
export const protocoloUpdateSchema = protocoloSchema.partial();

// Tipos derivados
export type ProtocoloInput = z.infer<typeof protocoloSchema>;
export type ProtocoloMedicamentoInput = z.infer<typeof protocoloMedicamentoSchema>;
export type ProtocoloAplicacaoInput = z.infer<typeof protocoloAplicacaoSchema>;
export type MedicamentoAplicacaoInput = z.infer<typeof medicamentoAplicacaoSchema>;
export type ProtocoloPrecificacaoInput = z.infer<typeof protocoloPrecificacaoSchema>;
export type MaterialNecessarioInput = z.infer<typeof materialNecessarioSchema>;

// Helper para calcular precificação automaticamente
export function calcularPrecificacao(
  custoMedicamentos: number,
  custoMateriais: number,
  custoMaoObra: number,
  custosAdicionais: number,
  margemLucro: number
): ProtocoloPrecificacaoInput {
  const custoTotal = custoMedicamentos + custoMateriais + custoMaoObra + custosAdicionais;
  const precoVenda = custoTotal * (1 + margemLucro / 100);
  const precoMinimo = custoTotal; // Não pode vender abaixo do custo

  return {
    custoMedicamentos,
    custoMateriais,
    custoMaoObra,
    custosAdicionais,
    custoTotal,
    margemLucro,
    precoVenda,
    precoMinimo,
  };
}

// Helper para gerar código único de protocolo
export function gerarCodigoProtocolo(nome: string, index: number): string {
  const prefixo = nome
    .split(" ")
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() || "")
    .join("");

  const numero = String(index).padStart(4, "0");
  return `${prefixo}-${numero}`;
}
