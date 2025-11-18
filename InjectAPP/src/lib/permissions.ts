// Sistema de Permissões por Cargo

export type Role = "admin" | "medico" | "enfermeiro" | "secretaria";

export type Permission =
  | "dashboard.view"
  | "pacientes.view"
  | "pacientes.create"
  | "pacientes.edit"
  | "pacientes.delete"
  | "agendamentos.view"
  | "agendamentos.create"
  | "agendamentos.edit"
  | "agendamentos.delete"
  | "aplicacoes.view"
  | "aplicacoes.create"
  | "aplicacoes.edit"
  | "aplicacoes.delete"
  | "prescricoes.view"
  | "prescricoes.create"
  | "prescricoes.edit"
  | "prescricoes.delete"
  | "estoque.view"
  | "estoque.create"
  | "estoque.edit"
  | "estoque.delete"
  | "financeiro.view"
  | "financeiro.create"
  | "financeiro.edit"
  | "financeiro.delete"
  | "relatorios.view"
  | "relatorios.export"
  | "equipe.view"
  | "equipe.create"
  | "equipe.edit"
  | "equipe.delete"
  | "configuracoes.view"
  | "configuracoes.edit";

// Permissões padrão por cargo
export const rolePermissions: Record<Role, Permission[]> = {
  admin: [
    // Admin tem acesso total
    "dashboard.view",
    "pacientes.view",
    "pacientes.create",
    "pacientes.edit",
    "pacientes.delete",
    "agendamentos.view",
    "agendamentos.create",
    "agendamentos.edit",
    "agendamentos.delete",
    "aplicacoes.view",
    "aplicacoes.create",
    "aplicacoes.edit",
    "aplicacoes.delete",
    "prescricoes.view",
    "prescricoes.create",
    "prescricoes.edit",
    "prescricoes.delete",
    "estoque.view",
    "estoque.create",
    "estoque.edit",
    "estoque.delete",
    "financeiro.view",
    "financeiro.create",
    "financeiro.edit",
    "financeiro.delete",
    "relatorios.view",
    "relatorios.export",
    "equipe.view",
    "equipe.create",
    "equipe.edit",
    "equipe.delete",
    "configuracoes.view",
    "configuracoes.edit",
  ],
  medico: [
    "dashboard.view",
    "pacientes.view",
    "pacientes.create",
    "pacientes.edit",
    "agendamentos.view",
    "agendamentos.create",
    "agendamentos.edit",
    "aplicacoes.view",
    "aplicacoes.create",
    "aplicacoes.edit",
    "prescricoes.view",
    "prescricoes.create",
    "prescricoes.edit",
    "prescricoes.delete",
    "estoque.view",
    "relatorios.view",
    "relatorios.export",
    "configuracoes.view",
  ],
  enfermeiro: [
    "dashboard.view",
    "pacientes.view",
    "pacientes.edit",
    "agendamentos.view",
    "agendamentos.create",
    "agendamentos.edit",
    "aplicacoes.view",
    "aplicacoes.create",
    "aplicacoes.edit",
    "prescricoes.view",
    "estoque.view",
    "estoque.edit",
    "relatorios.view",
    "configuracoes.view",
  ],
  secretaria: [
    "dashboard.view",
    "pacientes.view",
    "pacientes.create",
    "pacientes.edit",
    "agendamentos.view",
    "agendamentos.create",
    "agendamentos.edit",
    "agendamentos.delete",
    "aplicacoes.view",
    "financeiro.view",
    "financeiro.create",
    "configuracoes.view",
  ],
};

