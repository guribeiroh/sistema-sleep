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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  ArrowLeft,
  Plus,
  Edit,
  Trash2,
  Loader2,
  CreditCard,
  Percent,
  Clock,
  Building2,
  Banknote,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  useGatewaysPagamento,
  useCreateGatewayPagamento,
  useUpdateGatewayPagamento,
  useDeleteGatewayPagamento,
  useMeiosPagamentoDireto,
  useCreateMeioPagamentoDireto,
  useUpdateMeioPagamentoDireto,
  useDeleteMeioPagamentoDireto,
} from "@/hooks/useConfiguracaoFinanceira";
import { useAuth } from "@/hooks/useAuth";
import { FormaPagamento, GatewayPagamento, MeioPagamentoDireto, FormaPagamentoGateway } from "@/types";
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

// Tipos de formas disponíveis para gateways
const formasGateway = [
  FormaPagamento.PIX,
  FormaPagamento.CARTAO_CREDITO,
  FormaPagamento.CARTAO_DEBITO,
  FormaPagamento.BOLETO,
];

export default function MeiosPagamentoPage() {
  const { user } = useAuth();

  // Gateways
  const { data: gateways, isLoading: loadingGateways } = useGatewaysPagamento();
  const createGateway = useCreateGatewayPagamento();
  const updateGateway = useUpdateGatewayPagamento();
  const deleteGateway = useDeleteGatewayPagamento();

  // Meios Diretos
  const { data: meiosDiretos, isLoading: loadingDiretos } = useMeiosPagamentoDireto();
  const createMeioDireto = useCreateMeioPagamentoDireto();
  const updateMeioDireto = useUpdateMeioPagamentoDireto();
  const deleteMeioDireto = useDeleteMeioPagamentoDireto();

  // Estados do modal de Gateway
  const [showGatewayModal, setShowGatewayModal] = useState(false);
  const [editingGatewayId, setEditingGatewayId] = useState<string | null>(null);
  const [gatewayParaExcluir, setGatewayParaExcluir] = useState<{ id: string; nome: string } | null>(null);
  const [gatewayFormData, setGatewayFormData] = useState({
    nome: "",
    ativo: true,
    observacoes: "",
  });
  const [formasPagamento, setFormasPagamento] = useState<FormaPagamentoGateway[]>([]);
  const [expandedForma, setExpandedForma] = useState<FormaPagamento | null>(null);

  // Estados do modal de Meio Direto
  const [showDiretoModal, setShowDiretoModal] = useState(false);
  const [editingDiretoId, setEditingDiretoId] = useState<string | null>(null);
  const [diretoParaExcluir, setDiretoParaExcluir] = useState<{ id: string; nome: string } | null>(null);
  const [diretoFormData, setDiretoFormData] = useState({
    nome: "",
    tipo: "dinheiro" as "dinheiro" | "transferencia" | "cheque",
    ativo: true,
    observacoes: "",
  });

  // Funções de reset
  const resetGatewayForm = () => {
    setGatewayFormData({ nome: "", ativo: true, observacoes: "" });
    setFormasPagamento([]);
    setEditingGatewayId(null);
    setExpandedForma(null);
  };

  const resetDiretoForm = () => {
    setDiretoFormData({ nome: "", tipo: "dinheiro", ativo: true, observacoes: "" });
    setEditingDiretoId(null);
  };

  // Abrir modal de Gateway
  const handleOpenGatewayModal = (gateway?: GatewayPagamento) => {
    if (gateway) {
      setEditingGatewayId(gateway.id);
      setGatewayFormData({
        nome: gateway.nome,
        ativo: gateway.ativo,
        observacoes: gateway.observacoes || "",
      });
      setFormasPagamento(gateway.formasPagamento || []);
    } else {
      resetGatewayForm();
    }
    setShowGatewayModal(true);
  };

  // Abrir modal de Meio Direto
  const handleOpenDiretoModal = (meio?: MeioPagamentoDireto) => {
    if (meio) {
      setEditingDiretoId(meio.id);
      setDiretoFormData({
        nome: meio.nome,
        tipo: meio.tipo,
        ativo: meio.ativo,
        observacoes: meio.observacoes || "",
      });
    } else {
      resetDiretoForm();
    }
    setShowDiretoModal(true);
  };

  // Toggle forma de pagamento no gateway
  const toggleFormaPagamento = (tipo: FormaPagamento) => {
    const exists = formasPagamento.find((f) => f.tipo === tipo);
    if (exists) {
      setFormasPagamento(formasPagamento.filter((f) => f.tipo !== tipo));
      if (expandedForma === tipo) setExpandedForma(null);
    } else {
      const novaForma: FormaPagamentoGateway = {
        tipo,
        ativo: true,
        taxaPercentual: 0,
        taxaFixa: 0,
        diasParaRecebimento: tipo === FormaPagamento.PIX ? 0 : 30,
        permiteParcelamento: tipo === FormaPagamento.CARTAO_CREDITO,
        maxParcelas: tipo === FormaPagamento.CARTAO_CREDITO ? 12 : undefined,
        parcelasSemJuros: tipo === FormaPagamento.CARTAO_CREDITO ? 1 : undefined,
        taxasPorParcela: tipo === FormaPagamento.CARTAO_CREDITO ? {} : undefined,
      };
      setFormasPagamento([...formasPagamento, novaForma]);
      setExpandedForma(tipo);
    }
  };

  // Atualizar forma de pagamento
  const updateFormaPagamento = (tipo: FormaPagamento, updates: Partial<FormaPagamentoGateway>) => {
    setFormasPagamento(
      formasPagamento.map((f) => (f.tipo === tipo ? { ...f, ...updates } : f))
    );
  };

  // Salvar Gateway
  const handleSaveGateway = async () => {
    if (!gatewayFormData.nome || !user) {
      toast.error("Preencha o nome do gateway");
      return;
    }

    if (formasPagamento.length === 0) {
      toast.error("Adicione pelo menos uma forma de pagamento");
      return;
    }

    // Limpar campos undefined das formas de pagamento
    const formasLimpas = formasPagamento.map((forma) => {
      const formaLimpa: FormaPagamentoGateway = {
        tipo: forma.tipo,
        ativo: forma.ativo,
        taxaPercentual: forma.taxaPercentual,
        taxaFixa: forma.taxaFixa,
        diasParaRecebimento: forma.diasParaRecebimento,
        permiteParcelamento: forma.permiteParcelamento,
      };

      if (forma.permiteParcelamento) {
        formaLimpa.maxParcelas = forma.maxParcelas || 12;
        formaLimpa.parcelasSemJuros = forma.parcelasSemJuros || 1;
        if (forma.taxasPorParcela && Object.keys(forma.taxasPorParcela).length > 0) {
          formaLimpa.taxasPorParcela = forma.taxasPorParcela;
        }
      }

      return formaLimpa;
    });

    const data: Record<string, unknown> = {
      nome: gatewayFormData.nome,
      ativo: gatewayFormData.ativo,
      formasPagamento: formasLimpas,
      createdBy: user.id,
    };

    // Só adicionar observacoes se tiver valor
    if (gatewayFormData.observacoes) {
      data.observacoes = gatewayFormData.observacoes;
    }

    try {
      if (editingGatewayId) {
        await updateGateway.mutateAsync({ id: editingGatewayId, data });
      } else {
        await createGateway.mutateAsync(data as Omit<GatewayPagamento, "id" | "createdAt" | "updatedAt">);
      }
      setShowGatewayModal(false);
      resetGatewayForm();
    } catch (error) {
      console.error("Erro ao salvar:", error);
    }
  };

  // Salvar Meio Direto
  const handleSaveDireto = async () => {
    if (!diretoFormData.nome || !user) {
      toast.error("Preencha o nome do meio de pagamento");
      return;
    }

    const data: Record<string, unknown> = {
      nome: diretoFormData.nome,
      tipo: diretoFormData.tipo,
      ativo: diretoFormData.ativo,
      createdBy: user.id,
    };

    // Só adicionar observacoes se tiver valor
    if (diretoFormData.observacoes) {
      data.observacoes = diretoFormData.observacoes;
    }

    try {
      if (editingDiretoId) {
        await updateMeioDireto.mutateAsync({ id: editingDiretoId, data });
      } else {
        await createMeioDireto.mutateAsync(data as Omit<MeioPagamentoDireto, "id" | "createdAt" | "updatedAt">);
      }
      setShowDiretoModal(false);
      resetDiretoForm();
    } catch (error) {
      console.error("Erro ao salvar:", error);
    }
  };

  const isLoading = loadingGateways || loadingDiretos;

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
            <p className="text-gray-600">Configure gateways e formas de pagamento</p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="gateways" className="space-y-4">
        <TabsList>
          <TabsTrigger value="gateways" className="gap-2">
            <Building2 className="h-4 w-4" />
            Gateways
          </TabsTrigger>
          <TabsTrigger value="diretos" className="gap-2">
            <Banknote className="h-4 w-4" />
            Pagamentos Diretos
          </TabsTrigger>
        </TabsList>

        {/* Tab Gateways */}
        <TabsContent value="gateways">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Gateways de Pagamento</CardTitle>
                <CardDescription>
                  Stone, PagSeguro, Cielo e outros intermediários
                </CardDescription>
              </div>
              <Button onClick={() => handleOpenGatewayModal()}>
                <Plus className="mr-2 h-4 w-4" />
                Novo Gateway
              </Button>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : gateways && gateways.length > 0 ? (
                <div className="space-y-4">
                  {gateways.map((gateway) => (
                    <div
                      key={gateway.id}
                      className={`rounded-lg border p-4 ${!gateway.ativo ? "opacity-50" : ""}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Building2 className="h-5 w-5 text-muted-foreground" />
                            <p className="font-medium text-lg">{gateway.nome}</p>
                            {!gateway.ativo && (
                              <Badge variant="secondary" className="text-xs">
                                Inativo
                              </Badge>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2 mt-3">
                            {gateway.formasPagamento?.map((forma) => (
                              <div
                                key={forma.tipo}
                                className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-md border ${
                                  forma.ativo
                                    ? `${tipoColors[forma.tipo]} border-transparent`
                                    : "bg-gray-100 text-gray-400 border-gray-200"
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    forma.ativo ? "bg-green-500" : "bg-gray-300"
                                  }`}
                                />
                                {tipoLabels[forma.tipo]}
                                {forma.permiteParcelamento && forma.ativo && (
                                  <span className="text-[10px] opacity-75">
                                    ({forma.maxParcelas}x)
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                          {gateway.observacoes && (
                            <p className="text-xs text-muted-foreground mt-2">
                              {gateway.observacoes}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenGatewayModal(gateway)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setGatewayParaExcluir({ id: gateway.id, nome: gateway.nome })}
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
                  <Building2 className="mx-auto h-12 w-12 mb-4" />
                  <p>Nenhum gateway cadastrado</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab Meios Diretos */}
        <TabsContent value="diretos">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Pagamentos Diretos</CardTitle>
                <CardDescription>
                  Dinheiro, transferência bancária e cheque
                </CardDescription>
              </div>
              <Button onClick={() => handleOpenDiretoModal()}>
                <Plus className="mr-2 h-4 w-4" />
                Novo Meio
              </Button>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : meiosDiretos && meiosDiretos.length > 0 ? (
                <div className="space-y-3">
                  {meiosDiretos.map((meio) => (
                    <div
                      key={meio.id}
                      className={`rounded-lg border p-4 ${!meio.ativo ? "opacity-50" : ""}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Banknote className="h-4 w-4 text-muted-foreground" />
                            <p className="font-medium">{meio.nome}</p>
                            <Badge variant="outline" className="text-xs capitalize">
                              {meio.tipo}
                            </Badge>
                            {!meio.ativo && (
                              <Badge variant="secondary" className="text-xs">
                                Inativo
                              </Badge>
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
                            onClick={() => handleOpenDiretoModal(meio)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDiretoParaExcluir({ id: meio.id, nome: meio.nome })}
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
                  <Banknote className="mx-auto h-12 w-12 mb-4" />
                  <p>Nenhum meio de pagamento direto cadastrado</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modal Gateway */}
      <Dialog open={showGatewayModal} onOpenChange={setShowGatewayModal}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingGatewayId ? "Editar Gateway" : "Novo Gateway"}
            </DialogTitle>
            <DialogDescription>
              Configure o gateway e suas formas de pagamento
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Info básica */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="gatewayNome">Nome do Gateway *</Label>
                <Input
                  id="gatewayNome"
                  value={gatewayFormData.nome}
                  onChange={(e) => setGatewayFormData({ ...gatewayFormData, nome: e.target.value })}
                  placeholder="Ex: Stone, PagSeguro"
                />
              </div>
              <div className="flex items-end">
                <div className="flex items-center justify-between w-full p-3 rounded-lg border">
                  <Label>Ativo</Label>
                  <Switch
                    checked={gatewayFormData.ativo}
                    onCheckedChange={(checked) =>
                      setGatewayFormData({ ...gatewayFormData, ativo: checked })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Formas de Pagamento */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Formas de Pagamento</Label>
              <div className="space-y-2">
                {formasGateway.map((tipo) => {
                  const forma = formasPagamento.find((f) => f.tipo === tipo);
                  const isExpanded = expandedForma === tipo;

                  return (
                    <div key={tipo} className="border rounded-lg">
                      <div
                        className="flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50"
                        onClick={() => {
                          if (forma) {
                            setExpandedForma(isExpanded ? null : tipo);
                          } else {
                            toggleFormaPagamento(tipo);
                          }
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <Switch
                            checked={!!forma}
                            onCheckedChange={() => toggleFormaPagamento(tipo)}
                            onClick={(e) => e.stopPropagation()}
                          />
                          <span className={forma ? "font-medium" : "text-muted-foreground"}>
                            {tipoLabels[tipo]}
                          </span>
                        </div>
                        {forma && (
                          <Button variant="ghost" size="sm">
                            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </Button>
                        )}
                      </div>

                      {/* Configuração expandida */}
                      {forma && isExpanded && (
                        <div className="p-4 border-t bg-gray-50 space-y-4">
                          <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2">
                              <Label>Taxa (%)</Label>
                              <Input
                                type="number"
                                step="0.01"
                                value={forma.taxaPercentual}
                                onChange={(e) =>
                                  updateFormaPagamento(tipo, {
                                    taxaPercentual: parseFloat(e.target.value) || 0,
                                  })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Taxa Fixa (R$)</Label>
                              <Input
                                type="number"
                                step="0.01"
                                value={forma.taxaFixa}
                                onChange={(e) =>
                                  updateFormaPagamento(tipo, {
                                    taxaFixa: parseFloat(e.target.value) || 0,
                                  })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Dias p/ Receber</Label>
                              <Input
                                type="number"
                                min="0"
                                value={forma.diasParaRecebimento}
                                onChange={(e) =>
                                  updateFormaPagamento(tipo, {
                                    diasParaRecebimento: parseInt(e.target.value) || 0,
                                  })
                                }
                              />
                            </div>
                          </div>

                          {/* Parcelamento (apenas para crédito) */}
                          {tipo === FormaPagamento.CARTAO_CREDITO && (
                            <div className="space-y-4 pt-2">
                              <div className="flex items-center justify-between">
                                <Label>Parcelamento</Label>
                                <Switch
                                  checked={forma.permiteParcelamento}
                                  onCheckedChange={(checked) =>
                                    updateFormaPagamento(tipo, { permiteParcelamento: checked })
                                  }
                                />
                              </div>

                              {forma.permiteParcelamento && (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                      <Label>Máx. Parcelas</Label>
                                      <Input
                                        type="number"
                                        min="2"
                                        max="24"
                                        value={forma.maxParcelas || 12}
                                        onChange={(e) => {
                                          const max = parseInt(e.target.value) || 12;
                                          updateFormaPagamento(tipo, { maxParcelas: max });
                                        }}
                                      />
                                    </div>
                                    <div className="space-y-2">
                                      <Label>Parcelas Sem Juros</Label>
                                      <Input
                                        type="number"
                                        min="1"
                                        max={forma.maxParcelas || 12}
                                        value={forma.parcelasSemJuros || 1}
                                        onChange={(e) =>
                                          updateFormaPagamento(tipo, {
                                            parcelasSemJuros: parseInt(e.target.value) || 1,
                                          })
                                        }
                                      />
                                    </div>
                                  </div>

                                  {/* Taxas por parcela */}
                                  <div className="space-y-3">
                                    <Label>Taxa por Parcela (%)</Label>

                                    {/* Parcelas sem juros */}
                                    {(forma.parcelasSemJuros || 1) > 1 && (
                                      <div className="rounded-lg bg-green-50 border border-green-200 p-3">
                                        <p className="text-sm font-medium text-green-800 mb-2">
                                          Sem juros (até {forma.parcelasSemJuros}x)
                                        </p>
                                        <div className="flex flex-wrap gap-2">
                                          {Array.from({ length: (forma.parcelasSemJuros || 1) - 1 }, (_, i) => i + 2).map(
                                            (parcela) => (
                                              <Badge key={parcela} variant="outline" className="bg-white text-green-700 border-green-300">
                                                {parcela}x - 0%
                                              </Badge>
                                            )
                                          )}
                                        </div>
                                      </div>
                                    )}

                                    {/* Parcelas com juros */}
                                    {(forma.maxParcelas || 12) > (forma.parcelasSemJuros || 1) && (
                                      <div className="rounded-lg bg-amber-50 border border-amber-200 p-3">
                                        <p className="text-sm font-medium text-amber-800 mb-3">
                                          Com juros (a partir de {(forma.parcelasSemJuros || 1) + 1}x)
                                        </p>
                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                                          {Array.from(
                                            { length: (forma.maxParcelas || 12) - (forma.parcelasSemJuros || 1) },
                                            (_, i) => i + (forma.parcelasSemJuros || 1) + 1
                                          ).map((parcela) => (
                                            <div key={parcela} className="flex items-center gap-2 bg-white rounded-md p-2 border border-amber-200">
                                              <span className="text-sm font-medium text-amber-800 w-8">{parcela}x</span>
                                              <Input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={forma.taxasPorParcela?.[parcela] || 0}
                                                onChange={(e) => {
                                                  const novasTaxas = {
                                                    ...(forma.taxasPorParcela || {}),
                                                    [parcela]: parseFloat(e.target.value) || 0,
                                                  };
                                                  updateFormaPagamento(tipo, { taxasPorParcela: novasTaxas });
                                                }}
                                                className="h-8 text-sm"
                                              />
                                              <span className="text-xs text-amber-600">%</span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {/* Preview de exemplo */}
                                    <div className="rounded-lg bg-slate-100 p-3 mt-2">
                                      <p className="text-xs font-medium text-slate-600 mb-2">Exemplo para R$ 100,00:</p>
                                      <div className="flex flex-wrap gap-2 text-xs">
                                        {[1, 2, 3, 6, 10, 12].filter(p => p <= (forma.maxParcelas || 12)).map((parcela) => {
                                          const taxa = forma.taxasPorParcela?.[parcela] || 0;
                                          const total = 100 * (1 + taxa / 100);
                                          const valorParcela = total / parcela;
                                          const isSemJuros = parcela <= (forma.parcelasSemJuros || 1);

                                          return (
                                            <span
                                              key={parcela}
                                              className={`px-2 py-1 rounded ${isSemJuros ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}
                                            >
                                              {parcela}x R$ {valorParcela.toFixed(2)}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Observações */}
            <div className="space-y-2">
              <Label htmlFor="gatewayObs">Observações</Label>
              <Textarea
                id="gatewayObs"
                value={gatewayFormData.observacoes}
                onChange={(e) => setGatewayFormData({ ...gatewayFormData, observacoes: e.target.value })}
                placeholder="Informações adicionais..."
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowGatewayModal(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleSaveGateway}
              disabled={createGateway.isPending || updateGateway.isPending}
            >
              {(createGateway.isPending || updateGateway.isPending) && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Meio Direto */}
      <Dialog open={showDiretoModal} onOpenChange={setShowDiretoModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingDiretoId ? "Editar Meio de Pagamento" : "Novo Meio de Pagamento"}
            </DialogTitle>
            <DialogDescription>
              Configure um meio de pagamento direto
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="diretoNome">Nome *</Label>
              <Input
                id="diretoNome"
                value={diretoFormData.nome}
                onChange={(e) => setDiretoFormData({ ...diretoFormData, nome: e.target.value })}
                placeholder="Ex: Dinheiro, TED Itaú"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="diretoTipo">Tipo</Label>
              <select
                id="diretoTipo"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={diretoFormData.tipo}
                onChange={(e) =>
                  setDiretoFormData({
                    ...diretoFormData,
                    tipo: e.target.value as "dinheiro" | "transferencia" | "cheque",
                  })
                }
              >
                <option value="dinheiro">Dinheiro</option>
                <option value="transferencia">Transferência</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="diretoObs">Observações</Label>
              <Textarea
                id="diretoObs"
                value={diretoFormData.observacoes}
                onChange={(e) => setDiretoFormData({ ...diretoFormData, observacoes: e.target.value })}
                placeholder="Informações adicionais..."
                rows={2}
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border">
              <Label>Ativo</Label>
              <Switch
                checked={diretoFormData.ativo}
                onCheckedChange={(checked) =>
                  setDiretoFormData({ ...diretoFormData, ativo: checked })
                }
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDiretoModal(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleSaveDireto}
              disabled={createMeioDireto.isPending || updateMeioDireto.isPending}
            >
              {(createMeioDireto.isPending || updateMeioDireto.isPending) && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Alert Dialog - Excluir Gateway */}
      <AlertDialog open={!!gatewayParaExcluir} onOpenChange={() => setGatewayParaExcluir(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Gateway</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o gateway "{gatewayParaExcluir?.nome}"?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (gatewayParaExcluir) {
                  await deleteGateway.mutateAsync(gatewayParaExcluir.id);
                  setGatewayParaExcluir(null);
                }
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Alert Dialog - Excluir Meio Direto */}
      <AlertDialog open={!!diretoParaExcluir} onOpenChange={() => setDiretoParaExcluir(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Meio de Pagamento</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir "{diretoParaExcluir?.nome}"?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (diretoParaExcluir) {
                  await deleteMeioDireto.mutateAsync(diretoParaExcluir.id);
                  setDiretoParaExcluir(null);
                }
              }}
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
