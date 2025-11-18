# 💉 Sistema de Cálculo de Dosagem - InjectApp

## Visão Geral

O InjectApp utiliza **regra de três** para calcular dosagens de medicamentos injetáveis, garantindo precisão e segurança nas aplicações.

---

## 📐 Metodologia: Regra de Três

### **Por que regra de três?**
A regra de três é o método matematicamente correto e amplamente aceito na enfermagem e medicina para calcular dosagens. Ela garante:

- ✅ Precisão matemática
- ✅ Rastreabilidade do cálculo
- ✅ Facilidade de auditoria
- ✅ Conformidade com protocolos clínicos

---

## 🔢 Exemplo Prático Completo

### **Dados do Medicamento:**
```
Produto: Metotrexato
Apresentação: 90mg em 3,6mL
Dose prescrita: 2,5mg
Seringa recomendada: Insulina 0,5mL (50 UI)
```

### **1️⃣ Primeiro Cálculo: mg → mL**

**Pergunta:** Quantos mL correspondem a 2,5mg?

**Regra de três:**
```
90 mg  ----  3,6 mL
2,5 mg ----   x mL
```

**Cálculo:**
```
x = (2,5 × 3,6) ÷ 90
x = 9 ÷ 90
x = 0,1 mL
```

✅ **Resultado:** Para aplicar 2,5mg, você precisa aspirar **0,1 mL**

---

### **2️⃣ Segundo Cálculo: mL → UI (Seringa de Insulina)**

**⚠️ IMPORTANTE:** A conversão mL → UI é uma **REGRA FIXA** que **NÃO depende do tamanho da seringa!**

**REGRA FIXA:**
```
1 mL = 100 UI (SEMPRE!)
```

**Cálculo:**
```
1 mL = 100 UI
0,1 mL = 0,1 × 100 = 10 UI
```

✅ **Resultado:** 0,1 mL = **10 UI**

**Por que não depende do tamanho da seringa?**
- Seringa de 0,3 mL: 1 mL = 100 UI
- Seringa de 0,5 mL: 1 mL = 100 UI
- Seringa de 1,0 mL: 1 mL = 100 UI

A seringa apenas **limita o volume máximo**, mas a conversão é sempre a mesma!

---

## 📌 Resumo Final do Exemplo

| Item | Valor |
|------|-------|
| **Dose desejada** | 2,5 mg |
| **Volume a aspirar** | 0,1 mL |
| **Marcar na seringa** | 10 UI |

---

## 🧮 Fórmulas Gerais

### **Fórmula 1: mg → mL**
```
Volume (mL) = (Dose desejada em mg × Volume total do frasco) ÷ Concentração total em mg
```

**Exemplo:**
```
Volume = (2,5mg × 3,6mL) ÷ 90mg = 0,1mL
```

### **Fórmula 2: mL → UI (para seringas de insulina)**
```
⚠️ REGRA FIXA: 1 mL = 100 UI

Unidades (UI) = Volume em mL × 100
```

**Exemplo:**
```
Unidades = 0,1 mL × 100 = 10 UI
```

**NÃO use esta fórmula (INCORRETA):**
```
❌ Unidades = (Volume × UI da seringa) ÷ mL da seringa
❌ Unidades = (0,1 × 50) ÷ 0,5 = 10  ← Por coincidência dá certo, mas está errado!
```

---

## 💉 Tipos de Seringas Suportadas

### **Seringas de Insulina**
| Tipo | Volume | Unidades | Uso |
|------|--------|----------|-----|
| Insulina 0,3mL | 0,3 mL | 30 UI | Doses muito pequenas |
| **Insulina 0,5mL** | **0,5 mL** | **50 UI** | **Mais comum** |
| Insulina 1,0mL | 1,0 mL | 100 UI | Doses maiores |

**Conversão padrão:** 1 mL = 100 UI

### **Seringas Comuns**
| Tipo | Volume | Uso |
|------|--------|-----|
| 1 mL | 1,0 mL | Doses pequenas |
| 3 mL | 3,0 mL | Doses médias |
| 5 mL | 5,0 mL | Doses maiores |
| 10 mL | 10,0 mL | Doses muito grandes |
| 20 mL | 20,0 mL | Diluições |

---

## 🎯 Modo Foco na Aplicação

Durante a aplicação, o InjectApp mostra em **destaque**:

```
┌─────────────────────────────────┐
│     MODO FOCO - APLICAÇÃO       │
├─────────────────────────────────┤
│                                 │
│   Dose: 2,5mg                   │
│   Volume: 0,1 mL                │
│                                 │
│   ╔═══════════════════════╗     │
│   ║                       ║     │
│   ║      10 UI            ║     │
│   ║                       ║     │
│   ╚═══════════════════════╝     │
│                                 │
│   Seringa: Insulina 0,5mL       │
│                                 │
└─────────────────────────────────┘
```

---

## ✅ Validações Implementadas

### **1. Validação de Dose**
```typescript
if (doseMg > concentracaoTotalMg) {
  throw new Error("Dose solicitada excede concentração total");
}
```

### **2. Validação de Capacidade da Seringa**
```typescript
if (volumeCalculado > seringa.volumeMaximo) {
  throw new Error("Volume excede capacidade da seringa");
}
```

### **3. Validação de Valores**
```typescript
if (doseMg <= 0 || concentracaoMg <= 0 || volumeMl <= 0) {
  throw new Error("Valores devem ser maiores que zero");
}
```

---

## 📊 Exemplos Práticos Adicionais

