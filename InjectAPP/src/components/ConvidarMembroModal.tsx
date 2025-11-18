"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { UserPlus, Loader2, Mail, User } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useConvidarMembro } from "@/hooks/useEquipe";
import { Role, rolePermissions } from "@/lib/permissions";
import { cn } from "@/lib/utils";

interface ConvidarMembroModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const conviteSchema = z.object({
  nome: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  email: z.string().email("Email inválido"),
  role: z.enum(["admin", "medico", "enfermeiro", "secretaria"]),
});

type ConviteFormData = z.infer<typeof conviteSchema>;

const roleConfig: Record<Role, { label: string; color: string; description: string }> = {
  admin: {
    label: "Administrador",
    color: "bg-purple-100 text-purple-700",
    description: "Acesso total ao sistema",
  },
  medico: {
    label: "Médico",
    color: "bg-blue-100 text-blue-700",
    description: "Prescrições, aplicações e pacientes",
  },
  enfermeiro: {
    label: "Enfermeiro",
    color: "bg-green-100 text-green-700",
    description: "Aplicações, pacientes e estoque",
  },
  secretaria: {
    label: "Secretária",
    color: "bg-amber-100 text-amber-700",
    description: "Agendamentos e cadastro de pacientes",
  },
};

export function ConvidarMembroModal({ open, onOpenChange }: ConvidarMembroModalProps) {
  const [selectedRole, setSelectedRole] = useState<Role>("enfermeiro");
  const convidarMembro = useConvidarMembro();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm<ConviteFormData>({
    resolver: zodResolver(conviteSchema),
    defaultValues: {
      role: "enfermeiro",
    },
  });

  const onSubmit = async (data: ConviteFormData) => {
    try {
      await convidarMembro.mutateAsync({
        email: data.email,
        nome: data.nome,
        role: data.role as Role,
      });

      reset();
      setSelectedRole("enfermeiro");
      onOpenChange(false);
    } catch (error) {
      console.error("Erro ao convidar membro:", error);
    }
  };

  const handleRoleChange = (value: string) => {
    setSelectedRole(value as Role);
    setValue("role", value as Role);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-[#0A84FF]" />
            Convidar Membro
          </DialogTitle>
          <DialogDescription>
            Envie um convite por email para um novo membro da equipe.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">
          {/* Nome */}
          <div className="space-y-2">
            <Label htmlFor="nome">Nome</Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="nome"
                placeholder="Nome do membro"
                className={cn("pl-10", errors.nome && "border-rose-500")}
                {...register("nome")}
              />
            </div>
            {errors.nome && (
              <p className="text-xs text-rose-500">{errors.nome.message}</p>
            )}
          </div>

          {/* Email */}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="email"
                type="email"
                placeholder="email@exemplo.com"
                className={cn("pl-10", errors.email && "border-rose-500")}
                {...register("email")}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-rose-500">{errors.email.message}</p>
            )}
          </div>

          {/* Cargo */}
          <div className="space-y-2">
            <Label>Cargo</Label>
            <Select value={selectedRole} onValueChange={handleRoleChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(roleConfig).map(([key, config]) => (
                  <SelectItem key={key} value={key}>
                    <div className="flex items-center gap-2">
                      <Badge className={cn("text-xs", config.color)}>{config.label}</Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Info do cargo selecionado */}
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-sm font-medium text-slate-700">
              {roleConfig[selectedRole].label}
            </p>
            <p className="text-xs text-slate-500">
              {roleConfig[selectedRole].description}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {rolePermissions[selectedRole].length} permissões
            </p>
          </div>

          {/* Nota */}
          <p className="text-xs text-slate-500">
            O membro receberá um email com instruções para criar sua conta e acessar o sistema.
          </p>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={convidarMembro.isPending} className="gap-2">
              {convidarMembro.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" />
                  Enviar Convite
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