// Descrições das permissões para UI
export const permissionDescriptions: Record<Permission, { label: string; description: string }> = {
  "dashboard.view": { label: "Ver Dashboard", description: "Acessar o painel principal" },
  "pacientes.view": { label: "Ver Pacientes", description: "Visualizar lista de pacientes" },
  "pacientes.create": { label: "Criar Pacientes", description: "Cadastrar novos pacientes" },
  "pacientes.edit": { label: "Editar Pacientes", description: "Modificar dados de pacientes" },
  "pacientes.delete": { label: "Excluir Pacientes", description: "Remover pacientes do sistema" },
  "agendamentos.view": { label: "Ver Agendamentos", description: "Visualizar agenda" },
  "agendamentos.create": { label: "Criar Agendamentos", description: "Agendar consultas" },
  "agendamentos.edit": { label: "Editar Agendamentos", description: "Modificar agendamentos" },
  "agendamentos.delete": { label: "Cancelar Agendamentos", description: "Cancelar consultas" },
  "aplicacoes.view": { label: "Ver Aplicações", description: "Visualizar aplicações" },
  "aplicacoes.create": { label: "Criar Aplicações", description: "Registrar novas aplicações" },
  "aplicacoes.edit": { label: "Editar Aplicações", description: "Modificar aplicações" },
  "aplicacoes.delete": { label: "Excluir Aplicações", description: "Remover aplicações" },
  "prescricoes.view": { label: "Ver Prescrições", description: "Visualizar prescrições" },
  "prescricoes.create": { label: "Criar Prescrições", description: "Emitir novas prescrições" },
  "prescricoes.edit": { label: "Editar Prescrições", description: "Modificar prescrições" },
  "prescricoes.delete": { label: "Excluir Prescrições", description: "Remover prescrições" },
  "estoque.view": { label: "Ver Estoque", description: "Visualizar estoque" },
  "estoque.create": { label: "Criar Lotes", description: "Cadastrar novos lotes" },
  "estoque.edit": { label: "Editar Estoque", description: "Modificar estoque" },
  "estoque.delete": { label: "Excluir Lotes", description: "Remover lotes do estoque" },
  "financeiro.view": { label: "Ver Financeiro", description: "Visualizar dados financeiros" },
  "financeiro.create": { label: "Criar Transações", description: "Registrar transações" },
  "financeiro.edit": { label: "Editar Financeiro", description: "Modificar transações" },
  "financeiro.delete": { label: "Excluir Transações", description: "Remover transações" },
  "relatorios.view": { label: "Ver Relatórios", description: "Visualizar relatórios" },
  "relatorios.export": { label: "Exportar Relatórios", description: "Exportar dados" },
  "equipe.view": { label: "Ver Equipe", description: "Visualizar membros da equipe" },
  "equipe.create": { label: "Convidar Membros", description: "Adicionar novos membros" },
  "equipe.edit": { label: "Editar Membros", description: "Modificar permissões" },
  "equipe.delete": { label: "Remover Membros", description: "Remover da equipe" },
  "configuracoes.view": { label: "Ver Configurações", description: "Acessar configurações" },
  "configuracoes.edit": { label: "Editar Configurações", description: "Modificar configurações" },
};

// Agrupar permissões por módulo para UI
export const permissionGroups = {
  dashboard: ["dashboard.view"],
  pacientes: ["pacientes.view", "pacientes.create", "pacientes.edit", "pacientes.delete"],
  agendamentos: ["agendamentos.view", "agendamentos.create", "agendamentos.edit", "agendamentos.delete"],
  aplicacoes: ["aplicacoes.view", "aplicacoes.create", "aplicacoes.edit", "aplicacoes.delete"],
  prescricoes: ["prescricoes.view", "prescricoes.create", "prescricoes.edit", "prescricoes.delete"],
  estoque: ["estoque.view", "estoque.create", "estoque.edit", "estoque.delete"],
  financeiro: ["financeiro.view", "financeiro.create", "financeiro.edit", "financeiro.delete"],
  relatorios: ["relatorios.view", "relatorios.export"],
  equipe: ["equipe.view", "equipe.create", "equipe.edit", "equipe.delete"],
  configuracoes: ["configuracoes.view", "configuracoes.edit"],
} as const;

export const groupLabels: Record<keyof typeof permissionGroups, string> = {
  dashboard: "Dashboard",
  pacientes: "Pacientes",
  agendamentos: "Agendamentos",
  aplicacoes: "Aplicações",
  prescricoes: "Prescrições",
  estoque: "Estoque",
  financeiro: "Financeiro",
  relatorios: "Relatórios",
  equipe: "Equipe",
  configuracoes: "Configurações",
};

// Função para verificar se um usuário tem uma permissão
export function hasPermission(userRole: Role, permission: Permission, customPermissions?: Permission[]): boolean {
  // Se tem permissões customizadas, usa elas
  if (customPermissions) {
    return customPermissions.includes(permission);
  }
  // Senão, usa as permissões padrão do cargo
  return rolePermissions[userRole]?.includes(permission) || false;
}

// Função para verificar múltiplas permissões (AND)
export function hasAllPermissions(userRole: Role, permissions: Permission[], customPermissions?: Permission[]): boolean {
  return permissions.every((p) => hasPermission(userRole, p, customPermissions));
}

// Função para verificar múltiplas permissões (OR)
export function hasAnyPermission(userRole: Role, permissions: Permission[], customPermissions?: Permission[]): boolean {
  return permissions.some((p) => hasPermission(userRole, p, customPermissions));
}
