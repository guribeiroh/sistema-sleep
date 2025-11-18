# Sistema de Notificações Customizado - InjectAPP

## 🎨 Visão Geral

Implementei um sistema completo de notificações e confirmações **customizadas** que seguem o design do InjectAPP, substituindo os alerts/confirms nativos do navegador.

---

## ✅ O que foi Implementado

### 1. **Toast Notifications (Sonner)**
Notificações elegantes no canto superior direito da tela.

### 2. **Diálogos de Confirmação**
Modais customizados para confirmação de ações.

### 3. **Hook `useConfirm`**
Hook React para facilitar confirmações assíncronas.

---

## 📋 Componentes Criados

### 1. `ToastProvider`
**Arquivo:** `src/providers/ToastProvider.tsx`

Provider global para toasts usando Sonner.

**Características:**
- ✅ Design customizado com glassmorphism
- ✅ Posição: canto superior direito
- ✅ Cores ricas (success, error, warning, info)
- ✅ Botão de fechar
- ✅ Bordas arredondadas (16px)

### 2. `ConfirmationDialog`
**Arquivo:** `src/components/ui/confirmation-dialog.tsx`

Diálogo de confirmação customizado.

**Props:**
- `open`: boolean - Controla visibilidade
- `onOpenChange`: função - Callback ao mudar estado
- `title`: string - Título do diálogo
- `description`: string - Descrição/mensagem
- `confirmText`: string - Texto do botão confirmar (padrão: "Confirmar")
- `cancelText`: string - Texto do botão cancelar (padrão: "Cancelar")
- `onConfirm`: função - Callback ao confirmar
- `variant`: "default" | "destructive" - Estilo do botão

### 3. `useConfirm` Hook
**Arquivo:** `src/hooks/useConfirm.tsx`

Hook para confirmações assíncronas.

**Retorna:**
- `confirm`: função - Abre diálogo e retorna Promise<boolean>
- `confirmState`: objeto - Estado atual do diálogo
- `handleCancel`: função - Fecha o diálogo

---

## 🚀 Como Usar

### Toast Notifications

```typescript
import { toast } from "sonner";

// Sucesso
toast.success("Operação concluída", {
  description: "O paciente foi salvo com sucesso.",
});

// Erro
toast.error("Erro ao salvar", {
  description: "Não foi possível salvar o paciente. Tente novamente.",
});

// Aviso
toast.warning("Atenção", {
  description: "Esta ação não pode ser desfeita.",
});

// Informação
toast.info("Informação", {
  description: "O sistema será atualizado em 5 minutos.",
});

// Toast com ação
toast("Arquivo pronto", {
  description: "Seu relatório está pronto para download.",
  action: {
    label: "Baixar",
    onClick: () => downloadFile(),
  },
});
```

### Diálogos de Confirmação

#### Método 1: Usando o Hook `useConfirm`

```typescript
import { useConfirm } from "@/hooks/useConfirm";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { toast } from "sonner";

export default function MyComponent() {
  const { confirm, confirmState, handleCancel } = useConfirm();

  const handleDelete = async (id: string, name: string) => {
    // Mostrar diálogo de confirmação
    const confirmed = await confirm({
      title: "Desativar Paciente",
      description: `Tem certeza que deseja desativar o paciente ${name}?`,
      confirmText: "Sim, desativar",
      cancelText: "Cancelar",
      variant: "destructive", // botão vermelho
    });

    // Se confirmou, executar ação
    if (confirmed) {
      try {
        await deletePaciente(id);
        toast.success("Paciente desativado", {
          description: `${name} foi desativado com sucesso.`,
        });
      } catch (error) {
        toast.error("Erro ao desativar", {
          description: "Tente novamente.",
        });
      }
    }
  };

  return (
    <div>
      <button onClick={() => handleDelete("123", "João Silva")}>
        Desativar
      </button>

      {/* Adicionar o componente de diálogo */}
      <ConfirmationDialog
        open={confirmState.isOpen}
        onOpenChange={handleCancel}
        title={confirmState.title}
        description={confirmState.description}
        confirmText={confirmState.confirmText}
        cancelText={confirmState.cancelText}
        onConfirm={confirmState.onConfirm}
        variant={confirmState.variant}
      />
    </div>
  );
}
```

#### Método 2: Usando State Manual

