# Sistema de Protocolos - Integração com Medicamentos em Estoque 💊

## ✅ Implementação Concluída

O sistema de protocolos agora está **totalmente integrado** com o estoque de medicamentos, com cálculo automático de custos baseado na dosagem em mg.

---

## 🎯 Funcionalidades Implementadas

### 1. **Seleção de Medicamentos em Estoque**
- ✅ Apenas medicamentos **ativos** aparecem no seletor
- ✅ Exibe nome + apresentação do medicamento
- ✅ Validação se medicamento foi selecionado

### 2. **Cálculo Automático de Custo**
- ✅ Converte dose (mg, ml, UI) para mg automaticamente
- ✅ Calcula custo baseado no `precoCusto` do medicamento
- ✅ Atualiza em tempo real ao digitar a dose
- ✅ Suporta múltiplas unidades:
  - **mg** - miligramas (direto)
  - **ml** - mililitros (converte baseado na concentração)
  - **UI** - unidades internacionais (para insulina)

### 3. **Validação de Estoque**
- ✅ Verifica disponibilidade em tempo real
- ✅ Mostra quantas aplicações são possíveis
- ✅ Alertas visuais:
  - 🟢 **Verde** - Estoque OK (5+ aplicações)
  - 🟠 **Laranja** - Estoque baixo (<5 aplicações)
  - 🔴 **Vermelho** - Estoque insuficiente

### 4. **Precificação Automática**
- ✅ Custo total dos medicamentos calculado automaticamente
- ✅ Soma custo da dose + custos adicionais
- ✅ Atualiza precificação geral do protocolo
- ✅ Recalcula ao adicionar/remover medicamentos

---

## 📊 Como Funciona

### Fluxo de Cálculo:

```
1. Usuário seleciona medicamento
   ↓
2. Usuário digita dose (ex: "7.5mg")
   ↓
3. Sistema converte para mg (7.5mg)
   ↓
4. Busca precoCusto do medicamento (ex: R$ 50/mg)
   ↓
5. Calcula: 7.5mg × R$ 50 = R$ 375,00
   ↓
6. Verifica estoque disponível
   ↓
7. Atualiza custo total de medicamentos
   ↓
8. Recalcula precificação do protocolo
```

---

## 🧮 Exemplos de Conversão

### Exemplo 1: Dose em mg (direto)
```
Medicamento: Toxina Botulínica
Dose digitada: "100mg"
Conversão: 100mg
Custo/mg: R$ 5,00
Custo total: R$ 500,00
```

### Exemplo 2: Dose em ml (converte)
```
Medicamento: Semaglutida
Concentração: 90mg em 3.6ml
Dose digitada: "0.5ml"

Cálculo:
mg/ml = 90mg ÷ 3.6ml = 25mg/ml
Dose em mg = 0.5ml × 25mg/ml = 12.5mg

Custo/mg: R$ 10,00
Custo total: R$ 125,00
```

### Exemplo 3: Dose em UI (insulina)
```
Medicamento: Insulina
Dose digitada: "50UI"

Conversão (padrão 100UI):
mg = 50UI × (concentracaoMg ÷ 100)

Custo calculado automaticamente
```

---

## 💡 Interface do Formulário

### Seção de Medicamentos

Para cada medicamento adicionado, o formulário exibe:

1. **Seletor de Medicamento**
   - Lista de medicamentos ativos
   - Formato: "Nome - Apresentação"

2. **Campo de Dose**
   - Aceita: mg, ml, UI
   - Placeholder: "Ex: 7.5mg, 100UI, 1ml"

3. **Informações Calculadas** (em tempo real)
   - 📊 Dose em mg
   - 💰 Custo da dose
   - 📦 Status do estoque

4. **Campos Adicionais**
   - Via de administração
   - Frequência
   - Custo adicional (materiais)
   - Observações

---

## 🎨 Feedback Visual

### Card de Informações (aparece ao selecionar medicamento)

```
╔════════════════════════════════════════════╗
║  Dose em mg:        7.50mg                 ║
║  Custo da dose:     R$ 375,00              ║
║  Estoque:           Estoque OK (12 aplic.) ║
╚════════════════════════════════════════════╝
```

