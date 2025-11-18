# 💊 Guia de Cadastro de Medicamentos - InjectApp

## 📋 Visão Geral

Este guia explica **como cadastrar corretamente medicamentos** no InjectApp, garantindo que os cálculos de dosagem funcionem perfeitamente.

---

## ⚠️ REGRA PRINCIPAL

**TODOS os medicamentos devem ser cadastrados em mg e mL!**

Esta é a base para o sistema de cálculo automático com regra de três.

---

## 📐 Campos Obrigatórios: Concentração e Volume

### **1. Concentração Total (mg)**
> Quanto de medicamento (princípio ativo) tem **NO TOTAL** do frasco

**Como preencher:**
- Veja na embalagem a quantidade **TOTAL** de medicamento
- Digite apenas o número em **miligramas (mg)**
- NÃO digite a unidade (mg/mL), apenas o valor total

### **2. Volume Total (mL)**
> Qual o volume **TOTAL** do frasco

**Como preencher:**
- Veja na embalagem o volume total
- Digite apenas o número em **mililitros (mL)**
- NÃO digite a unidade, apenas o valor

---

## 📝 Exemplos Práticos

### **Exemplo 1: Metotrexato (do exemplo da fórmula)**

**Dados da embalagem:**
```
Metotrexato 90mg/3,6mL
(Significa: 90mg de medicamento em 3,6mL de solução)
```

**Como cadastrar:**
```
✅ Concentração Total (mg): 90
✅ Volume Total (mL): 3.6
```

**❌ NÃO faça assim:**
```
❌ Concentração: 25 (mg/mL calculado)
❌ Volume: 1 (mL por ampola)
```

---

### **Exemplo 2: Metilprednisolona**

**Dados da embalagem:**
```
Metilprednisolona 500mg
Frasco-ampola com 8mL
```

**Como cadastrar:**
```
✅ Concentração Total (mg): 500
✅ Volume Total (mL): 8
```

**Cálculo automático que o sistema fará:**
```
500mg ÷ 8mL = 62,5 mg/mL
```

---

### **Exemplo 3: Insulina**

**Dados da embalagem:**
```
Insulina NPH 100 UI/mL
Frasco de 10mL
```

**⚠️ Atenção:** Para insulina, converta UI para mg primeiro!

**Se 100 UI = 100mg (conversão padrão para registro):**
```
Total no frasco = 100mg/mL × 10mL = 1000mg
```

**Como cadastrar:**
```
✅ Concentração Total (mg): 1000
✅ Volume Total (mL): 10
```

---

### **Exemplo 4: Adrenalina**

**Dados da embalagem:**
```
Adrenalina 1mg/mL
Ampola de 1mL
```

**Como cadastrar:**
```
✅ Concentração Total (mg): 1
✅ Volume Total (mL): 1
```

---

### **Exemplo 5: Vitamina B12**

**Dados da embalagem:**
```
Cianocobalamina 5.000 mcg/2mL
```

**⚠️ Atenção:** Converter mcg para mg!
```
5.000 mcg = 5 mg
```

**Como cadastrar:**
```
✅ Concentração Total (mg): 5
✅ Volume Total (mL): 2
```

---

## 🔍 Como Encontrar os Valores na Embalagem

### **Formato 1: "XXmg/YmL"**
```
Exemplo: "90mg/3,6mL"
         ↓      ↓
    Concentração  Volume
```

### **Formato 2: "XXmg - Frasco de YmL"**
```
Exemplo: "500mg - Frasco de 8mL"
          ↓                 ↓
    Concentração         Volume
```

### **Formato 3: "XXmg/mL - YmL"**
```
Exemplo: "25mg/mL - Frasco 10mL"
         ↓          ↓
    mg por mL   Volume total

Cálculo: 25mg/mL × 10mL = 250mg total
```

**Como cadastrar:**
```
✅ Concentração Total (mg): 250
✅ Volume Total (mL): 10
```

---

## ✅ Validação no Sistema

Ao preencher, o sistema mostra um **preview do cálculo**:

```
┌─────────────────────────────────────┐
│ ✅ Concentração calculada:          │
│                                     │
│ 90mg em 3,6mL = 25,00 mg/mL        │
│                                     │
│ O sistema usará estes valores para │
│ calcular automaticamente as doses.  │
└─────────────────────────────────────┘
```

---

## 🚨 Erros Comuns