```typescript
import { useState } from "react";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

export default function MyComponent() {
  const [showConfirm, setShowConfirm] = useState(false);

  const handleConfirm = () => {
    // Executar ação
    deleteSomething();
    setShowConfirm(false);
  };

  return (
    <div>
      <button onClick={() => setShowConfirm(true)}>Deletar</button>

      <ConfirmationDialog
        open={showConfirm}
        onOpenChange={setShowConfirm}
        title="Confirmar Exclusão"
        description="Tem certeza que deseja excluir este item?"
        confirmText="Sim, excluir"
        cancelText="Cancelar"
        onConfirm={handleConfirm}
        variant="destructive"
      />
    </div>
  );
}
```

---

## 🎨 Estilos e Design

### Toast (Sonner)

```css
/* Estilo aplicado automaticamente */
- Background: white/95 com backdrop-blur
- Border: border-white/20
- Shadow: 0_15px_45px_rgba(15,23,42,0.2)
- Border radius: 16px
- Posição: top-right
```

### Diálogos

```css
/* Estilo aplicado automaticamente */
- Background: white/95 com backdrop-blur
- Border: border-white/20
- Shadow: 0_25px_80px_rgba(15,23,42,0.25)
- Border radius: 24px
- Overlay: slate-900/50 com blur
- Animações: fade-in, zoom-in, slide-in
```

---

## 📝 Exemplo Completo (Página de Pacientes)

```typescript
"use client";

import { useState } from "react";
import { useConfirm } from "@/hooks/useConfirm";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { toast } from "sonner";

export default function PacientesPage() {
  const { confirm, confirmState, handleCancel } = useConfirm();

  const handleDelete = async (id: string, nome: string) => {
    // ❌ ANTES (alert nativo do navegador)
    // if (confirm("Tem certeza?")) { ... }

    // ✅ AGORA (diálogo customizado)
    const confirmed = await confirm({
      title: "Desativar Paciente",
      description: `Tem certeza que deseja desativar o paciente ${nome}?`,
      confirmText: "Sim, desativar",
      cancelText: "Cancelar",
      variant: "destructive",
    });

    if (confirmed) {
      try {
        await deletePaciente(id);

        // ✅ Toast de sucesso
        toast.success("Paciente desativado", {
          description: `${nome} foi desativado com sucesso.`,
        });
      } catch (error) {
        // ✅ Toast de erro
        toast.error("Erro ao desativar", {
          description: "Não foi possível desativar o paciente.",
        });
      }
    }
  };

  return (
    <div>
      {/* ... conteúdo da página ... */}

      {/* Diálogo de confirmação */}
      <ConfirmationDialog
        open={confirmState.isOpen}
        onOpenChange={handleCancel}
        title={confirmState.title}
        description={confirmState.description}
        confirmText={confirmState.confirmText}
        cancelText={confirmState.cancelText}
        onConfirm={confirmState.onConfirm}
        variant={confirmState.variant}
      />
    </div>
  );
}
```

---

## 🔧 Instalação em Outras Páginas

Para adicionar o sistema em outras páginas:

### 1. Importar o necessário:
```typescript
import { useConfirm } from "@/hooks/useConfirm";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { toast } from "sonner";
```

### 2. Usar o hook:
```typescript
const { confirm, confirmState, handleCancel } = useConfirm();
```

### 3. Adicionar o componente no JSX:
```typescript
<ConfirmationDialog
  open={confirmState.isOpen}
  onOpenChange={handleCancel}
  title={confirmState.title}
  description={confirmState.description}
  confirmText={confirmState.confirmText}
  cancelText={confirmState.cancelText}
  onConfirm={confirmState.onConfirm}
  variant={confirmState.variant}
/>
```

### 4. Usar toasts e confirmações:
```typescript
// Toast
toast.success("Sucesso!", { description: "Operação concluída." });

// Confirmação
const ok = await confirm({
  title: "Confirmar",
  description: "Deseja continuar?",
});
```

---

## 📦 Dependências Adicionadas

```json
{
  "@radix-ui/react-dialog": "^1.1.15",
  "@radix-ui/react-alert-dialog": "^1.1.15",
  "sonner": "^1.4.41" // já estava instalado
}
```

---

## ✅ Benefícios

1. ✅ **Design Consistente** - Segue o visual do InjectAPP
2. ✅ **Melhor UX** - Notificações não bloqueiam a tela
3. ✅ **Acessibilidade** - Componentes Radix UI são acessíveis
4. ✅ **Responsivo** - Funciona em mobile e desktop
5. ✅ **Tipado** - TypeScript com types corretos
6. ✅ **Assíncrono** - Confirmações com Promise/async-await
7. ✅ **Customizável** - Fácil alterar cores, textos, etc.

---

## 🎯 Status

✅ **Implementado na página de Pacientes**
⏳ Pronto para usar em outras páginas (medicamentos, lotes, aplicações, etc.)

---

**Sistema 100% funcional e pronto para uso!** 🎉
