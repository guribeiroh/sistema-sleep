"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DollarSign,
  Loader2,
  AlertCircle,
  CheckCircle,
  CreditCard,
} from "lucide-react";
import { useDebitosPaciente, useRegistrarPagamento } from "@/hooks/useDebitos";
import { useRegistrarPagamentoSaldo } from "@/hooks/useSaldoPaciente";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Timestamp } from "firebase/firestore";
import { FormaPagamento, StatusDebito } from "@/types";
import { toast } from "sonner";

interface RecebimentoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pacienteId: string;
  pacienteNome: string;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

const statusDebitoLabels: Record<StatusDebito, string> = {
  pendente: "Pendente",
  pago: "Pago",
  vencido: "Vencido",
  parcial: "Parcial",
  cancelado: "Cancelado",
};

const statusDebitoColors: Record<StatusDebito, string> = {
  pendente: "bg-yellow-100 text-yellow-700",
  pago: "bg-green-100 text-green-700",
  vencido: "bg-red-100 text-red-700",
  parcial: "bg-orange-100 text-orange-700",
  cancelado: "bg-slate-100 text-slate-600",
};

const formaPagamentoLabels: Record<FormaPagamento, string> = {
  [FormaPagamento.DINHEIRO]: "Dinheiro",
  [FormaPagamento.PIX]: "PIX",
  [FormaPagamento.CARTAO_CREDITO]: "Cartão de Crédito",
  [FormaPagamento.CARTAO_DEBITO]: "Cartão de Débito",
  [FormaPagamento.TRANSFERENCIA]: "Transferência",
  [FormaPagamento.BOLETO]: "Boleto",
};

