"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Plus,
  Edit,
  Trash2,
  Loader2,
  Receipt,
  Calendar,
} from "lucide-react";
import {
  useDespesasFixas,
  useCreateDespesaFixa,
  useUpdateDespesaFixa,
  useDeleteDespesaFixa,
} from "@/hooks/useConfiguracaoFinanceira";
import { useAuth } from "@/hooks/useAuth";
import { CategoriaDespesa, FrequenciaDespesa, DespesaFixa } from "@/types";
import { toast } from "sonner";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

const categoriaLabels: Record<CategoriaDespesa, string> = {
  [CategoriaDespesa.ESTOQUE]: "Estoque",
  [CategoriaDespesa.PESSOAL]: "Pessoal",
  [CategoriaDespesa.ALUGUEL]: "Aluguel",
  [CategoriaDespesa.EQUIPAMENTO]: "Equipamento",
  [CategoriaDespesa.MARKETING]: "Marketing",
  [CategoriaDespesa.ADMINISTRATIVO]: "Administrativo",
  [CategoriaDespesa.OUTRO]: "Outro",
};

const frequenciaLabels: Record<FrequenciaDespesa, string> = {
  [FrequenciaDespesa.MENSAL]: "Mensal",
  [FrequenciaDespesa.SEMANAL]: "Semanal",
  [FrequenciaDespesa.QUINZENAL]: "Quinzenal",
  [FrequenciaDespesa.ANUAL]: "Anual",
  [FrequenciaDespesa.UNICA]: "Única",
};

const categoriaColors: Record<CategoriaDespesa, string> = {
  [CategoriaDespesa.ESTOQUE]: "bg-blue-100 text-blue-700",
  [CategoriaDespesa.PESSOAL]: "bg-purple-100 text-purple-700",
  [CategoriaDespesa.ALUGUEL]: "bg-orange-100 text-orange-700",
  [CategoriaDespesa.EQUIPAMENTO]: "bg-slate-100 text-slate-700",
  [CategoriaDespesa.MARKETING]: "bg-pink-100 text-pink-700",
  [CategoriaDespesa.ADMINISTRATIVO]: "bg-cyan-100 text-cyan-700",
  [CategoriaDespesa.OUTRO]: "bg-gray-100 text-gray-700",
};