**Cores dos alertas:**
- 🟢 Verde: `Estoque OK (X aplicações possíveis)`
- 🟠 Laranja: `Estoque baixo (X aplicações possíveis)`
- 🔴 Vermelho: `Estoque insuficiente (disponível: X mg)`

---

## 📝 Exemplo Completo

### Criando um Protocolo de Semaglutida

**1. Informações Básicas:**
- Nome: "Protocolo Semaglutida - Emagrecimento"
- Categoria: "Terapêutico"
- Descrição: "Protocolo completo para tratamento de obesidade"

**2. Adicionar Medicamento:**
```
Medicamento: Semaglutida 90mg/3.6ml
Dose: 0.5ml
Via: Subcutânea (SC)
Frequência: 1x por semana

→ Sistema calcula automaticamente:
  - Dose em mg: 12.5mg
  - Custo: R$ 125,00
  - Estoque: OK (8 aplicações possíveis)
```

**3. Precificação Automática:**
```
Custos:
├─ Medicamentos: R$ 125,00 (calculado)
├─ Materiais: R$ 10,00
├─ Mão de obra: R$ 50,00
└─ Total: R$ 185,00

Margem: 60%
Preço Venda: R$ 296,00
```

---

## 🔧 Arquivo de Helpers

**Criado:** `src/lib/calculos-custo.ts`

**Funções disponíveis:**
```typescript
// Calcula custo por mg
calcularCustoPorMg(medicamento)

// Calcula custo de uma dose
calcularCustoDose(medicamento, doseMg)

// Converte dose para mg
converterDoseParaMg(dose, medicamento)

// Verifica estoque disponível
verificarEstoqueDisponivel(medicamento, lotes, doseMg)

// Formata informações de estoque
formatarInfoEstoque(quantidadeDisponivel, doseMg)

// Calcula custo total de medicamentos
calcularCustoTotalMedicamentos(medicamentos)

// Sugere margem de lucro
sugerirMargemLucro(medicamento)
```

---

## ⚠️ Importante

### Para que o sistema funcione corretamente:

1. **Medicamentos devem ter `precoCusto` configurado**
   ```typescript
   precoCusto: 50.00  // R$ por mg
   ```

2. **Medicamentos devem ter concentração e volume**
   ```typescript
   concentracaoMg: 90    // mg total
   volumeMl: 3.6         // ml total
   ```

3. **Lotes devem estar cadastrados** para validação de estoque

4. **Medicamentos inativos** não aparecem no seletor

---

## 🚀 Como Usar

### Acesse:
```
http://localhost:3001/protocolos/novo
```

### Passos:
1. Preencha informações básicas
2. Adicione indicações
3. **Clique em "Adicionar Medicamento"**
4. Selecione medicamento em estoque
5. Digite a dose (ex: "7.5mg")
6. ✨ **Custo calculado automaticamente!**
7. Veja validação de estoque em tempo real
8. Configure custos adicionais se houver
9. Defina margem de lucro
10. Salvar protocolo

---

## 📊 Benefícios

### Para a Clínica:
- ✅ Controle preciso de custos
- ✅ Precificação baseada em estoque real
- ✅ Validação automática de disponibilidade
- ✅ Evita vender sem estoque

### Para o Usuário:
- ✅ Cálculo automático (sem erros)
- ✅ Feedback visual em tempo real
- ✅ Interface intuitiva
- ✅ Validações completas

### Para o Sistema:
- ✅ Integração total com estoque
- ✅ Dados consistentes
- ✅ Rastreabilidade completa
- ✅ Precificação profissional

---

## 🎯 Próximos Passos (Opcional)

- [ ] Página de edição de protocolo
- [ ] Integração com prescrições (auto-preencher)
- [ ] Histórico de alterações de preço
- [ ] Sugestão de margem baseada em categoria
- [ ] Relatório de protocolos mais lucrativos

---

_Implementação concluída em: 16/11/2025_
_Status: ✅ 100% funcional_