### **❌ Erro 1: Cadastrar mg/mL ao invés de mg total**
```
❌ ERRADO:
   Concentração: 25 (pensando em mg/mL)
   Volume: 1 (pensando em 1mL)

✅ CORRETO:
   Concentração: 90 (total de mg no frasco)
   Volume: 3.6 (total de mL no frasco)
```

### **❌ Erro 2: Não converter unidades**
```
❌ ERRADO (mcg):
   Concentração: 5000 mcg

✅ CORRETO (mg):
   Concentração: 5 mg
   (1mg = 1000mcg)
```

### **❌ Erro 3: Cadastrar por ampola quando há múltiplas**
```
Se uma caixa tem 5 ampolas de 90mg/3,6mL cada:

❌ ERRADO:
   Concentração: 450 (90×5)
   Volume: 18 (3,6×5)

✅ CORRETO:
   Concentração: 90 (por ampola)
   Volume: 3.6 (por ampola)
```

---

## 📊 Tabela de Conversões Comuns

| Unidade Origem | Conversão | Unidade Destino |
|----------------|-----------|-----------------|
| **1 g** | = | **1.000 mg** |
| **1 mg** | = | **1.000 mcg (µg)** |
| **100 UI (insulina)** | ≈ | **100 mg*** |
| **1 L** | = | **1.000 mL** |

*Para insulina, a conversão UI → mg pode variar. Consulte a bula.

---

## 🎯 Por que isso é importante?

### **Cálculo Automático de Doses**

Com os valores corretos, o sistema faz:

```
📝 Dose prescrita: 2,5mg

1️⃣ mg → mL:
   90 mg ---- 3,6 mL
   2,5 mg ---- x mL
   x = (2,5 × 3,6) ÷ 90 = 0,1 mL

2️⃣ mL → UI:
   0,1 mL × 100 = 10 UI

✅ Resultado: Aspirar 0,1 mL = Marcar 10 UI
```

Se os valores estiverem errados, **TODOS os cálculos ficarão errados!**

---

## 📋 Checklist de Cadastro

Antes de salvar o medicamento, confira:

- [ ] Concentração está em **mg** (não mg/mL, não mcg, não UI)
- [ ] Volume está em **mL** (não L, não cc)
- [ ] Os valores são do **TOTAL do frasco** (não por dose)
- [ ] Fiz as conversões necessárias (mcg → mg, g → mg, etc)
- [ ] O preview mostra o cálculo correto (mg/mL)
- [ ] Conferi na embalagem do medicamento
- [ ] Testei com uma dose conhecida

---

## 🔍 Exemplo Real Completo

### **Medicamento: Metotrexato**

**Passo 1: Ler a embalagem**
```
Metotrexato
90mg/3,6mL
Uso subcutâneo
Laboratório XYZ
```

**Passo 2: Preencher o formulário**
```
Nome: Metotrexato
Laboratório: XYZ
Apresentação: 90mg/3,6mL

✅ Concentração Total (mg): 90
✅ Volume Total (mL): 3.6

Vias de Administração: [X] Subcutânea
Categoria de Risco: Alto
Exige Diluição: Não
```

**Passo 3: Verificar o preview**
```
✅ Concentração calculada:
90mg em 3,6mL = 25,00 mg/mL
```

**Passo 4: Testar com dose conhecida**
```
Se a dose prescrita for 7,5mg:

Cálculo esperado:
(7,5 × 3,6) ÷ 90 = 0,3 mL = 30 UI

Se o sistema mostrar isso, está correto! ✅
```

---

## 🆘 Dúvidas Frequentes

### **P: E se o medicamento vier em várias apresentações?**
**R:** Cadastre cada apresentação separadamente.
```
Exemplo:
- Metotrexato 90mg/3,6mL (cadastro separado)
- Metotrexato 50mg/2mL (outro cadastro separado)
```

### **P: E se não souber a concentração exata?**
**R:** NÃO cadastre. Veja a bula ou embalagem. É essencial para segurança.

### **P: Posso usar mg/mL no campo?**
**R:** NÃO. Use apenas o valor total em mg.

### **P: E para medicamentos em comprimidos/cápsulas?**
**R:** Para medicamentos não-injetáveis, use valores nominais:
```
Comprimido de 5mg:
Concentração: 5
Volume: 1 (unidade)
```

---

## 📞 Suporte

Dúvidas sobre cadastro?
- Consulte a bula do medicamento
- Veja exemplos neste guia
- Entre em contato com o suporte técnico

---

**Versão:** 1.0
**Última atualização:** 2025
**Status:** ✅ Guia Completo