export default function DespesasFixasPage() {
  const { user } = useAuth();
  const { data: despesas, isLoading } = useDespesasFixas();
  const createDespesa = useCreateDespesaFixa();
  const updateDespesa = useUpdateDespesaFixa();
  const deleteDespesa = useDeleteDespesaFixa();

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [despesaParaExcluir, setDespesaParaExcluir] = useState<{ id: string; nome: string } | null>(null);
  const [formData, setFormData] = useState({
    nome: "",
    descricao: "",
    categoria: CategoriaDespesa.OUTRO,
    valor: "",
    frequencia: FrequenciaDespesa.MENSAL,
    diaVencimento: "1",
    ativa: true,
    gerarAutomaticamente: true,
  });

  const resetForm = () => {
    setFormData({
      nome: "",
      descricao: "",
      categoria: CategoriaDespesa.OUTRO,
      valor: "",
      frequencia: FrequenciaDespesa.MENSAL,
      diaVencimento: "1",
      ativa: true,
      gerarAutomaticamente: true,
    });
    setEditingId(null);
  };

  const handleOpenModal = (despesa?: DespesaFixa) => {
    if (despesa) {
      setEditingId(despesa.id);
      setFormData({
        nome: despesa.nome,
        descricao: despesa.descricao || "",
        categoria: despesa.categoria,
        valor: despesa.valor.toString(),
        frequencia: despesa.frequencia,
        diaVencimento: despesa.diaVencimento.toString(),
        ativa: despesa.ativa,
        gerarAutomaticamente: despesa.gerarAutomaticamente,
      });
    } else {
      resetForm();
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.nome || !formData.valor || !user) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    const data: Record<string, unknown> = {
      nome: formData.nome,
      categoria: formData.categoria,
      valor: parseFloat(formData.valor),
      frequencia: formData.frequencia,
      diaVencimento: parseInt(formData.diaVencimento),
      ativa: formData.ativa,
      gerarAutomaticamente: formData.gerarAutomaticamente,
      createdBy: user.id,
    };

    // Só adiciona descricao se tiver valor
    if (formData.descricao) {
      data.descricao = formData.descricao;
    }

    try {
      if (editingId) {
        await updateDespesa.mutateAsync({ id: editingId, data });
      } else {
        await createDespesa.mutateAsync(data);
      }
      setShowModal(false);
      resetForm();
    } catch (error) {
      console.error("Erro ao salvar:", error);
    }
  };

  const handleDelete = (id: string, nome: string) => {
    setDespesaParaExcluir({ id, nome });
  };

  const confirmarExclusao = async () => {
    if (despesaParaExcluir) {
      await deleteDespesa.mutateAsync(despesaParaExcluir.id);
      setDespesaParaExcluir(null);
    }
  };

  // Calcular total mensal
  const totalMensal = despesas
    ?.filter((d) => d.ativa)
    .reduce((acc, d) => {
      switch (d.frequencia) {
        case FrequenciaDespesa.MENSAL:
          return acc + d.valor;
        case FrequenciaDespesa.SEMANAL:
          return acc + d.valor * 4;
        case FrequenciaDespesa.QUINZENAL:
          return acc + d.valor * 2;
        case FrequenciaDespesa.ANUAL:
          return acc + d.valor / 12;
        default:
          return acc;
      }
    }, 0) || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/financeiro">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Despesas Fixas</h1>
            <p className="text-gray-600">Configure as despesas recorrentes do consultório</p>
          </div>
        </div>
        <Button onClick={() => handleOpenModal()}>
          <Plus className="mr-2 h-4 w-4" />
          Nova Despesa
        </Button>
      </div>

      {/* Resumo */}
      <Card className="bg-red-50 border-red-200">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg text-red-700">Total Mensal Estimado</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold text-red-700">{formatCurrency(totalMensal)}</p>
          <p className="text-sm text-red-600 mt-1">
            {despesas?.filter((d) => d.ativa).length || 0} despesa(s) ativa(s)
          </p>
        </CardContent>
      </Card>

      {/* Lista */}
      <Card>
        <CardHeader>
          <CardTitle>Despesas Cadastradas</CardTitle>
          <CardDescription>
            Gerencie suas despesas fixas e recorrentes
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : despesas && despesas.length > 0 ? (
            <div className="space-y-3">
              {despesas.map((despesa) => (
                <div
                  key={despesa.id}
                  className={`rounded-lg border p-4 ${!despesa.ativa ? "opacity-50" : ""}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{despesa.nome}</p>
                        <Badge className={`text-xs ${categoriaColors[despesa.categoria]}`}>
                          {categoriaLabels[despesa.categoria]}
                        </Badge>
                        {!despesa.ativa && (
                          <Badge variant="secondary" className="text-xs">
                            Inativa
                          </Badge>
                        )}
                      </div>
                      {despesa.descricao && (
                        <p className="text-sm text-muted-foreground mt-1">
                          {despesa.descricao}
                        </p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Receipt className="h-3 w-3" />
                          {frequenciaLabels[despesa.frequencia]}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Dia {despesa.diaVencimento}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg text-red-600">
                        {formatCurrency(despesa.valor)}
                      </p>
                      <div className="flex gap-1 mt-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenModal(despesa)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(despesa.id, despesa.nome)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Receipt className="mx-auto h-12 w-12 mb-4" />
              <p>Nenhuma despesa fixa cadastrada</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Editar Despesa Fixa" : "Nova Despesa Fixa"}
            </DialogTitle>
            <DialogDescription>
              Configure os detalhes da despesa recorrente
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="nome">Nome *</Label>
              <Input
                id="nome"
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                placeholder="Ex: Aluguel do consultório"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="descricao">Descrição</Label>
              <Textarea
                id="descricao"
                value={formData.descricao}
                onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                placeholder="Detalhes adicionais..."
                rows={2}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="valor">Valor *</Label>
                <Input
                  id="valor"
                  type="number"
                  step="0.01"
                  value={formData.valor}
                  onChange={(e) => setFormData({ ...formData, valor: e.target.value })}
                  placeholder="0,00"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="categoria">Categoria</Label>
                <Select
                  value={formData.categoria}
                  onValueChange={(value) =>
                    setFormData({ ...formData, categoria: value as CategoriaDespesa })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(categoriaLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="frequencia">Frequência</Label>
                <Select
                  value={formData.frequencia}
                  onValueChange={(value) =>
                    setFormData({ ...formData, frequencia: value as FrequenciaDespesa })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(frequenciaLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="diaVencimento">Dia Vencimento</Label>
                <Input
                  id="diaVencimento"
                  type="number"
                  min="1"
                  max="31"
                  value={formData.diaVencimento}
                  onChange={(e) =>
                    setFormData({ ...formData, diaVencimento: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Ativa</Label>
                <p className="text-xs text-muted-foreground">
                  Despesa será considerada nos cálculos
                </p>
              </div>
              <Switch
                checked={formData.ativa}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, ativa: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Gerar Automaticamente</Label>
                <p className="text-xs text-muted-foreground">
                  Criar lançamento {formData.frequencia === FrequenciaDespesa.MENSAL
                    ? "todo mês"
                    : formData.frequencia === FrequenciaDespesa.SEMANAL
                    ? "toda semana"
                    : formData.frequencia === FrequenciaDespesa.QUINZENAL
                    ? "a cada quinzena"
                    : formData.frequencia === FrequenciaDespesa.ANUAL
                    ? "todo ano"
                    : "automaticamente"}
                </p>
              </div>
              <Switch
                checked={formData.gerarAutomaticamente}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, gerarAutomaticamente: checked })
                }
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowModal(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              disabled={createDespesa.isPending || updateDespesa.isPending}
            >
              {(createDespesa.isPending || updateDespesa.isPending) && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Confirmação de Exclusão */}
      <AlertDialog open={!!despesaParaExcluir} onOpenChange={() => setDespesaParaExcluir(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Despesa Fixa</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir a despesa "{despesaParaExcluir?.nome}"?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmarExclusao}
              className="bg-red-600 hover:bg-red-700"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
