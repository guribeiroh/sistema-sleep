import Link from "next/link";
import { ArrowRight, ShieldCheck, Sparkles, Activity, CalendarCheck, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const featureBullets = [
  "Checklist inteligente dos 5 certos",
  "Mapa corporal para registro preciso",
  "Alertas imediatos de alergias e interações",
  "Dashboards em tempo real para direção clínica",
  "Rastreabilidade completa por lote e validade",
  "Conformidade LGPD com auditoria automática",
];

export default function HomePage() {
  return (
    <div className="relative min-h-screen w-full bg-gradient-to-b from-transparent to-[#eef2ff] pb-16 pt-10">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-12 px-4 sm:px-6 lg:px-8">
        <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-8">
            <Badge variant="glass" className="text-slate-600">
              Plataforma clínica Apple-like
            </Badge>
            <div className="space-y-5">
              <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.3rem]">
                Segurança cirúrgica para aplicações injetáveis.
              </h1>
              <p className="text-lg text-slate-600">
                O InjectApp combina design minimalista com inteligência clínica para monitorar pacientes,
                estoques críticos e protocolos assistenciais com o mesmo cuidado dos produtos Apple.
              </p>
            </div>

            <div className="flex flex-wrap gap-4">
              <Link href="/auth/login">
                <Button size="lg" className="rounded-[999px] px-8 py-3 text-base">
                  Entrar agora
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/auth/registro">
                <Button variant="outline" size="lg" className="rounded-[999px] px-8 py-3 text-base">
                  Solicitar acesso
                </Button>
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {featureBullets.slice(0, 4).map((item) => (
                <div key={item} className="flex items-center gap-3 text-sm text-slate-600">
                  <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-white/70 text-[#0A84FF] shadow-inner">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="frosted-card relative overflow-hidden p-8">
            <div className="absolute inset-0 opacity-30 apple-grid" aria-hidden />
            <div className="relative space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Status</p>
                  <p className="text-2xl font-semibold text-slate-900">Operação segura</p>
                </div>
                <ShieldCheck className="h-10 w-10 text-[#0A84FF]" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-[20px] border border-white/50 bg-white/80 p-4 shadow-inner">
                  <p className="text-xs text-slate-400">Aplicações hoje</p>
                  <p className="text-3xl font-semibold text-slate-900">12</p>
                  <span className="text-xs text-emerald-500">+3 versus ontem</span>
                </div>
                <div className="rounded-[20px] border border-white/50 bg-white/80 p-4 shadow-inner">
                  <p className="text-xs text-slate-400">Protocolos validados</p>
                  <p className="text-3xl font-semibold text-slate-900">28</p>
                  <span className="text-xs text-[#0A84FF]">Auditoria ativa</span>
                </div>
              </div>
              <div className="rounded-[24px] bg-slate-900/90 p-6 text-white shadow-[0_25px_55px_rgba(15,23,42,0.4)]">
                <p className="text-sm uppercase tracking-[0.4em] text-white/60">Insights</p>
                <p className="mt-2 text-lg font-semibold">Alertas críticos normalizados</p>
                <p className="text-sm text-white/70">
                  Estoque, agendamentos e checklist sincronizados com a central assistencial.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-5 md:grid-cols-3">
          {[
            {
              icon: <Stethoscope className="h-5 w-5" />,
              title: "Cuidado centrado no paciente",
              description: "Histórico completo, alergias críticas e mapa corporal dinâmico.",
            },
            {
              icon: <Activity className="h-5 w-5" />,
              title: "Fluxos inteligentes",
              description: "Checklist dos 5 certos, dupla checagem e telemetria dos lotes.",
            },
            {
              icon: <CalendarCheck className="h-5 w-5" />,
              title: "Operação conectada",
              description: "Agendamentos, dashboards e relatórios Apple-like em tempo real.",
            },
          ].map((feature) => (
            <Card key={feature.title}>
              <CardHeader className="flex flex-row items-center gap-3 pb-2">
                <div className="rounded-2xl bg-white/80 p-3 text-[#0A84FF] shadow-inner">{feature.icon}</div>
                <CardTitle className="text-base font-semibold">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <CardDescription className="text-sm text-slate-600">{feature.description}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Recursos principais</CardTitle>
              <CardDescription>Design minimalista com rigor clínico.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {featureBullets.map((item) => (
                <div key={item} className="flex items-center gap-3 text-sm text-slate-600">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0A84FF]/10 text-[#0A84FF]">
                    ✓
                  </span>
                  {item}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Acesso ao sistema</CardTitle>
              <CardDescription>Ambiente seguro para equipes clínicas.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Link href="/auth/login">
                <Button size="lg" className="w-full rounded-[999px]">
                  Entrar no InjectApp
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <div className="text-center text-sm text-slate-500">
                <p>Ainda sem credenciais?</p>
                <Link href="/auth/registro" className="text-[#0A84FF] hover:underline">
                  Solicitar cadastro
                </Link>
              </div>
              <div className="rounded-[22px] border border-white/60 bg-white/70 p-4 shadow-inner">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.4em] text-slate-400">
                  Perfis
                </p>
                <div className="grid grid-cols-2 gap-2 text-sm text-slate-600">
                  <span>Administrador</span>
                  <span>Médico</span>
                  <span>Enfermeiro</span>
                  <span>Recepcionista</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <p className="text-center text-sm text-slate-500">
          © {new Date().getFullYear()} InjectApp · Desenhado para equipes que esperam a mesma experiência
          refinada de um dispositivo Apple.
        </p>
      </div>
    </div>
  );
}
