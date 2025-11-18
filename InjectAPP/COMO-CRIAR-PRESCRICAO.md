# Como Criar Prescrições - Guia Rápido

## 🎯 Resumo Rápido

Para criar uma prescrição você precisa:
1. Ter um **paciente cadastrado**
2. Ter um **medicamento cadastrado**
3. Ser **médico** ou **admin**
4. Usar o hook `useCreatePrescricao()`

---

## 📋 Passo a Passo (Código)

### 1. Importar o Hook

```typescript
import { useCreatePrescricao } from "@/hooks/usePrescricoes";
import { toast } from "sonner";
```

### 2. Usar o Hook no Componente

```typescript
function NovaPrescricao() {
  const createPrescricao = useCreatePrescricao();

  const handleSubmit = async (formData) => {
    try {
      await createPrescricao.mutateAsync({
        pacienteId: "paciente-123",      // ID do paciente
        medicoId: user.id,                // ID do médico logado
        medicamentoId: "med-456",         // ID do medicamento
        dose: "10mg",                     // Dose
        via: "IM",                        // Via de administração
        frequencia: "1x ao dia",          // Frequência
        duracaoTratamento: "30 dias",     // Duração
        dataInicio: new Date(),           // Data de início
        dataFim: new Date("2025-12-31"),  // Data de fim (opcional)
        observacoes: "Tomar pela manhã",  // Observações (opcional)
        ativa: true,                      // Sempre true ao criar
      });

      toast.success("Prescrição criada com sucesso!");
    } catch (error) {
      toast.error("Erro ao criar prescrição");
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Campos do formulário */}
    </form>
  );
}
```

---

## 📝 Exemplo Completo com Formulário

```typescript
"use client";

import { useState } from "react";
import { useCreatePrescricao } from "@/hooks/usePrescricoes";
import { usePacientes } from "@/hooks/usePacientes";
import { useMedicamentos } from "@/hooks/useMedicamentos";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ViaAdministracao } from "@/types";

export default function NovaPrescricaoPage() {
  const { user } = useAuth();
  const createPrescricao = useCreatePrescricao();
  const { data: pacientes } = usePacientes(true); // Apenas ativos
  const { data: medicamentos } = useMedicamentos(true);

  const [formData, setFormData] = useState({
    pacienteId: "",
    medicamentoId: "",
    dose: "",
    via: "IM" as ViaAdministracao,
    frequencia: "",
    duracaoTratamento: "",
    dataInicio: new Date().toISOString().split("T")[0],
    dataFim: "",
    observacoes: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast.error("Você precisa estar logado");
      return;
    }

    try {
      await createPrescricao.mutateAsync({
        ...formData,
        medicoId: user.id,
        dataInicio: new Date(formData.dataInicio),
        dataFim: formData.dataFim ? new Date(formData.dataFim) : undefined,
        ativa: true,
      } as any);

      toast.success("Prescrição criada!", {
        description: "A prescrição foi criada com sucesso.",
      });

      // Limpar formulário
      setFormData({
        pacienteId: "",
        medicamentoId: "",
        dose: "",
        via: "IM",
        frequencia: "",
        duracaoTratamento: "",
        dataInicio: new Date().toISOString().split("T")[0],
        dataFim: "",
        observacoes: "",
      });
    } catch (error) {
      toast.error("Erro ao criar prescrição", {
        description: "Não foi possível criar a prescrição. Tente novamente.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Nova Prescrição</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Selecionar Paciente */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Paciente *
          </label>
          <select
            value={formData.pacienteId}
            onChange={(e) => setFormData({ ...formData, pacienteId: e.target.value })}
            required
            className="w-full p-2 border rounded"
          >
            <option value="">Selecione um paciente</option>
            {pacientes?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} {p.sobrenome}
              </option>
            ))}
          </select>
        </div>

        {/* Selecionar Medicamento */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Medicamento *
          </label>
          <select
            value={formData.medicamentoId}
            onChange={(e) => setFormData({ ...formData, medicamentoId: e.target.value })}
            required
            className="w-full p-2 border rounded"
          >
            <option value="">Selecione um medicamento</option>
            {medicamentos?.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome} - {m.apresentacao}
              </option>
            ))}
          </select>
        </div>

        {/* Dose */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Dose *
          </label>
          <Input
            type="text"
            placeholder="Ex: 10mg, 1ml"
            value={formData.dose}
            onChange={(e) => setFormData({ ...formData, dose: e.target.value })}
            required
          />
        </div>

        {/* Via de Administração */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Via de Administração *
          </label>
          <select
            value={formData.via}
            onChange={(e) => setFormData({ ...formData, via: e.target.value as ViaAdministracao })}
            required
            className="w-full p-2 border rounded"
          >
            <option value="IM">Intramuscular (IM)</option>
            <option value="SC">Subcutânea (SC)</option>
            <option value="IV">Intravenosa (IV)</option>
            <option value="ID">Intradérmica (ID)</option>
            <option value="VO">Via Oral (VO)</option>
          </select>
        </div>

        {/* Frequência */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Frequência *
          </label>
          <Input
            type="text"
            placeholder="Ex: 1x ao dia, a cada 7 dias"
            value={formData.frequencia}
            onChange={(e) => setFormData({ ...formData, frequencia: e.target.value })}
            required
          />
        </div>

        {/* Duração do Tratamento */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Duração do Tratamento *
          </label>
          <Input
            type="text"
            placeholder="Ex: 30 dias, 12 semanas"
            value={formData.duracaoTratamento}
            onChange={(e) => setFormData({ ...formData, duracaoTratamento: e.target.value })}
            required
          />
        </div>

        {/* Data de Início */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Data de Início *
          </label>
          <Input
            type="date"
            value={formData.dataInicio}
            onChange={(e) => setFormData({ ...formData, dataInicio: e.target.value })}
            required
          />
        </div>

        {/* Data de Fim (Opcional) */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Data de Fim (Opcional)
          </label>
          <Input
            type="date"
            value={formData.dataFim}
            onChange={(e) => setFormData({ ...formData, dataFim: e.target.value })}
          />
        </div>

        {/* Observações */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Observações
          </label>
          <textarea
            placeholder="Informações adicionais..."
            value={formData.observacoes}
            onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
            className="w-full p-2 border rounded"
            rows={3}
          />
        </div>

        {/* Botões */}
        <div className="flex gap-4">
          <Button type="submit" disabled={createPrescricao.isPending}>
            {createPrescricao.isPending ? "Salvando..." : "Criar Prescrição"}
          </Button>
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  );
}
```

