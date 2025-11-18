# Sistema de Prescrições - InjectAPP

## 📋 Visão Geral

O sistema de prescrições do InjectAPP permite que médicos criem prescrições de medicamentos injetáveis para pacientes, com controle de status (ativa/inativa), datas de validade e integração com aplicações.

---

## 🔄 Como Funciona

### 1. **Criação da Prescrição**

Um médico (ou admin) cria uma prescrição para um paciente contendo:

```typescript
interface Prescricao {
  id: string;
  pacienteId: string;           // Qual paciente
  medicoId: string;             // Qual médico prescreveu
  medicamentoId: string;        // Qual medicamento
  dose: string;                 // Ex: "10mg", "1ml"
  via: ViaAdministracao;        // Ex: "IM" (Intramuscular)
  frequencia: string;           // Ex: "1x ao dia", "a cada 7 dias"
  duracaoTratamento: string;    // Ex: "30 dias", "12 semanas"
  dataInicio: Date;             // Quando começa
  dataFim?: Date;               // Quando termina (opcional)
  observacoes?: string;         // Notas adicionais
  protocoloId?: string;         // Se segue um protocolo padrão
  ativa: boolean;               // ✅ STATUS DA PRESCRIÇÃO
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

---

## ✅ Prescrição Ativa vs Inativa

### **Prescrição ATIVA** (`ativa: true`)

Uma prescrição está **ativa** quando:
- ✅ Foi criada pelo médico
- ✅ Ainda está dentro do período de tratamento
- ✅ Ainda tem aplicações pendentes
- ✅ Não foi suspensa ou cancelada

**Características:**
- Aparece na lista de prescrições ativas do paciente
- Pode ser usada para criar agendamentos
- Pode ser usada para registrar aplicações
- É considerada no histórico ativo do paciente

**Exemplo:**
```
Paciente: João Silva
Medicamento: Insulina NPH
Dose: 10 unidades
Via: SC (Subcutânea)
Frequência: 2x ao dia (manhã e noite)
Duração: 90 dias
Data Início: 01/01/2025
Data Fim: 31/03/2025
Status: ATIVA ✅

→ O paciente pode receber aplicações desta prescrição
→ Aparecem no dashboard como "prescrição ativa"
→ Gera alertas de aplicação pendente
```

### **Prescrição INATIVA** (`ativa: false`)

Uma prescrição fica **inativa** quando:
- ❌ O tratamento foi concluído (passou da `dataFim`)
- ❌ Foi suspensa pelo médico
- ❌ Foi substituída por uma nova prescrição
- ❌ O medicamento foi descontinuado
- ❌ Ocorreu evento adverso grave

**Características:**
- NÃO aparece na lista de prescrições ativas
- NÃO pode ser usada para novas aplicações
- Fica no histórico do paciente (auditoria)
- Pode ser visualizada para referência

**Exemplo:**
```
Paciente: João Silva
Medicamento: Insulina NPH
Dose: 10 unidades
Status: INATIVA ❌
Motivo: Tratamento concluído

→ NÃO pode mais receber aplicações
→ Consta apenas no histórico
→ Dados preservados para auditoria
```

---

## 🔄 Ciclo de Vida da Prescrição

```
┌─────────────────────────────────────────────────────────┐
│  1. CRIAÇÃO                                             │
│  ↓ Médico cria prescrição                              │
│  Status: ATIVA ✅                                       │
└─────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────┐
│  2. EM TRATAMENTO                                       │
│  ↓ Enfermeiro registra aplicações                      │
│  Status: ATIVA ✅                                       │
│  - Aplicações são agendadas                            │
│  - Medicamentos são preparados                         │
│  - Aplicações são realizadas                           │
└─────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────┐
│  3. FINALIZAÇÃO (escolha uma opção)                    │
│                                                         │
│  Opção A: Tratamento Concluído                         │
│  ↓ dataFim foi atingida                                │
│  Status: INATIVA ❌                                     │
│                                                         │
│  Opção B: Suspensão Médica                             │
│  ↓ Médico desativa manualmente                         │
│  Status: INATIVA ❌                                     │
│                                                         │
│  Opção C: Evento Adverso                               │
│  ↓ Reação adversa grave                                │
│  Status: INATIVA ❌                                     │
└─────────────────────────────────────────────────────────┘
```

---

## 📊 Hooks Disponíveis

### 1. **`usePrescricoes(pacienteId?)`**

Busca **TODAS** as prescrições (ativas e inativas).

```typescript
import { usePrescricoes } from "@/hooks/usePrescricoes";

function PrescricoesPage() {
  // Todas as prescrições de todos os pacientes
  const { data: todasPrescricoes } = usePrescricoes();

  // Todas as prescrições de um paciente específico
  const { data: prescricoesPaciente } = usePrescricoes("paciente-123");

  return (
    <div>
      <h2>Total: {todasPrescricoes?.length}</h2>
      {todasPrescricoes?.map(p => (
        <div key={p.id}>
          {p.ativa ? "✅ ATIVA" : "❌ INATIVA"}
        </div>
      ))}
    </div>
  );
}
```

### 2. **`usePrescricoesAtivas(pacienteId?)`**

Busca **APENAS** prescrições ativas (`ativa: true`).

```typescript
import { usePrescricoesAtivas } from "@/hooks/usePrescricoes";

function AplicacoesPage() {
  // Apenas prescrições ativas de um paciente
  const { data: prescricoesAtivas } = usePrescricoesAtivas("paciente-123");

  return (
    <div>
      <h2>Prescrições Ativas: {prescricoesAtivas?.length}</h2>
      {prescricoesAtivas?.map(p => (
        <div key={p.id}>
          ✅ {p.medicamentoId} - {p.frequencia}
        </div>
      ))}
    </div>
  );
}
```

### 3. **`usePrescricao(id)`**

Busca uma prescrição específica por ID.

```typescript
import { usePrescricao } from "@/hooks/usePrescricoes";

