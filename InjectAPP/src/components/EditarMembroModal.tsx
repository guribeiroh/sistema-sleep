"use client";

import { useState, useEffect } from "react";
import { Shield, Loader2, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUpdateUserRole } from "@/hooks/useEquipe";
import { User } from "@/types";
import {
  Role,
  Permission,
  rolePermissions,
  permissionGroups,
  groupLabels,
  permissionDescriptions,
} from "@/lib/permissions";
import { cn } from "@/lib/utils";

interface EditarMembroModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  usuario: User | null;
}

const roleConfig: Record<Role, { label: string; color: string }> = {
  admin: { label: "Administrador", color: "bg-purple-100 text-purple-700" },
  medico: { label: "Médico", color: "bg-blue-100 text-blue-700" },
  enfermeiro: { label: "Enfermeiro", color: "bg-green-100 text-green-700" },
  secretaria: { label: "Secretária", color: "bg-amber-100 text-amber-700" },
};

export function EditarMembroModal({ open, onOpenChange, usuario }: EditarMembroModalProps) {
  const [role, setRole] = useState<Role>("enfermeiro");
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [useCustomPermissions, setUseCustomPermissions] = useState(false);

  const updateRole = useUpdateUserRole();

  // Inicializar com dados do usuário
  useEffect(() => {
    if (usuario) {
      setRole(usuario.role as Role);
      if (usuario.permissions && usuario.permissions.length > 0) {
        setPermissions(usuario.permissions as Permission[]);
        setUseCustomPermissions(true);
      } else {
        setPermissions(rolePermissions[usuario.role as Role] || []);
        setUseCustomPermissions(false);
      }
    }
  }, [usuario]);

  // Atualizar permissões quando muda o cargo (se não usar customizadas)
  useEffect(() => {
    if (!useCustomPermissions) {
      setPermissions(rolePermissions[role] || []);
    }
  }, [role, useCustomPermissions]);

  const togglePermission = (permission: Permission) => {
    setUseCustomPermissions(true);
    setPermissions((prev) =>
      prev.includes(permission)
        ? prev.filter((p) => p !== permission)
        : [...prev, permission]
    );
  };

  const toggleGroup = (groupPermissions: readonly string[]) => {
    setUseCustomPermissions(true);
    const allSelected = groupPermissions.every((p) => permissions.includes(p as Permission));

    if (allSelected) {
      setPermissions((prev) => prev.filter((p) => !groupPermissions.includes(p)));
    } else {
      setPermissions((prev) => [
        ...prev,
        ...(groupPermissions.filter((p) => !prev.includes(p as Permission)) as Permission[]),
      ]);
    }
  };

  const resetToDefault = () => {
    setUseCustomPermissions(false);
    setPermissions(rolePermissions[role] || []);
  };

  const handleSave = async () => {
    if (!usuario) return;

    try {
      await updateRole.mutateAsync({
        userId: usuario.id,
        role,
        permissions: useCustomPermissions ? permissions : undefined,
      });
      onOpenChange(false);
    } catch (error) {
      console.error("Erro ao atualizar permissões:", error);
    }
  };

  if (!usuario) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-[#0A84FF]" />
            Editar Permissões
          </DialogTitle>
          <DialogDescription>
            Configurar cargo e permissões de {usuario.nome} {usuario.sobrenome}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Seleção de cargo */}
          <div className="space-y-2">
            <Label>Cargo</Label>
            <Select value={role} onValueChange={(value) => setRole(value as Role)}>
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

          {/* Indicador de permissões customizadas */}
          {useCustomPermissions && (
            <div className="flex items-center justify-between rounded-lg bg-amber-50 p-3">
              <p className="text-sm text-amber-700">
                Usando permissões customizadas
              </p>
              <Button variant="ghost" size="sm" onClick={resetToDefault}>
                Restaurar padrão
              </Button>
            </div>
          )}

          {/* Grupos de permissões */}
          <div className="space-y-4">
            <Label>Permissões</Label>

            {Object.entries(permissionGroups).map(([groupKey, groupPerms]) => {
              const allSelected = groupPerms.every((p) => permissions.includes(p as Permission));
              const someSelected = groupPerms.some((p) => permissions.includes(p as Permission));

              return (
                <div key={groupKey} className="rounded-lg border p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={allSelected}
                        onCheckedChange={() => toggleGroup(groupPerms)}
                        className="data-[state=checked]:bg-[#0A84FF]"
                      />
                      <span className="font-medium">
                        {groupLabels[groupKey as keyof typeof groupLabels]}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500">
                      {groupPerms.filter((p) => permissions.includes(p as Permission)).length}/
                      {groupPerms.length}
                    </span>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {groupPerms.map((perm) => {
                      const permInfo = permissionDescriptions[perm as Permission];
                      const isChecked = permissions.includes(perm as Permission);

                      return (
                        <label
                          key={perm}
                          className={cn(
                            "flex items-start gap-2 rounded-md p-2 cursor-pointer transition-colors",
                            isChecked ? "bg-blue-50" : "hover:bg-slate-50"
                          )}
                        >
                          <Checkbox
                            checked={isChecked}
                            onCheckedChange={() => togglePermission(perm as Permission)}
                            className="mt-0.5 data-[state=checked]:bg-[#0A84FF]"
                          />
                          <div>
                            <p className="text-sm font-medium">{permInfo?.label || perm}</p>
                            <p className="text-xs text-slate-500">{permInfo?.description}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={updateRole.isPending} className="gap-2">
            {updateRole.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                <Check className="h-4 w-4" />
                Salvar Alterações
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
