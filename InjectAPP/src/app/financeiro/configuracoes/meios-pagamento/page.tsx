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
  CreditCard,
  Percent,
  Clock,
} from "lucide-react";
import {
  useMeiosPagamento,
  useCreateMeioPagamento,
  useUpdateMeioPagamento,
  useDeleteMeioPagamento,
} from "@/hooks/useConfiguracaoFinanceira";
import { useAuth } from "@/hooks/useAuth";
import { FormaPagamento, MeioPagamento } from "@/types";
import { toast } from "sonner";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

const tipoLabels: Record<FormaPagamento, string> = {
  [FormaPagamento.DINHEIRO]: "Dinheiro",
  [FormaPagamento.PIX]: "PIX",
  [FormaPagamento.CARTAO_CREDITO]: "Cartão de Crédito",
  [FormaPagamento.CARTAO_DEBITO]: "Cartão de Débito",
  [FormaPagamento.TRANSFERENCIA]: "Transferência",
  [FormaPagamento.BOLETO]: "Boleto",
};

const tipoColors: Record<FormaPagamento, string> = {
  [FormaPagamento.DINHEIRO]: "bg-green-100 text-green-700",
  [FormaPagamento.PIX]: "bg-teal-100 text-teal-700",
  [FormaPagamento.CARTAO_CREDITO]: "bg-purple-100 text-purple-700",
  [FormaPagamento.CARTAO_DEBITO]: "bg-blue-100 text-blue-700",
  [FormaPagamento.TRANSFERENCIA]: "bg-orange-100 text-orange-700",
  [FormaPagamento.BOLETO]: "bg-slate-100 text-slate-700",
};

