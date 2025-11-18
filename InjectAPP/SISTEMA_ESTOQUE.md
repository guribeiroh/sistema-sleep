# 📦 Sistema de Controle de Estoque - InjectApp

## Visão Geral

O InjectApp possui um **sistema completo de controle de estoque** com suporte para dois tipos de produtos:

### 🏷️ Tipos de Produtos

#### 1. **Produtos com Controle de LOTE** (`TipoControleEstoque.LOTE`)
- **Rastreabilidade completa** por número de lote
- **Controle de validade** por lote
- **FIFO automático** (First In, First Out - primeiro a vencer sai primeiro)
- **Ideal para**: Medicamentos injetáveis, vacinas, produtos com validade crítica

#### 2. **Produtos SIMPLES** (`TipoControleEstoque.SIMPLES`)
- **Controle apenas de quantidade total**
- Sem rastreamento de lote ou validade
- **Ideal para**: Materiais descartáveis, insumos gerais, produtos sem necessidade de rastreabilidade

---

## 🔄 Sistema FIFO (First In, First Out)

### O que é FIFO?
**FIFO** significa "First In, First Out" (Primeiro a Entrar, Primeiro a Sair). É uma metodologia que garante que **produtos com validade mais próxima sejam usados primeiro**.

### Como funciona no InjectApp?

#### **1. Ordenação Automática por Validade**
```typescript
// Exemplo de ordenação FIFO
const ordenarPorValidade = (a: Lote, b: Lote) => {
  const dataA = a.dataValidade.toDate();
  const dataB = b.dataValidade.toDate();
  return dataA.getTime() - dataB.getTime(); // Menor data primeiro
};
```

#### **2. Reserva de Estoque (FIFO)**
Quando uma prescrição com 8 aplicações é criada:
```
Medicamento X:
├─ Lote A: Vence em 15 dias → 20mg disponível
├─ Lote B: Vence em 30 dias → 40mg disponível
└─ Lote C: Vence em 60 dias → 50mg disponível

Prescrição: 8 aplicações × 7.5mg = 60mg necessários

Sistema reserva automaticamente:
✅ Lote A: 20mg (vence primeiro)
✅ Lote B: 40mg (vence depois)
❌ Lote C: Não é reservado (ainda não necessário)
```

#### **3. Débito de Estoque (FIFO)**
Quando uma aplicação é concluída:
```
Aplicação #1: 7.5mg
Sistema debita automaticamente:
✅ 7.5mg do Lote A (primeiro a vencer)

Aplicação #2: 7.5mg
Sistema debita:
✅ 7.5mg do Lote A

Aplicação #3: 7.5mg
Sistema debita:
✅ 5mg do Lote A (esgota o lote)
✅ 2.5mg do Lote B (próximo a vencer)
```

### ✅ Vantagens do FIFO
- ✅ Reduz desperdício por vencimento
- ✅ Melhora rotatividade do estoque
- ✅ Atende regulamentações sanitárias
- ✅ Rastreabilidade completa
- ✅ Prevenção de perdas financeiras

---

## 📊 Tipos de Estoque

### **1. Estoque Físico Real** (`quantidadeAtual`)
- Quantidade **física** presente no estoque
- Atualizado apenas quando há **consumo real** (aplicação concluída)

### **2. Estoque Reservado** (`quantidadeReservada`)
- Quantidade **comprometida** com prescrições ativas
- Reservado automaticamente ao criar prescrição
- Liberado quando prescrição é inativada ou aplicações concluídas

### **3. Estoque Disponível** (calculado)
```typescript
Disponível = quantidadeAtual - quantidadeReservada
```
- Quantidade **realmente disponível** para novas prescrições
- Mostrado em **verde** nas interfaces

---

## 🔀 Fluxos do Sistema

### **Fluxo 1: Produto com Controle de LOTE**

#### **A. Criação de Prescrição**
```
1. Médico cria prescrição: 8 aplicações × 7.5mg = 60mg
2. Sistema verifica tipo: LOTE
3. Sistema busca lotes disponíveis
4. Ordena lotes por validade (FIFO)
5. Reserva 60mg nos lotes (primeiro a vencer)
6. Atualiza quantidadeReservada de cada lote
```

#### **B. Conclusão de Aplicação**
```
1. Enfermeiro marca aplicação como CONCLUÍDA
2. Sistema debita 7.5mg do lote mais próximo ao vencimento
3. Atualiza quantidadeAtual do lote
4. Libera 7.5mg da reserva (quantidadeReservada -= 7.5mg)
5. Atualiza reserva da prescrição
6. Registra movimentação de estoque
```

#### **C. Inativação de Prescrição**
```
1. Médico inativa prescrição
2. Sistema libera todas as reservas
3. quantidadeReservada de cada lote volta ao normal
4. Estoque fica disponível para outras prescrições
```

### **Fluxo 2: Produto SIMPLES (sem lote)**