### **Exemplo 2: Dose Maior**
```
Medicamento: 90mg em 3,6mL
Dose: 7,5mg
Seringa: Insulina 0,5mL (50 UI)

1️⃣ mg → mL:
   x = (7,5 × 3,6) ÷ 90 = 0,3 mL

2️⃣ mL → UI:
   x = (0,3 × 50) ÷ 0,5 = 30 UI

✅ Resultado: Aspirar 0,3 mL = Marcar 30 UI
```

### **Exemplo 3: Dose que Excede Uma Seringa**
```
Medicamento: 90mg em 3,6mL
Dose: 15mg
Seringa sugerida: Insulina 1,0mL (100 UI)

1️⃣ mg → mL:
   x = (15 × 3,6) ÷ 90 = 0,6 mL

❌ Não cabe na seringa de 0,5mL!
✅ Sistema sugere automaticamente seringa de 1,0mL

2️⃣ mL → UI:
   x = (0,6 × 100) ÷ 1,0 = 60 UI

✅ Resultado: Aspirar 0,6 mL = Marcar 60 UI
```

### **Exemplo 4: Medicamento Diferente**
```
Medicamento: 100mg em 2mL
Dose: 25mg
Seringa: Insulina 0,5mL (50 UI)

1️⃣ mg → mL:
   x = (25 × 2) ÷ 100 = 0,5 mL

2️⃣ mL → UI:
   x = (0,5 × 50) ÷ 0,5 = 50 UI

✅ Resultado: Aspirar 0,5 mL = Marcar 50 UI (seringa cheia)
```

---

## 🔍 Rastreabilidade

Cada cálculo é registrado com:

```typescript
{
  doseMg: 2.5,
  volumeMl: 0.1,
  unidadesInsulinaUI: 10,
  seringa: {
    tipoSeringa: "insulina_0.5ml",
    volumeMaximoMl: 0.5,
    unidadesMaximas: 50
  },
  passos: {
    passo1_mg_para_ml: {
      concentracaoTotalMg: 90,
      volumeTotalMl: 3.6,
      doseMg: 2.5,
      volumeCalculadoMl: 0.1,
      formula: "(2.5 × 3.6) ÷ 90 = 0.1 mL"
    },
    passo2_ml_para_ui: {
      volumeSeringaMl: 0.5,
      unidadesSeringaUI: 50,
      volumeCalculadoMl: 0.1,
      unidadesCalculadasUI: 10,
      formula: "(0.1 × 50) ÷ 0.5 = 10 UI"
    }
  }
}
```

---

## 🎓 Educação do Usuário

### **Interface Mostra:**
1. ✅ Dados do medicamento (concentração e volume)
2. ✅ Dose desejada
3. ✅ Regra de três passo a passo
4. ✅ Cálculos intermediários
5. ✅ Resultado final em destaque
6. ✅ Tipo de seringa recomendado

### **Exemplo Visual:**
```
╔═══════════════════════════════════════╗
║  CONVERSÃO AUTOMÁTICA                 ║
╠═══════════════════════════════════════╣
║                                       ║
║  Dose prescrita: 2,5mg                ║
║                                       ║
║  1️⃣ Cálculo: mg → mL                  ║
║  ┌─────────────────────────────────┐  ║
║  │ Medicamento: 90mg em 3,6mL      │  ║
║  │ Dose: 2,5mg                     │  ║
║  │                                 │  ║
║  │ 90 mg ---- 3,6 mL               │  ║
║  │ 2,5 mg ----  x mL               │  ║
║  │                                 │  ║
║  │ x = (2,5 × 3,6) ÷ 90 = 0,1 mL  │  ║
║  └─────────────────────────────────┘  ║
║  ✅ Aspirar: 0,1 mL                   ║
║                                       ║
║  2️⃣ Conversão: mL → UI                ║
║  ┌─────────────────────────────────┐  ║
║  │ Seringa: 0,5mL = 50 UI          │  ║
║  │                                 │  ║
║  │ 0,5 mL ---- 50 UI               │  ║
║  │ 0,1 mL ----  x UI               │  ║
║  │                                 │  ║
║  │ x = (0,1 × 50) ÷ 0,5 = 10 UI   │  ║
║  └─────────────────────────────────┘  ║
║  ✅ Marcar na seringa: 10 UI          ║
║                                       ║
║  📌 RESUMO FINAL                      ║
║  ┌─────────────────────────────────┐  ║
║  │ Dose: 2,5mg                     │  ║
║  │ Volume: 0,1 mL                  │  ║
║  │                                 │  ║
║  │         10 UI                   │  ║
║  └─────────────────────────────────┘  ║
╚═══════════════════════════════════════╝
```

---

## 🚀 Arquivos do Sistema

| Arquivo | Função |
|---------|--------|
| `src/lib/calculos-dosagem.ts` | Funções de cálculo com regra de três |
| `src/types/index.ts` | Tipos: TipoSeringa, ConfiguracaoSeringa |
| `src/hooks/useAplicacoes.ts` | Integração com aplicações |
| `src/app/aplicacoes/nova/page.tsx` | Interface visual dos cálculos |

---

## 📚 Referências

1. **Regra de Três na Enfermagem:** Método padrão para cálculo de dosagens
2. **Seringas de Insulina:** Conversão 1mL = 100 UI
3. **Protocolos Clínicos:** Validações de segurança
4. **FIFO:** Primeiro lote a vencer é usado primeiro

---

**Versão:** 1.0
**Última atualização:** 2025
**Status:** ✅ Implementado e Testado
