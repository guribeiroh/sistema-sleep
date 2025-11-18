"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ShieldCheck, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { loginSchema, type LoginInput } from "@/lib/validations/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [error, setError] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginInput) => {
    try {
      setError("");
      setIsLoading(true);
      await login(data.email, data.password);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Erro ao fazer login. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#eef2ff] via-white to-[#f5f5f7] px-4 py-12 sm:px-6 lg:px-10">
      <div className="absolute inset-0 opacity-70" aria-hidden>
        <div className="apple-grid h-full w-full" />
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-5xl gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="hidden flex-col justify-between rounded-[32px] bg-slate-900 p-10 text-white shadow-[0_25px_80px_rgba(15,23,42,0.55)] lg:flex">
          <div className="space-y-6">
            <Badge variant="glass" className="bg-white/10 text-white">
              InjectApp OS
            </Badge>
            <h1 className="text-4xl font-semibold leading-tight">
              Experiência Apple aplicada à segurança clínica.
            </h1>
            <p className="text-white/70">
              Monitoramento em tempo real, rastreabilidade de lotes e protocolos inteligentes para equipes
              que exigem precisão cirúrgica.
            </p>
          </div>

          <div className="rounded-[24px] bg-white/10 p-6 backdrop-blur">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-white/20 p-3">
                <ShieldCheck className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold">Sessão criptografada</p>
                <p className="text-xs text-white/70">Conexão segura e auditada</p>
              </div>
            </div>
          </div>
        </div>

        <Card className="w-full rounded-[32px] p-8 shadow-[0_20px_60px_rgba(15,23,42,0.15)]">
          <CardHeader className="space-y-3 p-0">
            <CardTitle className="text-3xl font-semibold text-slate-900">Entrar no InjectApp</CardTitle>
            <CardDescription className="text-base text-slate-500">
              Utilize suas credenciais corporativas para validar a sessão segura.
            </CardDescription>
          </CardHeader>

          <CardContent className="mt-6 p-0">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email corporativo</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="voce@hospital.com"
                  {...register("email")}
                  disabled={isLoading}
                />
                {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  {...register("password")}
                  disabled={isLoading}
                />
                {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
              </div>

              <div className="flex items-center justify-between text-sm">
                <Link href="/auth/recuperar-senha" className="text-[#0A84FF] hover:underline">
                  Esqueceu a senha?
                </Link>
                <div className="flex items-center gap-2 text-slate-500">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0A84FF]/10 text-[#0A84FF]">
                    <Sparkles className="h-3 w-3" />
                  </span>
                  Sessão criptografada
                </div>
              </div>

              <Button type="submit" className="w-full rounded-[999px]" disabled={isLoading}>
                {isLoading ? "Autenticando…" : "Entrar com segurança"}
              </Button>

              <div className="text-center text-sm text-slate-500">
                Não possui acesso?{" "}
                <Link href="/auth/registro" className="text-[#0A84FF] hover:underline">
                  Solicitar credenciais
                </Link>
              </div>
            </form>

            <div className="mt-8 rounded-[24px] border border-white/60 bg-white/70 p-4 text-xs text-slate-500 shadow-inner">
              Ao prosseguir, você concorda com os Termos de Uso, LGPD e auditoria digital de acesso.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
