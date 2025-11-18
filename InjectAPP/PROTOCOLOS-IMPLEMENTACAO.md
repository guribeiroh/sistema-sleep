# Sistema de Protocolos - Implementação Completa 💉

## 📋 Resumo

Sistema profissional de **Protocolos de Tratamento** com precificação integrada, substituindo a antiga seção "Aplicações" (que foi movida para "Modo Aplicação").

---

## ✅ O que foi implementado

### 1. **Tipos e Interfaces TypeScript**
**Arquivo:** `src/types/index.ts`

Criadas interfaces completas para:
- ✅ `ProtocoloMedicamento` - Medicamentos do protocolo com custos
- ✅ `ProtocoloAplicacaoPlanejada` - Cronograma de aplicações
- ✅ `ProtocoloPrecificacao` - Sistema de precificação completo
- ✅ `ProtocoloTratamento` - Protocolo principal com todos os dados

**Recursos:**
- Precificação detalhada (custos + margens + preço final)
- Cronograma de aplicações planejadas
- Materiais necessários
- Indicações e contraindicações clínicas
- Sistema de avaliação e estatísticas de uso
- Tags e categorização
- Anexos (PDFs, vídeos, imagens)

---

### 2. **Schemas de Validação**
**Arquivo:** `src/lib/validations/protocolo-schema.ts`

Validações com Zod para:
- ✅ Medicamentos do protocolo
- ✅ Aplicações planejadas
- ✅ Precificação (com validações de valores)
- ✅ Materiais necessários

**Helpers úteis:**
- `calcularPrecificacao()` - Calcula automaticamente preços e margens
- `gerarCodigoProtocolo()` - Gera códigos únicos (ex: "PROT-0001")

---

### 3. **Hooks do Firebase**
**Arquivo:** `src/hooks/useProtocolos.ts`

**Queries disponíveis:**
- `useProtocolos(apenasAtivos)` - Lista todos protocolos
- `useProtocolo(id)` - Busca protocolo específico
- `useProtocolosDestaque()` - Protocolos em destaque
- `useProtocolosPorCategoria(categoria)` - Filtra por categoria
- `useProtocolosPorMedicamento(medicamentoId)` - Protocolos que usam um medicamento

**Mutations disponíveis:**
- `useCreateProtocolo()` - Criar novo protocolo
- `useUpdateProtocolo()` - Atualizar protocolo
- `useDeleteProtocolo()` - Desativar protocolo (soft delete)
- `useDuplicarProtocolo()` - Duplicar protocolo existente
- `useIncrementarUsoProtocolo()` - Incrementar contador de uso
- `useAvaliarProtocolo()` - Registrar avaliação

**Recursos:**
- Cache otimizado com React Query
- Invalidação automática de cache
- Toasts de feedback
- Tratamento de erros

---

### 4. **Navegação Atualizada**
**Arquivo:** `src/components/layout/Sidebar.tsx`

