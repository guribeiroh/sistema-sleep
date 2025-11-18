"use client";

import { useState } from "react";
import Link from "next/link";
import { useProtocolos, useDeleteProtocolo, useDuplicarProtocolo } from "@/hooks/useProtocolos";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Plus,
  Search,
  Syringe,
  DollarSign,
  Clock,
  Star,
  Edit,
  Trash2,
  Copy,
  TrendingUp,
  Loader2,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

export default function ProtocolosPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState<string | null>(null);
  const [protocoloParaDeletar, setProtocoloParaDeletar] = useState<string | null>(null);

  const { data: protocolos, isLoading } = useProtocolos(true);
  const deleteProtocolo = useDeleteProtocolo();
  const duplicarProtocolo = useDuplicarProtocolo();

  // Filtrar protocolos
  const protocolosFiltrados = protocolos?.filter((protocolo) => {
    const matchNome = protocolo.nome.toLowerCase().includes(searchTerm.toLowerCase());
    const matchDescricao = protocolo.descricao?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCategoria = categoriaFiltro ? protocolo.categoria === categoriaFiltro : true;

    return (matchNome || matchDescricao) && matchCategoria;
  });

  // Extrair categorias únicas
  const categorias = Array.from(new Set(protocolos?.map((p) => p.categoria).filter(Boolean)));

  const handleDeletar = async () => {
    if (protocoloParaDeletar) {
      await deleteProtocolo.mutateAsync(protocoloParaDeletar);
      setProtocoloParaDeletar(null);
    }
  };

  const handleDuplicar = async (id: string) => {
    await duplicarProtocolo.mutateAsync(id);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Protocolos</h1>
          <p className="text-muted-foreground">
            Gerencie protocolos de tratamento com precificação integrada
          </p>
        </div>
        <Link href="/protocolos/novo">
          <Button size="lg" className="gap-2">
            <Plus className="h-5 w-5" />
            Novo Protocolo
          </Button>
        </Link>
      </div>

      {/* Estatísticas */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Protocolos</CardTitle>
            <Syringe className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{protocolos?.length || 0}</div>
            <p className="text-xs text-muted-foreground">protocolos ativos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Mais Utilizado</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {protocolos
                ?.sort((a, b) => (b.vezesUtilizado || 0) - (a.vezesUtilizado || 0))[0]
                ?.vezesUtilizado || 0}
            </div>
            <p className="text-xs text-muted-foreground">vezes usado</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ticket Médio</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(
                protocolos?.reduce((acc, p) => acc + p.precificacao.precoVenda, 0) /
                  (protocolos?.length || 1)
              )}
            </div>
            <p className="text-xs text-muted-foreground">preço médio</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 md:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar protocolos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto">
              <Button
                variant={categoriaFiltro === null ? "default" : "outline"}
                size="sm"
                onClick={() => setCategoriaFiltro(null)}
              >
                Todos
              </Button>
              {categorias.map((categoria) => (
                <Button
                  key={categoria}
                  variant={categoriaFiltro === categoria ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCategoriaFiltro(categoria || null)}
                >
                  {categoria}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Protocolos */}
      {protocolosFiltrados && protocolosFiltrados.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {protocolosFiltrados.map((protocolo) => (
            <Card key={protocolo.id} className="overflow-hidden transition-all hover:shadow-lg">
              <CardHeader className="relative">
                {protocolo.destaque && (
                  <div className="absolute right-4 top-4">
                    <Badge variant="warning" className="gap-1">
                      <Star className="h-3 w-3 fill-current" />
                      Destaque
                    </Badge>
                  </div>
                )}
                <CardTitle className="line-clamp-1">{protocolo.nome}</CardTitle>
                <CardDescription className="line-clamp-2">{protocolo.descricao}</CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Informações */}
                <div className="space-y-2 text-sm">
                  {protocolo.categoria && (
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{protocolo.categoria}</Badge>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Aplicações:</span>
                    <span className="font-medium">{protocolo.numeroAplicacoes}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Duração:</span>
                    <span className="font-medium">{protocolo.duracaoTotal || "—"}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Usado:</span>
                    <span className="font-medium">{protocolo.vezesUtilizado || 0}x</span>
                  </div>

                  {protocolo.avaliacaoMedia && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Avaliação:</span>
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                        <span className="font-medium">
                          {protocolo.avaliacaoMedia.toFixed(1)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Precificação */}
                <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Custo Total:</span>
                    <span className="text-sm font-medium">
                      {formatCurrency(protocolo.precificacao.custoTotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Preço de Venda:</span>
                    <span className="text-lg font-bold text-green-600">
                      {formatCurrency(protocolo.precificacao.precoVenda)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Margem:</span>
                    <span className="text-xs font-medium">
                      {protocolo.precificacao.margemLucro}%
                    </span>
                  </div>
                </div>

                {/* Ações */}
                <div className="flex gap-2">
                  <Link href={`/protocolos/${protocolo.id}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full gap-2">
                      <Edit className="h-4 w-4" />
                      Editar
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDuplicar(protocolo.id)}
                    disabled={duplicarProtocolo.isPending}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setProtocoloParaDeletar(protocolo.id)}
                    className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Syringe className="mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="mb-2 text-lg font-semibold">Nenhum protocolo encontrado</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              {searchTerm || categoriaFiltro
                ? "Tente ajustar os filtros de busca"
                : "Comece criando seu primeiro protocolo"}
            </p>
            {!searchTerm && !categoriaFiltro && (
              <Link href="/protocolos/novo">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Criar Protocolo
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      )}

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        open={protocoloParaDeletar !== null}
        onOpenChange={(open) => !open && setProtocoloParaDeletar(null)}
        onConfirm={handleDeletar}
        title="Desativar Protocolo"
        description="Tem certeza que deseja desativar este protocolo? Ele não será mais exibido na listagem."
        confirmText="Desativar"
        isLoading={deleteProtocolo.isPending}
      />
    </div>
  );
}