export function RecebimentoModal({
  open,
  onOpenChange,
  pacienteId,
  pacienteNome,
}: RecebimentoModalProps) {
  const { user } = useAuth();
  const { data: debitos, isLoading } = useDebitosPaciente(pacienteId);
  const registrarPagamentoDebito = useRegistrarPagamento();
  const registrarPagamentoSaldo = useRegistrarPagamentoSaldo();

  const [debitoSelecionado, setDebitoSelecionado] = useState<string | null>(null);
  const [valorPagamento, setValorPagamento] = useState("");
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>(FormaPagamento.PIX);

  // Filtrar apenas débitos pendentes
  const debitosPendentes = debitos?.filter(
    (d) => d.status === "pendente" || d.status === "vencido" || d.status === "parcial"
  ) || [];

  const totalPendente = debitosPendentes.reduce((acc, d) => acc + d.valorPendente, 0);

  const handleSelecionarDebito = (debitoId: string) => {
    const debito = debitosPendentes.find((d) => d.id === debitoId);
    if (debito) {
      setDebitoSelecionado(debitoId);
      setValorPagamento(debito.valorPendente.toString());
    }
  };

  const handleRegistrarPagamento = async () => {
    if (!debitoSelecionado || !valorPagamento || !user) return;

    const debito = debitosPendentes.find((d) => d.id === debitoSelecionado);
    if (!debito) return;

    const valor = parseFloat(valorPagamento);

    if (valor <= 0) {
      toast.error("Valor inválido");
      return;
    }

    if (valor > debito.valorPendente) {
      toast.error("Valor maior que o pendente");
      return;
    }

    try {
      // Registrar pagamento no débito
      await registrarPagamentoDebito.mutateAsync({
        id: debitoSelecionado,
        valorPago: valor,
        dataPagamento: new Date(),
        formaPagamento: formaPagamento,
      });

      // Registrar no saldo do paciente
      await registrarPagamentoSaldo.mutateAsync({
        pacienteId,
        debitoId: debitoSelecionado,
        valor,
        formaPagamento,
        descricao: `Pagamento - ${debito.descricao}`,
        createdBy: user.id,
      });

      // Limpar seleção
      setDebitoSelecionado(null);
      setValorPagamento("");

      // Se não houver mais débitos, fechar modal
      if (debitosPendentes.length === 1) {
        onOpenChange(false);
      }
    } catch (error) {
      console.error("Erro ao registrar pagamento:", error);
    }
  };

  const handleReceberTudo = async () => {
    if (!user || debitosPendentes.length === 0) return;

    try {
      for (const debito of debitosPendentes) {
        // Registrar pagamento no débito
        await registrarPagamentoDebito.mutateAsync({
          id: debito.id,
          valorPago: debito.valorPendente,
          dataPagamento: new Date(),
          formaPagamento: formaPagamento,
        });

        // Registrar no saldo do paciente
        await registrarPagamentoSaldo.mutateAsync({
          pacienteId,
          debitoId: debito.id,
          valor: debito.valorPendente,
          formaPagamento,
          descricao: `Pagamento - ${debito.descricao}`,
          createdBy: user.id,
        });
      }

      toast.success("Todos os débitos foram quitados!");
      onOpenChange(false);
    } catch (error) {
      console.error("Erro ao registrar pagamentos:", error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-600" />
            Receber Pagamento
          </DialogTitle>
          <DialogDescription>
            Pendências financeiras de {pacienteNome}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : debitosPendentes.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-4" />
            <p className="text-lg font-medium">Nenhuma pendência</p>
            <p className="text-sm text-muted-foreground">
              Este paciente não possui débitos pendentes
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Resumo */}
            <div className="rounded-lg border bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Total Pendente</span>
                <span className="text-xl font-bold text-red-600">
                  {formatCurrency(totalPendente)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {debitosPendentes.length} débito(s) pendente(s)
              </p>
            </div>

            <Separator />

            {/* Lista de Débitos */}
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {debitosPendentes.map((debito) => {
                const dataVencimento = debito.dataVencimento instanceof Timestamp
                  ? debito.dataVencimento.toDate()
                  : new Date(debito.dataVencimento);
                const vencido = dataVencimento < new Date();
                const selecionado = debitoSelecionado === debito.id;

                return (
                  <div
                    key={debito.id}
                    onClick={() => handleSelecionarDebito(debito.id)}
                    className={`rounded-lg border p-4 cursor-pointer transition-all ${
                      selecionado
                        ? "border-green-500 bg-green-50 ring-2 ring-green-500/20"
                        : vencido
                        ? "bg-red-50 border-red-200 hover:border-red-300"
                        : "hover:bg-slate-50 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{debito.descricao}</p>
                          <Badge className={`text-xs ${statusDebitoColors[debito.status]}`}>
                            {statusDebitoLabels[debito.status]}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Vencimento: {format(dataVencimento, "dd/MM/yyyy", { locale: ptBR })}
                        </p>
                        {debito.valorPago > 0 && (
                          <p className="text-xs text-green-600 mt-1">
                            Já pago: {formatCurrency(debito.valorPago)}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg">
                          {formatCurrency(debito.valorPendente)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Formulário de Pagamento */}
            {debitoSelecionado && (
              <>
                <Separator />
                <div className="space-y-4 bg-slate-50 rounded-lg p-4">
                  <h4 className="font-medium flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    Registrar Pagamento
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="valor">Valor</Label>
                      <Input
                        id="valor"
                        type="number"
                        step="0.01"
                        value={valorPagamento}
                        onChange={(e) => setValorPagamento(e.target.value)}
                        placeholder="0,00"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="formaPagamento">Forma de Pagamento</Label>
                      <Select
                        value={formaPagamento}
                        onValueChange={(value) => setFormaPagamento(value as FormaPagamento)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(formaPagamentoLabels).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Button
                    className="w-full"
                    onClick={handleRegistrarPagamento}
                    disabled={registrarPagamentoDebito.isPending || registrarPagamentoSaldo.isPending}
                  >
                    {(registrarPagamentoDebito.isPending || registrarPagamentoSaldo.isPending) && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Confirmar Pagamento
                  </Button>
                </div>
              </>
            )}
          </div>
        )}

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
          {debitosPendentes.length > 0 && (
            <Button
              variant="default"
              onClick={handleReceberTudo}
              disabled={registrarPagamentoDebito.isPending || registrarPagamentoSaldo.isPending}
            >
              {(registrarPagamentoDebito.isPending || registrarPagamentoSaldo.isPending) && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Receber Tudo ({formatCurrency(totalPendente)})
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