function DetalhePrescricao({ prescricaoId }) {
  const { data: prescricao } = usePrescricao(prescricaoId);

  if (!prescricao) return <div>Carregando...</div>;

  return (
    <div>
      <h2>Status: {prescricao.ativa ? "✅ ATIVA" : "❌ INATIVA"}</h2>
      <p>Paciente: {prescricao.pacienteId}</p>
      <p>Dose: {prescricao.dose}</p>
      <p>Frequência: {prescricao.frequencia}</p>
    </div>
  );
}
```

---

## 🎯 Casos de Uso

### Caso 1: **Listar Prescrições Ativas do Paciente**

**Quando:** Ao registrar uma nova aplicação

```typescript
function NovaAplicacao({ pacienteId }) {
  const { data: prescricoesAtivas } = usePrescricoesAtivas(pacienteId);

  return (
    <select>
      <option>Selecione a prescrição</option>
      {prescricoesAtivas?.map(p => (
        <option key={p.id} value={p.id}>
          {p.medicamentoId} - {p.dose} - {p.frequencia}
        </option>
      ))}
    </select>
  );
}
```

### Caso 2: **Mostrar Histórico Completo**

**Quando:** Na página de perfil do paciente

```typescript
function HistoricoPaciente({ pacienteId }) {
  const { data: prescricoes } = usePrescricoes(pacienteId);

  const ativas = prescricoes?.filter(p => p.ativa) || [];
  const inativas = prescricoes?.filter(p => !p.ativa) || [];

  return (
    <div>
      <h3>Prescrições Ativas ({ativas.length})</h3>
      {ativas.map(p => <PrescricaoCard key={p.id} prescricao={p} />)}

      <h3>Histórico ({inativas.length})</h3>
      {inativas.map(p => <PrescricaoCard key={p.id} prescricao={p} />)}
    </div>
  );
}
```

### Caso 3: **Dashboard com Alertas**

**Quando:** Na página principal

```typescript
function Dashboard() {
  // Todas as prescrições ativas do sistema
  const { data: prescricoesAtivas } = usePrescricoesAtivas();

  // Verificar quais precisam de aplicação hoje
  const hoje = new Date();
  const precisamAplicacao = prescricoesAtivas?.filter(p => {
    // Lógica para verificar se precisa aplicar hoje
    // baseado na frequência e última aplicação
    return true;
  });

  return (
    <div>
      <Alert>
        {precisamAplicacao?.length} aplicações pendentes hoje
      </Alert>
    </div>
  );
}
```

---

## 🔧 Ações com Prescrições

### **Desativar Prescrição**

```typescript
import { updateDoc, doc } from "firebase/firestore";
import { db } from "@/config/firebase";

async function desativarPrescricao(prescricaoId: string, motivo: string) {
  await updateDoc(doc(db, "prescricoes", prescricaoId), {
    ativa: false,
    motivoInativacao: motivo,
    dataInativacao: new Date(),
    updatedAt: new Date(),
  });

  toast.success("Prescrição desativada", {
    description: "A prescrição foi marcada como inativa.",
  });
}
```

### **Reativar Prescrição**

```typescript
async function reativarPrescricao(prescricaoId: string) {
  const confirmed = await confirm({
    title: "Reativar Prescrição",
    description: "Tem certeza que deseja reativar esta prescrição?",
  });

  if (confirmed) {
    await updateDoc(doc(db, "prescricoes", prescricaoId), {
      ativa: true,
      updatedAt: new Date(),
    });

    toast.success("Prescrição reativada");
  }
}
```

---

## ⚠️ Regras de Negócio

### **Quando uma prescrição deve ser INATIVA:**

1. ✅ **Tratamento Concluído**
   - `dataFim` foi atingida
   - Todas as aplicações foram realizadas

2. ✅ **Suspensão Médica**
   - Médico decide interromper o tratamento
   - Medicamento não está funcionando
   - Paciente não tolera o medicamento

3. ✅ **Evento Adverso Grave**
   - Reação alérgica severa
   - Efeito colateral grave

4. ✅ **Substituição**
   - Novo medicamento prescrito
   - Dose alterada (cria nova prescrição)

### **Quando uma prescrição deve permanecer ATIVA:**

1. ✅ **Em Tratamento**
   - Dentro do período de tratamento
   - Paciente comparecendo às aplicações

2. ✅ **Tratamento Contínuo**
   - Sem `dataFim` definida
   - Medicamento de uso contínuo

---

## 📊 Estrutura no Firestore

```
prescricoes/
├── prescricao-123/
│   ├── pacienteId: "paciente-456"
│   ├── medicoId: "medico-789"
│   ├── medicamentoId: "med-001"
│   ├── dose: "10mg"
│   ├── via: "IM"
│   ├── frequencia: "1x ao dia"
│   ├── duracaoTratamento: "30 dias"
│   ├── dataInicio: Timestamp(2025-01-01)
│   ├── dataFim: Timestamp(2025-01-31)
│   ├── ativa: true ✅
│   ├── createdAt: Timestamp
│   └── updatedAt: Timestamp
```

---

## 🎯 Resumo

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `ativa: true` | ✅ | Prescrição válida, pode gerar aplicações |
| `ativa: false` | ❌ | Prescrição inativa, apenas histórico |
| `dataInicio` | Date | Quando começa o tratamento |
| `dataFim` | Date? | Quando termina (opcional) |
| `frequencia` | string | Com que frequência aplicar |
| `duracaoTratamento` | string | Quanto tempo dura |

---

**Sistema completo e pronto para gerenciar prescrições de forma segura e rastreável!** 🎉
