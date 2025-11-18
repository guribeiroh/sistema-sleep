"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Calendar, AlertCircle } from "lucide-react";
import { agendamentoSchema, AgendamentoInput } from "@/lib/validations/schemas";
import { usePacientes } from "@/hooks/usePacientes";
import { usePrescricoes } from "@/hooks/usePrescricoes";
import { useCreateAgendamento } from "@/hooks/useAgendamentos";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";

const dateToInputValue = (value?: Date) => (value ? format(value, "yyyy-MM-dd'T'HH:mm") : "");

export default function NovoAgendamentoPage() {
  const router = useRouter();
  const { data: pacientes } = usePacientes(true);
  const { data: prescricoes } = usePrescricoes();
  const createAgendamento = useCreateAgendamento();
  const [formError, setFormError] = useState("");

  const {
    register,
    control,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<AgendamentoInput>({
    resolver: zodResolver(agendamentoSchema),
    defaultValues: {
      dataHora: new Date(Date.now() + 2 * 60 * 60 * 1000),
      duracao: 30,
    },
  });

  const selectedPaciente = watch("pacienteId");

  const onSubmit = async (data: AgendamentoInput) => {
    try {
      setFormError("");
      await createAgendamento.mutateAsync(data);
      router.push("/agendamentos");
    } catch (error: any) {
      setFormError(error.message || "Não foi possível registrar o agendamento.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Novo agendamento</p>
          <h1 className="text-3xl font-semibold text-slate-900">Sincronize a agenda assistencial</h1>
          <p className="text-slate-500">Defina paciente, prescrição e duração em um ambiente refinado.</p>
        </div>
        <Link href="/agendamentos">
          <Button variant="outline" className="rounded-[999px] px-6">
            Voltar para agenda
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.65fr_0.35fr]">
        <Card>
          <CardHeader>
            <CardTitle>Detalhes do agendamento</CardTitle>
            <CardDescription>Todos os campos são registrados para auditoria e LGPD.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              {formError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{formError}</AlertDescription>
                </Alert>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="pacienteId">Paciente</Label>
                  <Select id="pacienteId" {...register("pacienteId")} defaultValue="">
                    <option value="" disabled>
                      Escolha o paciente...
                    </option>
                    {pacientes?.map((paciente) => (
                      <option key={paciente.id} value={paciente.id}>
                        {paciente.nome} {paciente.sobrenome}
                      </option>
                    ))}
                  </Select>
                  {errors.pacienteId && (
                    <p className="text-xs text-destructive">{errors.pacienteId.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="prescricaoId">Prescrição (opcional)</Label>
                  <Select id="prescricaoId" {...register("prescricaoId")} defaultValue="">
                    <option value="">Sem vínculo</option>
                    {prescricoes
                      ?.filter((prescricao) => (selectedPaciente ? prescricao.pacienteId === selectedPaciente : true))
                      .map((prescricao) => (
                        <option key={prescricao.id} value={prescricao.id}>
                          {prescricao.dose} · {prescricao.frequencia}
                        </option>
                      ))}
                  </Select>
                  {errors.prescricaoId && (
                    <p className="text-xs text-destructive">{errors.prescricaoId.message}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="dataHora">Data e hora</Label>
                  <Controller
                    control={control}
                    name="dataHora"
                    render={({ field }) => (
                      <Input
                        id="dataHora"
                        type="datetime-local"
                        value={dateToInputValue(field.value)}
                        onChange={(event) => field.onChange(new Date(event.target.value))}
                      />
                    )}
                  />
                  {errors.dataHora && (
                    <p className="text-xs text-destructive">{errors.dataHora.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="duracao">Duração (minutos)</Label>
                  <Input
                    id="duracao"
                    type="number"
                    min={5}
                    max={480}
                    {...register("duracao", { valueAsNumber: true })}
                  />
                  {errors.duracao && <p className="text-xs text-destructive">{errors.duracao.message}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="observacoes">Observações (opcional)</Label>
                <Textarea
                  id="observacoes"
                  rows={4}
                  placeholder="Orientações específicas, particularidades do paciente ou preferências."
                  {...register("observacoes")}
                />
              </div>

              <Button type="submit" className="w-full rounded-[999px]" disabled={createAgendamento.isPending}>
                {createAgendamento.isPending ? "Registrando…" : "Salvar agendamento"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resumo do compromisso</CardTitle>
            <CardDescription>Calendário sincronizado com o time assistencial.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-[22px] border border-white/60 bg-white/70 p-4">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Paciente</p>
              <p className="text-lg font-semibold text-slate-900">
                {pacientes?.find((p) => p.id === selectedPaciente)?.nome || "Selecione um paciente"}
              </p>
              <p className="text-sm text-slate-500">
                {selectedPaciente ? "Dados sincronizados automaticamente" : "Pendente de seleção"}
              </p>
            </div>

            <div className="rounded-[22px] border border-white/60 bg-white/70 p-4">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Disponibilidade</p>
              <div className="mt-2 flex items-center gap-3 text-slate-500">
                <Calendar className="h-4 w-4" />
                Data sincroniza automaticamente com os painéis do InjectApp.
              </div>
            </div>

            <div className="rounded-[22px] bg-slate-900/90 p-6 text-white shadow-[0_25px_55px_rgba(15,23,42,0.4)]">
              <p className="text-sm uppercase tracking-[0.4em] text-white/60">LGPD & Auditoria</p>
              <p className="mt-2 text-lg font-semibold">Todos os acessos são registrados.</p>
              <p className="text-sm text-white/70">
                Histórico completo disponível em Relatórios → Auditoria de Agenda.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}



