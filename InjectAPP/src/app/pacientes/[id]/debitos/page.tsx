"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Plus, DollarSign, AlertCircle, CheckCircle, Clock, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDebitosPaciente, useDebitosPendentes } from "@/hooks/useDebitos";
import { usePaciente } from "@/hooks/usePacientes";
import { DebitoForm } from "@/components/forms/DebitoForm";
import { useCreateDebito, useRegistrarPagamento, usePagarParcela } from "@/hooks/useDebitos";
import { DebitoPaciente, StatusDebito } from "@/types";
import { Timestamp } from "firebase/firestore";

export default function DebitosPacientePage() {
  const params = useParams();
  const router = useRouter();
  const pacienteId = params.id as string;

  const [dialogAberto, setDialogAberto] = useState(false);
  const [debitoSelecionado, setDebitoSelecionado] = useState<DebitoPaciente | null>(null);

  const { data: paciente } = usePaciente(pacienteId);
  const { data: debitos = [] } = useDebitosPaciente(pacienteId);
  const { data: debitosPendentes = [] } = useDebitosPendentes(pacienteId);

  const createDebito = useCreateDebito();
  const registrarPagamento = useRegistrarPagamento();
  const pagarParcela = usePagarParcela();

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  const formatDate = (date: Date | Timestamp) => {
    const d = date instanceof Timestamp ? date.toDate() : new Date(date);
    return new Intl.DateTimeFormat("pt-BR").format(d);
  };

  const getStatusBadge = (status: StatusDebito) => {
    const variants = {
      pendente: { variant: "secondary" as const, icon: Clock, text: "Pendente" },
      pago: { variant: "default" as const, icon: CheckCircle, text: "Pago" },
      vencido: { variant: "destructive" as const, icon: AlertCircle, text: "Vencido" },
      parcial: { variant: "outline" as const, icon: DollarSign, text: "Pago Parcialmente" },
      cancelado: { variant: "outline" as const, icon: XCircle, text: "Cancelado" },
    };

    const config = variants[status];
    const Icon = config.icon;

    return (
      <Badge variant={config.variant}>
        <Icon className="h-3 w-3 mr-1" />
        {config.text}
      </Badge>
    );
  };

  const handleCriarDebito = async (data: Omit<DebitoPaciente, "id" | "createdAt" | "updatedAt">) => {
    await createDebito.mutateAsync(data);
    setDialogAberto(false);
  };

  const totalPendente = debitosPendentes.reduce((acc, d) => acc + d.valorPendente, 0);
  const totalPago = debitos
    .filter((d) => d.status === "pago")
    .reduce((acc, d) => acc + d.valorTotal, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href={`/pacientes/${pacienteId}`}>
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Débitos</h1>
            <p className="text-muted-foreground">
              {paciente ? `${paciente.nome} ${paciente.sobrenome}` : "Carregando..."}
            </p>
          </div>
        </div>

        <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Novo Débito
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Criar Novo Débito</DialogTitle>
              <DialogDescription>
                Adicione um novo débito para o paciente
              </DialogDescription>
            </DialogHeader>
            <DebitoForm
              pacienteId={pacienteId}
              onSubmit={handleCriarDebito}
              onCancel={() => setDialogAberto(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Cards de Resumo */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Pendente
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {formatCurrency(totalPendente)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {debitosPendentes.length} débito(s) em aberto
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Pago
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(totalPago)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total de Débitos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{debitos.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Lista de Débitos */}
      <Tabs defaultValue="todos" className="space-y-4">
        <TabsList>
          <TabsTrigger value="todos">Todos</TabsTrigger>
          <TabsTrigger value="pendentes">
            Pendentes ({debitosPendentes.length})
          </TabsTrigger>
          <TabsTrigger value="pagos">Pagos</TabsTrigger>
        </TabsList>

        <TabsContent value="todos" className="space-y-4">
          {debitos.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                Nenhum débito encontrado
              </CardContent>
            </Card>
          ) : (
            debitos.map((debito) => (
              <DebitoCard
                key={debito.id}
                debito={debito}
                onPagar={(id, valor, data) =>
                  registrarPagamento.mutateAsync({
                    id,
                    valorPago: valor,
                    dataPagamento: data,
                  })
                }
                onPagarParcela={(debitoId, parcelaId, data) =>
                  pagarParcela.mutateAsync({
                    debitoId,
                    parcelaId,
                    dataPagamento: data,
                  })
                }
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="pendentes" className="space-y-4">
          {debitosPendentes.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                Nenhum débito pendente
              </CardContent>
            </Card>
          ) : (
            debitosPendentes.map((debito) => (
              <DebitoCard
                key={debito.id}
                debito={debito}
                onPagar={(id, valor, data) =>
                  registrarPagamento.mutateAsync({
                    id,
                    valorPago: valor,
                    dataPagamento: data,
                  })
                }
                onPagarParcela={(debitoId, parcelaId, data) =>
                  pagarParcela.mutateAsync({
                    debitoId,
                    parcelaId,
                    dataPagamento: data,
                  })
                }
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="pagos" className="space-y-4">
          {debitos.filter((d) => d.status === "pago").length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                Nenhum débito pago
              </CardContent>
            </Card>
          ) : (
            debitos
              .filter((d) => d.status === "pago")
              .map((debito) => <DebitoCard key={debito.id} debito={debito} />)
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

interface DebitoCardProps {
  debito: DebitoPaciente;
  onPagar?: (id: string, valor: number, data: Date) => void;
  onPagarParcela?: (debitoId: string, parcelaId: string, data: Date) => void;
}

function DebitoCard({ debito, onPagar, onPagarParcela }: DebitoCardProps) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  const formatDate = (date: Date | Timestamp) => {
    const d = date instanceof Timestamp ? date.toDate() : new Date(date);
    return new Intl.DateTimeFormat("pt-BR").format(d);
  };

  const getStatusBadge = (status: StatusDebito) => {
    const variants = {
      pendente: { variant: "secondary" as const, icon: Clock, text: "Pendente" },
      pago: { variant: "default" as const, icon: CheckCircle, text: "Pago" },
      vencido: { variant: "destructive" as const, icon: AlertCircle, text: "Vencido" },
      parcial: { variant: "outline" as const, icon: DollarSign, text: "Pago Parcialmente" },
      cancelado: { variant: "outline" as const, icon: XCircle, text: "Cancelado" },
    };

    const config = variants[status];
    const Icon = config.icon;

    return (
      <Badge variant={config.variant}>
        <Icon className="h-3 w-3 mr-1" />
        {config.text}
      </Badge>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle>{debito.descricao}</CardTitle>
            <CardDescription>
              Vencimento: {formatDate(debito.dataVencimento)}
            </CardDescription>
          </div>
          {getStatusBadge(debito.status)}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <p className="text-sm text-muted-foreground">Valor Total</p>
            <p className="text-lg font-bold">{formatCurrency(debito.valorTotal)}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Valor Pago</p>
            <p className="text-lg font-bold text-green-600">
              {formatCurrency(debito.valorPago)}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Valor Pendente</p>
            <p className="text-lg font-bold text-orange-600">
              {formatCurrency(debito.valorPendente)}
            </p>
          </div>
        </div>

        {debito.parcelado && debito.parcelas && debito.parcelas.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Parcelas ({debito.numeroParcelas}x)</p>
            <div className="space-y-2">
              {debito.parcelas.map((parcela) => (
                <div
                  key={parcela.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">{parcela.numero}ª</Badge>
                    <div>
                      <p className="font-medium">{formatCurrency(parcela.valor)}</p>
                      <p className="text-xs text-muted-foreground">
                        Vencimento: {formatDate(parcela.dataVencimento)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusBadge(parcela.status)}
                    {parcela.status !== "pago" && onPagarParcela && (
                      <Button
                        size="sm"
                        onClick={() => onPagarParcela(debito.id, parcela.id, new Date())}
                      >
                        Pagar
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!debito.parcelado && debito.status !== "pago" && debito.status !== "cancelado" && onPagar && (
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => onPagar(debito.id, debito.valorPendente / 2, new Date())}
            >
              Pagar 50%
            </Button>
            <Button onClick={() => onPagar(debito.id, debito.valorPendente, new Date())}>
              Pagar Total
            </Button>
          </div>
        )}

        {debito.observacoes && (
          <div className="pt-2 border-t">
            <p className="text-sm text-muted-foreground">{debito.observacoes}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