#### **A. Criação de Prescrição**
```
1. Médico cria prescrição: 8 aplicações × 10 unidades = 80 unidades
2. Sistema verifica tipo: SIMPLES
3. Sistema verifica estoque no medicamento
4. Reserva 80 unidades (quantidadeReservadaSimples += 80)
5. Não cria reserva por lote (não há lotes)
```

#### **B. Conclusão de Aplicação**
```
1. Enfermeiro marca aplicação como CONCLUÍDA
2. Sistema debita 10 unidades do estoque do medicamento
3. quantidadeEstoqueSimples -= 10
4. quantidadeReservadaSimples -= 10
5. Registra movimentação genérica (sem lote)
```

---

## 🎨 Visualização nas Interfaces

### **Lista de Lotes**
```
┌─────────────────────────────────────┐
│ Lote ABC123                         │
├─────────────────────────────────────┤
│ Estoque Atual: 100mg / 150mg       │
│ 🟡 Reservado: 60mg                  │
│ 🟢 Disponível: 40mg                 │
└─────────────────────────────────────┘
```

### **Detalhes do Lote**
```
┌─────────────────────────────────────┐
│ Quantidade em Estoque               │
├─────────────────────────────────────┤
│         100mg / 150mg               │
│                                     │
│ [████████][██]                      │
│  Verde    Amarelo                   │
│  40mg     60mg                      │
│                                     │
│ Disponível: 40mg                    │
│ Reservado:  60mg                    │
└─────────────────────────────────────┘
```

---

## 🔧 Configuração de Medicamento

### **Produto com Controle de LOTE**
```typescript
{
  tipoControleEstoque: TipoControleEstoque.LOTE,
  // Estoque controlado por lotes na collection LOTES
  // Cada lote tem:
  // - numeroLote
  // - dataValidade
  // - quantidadeAtual
  // - quantidadeReservada
}
```

### **Produto SIMPLES**
```typescript
{
  tipoControleEstoque: TipoControleEstoque.SIMPLES,
  quantidadeEstoqueSimples: 1000, // Total em estoque
  quantidadeReservadaSimples: 200, // Reservado
  // Disponível = 1000 - 200 = 800
}
```

---

## 📝 Boas Práticas

### ✅ **Para Produtos com LOTE**
1. **Sempre registre** número de lote e validade ao dar entrada
2. **Confie no FIFO** - o sistema garante que o primeiro a vencer sai primeiro
3. **Monitore alertas** de lotes próximos ao vencimento
4. **Use códigos de barras** para rastreabilidade

### ✅ **Para Produtos SIMPLES**
1. **Use apenas** para materiais sem necessidade de rastreabilidade
2. **Registre entradas** e saídas regularmente
3. **Faça inventários** periódicos
4. **Considere migrar** para controle de lote se necessário

### ⚠️ **Atenção**
- ❌ **Não misture** produtos de lotes diferentes sem necessidade
- ❌ **Não ignore** alertas de vencimento próximo
- ❌ **Não desabilite** o FIFO automático
- ✅ **Sempre verifique** disponibilidade antes de agendar protocolos longos

---

## 🔍 Auditoria e Rastreabilidade

Todas as operações são registradas:

### **Movimentações de Estoque**
```typescript
{
  tipo: "entrada" | "saida" | "ajuste" | "descarte",
  loteId: string, // Para produtos com lote
  quantidade: number,
  quantidadeAnterior: number,
  quantidadeNova: number,
  motivo: string,
  aplicacaoId?: string,
  responsavelId: string,
  createdAt: Timestamp
}
```

### **Logs de Auditoria**
- Criação de prescrição → Reserva de estoque
- Conclusão de aplicação → Débito de estoque
- Inativação de prescrição → Liberação de reserva
- Cancelamento de aplicação → Estorno de estoque

---

## 🚀 Resumo Técnico

### **Arquivos Principais**

| Arquivo | Responsabilidade |
|---------|------------------|
| `src/types/index.ts` | Definições de tipos (Lote, Medicamento, TipoControleEstoque) |
| `src/lib/estoque-reservas.ts` | Lógica de reserva/liberação de estoque (FIFO) |
| `src/hooks/useEstoque.ts` | Hooks para operações de lote |
| `src/hooks/usePrescricoes.ts` | Reserva automática ao criar prescrição |
| `src/hooks/useAplicacoes.ts` | Débito automático ao concluir aplicação |

### **Decisões de Arquitetura**

1. ✅ **FIFO implementado em múltiplas camadas** (reserva, débito, movimentação)
2. ✅ **Transações atômicas** garantem consistência
3. ✅ **Suporte para dois tipos** de controle de estoque
4. ✅ **Separação de estoque reservado vs disponível**
5. ✅ **Rastreabilidade completa** com logs de auditoria

---

## 📞 Suporte

Para dúvidas ou problemas:
1. Consulte este documento
2. Verifique os logs de auditoria
3. Entre em contato com o suporte técnico

---

**Versão:** 1.0
**Última atualização:** 2025
**Status:** ✅ Implementado e Testado