export default function MeiosPagamentoPage() {
  const { user } = useAuth();
  const { data: meios, isLoading } = useMeiosPagamento();
  const createMeio = useCreateMeioPagamento();
  const updateMeio = useUpdateMeioPagamento();
  const deleteMeio = useDeleteMeioPagamento();

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nome: "",
    tipo: FormaPagamento.PIX,
    ativo: true,
    taxaPercentual: "0",
    taxaFixa: "0",
    diasParaRecebimento: "0",
    permiteParcelamento: false,
    maxParcelas: "12",
    taxaParcelamento: "0",
    observacoes: "",
  });

  const resetForm = () => {
    setFormData({
      nome: "",
      tipo: FormaPagamento.PIX,
      ativo: true,
      taxaPercentual: "0",
      taxaFixa: "0",
      diasParaRecebimento: "0",
      permiteParcelamento: false,
      maxParcelas: "12",
      taxaParcelamento: "0",
      observacoes: "",
    });
    setEditingId(null);
  };

  const handleOpenModal = (meio?: MeioPagamento) => {
    if (meio) {
      setEditingId(meio.id);
      setFormData({
        nome: meio.nome,
        tipo: meio.tipo,
        ativo: meio.ativo,
        taxaPercentual: meio.taxaPercentual.toString(),
        taxaFixa: meio.taxaFixa.toString(),
        diasParaRecebimento: meio.diasParaRecebimento.toString(),
        permiteParcelamento: meio.permiteParcelamento,
        maxParcelas: meio.maxParcelas?.toString() || "12",
        taxaParcelamento: meio.taxaParcelamento?.toString() || "0",
        observacoes: meio.observacoes || "",
      });
    } else {
      resetForm();
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.nome || !user) {
      toast.error("Preencha o nome do meio de pagamento");
      return;
    }

    const data = {
      nome: formData.nome,
      tipo: formData.tipo,
      ativo: formData.ativo,
      taxaPercentual: parseFloat(formData.taxaPercentual) || 0,
      taxaFixa: parseFloat(formData.taxaFixa) || 0,
      diasParaRecebimento: parseInt(formData.diasParaRecebimento) || 0,
      permiteParcelamento: formData.permiteParcelamento,
      maxParcelas: formData.permiteParcelamento ? parseInt(formData.maxParcelas) : undefined,
      taxaParcelamento: formData.permiteParcelamento ? parseFloat(formData.taxaParcelamento) : undefined,
      observacoes: formData.observacoes || undefined,
      createdBy: user.id,
    };

    try {
      if (editingId) {
        await updateMeio.mutateAsync({ id: editingId, data });
      } else {
        await createMeio.mutateAsync(data);
      }
      setShowModal(false);
      resetForm();
    } catch (error) {
      console.error("Erro ao salvar:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Tem certeza que deseja remover este meio de pagamento?")) {
      await deleteMeio.mutateAsync(id);
    }
  };

  // Calcular exemplo de taxa
  const calcularExemplo = () => {
    const valor = 100;
    const taxaPercent = (valor * parseFloat(formData.taxaPercentual || "0")) / 100;
    const taxaFixa = parseFloat(formData.taxaFixa || "0");
    const totalTaxa = taxaPercent + taxaFixa;
    const valorLiquido = valor - totalTaxa;
    return { totalTaxa, valorLiquido };
  };

  const exemplo = calcularExemplo();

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
            <h1 className="text-2xl font-bold text-gray-900">Meios de Pagamento</h1>
            <p className="text-gray-600">Configure as formas de pagamento e suas taxas</p>
          </div>
        </div>
        <Button onClick={() => handleOpenModal()}>
          <Plus className="mr-2 h-4 w-4" />
          Novo Meio
        </Button>
      </div>

      {/* Lista */}
      <Card>
        <CardHeader>
          <CardTitle>Meios Cadastrados</CardTitle>
          <CardDescription>
            Gerencie as formas de pagamento aceitas
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : meios && meios.length > 0 ? (
            <div className="space-y-3">
              {meios.map((meio) => (
                <div
                  key={meio.id}
                  className={`rounded-lg border p-4 ${!meio.ativo ? "opacity-50" : ""}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{meio.nome}</p>
                        <Badge className={`text-xs ${tipoColors[meio.tipo]}`}>
                          {tipoLabels[meio.tipo]}
                        </Badge>
                        {!meio.ativo && (
                          <Badge variant="secondary" className="text-xs">
                            Inativo
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Percent className="h-3 w-3" />
                          {meio.taxaPercentual}% + {formatCurrency(meio.taxaFixa)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {meio.diasParaRecebimento} dias
                        </span>
                        {meio.permiteParcelamento && (
                          <span className="flex items-center gap-1">
                            <CreditCard className="h-3 w-3" />
                            Até {meio.maxParcelas}x
                          </span>
                        )}
                      </div>
                      {meio.observacoes && (
                        <p className="text-xs text-muted-foreground mt-2">
                          {meio.observacoes}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenModal(meio)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(meio.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <CreditCard className="mx-auto h-12 w-12 mb-4" />
              <p>Nenhum meio de pagamento cadastrado</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Editar Meio de Pagamento" : "Novo Meio de Pagamento"}
            </DialogTitle>
            <DialogDescription>
              Configure as taxas e condições
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="nome">Nome *</Label>
              <Input
                id="nome"
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                placeholder="Ex: Cartão Stone"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tipo">Tipo</Label>
              <Select
                value={formData.tipo}
                onValueChange={(value) =>
                  setFormData({ ...formData, tipo: value as FormaPagamento })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(tipoLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="taxaPercentual">Taxa (%)</Label>
                <Input
                  id="taxaPercentual"
                  type="number"
                  step="0.01"
                  value={formData.taxaPercentual}
                  onChange={(e) =>
                    setFormData({ ...formData, taxaPercentual: e.target.value })
                  }
                  placeholder="0,00"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="taxaFixa">Taxa Fixa (R$)</Label>
                <Input
                  id="taxaFixa"
                  type="number"
                  step="0.01"
                  value={formData.taxaFixa}
                  onChange={(e) =>
                    setFormData({ ...formData, taxaFixa: e.target.value })
                  }
                  placeholder="0,00"
                />
              </div>
            </div>

            {/* Exemplo de cálculo */}
            <div className="rounded-lg bg-slate-50 p-3 text-sm">
              <p className="font-medium mb-1">Exemplo para R$ 100,00:</p>
              <p className="text-muted-foreground">
                Taxa: {formatCurrency(exemplo.totalTaxa)} |
                Líquido: <span className="font-medium text-green-600">{formatCurrency(exemplo.valorLiquido)}</span>
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="diasParaRecebimento">Dias para Recebimento</Label>
              <Input
                id="diasParaRecebimento"
                type="number"
                min="0"
                value={formData.diasParaRecebimento}
                onChange={(e) =>
                  setFormData({ ...formData, diasParaRecebimento: e.target.value })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Permite Parcelamento</Label>
                <p className="text-xs text-muted-foreground">
                  Habilitar pagamento parcelado
                </p>
              </div>
              <Switch
                checked={formData.permiteParcelamento}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, permiteParcelamento: checked })
                }
              />
            </div>

            {formData.permiteParcelamento && (
              <div className="grid grid-cols-2 gap-4 pl-4 border-l-2">
                <div className="space-y-2">
                  <Label htmlFor="maxParcelas">Máx. Parcelas</Label>
                  <Input
                    id="maxParcelas"
                    type="number"
                    min="2"
                    max="24"
                    value={formData.maxParcelas}
                    onChange={(e) =>
                      setFormData({ ...formData, maxParcelas: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="taxaParcelamento">Taxa/Parcela (%)</Label>
                  <Input
                    id="taxaParcelamento"
                    type="number"
                    step="0.01"
                    value={formData.taxaParcelamento}
                    onChange={(e) =>
                      setFormData({ ...formData, taxaParcelamento: e.target.value })
                    }
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="observacoes">Observações</Label>
              <Textarea
                id="observacoes"
                value={formData.observacoes}
                onChange={(e) =>
                  setFormData({ ...formData, observacoes: e.target.value })
                }
                placeholder="Informações adicionais..."
                rows={2}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Ativo</Label>
                <p className="text-xs text-muted-foreground">
                  Disponível para uso
                </p>
              </div>
              <Switch
                checked={formData.ativo}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, ativo: checked })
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
              disabled={createMeio.isPending || updateMeio.isPending}
            >
              {(createMeio.isPending || updateMeio.isPending) && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
