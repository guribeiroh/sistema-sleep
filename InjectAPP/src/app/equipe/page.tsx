"use client";

import { useState, useMemo } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Users,
  UserPlus,
  Search,
  MoreHorizontal,
  Shield,
  Mail,
  Phone,
  Calendar,
  CheckCircle2,
  XCircle,
  Loader2,
  Pencil,
  Trash2,
  RotateCcw,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { useEquipe, useRemoverUsuario, useReativarUsuario } from "@/hooks/useEquipe";
import { useAuth } from "@/hooks/useAuth";
import { User } from "@/types";
import { cn } from "@/lib/utils";
import { EditarMembroModal } from "@/components/EditarMembroModal";
import { ConvidarMembroModal } from "@/components/ConvidarMembroModal";

const roleConfig: Record<string, { label: string; color: string }> = {
  admin: { label: "Administrador", color: "bg-purple-100 text-purple-700 border-purple-200" },
  medico: { label: "Médico", color: "bg-blue-100 text-blue-700 border-blue-200" },
  enfermeiro: { label: "Enfermeiro", color: "bg-green-100 text-green-700 border-green-200" },
  secretaria: { label: "Secretária", color: "bg-amber-100 text-amber-700 border-amber-200" },
};

export default function EquipePage() {
  const { user: currentUser } = useAuth();
  const { data: equipe, isLoading } = useEquipe();
  const removerUsuario = useRemoverUsuario();
  const reativarUsuario = useReativarUsuario();

  const [busca, setBusca] = useState("");
  const [filtroRole, setFiltroRole] = useState<string>("todos");
  const [filtroStatus, setFiltroStatus] = useState<"todos" | "ativos" | "inativos">("ativos");
  const [editarModal, setEditarModal] = useState<{ open: boolean; usuario: User | null }>({
    open: false,
    usuario: null,
  });
  const [convidarModal, setConvidarModal] = useState(false);
  const [confirmarRemocao, setConfirmarRemocao] = useState<{ open: boolean; usuario: User | null }>({
    open: false,
    usuario: null,
  });

  // Filtrar equipe
  const equipeFiltrada = useMemo(() => {
    if (!equipe) return [];

    return equipe.filter((usuario) => {
      // Filtro de busca
      const termoBusca = busca.toLowerCase();
      const matchBusca =
        usuario.nome.toLowerCase().includes(termoBusca) ||
        usuario.sobrenome?.toLowerCase().includes(termoBusca) ||
        usuario.email.toLowerCase().includes(termoBusca);

      // Filtro de cargo
      const matchRole = filtroRole === "todos" || usuario.role === filtroRole;

      // Filtro de status
      const isAtivo = usuario.ativo !== false;
      const matchStatus =
        filtroStatus === "todos" ||
        (filtroStatus === "ativos" && isAtivo) ||
        (filtroStatus === "inativos" && !isAtivo);

      return matchBusca && matchRole && matchStatus;
    });
  }, [equipe, busca, filtroRole, filtroStatus]);

  // Contadores
  const contadores = useMemo(() => {
    if (!equipe) return { total: 0, ativos: 0, inativos: 0, porRole: {} };

    const ativos = equipe.filter((u) => u.ativo !== false).length;
    const inativos = equipe.length - ativos;

    const porRole: Record<string, number> = {};
    equipe.forEach((u) => {
      if (u.ativo !== false) {
        porRole[u.role] = (porRole[u.role] || 0) + 1;
      }
    });

    return { total: equipe.length, ativos, inativos, porRole };
  }, [equipe]);

  const handleRemover = async () => {
    if (!confirmarRemocao.usuario) return;

    try {
      await removerUsuario.mutateAsync(confirmarRemocao.usuario.id);
      setConfirmarRemocao({ open: false, usuario: null });
    } catch (error) {
      console.error("Erro ao remover usuário:", error);
    }
  };

  const handleReativar = async (userId: string) => {
    try {
      await reativarUsuario.mutateAsync(userId);
    } catch (error) {
      console.error("Erro ao reativar usuário:", error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-3 text-2xl">
                <span className="rounded-2xl bg-[#0A84FF]/10 p-3 text-[#0A84FF]">
                  <Users className="h-5 w-5" />
                </span>
                Gestão de Equipe
              </CardTitle>
              <CardDescription className="mt-2">
                Gerencie os membros da equipe e suas permissões de acesso.
              </CardDescription>
            </div>
            <Button onClick={() => setConvidarModal(true)} className="gap-2">
              <UserPlus className="h-4 w-4" />
              Convidar Membro
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Contadores */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wider text-slate-500">Total</p>
          <p className="text-2xl font-semibold">{contadores.total}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wider text-slate-500">Ativos</p>
          <p className="text-2xl font-semibold text-green-600">{contadores.ativos}</p>
        </Card>
        {Object.entries(contadores.porRole).map(([role, count]) => (
          <Card key={role} className="p-4">
            <p className="text-xs uppercase tracking-wider text-slate-500">
              {roleConfig[role]?.label || role}
            </p>
            <p className="text-2xl font-semibold">{count}</p>
          </Card>
        ))}
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {/* Busca */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Buscar por nome ou email..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Filtro por cargo */}
            <div className="flex gap-2">
              <Button
                variant={filtroRole === "todos" ? "default" : "outline"}
                size="sm"
                onClick={() => setFiltroRole("todos")}
              >
                Todos
              </Button>
              {Object.entries(roleConfig).map(([role, config]) => (
                <Button
                  key={role}
                  variant={filtroRole === role ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFiltroRole(role)}
                >
                  {config.label}
                </Button>
              ))}
            </div>

            {/* Filtro por status */}
            <div className="flex gap-2">
              <Button
                variant={filtroStatus === "ativos" ? "default" : "outline"}
                size="sm"
                onClick={() => setFiltroStatus("ativos")}
              >
                Ativos
              </Button>
              <Button
                variant={filtroStatus === "inativos" ? "default" : "outline"}
                size="sm"
                onClick={() => setFiltroStatus("inativos")}
              >
                Inativos
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de membros */}
      <Card>
        <CardHeader>
          <CardTitle>Membros da Equipe</CardTitle>
          <CardDescription>{equipeFiltrada.length} membros encontrados</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
            </div>
          ) : equipeFiltrada.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Users className="mx-auto mb-4 h-12 w-12 text-slate-300" />
              <p className="font-medium">Nenhum membro encontrado</p>
              <p className="text-sm">Ajuste os filtros ou convide novos membros</p>
            </div>
          ) : (
            <div className="space-y-3">
              {equipeFiltrada.map((usuario) => {
                const isAtivo = usuario.ativo !== false;
                const isCurrentUser = usuario.id === currentUser?.id;
                const createdAt = usuario.createdAt?.toDate?.() || new Date();

                return (
                  <div
                    key={usuario.id}
                    className={cn(
                      "flex items-center justify-between rounded-xl border p-4 transition-colors",
                      isAtivo ? "bg-white hover:bg-slate-50" : "bg-slate-50 opacity-60"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      {/* Avatar */}
                      {usuario.foto ? (
                        <img
                          src={usuario.foto}
                          alt={usuario.nome}
                          className="h-12 w-12 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-200 text-slate-600">
                          <span className="text-lg font-semibold">
                            {usuario.nome.charAt(0)}
                            {usuario.sobrenome?.charAt(0) || ""}
                          </span>
                        </div>
                      )}

                      {/* Info */}
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-slate-900">
                            {usuario.nome} {usuario.sobrenome}
                          </p>
                          {isCurrentUser && (
                            <Badge variant="outline" className="text-xs">
                              Você
                            </Badge>
                          )}
                          {!isAtivo && (
                            <Badge variant="outline" className="text-xs text-rose-600 border-rose-200">
                              Inativo
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {usuario.email}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {format(createdAt, "MMM yyyy", { locale: ptBR })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Cargo */}
                      <Badge className={cn("border", roleConfig[usuario.role]?.color)}>
                        {roleConfig[usuario.role]?.label || usuario.role}
                      </Badge>

                      {/* Ações */}
                      {!isCurrentUser && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-white">
                            <DropdownMenuItem
                              onClick={() => setEditarModal({ open: true, usuario })}
                              className="cursor-pointer"
                            >
                              <Pencil className="mr-2 h-4 w-4" />
                              Editar Permissões
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {isAtivo ? (
                              <DropdownMenuItem
                                onClick={() => setConfirmarRemocao({ open: true, usuario })}
                                className="cursor-pointer text-rose-600"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Desativar
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                onClick={() => handleReativar(usuario.id)}
                                className="cursor-pointer text-green-600"
                              >
                                <RotateCcw className="mr-2 h-4 w-4" />
                                Reativar
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de edição */}
      <EditarMembroModal
        open={editarModal.open}
        onOpenChange={(open) => setEditarModal({ open, usuario: open ? editarModal.usuario : null })}
        usuario={editarModal.usuario}
      />

      {/* Modal de convite */}
      <ConvidarMembroModal
        open={convidarModal}
        onOpenChange={setConvidarModal}
      />

      {/* Dialog de confirmação de remoção */}
      <AlertDialog
        open={confirmarRemocao.open}
        onOpenChange={(open) => setConfirmarRemocao({ open, usuario: open ? confirmarRemocao.usuario : null })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desativar membro?</AlertDialogTitle>
            <AlertDialogDescription>
              O membro <strong>{confirmarRemocao.usuario?.nome} {confirmarRemocao.usuario?.sobrenome}</strong> será
              desativado e perderá acesso ao sistema. Você pode reativá-lo posteriormente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemover}
              className="bg-rose-600 hover:bg-rose-700"
              disabled={removerUsuario.isPending}
            >
              {removerUsuario.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Desativar"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