---

## 🔧 Hooks Disponíveis

### Criar
```typescript
const createPrescricao = useCreatePrescricao();
await createPrescricao.mutateAsync({...dados});
```

### Atualizar
```typescript
const updatePrescricao = useUpdatePrescricao();
await updatePrescricao.mutateAsync({ id, data: {...dadosNovos} });
```

### Desativar
```typescript
const desativarPrescricao = useDesativarPrescricao();
await desativarPrescricao.mutateAsync({
  id,
  motivo: "Tratamento concluído"
});
```

### Reativar
```typescript
const reativarPrescricao = useReativarPrescricao();
await reativarPrescricao.mutateAsync(id);
```

---

## 📋 Campos Obrigatórios

| Campo | Tipo | Exemplo | Obrigatório |
|-------|------|---------|-------------|
| `pacienteId` | string | "pac-123" | ✅ Sim |
| `medicoId` | string | "med-456" | ✅ Sim |
| `medicamentoId` | string | "med-789" | ✅ Sim |
| `dose` | string | "10mg" | ✅ Sim |
| `via` | ViaAdministracao | "IM" | ✅ Sim |
| `frequencia` | string | "1x ao dia" | ✅ Sim |
| `duracaoTratamento` | string | "30 dias" | ✅ Sim |
| `dataInicio` | Date | new Date() | ✅ Sim |
| `dataFim` | Date | new Date() | ❌ Não |
| `observacoes` | string | "..." | ❌ Não |
| `ativa` | boolean | true | ✅ Sim (auto) |

---

## 💡 Dicas

1. **Sempre validar** - Certifique-se de que paciente e medicamento existem
2. **Data de início** - Pode ser hoje ou futura
3. **Data de fim** - Opcional, mas recomendado
4. **Status ativa** - Sempre `true` ao criar, não precisa passar
5. **Médico ID** - Usar o ID do usuário logado (`user.id`)

---

## ✅ Pronto para Usar!

Com os hooks criados, agora você pode:
- ✅ Criar prescrições
- ✅ Atualizar prescrições
- ✅ Desativar prescrições
- ✅ Reativar prescrições
- ✅ Listar prescrições (já funcionava)

**Os hooks estão prontos! Basta criar a página do formulário!** 🎉