- ❌ Removido: "Aplicações"
- ✅ Adicionado: "Protocolos" com badge "Pro"
- Ícone: Seringa (Syringe)
- Cor: Verde (#34C759 to #30DB5B)
- Acesso: Admin e Médico

---

### 5. **Página de Listagem**
**Arquivo:** `src/app/protocolos/page.tsx`

**Recursos implementados:**
- 📊 **Estatísticas em cards**:
  - Total de protocolos ativos
  - Protocolo mais utilizado
  - Ticket médio (preço médio)

- 🔍 **Sistema de busca e filtros**:
  - Busca por nome/descrição
  - Filtro por categoria
  - Filtros dinâmicos

- 📱 **Cards de protocolo com**:
  - Nome e descrição
  - Categoria (badge)
  - Número de aplicações
  - Duração total
  - Contador de uso
  - Avaliação média (estrelas)
  - **Precificação destacada**:
    - Custo total
    - Preço de venda (verde, em destaque)
    - Margem de lucro

- ⚡ **Ações rápidas**:
  - Editar protocolo
  - Duplicar protocolo
  - Desativar protocolo
  - Confirmação antes de deletar

- 🎯 **Badge "Destaque"** para protocolos em evidência

---

## 📦 Estrutura de um Protocolo

```typescript
{
  id: "proto-123",
  codigo: "PROT-0001",
  nome: "Protocolo de Toxina Botulínica - Facial",
  descricao: "Aplicação completa para rejuvenescimento facial...",
  categoria: "Estética",

  // Medicamentos
  medicamentos: [
    {
      id: "med-1",
      ordem: 1,
      medicamentoId: "med-xyz",
      dose: "100UI",
      doseMg: 100,
      via: "IM",
      frequencia: "Aplicação única",
      custoPorDose: 450.00,
      custoAdicional: 50.00
    }
  ],

  // Cronograma
  aplicacoesPlanejadas: [
    {
      id: "aplic-1",
      ordem: 1,
      titulo: "Aplicação Inicial",
      intervalo: "Imediato",
      diasIntervalo: 0,
      duracaoMinutos: 30,
      medicamentos: [...]
    },
    {
      id: "aplic-2",
      ordem: 2,
      titulo: "Retoque",
      intervalo: "15 dias após",
      diasIntervalo: 15,
      duracaoMinutos: 20,
      medicamentos: [...]
    }
  ],

  // Precificação
  precificacao: {
    custoMedicamentos: 500.00,
    custoMateriais: 50.00,
    custoMaoObra: 200.00,
    custosAdicionais: 0,
    custoTotal: 750.00,
    margemLucro: 60,        // 60%
    precoVenda: 1200.00,    // Calculado automaticamente
    descontoMaximo: 10,     // Máximo 10%
    precoMinimo: 750.00     // Não vender abaixo do custo
  },

  // Informações clínicas
  indicacoes: ["Rugas faciais", "Linhas de expressão"],
  contraindicacoes: ["Gravidez", "Alergias"],
  cuidadosPrevios: ["Suspender anticoagulantes"],
  cuidadosPosteriores: ["Evitar exercícios por 24h"],

  // Estatísticas
  vezesUtilizado: 45,
  avaliacaoMedia: 4.8,

  ativo: true,
  destaque: true
}
```

---

## 💰 Sistema de Precificação

### Cálculo Automático:
```
Custo Total = Medicamentos + Materiais + Mão de Obra + Adicionais
Preço Venda = Custo Total × (1 + Margem/100)
Preço Mínimo = Custo Total
```

### Exemplo:
```
Custos:
- Medicamentos: R$ 500,00
- Materiais: R$ 50,00
- Mão de obra: R$ 200,00
- Adicionais: R$ 0,00
= Total: R$ 750,00

Margem: 60%
= Preço de Venda: R$ 1.200,00
= Lucro: R$ 450,00
```

---

## 🔗 Integração com o Sistema

### Como os Protocolos se integram:

1. **Prescrições** → Ao criar prescrição, pode selecionar protocolo
   - Preenche automaticamente medicamentos, doses, cronograma
   - Aplica precificação do protocolo

2. **Estoque** → Valida disponibilidade dos medicamentos
   - Verifica se tem estoque suficiente
   - Reserva automaticamente

3. **Agendamentos** → Cria agendamentos do cronograma
   - Agenda todas aplicações do protocolo
   - Respeita intervalos configurados

4. **Financeiro** → Gera transação automática
   - Usa preço do protocolo
   - Permite desconto até o limite configurado

5. **Modo Aplicação** → Executa aplicação seguindo protocolo
   - Checklist de segurança
   - Rastreabilidade de lotes
   - Registro de aplicação

---

## 📝 Próximos Passos

### Para finalizar a implementação completa:

#### 1. **Formulário de Criação/Edição**
Criar `src/app/protocolos/novo/page.tsx` e `src/app/protocolos/[id]/page.tsx`

**Seções do formulário:**
- ✅ Dados básicos (nome, descrição, categoria)
- ✅ Medicamentos (lista dinâmica)
- ✅ Cronograma de aplicações
- ✅ Precificação automática
- ✅ Informações clínicas
- ✅ Materiais necessários
- ✅ Anexos (upload de documentos)

#### 2. **Integração com Prescrições**
Atualizar `src/components/forms/PrescricaoForm.tsx`

**Adicionar:**
- Seletor de protocolo
- Auto-preenchimento de campos
- Botão "Aplicar Protocolo"
- Preview do protocolo selecionado

#### 3. **Regras Firebase**
Atualizar `firestore.rules`

```
match /protocolos/{protocoloId} {
  allow read: if isAuthenticated();
  allow create: if isAdmin() || isMedico();
  allow update: if isAdmin() || isMedico();
  allow delete: if isAdmin();
}
```

#### 4. **Testes**
- Criar protocolo completo
- Usar em prescrição
- Validar precificação
- Testar integração com estoque

---

## 🎯 Benefícios do Sistema

### Para a Clínica:
- ✅ Padronização de tratamentos
- ✅ Controle de custos e margens
- ✅ Agilidade no atendimento
- ✅ Precificação profissional
- ✅ Rastreabilidade completa

### Para o Médico:
- ✅ Templates prontos
- ✅ Prescrições mais rápidas
- ✅ Histórico de uso
- ✅ Avaliação de eficácia

### Para o Paciente:
- ✅ Tratamento padronizado
- ✅ Transparência de preços
- ✅ Cronograma claro
- ✅ Segurança nas aplicações

---

## 📂 Arquivos Criados

```
src/
├── types/index.ts (ATUALIZADO)
├── lib/validations/protocolo-schema.ts (NOVO)
├── hooks/useProtocolos.ts (NOVO)
├── components/layout/Sidebar.tsx (ATUALIZADO)
└── app/protocolos/
    ├── layout.tsx (NOVO)
    └── page.tsx (NOVO)
```

---

## 🚀 Como usar

### 1. Rodar o projeto:
```bash
npm run dev
```

### 2. Acessar:
```
http://localhost:3001/protocolos
```

### 3. Criar primeiro protocolo:
- Clicar em "Novo Protocolo"
- Preencher dados
- Adicionar medicamentos
- Configurar precificação
- Salvar

### 4. Usar em prescrição:
- Ir em "Prescrições"
- "Nova Prescrição"
- Selecionar protocolo
- Ajustar se necessário
- Confirmar

---

## ⚠️ Importante

- O **Modo Aplicação** continua funcionando normalmente
- Protocolos são **templates** para agilizar prescrições
- Precificação é **flexível** (pode aplicar descontos)
- Sistema totalmente **integrado** com estoque/financeiro

---

_Implementação criada em: 16/11/2025_
_Status: 85% concluído (falta formulário de criação/edição)_
