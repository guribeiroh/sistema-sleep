"use client";

import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Shield,
  Camera,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useUpdatePerfil, useAlterarSenha, useUploadFotoPerfil } from "@/hooks/usePerfil";
import { cn } from "@/lib/utils";

const perfilSchema = z.object({
  nome: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  sobrenome: z.string().min(2, "Sobrenome deve ter pelo menos 2 caracteres"),
  email: z.string().email("Email inválido"),
  telefone: z.string().optional(),
  endereco: z.string().optional(),
  cidade: z.string().optional(),
  estado: z.string().optional(),
  cep: z.string().optional(),
  registro: z.string().optional(), // CRM, COREN, etc.
});

type PerfilFormData = z.infer<typeof perfilSchema>;

const senhaSchema = z.object({
  senhaAtual: z.string().min(1, "Senha atual é obrigatória"),
  novaSenha: z.string().min(6, "Nova senha deve ter pelo menos 6 caracteres"),
  confirmarSenha: z.string().min(1, "Confirme a nova senha"),
}).refine((data) => data.novaSenha === data.confirmarSenha, {
  message: "Senhas não conferem",
  path: ["confirmarSenha"],
});

type SenhaFormData = z.infer<typeof senhaSchema>;

export default function PerfilPage() {
  const { user } = useAuth();
  const [mensagem, setMensagem] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updatePerfil = useUpdatePerfil();
  const alterarSenha = useAlterarSenha();
  const uploadFoto = useUploadFotoPerfil();

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<PerfilFormData>({
    resolver: zodResolver(perfilSchema),
    defaultValues: {
      nome: user?.nome || "",
      sobrenome: user?.sobrenome || "",
      email: user?.email || "",
      telefone: "",
      endereco: "",
      cidade: "",
      estado: "",
      cep: "",
      registro: "",
    },
  });

  const {
    register: registerSenha,
    handleSubmit: handleSubmitSenha,
    formState: { errors: errosSenha },
    reset: resetSenha,
  } = useForm<SenhaFormData>({
    resolver: zodResolver(senhaSchema),
  });

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      admin: "Administrador",
      medico: "Médico",
      enfermeiro: "Enfermeiro",
      secretaria: "Secretária",
    };
    return labels[role] || role;
  };

  const getRoleColor = (role: string) => {
    const colors: Record<string, string> = {
      admin: "bg-purple-100 text-purple-700 border-purple-200",
      medico: "bg-blue-100 text-blue-700 border-blue-200",
      enfermeiro: "bg-green-100 text-green-700 border-green-200",
      secretaria: "bg-amber-100 text-amber-700 border-amber-200",
    };
    return colors[role] || "bg-slate-100 text-slate-700 border-slate-200";
  };

  const onSubmitPerfil = async (data: PerfilFormData) => {
    setMensagem(null);

    try {
      await updatePerfil.mutateAsync(data);
      setMensagem({ tipo: "sucesso", texto: "Perfil atualizado com sucesso!" });
    } catch (error) {
      setMensagem({ tipo: "erro", texto: "Erro ao atualizar perfil. Tente novamente." });
    }
  };

  const onSubmitSenha = async (data: SenhaFormData) => {
    setMensagem(null);

    try {
      await alterarSenha.mutateAsync({
        senhaAtual: data.senhaAtual,
        novaSenha: data.novaSenha,
      });
      setMensagem({ tipo: "sucesso", texto: "Senha alterada com sucesso!" });
      resetSenha();
    } catch (error: any) {
      const errorMessage = error?.message || "Erro ao alterar senha. Verifique a senha atual.";
      setMensagem({ tipo: "erro", texto: errorMessage });
    }
  };

  const handleFotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setMensagem(null);

    try {
      await uploadFoto.mutateAsync(file);
      setMensagem({ tipo: "sucesso", texto: "Foto atualizada com sucesso!" });
    } catch (error: any) {
      const errorMessage = error?.message || "Erro ao atualizar foto. Tente novamente.";
      setMensagem({ tipo: "erro", texto: errorMessage });
    }

    // Limpar input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const createdAt = user?.createdAt?.toDate?.() || new Date();

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-3 text-2xl">
                <span className="rounded-2xl bg-[#0A84FF]/10 p-3 text-[#0A84FF]">
                  <User className="h-5 w-5" />
                </span>
                Meu Perfil
              </CardTitle>
              <CardDescription className="mt-2">
                Gerencie suas informações pessoais e configurações de conta.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Mensagem de feedback */}
      {mensagem && (
        <div
          className={cn(
            "flex items-center gap-3 rounded-lg p-4",
            mensagem.tipo === "sucesso" ? "bg-green-50 text-green-700" : "bg-rose-50 text-rose-700"
          )}
        >
          {mensagem.tipo === "sucesso" ? (
            <CheckCircle2 className="h-5 w-5" />
          ) : (
            <AlertCircle className="h-5 w-5" />
          )}
          <span className="text-sm font-medium">{mensagem.texto}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        {/* Sidebar com foto e info básica */}
        <div className="space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                {/* Foto do perfil */}
                <div className="relative">
                  {user?.foto ? (
                    <img
                      src={user.foto}
                      alt={user.nome}
                      className="h-32 w-32 rounded-3xl border-4 border-white object-cover shadow-lg"
                    />
                  ) : (
                    <div className="flex h-32 w-32 items-center justify-center rounded-3xl bg-gradient-to-br from-slate-800 to-slate-900 text-white shadow-lg">
                      <User className="h-12 w-12" />
                    </div>
                  )}
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFotoChange}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadFoto.isPending}
                    className="absolute -bottom-2 -right-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#0A84FF] text-white shadow-lg transition-transform hover:scale-110 disabled:opacity-50"
                  >
                    {uploadFoto.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Camera className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {/* Nome e cargo */}
                <h2 className="mt-4 text-xl font-semibold text-slate-900">
                  {user?.nome} {user?.sobrenome}
                </h2>
                <p className="text-sm text-slate-500">{user?.email}</p>

                {user?.role && (
                  <Badge className={cn("mt-3 border", getRoleColor(user.role))}>
                    {getRoleLabel(user.role)}
                  </Badge>
                )}

                {/* Info adicional */}
                <div className="mt-6 w-full space-y-3 border-t pt-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">ID do usuário</span>
                    <span className="font-mono text-xs text-slate-700">
                      {user?.id?.slice(0, 8)}...
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Membro desde</span>
                    <span className="text-slate-700">
                      {format(createdAt, "MMM yyyy", { locale: ptBR })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Status</span>
                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                      Ativo
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Formulários */}
        <Tabs defaultValue="dados" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="dados" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Dados Pessoais
            </TabsTrigger>
            <TabsTrigger value="seguranca" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Segurança
            </TabsTrigger>
          </TabsList>

          {/* Tab Dados Pessoais */}
          <TabsContent value="dados">
            <Card>
              <CardHeader>
                <CardTitle>Informações Pessoais</CardTitle>
                <CardDescription>
                  Atualize suas informações de contato e endereço.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit(onSubmitPerfil)} className="space-y-6">
                  {/* Nome e Sobrenome */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="nome">Nome</Label>
                      <Input
                        id="nome"
                        placeholder="Seu nome"
                        {...register("nome")}
                        className={errors.nome ? "border-rose-500" : ""}
                      />
                      {errors.nome && (
                        <p className="text-xs text-rose-500">{errors.nome.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="sobrenome">Sobrenome</Label>
                      <Input
                        id="sobrenome"
                        placeholder="Seu sobrenome"
                        {...register("sobrenome")}
                        className={errors.sobrenome ? "border-rose-500" : ""}
                      />
                      {errors.sobrenome && (
                        <p className="text-xs text-rose-500">{errors.sobrenome.message}</p>
                      )}
                    </div>
                  </div>

                  {/* Email e Telefone */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          id="email"
                          type="email"
                          placeholder="seu@email.com"
                          className={cn("pl-10", errors.email ? "border-rose-500" : "")}
                          {...register("email")}
                        />
                      </div>
                      {errors.email && (
                        <p className="text-xs text-rose-500">{errors.email.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="telefone">Telefone</Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          id="telefone"
                          placeholder="(11) 99999-9999"
                          className="pl-10"
                          {...register("telefone")}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Registro Profissional */}
                  <div className="space-y-2">
                    <Label htmlFor="registro">Registro Profissional (CRM, COREN, etc.)</Label>
                    <Input
                      id="registro"
                      placeholder="Ex: CRM/SP 123456"
                      {...register("registro")}
                    />
                  </div>

                  {/* Endereço */}
                  <div className="space-y-4 border-t pt-4">
                    <h3 className="flex items-center gap-2 text-sm font-medium text-slate-700">
                      <MapPin className="h-4 w-4" />
                      Endereço
                    </h3>

                    <div className="space-y-2">
                      <Label htmlFor="endereco">Logradouro</Label>
                      <Input
                        id="endereco"
                        placeholder="Rua, número, complemento"
                        {...register("endereco")}
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="space-y-2">
                        <Label htmlFor="cidade">Cidade</Label>
                        <Input
                          id="cidade"
                          placeholder="Cidade"
                          {...register("cidade")}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="estado">Estado</Label>
                        <Input
                          id="estado"
                          placeholder="UF"
                          maxLength={2}
                          {...register("estado")}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="cep">CEP</Label>
                        <Input
                          id="cep"
                          placeholder="00000-000"
                          {...register("cep")}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Botão de salvar */}
                  <div className="flex justify-end pt-4">
                    <Button
                      type="submit"
                      disabled={updatePerfil.isPending || !isDirty}
                      className="gap-2"
                    >
                      {updatePerfil.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Salvando...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4" />
                          Salvar Alterações
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab Segurança */}
          <TabsContent value="seguranca">
            <Card>
              <CardHeader>
                <CardTitle>Alterar Senha</CardTitle>
                <CardDescription>
                  Para sua segurança, escolha uma senha forte com pelo menos 6 caracteres.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitSenha(onSubmitSenha)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="senhaAtual">Senha Atual</Label>
                    <Input
                      id="senhaAtual"
                      type="password"
                      placeholder="••••••••"
                      {...registerSenha("senhaAtual")}
                      className={errosSenha.senhaAtual ? "border-rose-500" : ""}
                    />
                    {errosSenha.senhaAtual && (
                      <p className="text-xs text-rose-500">{errosSenha.senhaAtual.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="novaSenha">Nova Senha</Label>
                    <Input
                      id="novaSenha"
                      type="password"
                      placeholder="••••••••"
                      {...registerSenha("novaSenha")}
                      className={errosSenha.novaSenha ? "border-rose-500" : ""}
                    />
                    {errosSenha.novaSenha && (
                      <p className="text-xs text-rose-500">{errosSenha.novaSenha.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmarSenha">Confirmar Nova Senha</Label>
                    <Input
                      id="confirmarSenha"
                      type="password"
                      placeholder="••••••••"
                      {...registerSenha("confirmarSenha")}
                      className={errosSenha.confirmarSenha ? "border-rose-500" : ""}
                    />
                    {errosSenha.confirmarSenha && (
                      <p className="text-xs text-rose-500">{errosSenha.confirmarSenha.message}</p>
                    )}
                  </div>

                  <div className="flex justify-end pt-4">
                    <Button
                      type="submit"
                      disabled={alterarSenha.isPending}
                      className="gap-2"
                    >
                      {alterarSenha.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Alterando...
                        </>
                      ) : (
                        <>
                          <Shield className="h-4 w-4" />
                          Alterar Senha
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Sessões ativas */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Sessões Ativas</CardTitle>
                <CardDescription>
                  Dispositivos onde sua conta está conectada.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-lg border bg-green-50 p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
                        <div className="h-3 w-3 rounded-full bg-green-500" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">Este dispositivo</p>
                        <p className="text-xs text-slate-500">Sessão atual • Ativo agora</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="bg-green-100 text-green-700 border-green-200">
                      Atual
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
