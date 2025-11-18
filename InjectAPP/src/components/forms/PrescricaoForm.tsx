"use client";

import { useEffect, useMemo } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Pill, Plus, Trash2 } from "lucide-react";

import { PrescricaoInput, prescricaoSchema } from "@/lib/validations/schemas";
import { Medicamento, Paciente, ViaAdministracao } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";

type PrescricaoFormValues = PrescricaoInput;

interface PrescricaoFormProps {
  pacientes?: Paciente[];
  medicamentos?: Medicamento[];
  defaultValues?: Partial<PrescricaoFormValues>;
  onSubmit: (data: PrescricaoFormValues) => Promise<void>;
  isSubmitting?: boolean;
  error?: string | null;
  submitLabel?: string;
}

const viaOptions = [
  { value: ViaAdministracao.INTRAMUSCULAR, label: "Intramuscular (IM)" },
  { value: ViaAdministracao.SUBCUTANEA, label: "Subcutânea (SC)" },
  { value: ViaAdministracao.INTRAVENOSA, label: "Intravenosa (IV)" },
  { value: ViaAdministracao.INTRADERMICA, label: "Intradérmica (ID)" },
  { value: ViaAdministracao.ORAL, label: "Via Oral (VO)" },
];

const toDateTimeInputValue = (value?: Date) => {
  if (!value || isNaN(value.getTime())) return "";

  const pad = (num: number) => String(num).padStart(2, "0");
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${pad(value.getHours())}:${pad(
    value.getMinutes()
  )}`;
};

export function PrescricaoForm({
  pacientes,
  medicamentos,
  defaultValues,
  onSubmit,
  isSubmitting,
  error,
  submitLabel = "Salvar prescrição",
}: PrescricaoFormProps) {
  const viaDefault = defaultValues?.via ?? ViaAdministracao.INTRAMUSCULAR;
  const medicamentoDefault = defaultValues?.medicamentoId ?? "";

  const normalizedDefaults: PrescricaoFormValues = useMemo(
    () => ({
      pacienteId: defaultValues?.pacienteId ?? "",
      medicamentoId: defaultValues?.medicamentoId ?? "",
      dose: defaultValues?.dose ?? "",
      via: viaDefault,
      frequencia: defaultValues?.frequencia ?? "",
      duracaoTratamento: defaultValues?.duracaoTratamento ?? "",
      dataInicio: defaultValues?.dataInicio ? new Date(defaultValues.dataInicio) : new Date(),
      dataFim: defaultValues?.dataFim ? new Date(defaultValues.dataFim) : undefined,
      observacoes: defaultValues?.observacoes ?? "",
      protocoloId: defaultValues?.protocoloId ?? "",
      aplicacoesPlanejadas:
        defaultValues?.aplicacoesPlanejadas
          ?.slice()
          ?.sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
          .map((item, index) => ({
            titulo: item.titulo || `Aplicação ${index + 1}`,
            intervalo: item.intervalo || `Dia ${index * 7}`,
            dataPrevista: item.dataPrevista
              ? new Date(item.dataPrevista)
              : new Date(defaultValues?.dataInicio || Date.now()),
            medicamentoId: item.medicamentoId || medicamentoDefault,
            dose: item.dose || "",
            via: item.via || viaDefault,
            duracaoMinutos: item.duracaoMinutos ?? 30,
            observacoes: item.observacoes ?? "",
          })) ?? [
          {
            titulo: "Aplicação 1",
            intervalo: "Dia 0",
            dataPrevista: new Date(defaultValues?.dataInicio || Date.now()),
            medicamentoId: medicamentoDefault,
            dose: "",
            via: viaDefault,
            duracaoMinutos: 30,
            observacoes: "",
          },
        ],
    }),
    [defaultValues, medicamentoDefault, viaDefault]
  );

  const {
    register,
    handleSubmit,
    watch,
    control,
    reset,
    formState: { errors },
  } = useForm<PrescricaoFormValues>({
    resolver: zodResolver(prescricaoSchema),
    defaultValues: normalizedDefaults,
  });

  const { fields: scheduleFields, append, remove } = useFieldArray({
    control,
    name: "aplicacoesPlanejadas",
  });

  useEffect(() => {
    reset(normalizedDefaults);
  }, [normalizedDefaults, reset]);

  const noPacientes = (pacientes?.length || 0) === 0;
  const noMedicamentos = (medicamentos?.length || 0) === 0;
  const disableSubmit = isSubmitting || noPacientes || noMedicamentos;
  const dataInicioValue = watch("dataInicio");
  const currentMedicamentoId = watch("medicamentoId");
  const currentVia = watch("via");
  const dataFimMin =
    dataInicioValue instanceof Date && !isNaN(dataInicioValue.getTime())
      ? dataInicioValue.toISOString().split("T")[0]
      : undefined;
  const scheduleErrorMessage =
    !Array.isArray(errors.aplicacoesPlanejadas) && errors.aplicacoesPlanejadas?.message
      ? errors.aplicacoesPlanejadas.message
      : undefined;

  const handleAddSchedule = () => {
    const baseDate =
      dataInicioValue instanceof Date && !isNaN(dataInicioValue.getTime())
        ? new Date(dataInicioValue)
        : new Date();
    append({
      titulo: `Aplicação ${scheduleFields.length + 1}`,
      intervalo: `Dia ${scheduleFields.length * 7}`,
      medicamentoId: currentMedicamentoId || normalizedDefaults.medicamentoId,
      dose: "",
      via: currentVia || normalizedDefaults.via,
      dataPrevista: new Date(baseDate.getTime() + scheduleFields.length * 24 * 60 * 60 * 1000),
      duracaoMinutos: 30,
      observacoes: "",
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {(error || noPacientes || noMedicamentos) && (
        <Alert variant={error ? "destructive" : "default"}>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {error ||
              (noPacientes
                ? "Cadastre ao menos um paciente ativo para criar uma prescrição."
                : "Cadastre ao menos um medicamento ativo para criar uma prescrição.")}
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Vinculações obrigatórias</CardTitle>
          <CardDescription>Selecione o paciente e o medicamento da prescrição.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="pacienteId">
              Paciente <span className="text-red-500">*</span>
            </Label>
            <Select
              id="pacienteId"
              disabled={isSubmitting || noPacientes}
              {...register("pacienteId")}
              defaultValue={normalizedDefaults.pacienteId}
            >
              <option value="" disabled>
                {noPacientes ? "Nenhum paciente ativo encontrado" : "Selecione um paciente"}
              </option>
              {pacientes?.map((paciente) => (
                <option key={paciente.id} value={paciente.id}>
                  {paciente.nome} {paciente.sobrenome} • CPF {paciente.cpf}
                </option>
              ))}
            </Select>
            {errors.pacienteId && <p className="text-sm text-destructive">{errors.pacienteId.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="medicamentoId">
              Medicamento <span className="text-red-500">*</span>
            </Label>
            <Select
              id="medicamentoId"
              disabled={isSubmitting || noMedicamentos}
              {...register("medicamentoId")}
              defaultValue={normalizedDefaults.medicamentoId}
            >
              <option value="" disabled>
                {noMedicamentos ? "Nenhum medicamento ativo encontrado" : "Selecione um medicamento"}
              </option>
              {medicamentos?.map((medicamento) => (
                <option key={medicamento.id} value={medicamento.id}>
                  {medicamento.nome} • {medicamento.apresentacao}
                </option>
              ))}
            </Select>
            {errors.medicamentoId && (
              <p className="text-sm text-destructive">{errors.medicamentoId.message}</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Parâmetros da prescrição</CardTitle>
          <CardDescription>Configure dose, via, frequência e duração do tratamento.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="dose">
                Dose prescrita <span className="text-red-500">*</span>
              </Label>
              <Input
                id="dose"
                placeholder="Ex: 10mg, 1ml, 2 unidades"
                disabled={isSubmitting}
                {...register("dose")}
              />
              {errors.dose && <p className="text-sm text-destructive">{errors.dose.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="via">
                Via de administração <span className="text-red-500">*</span>
              </Label>
              <Select id="via" disabled={isSubmitting} {...register("via")} defaultValue={normalizedDefaults.via}>
                {viaOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
              {errors.via && <p className="text-sm text-destructive">{errors.via.message}</p>}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="frequencia">
                Frequência <span className="text-red-500">*</span>
              </Label>
              <Input
                id="frequencia"
                placeholder="Ex: 1x ao dia, a cada 7 dias"
                disabled={isSubmitting}
                {...register("frequencia")}
              />
              {errors.frequencia && <p className="text-sm text-destructive">{errors.frequencia.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="duracaoTratamento">
                Duração do tratamento <span className="text-red-500">*</span>
              </Label>
              <Input
                id="duracaoTratamento"
                placeholder="Ex: 30 dias, 12 semanas"
                disabled={isSubmitting}
                {...register("duracaoTratamento")}
              />
              {errors.duracaoTratamento && (
                <p className="text-sm text-destructive">{errors.duracaoTratamento.message}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Agenda terapêutica</CardTitle>
          <CardDescription>Defina as datas e observações clínicas.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="dataInicio">
                Data de início <span className="text-red-500">*</span>
              </Label>
              <Input
                id="dataInicio"
                type="date"
                disabled={isSubmitting}
                {...register("dataInicio", { valueAsDate: true })}
              />
              {errors.dataInicio && <p className="text-sm text-destructive">{errors.dataInicio.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="dataFim">Data de fim (opcional)</Label>
              <Input
                id="dataFim"
                type="date"
                min={dataFimMin}
                disabled={isSubmitting}
                {...register("dataFim", { valueAsDate: true })}
              />
              {errors.dataFim && <p className="text-sm text-destructive">{errors.dataFim.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="observacoes">Observações clínicas</Label>
            <Textarea
              id="observacoes"
              placeholder="Ex: Tomar pela manhã, monitorar glicemia, manter hidratação adequada..."
              rows={4}
              disabled={isSubmitting}
              {...register("observacoes")}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle>Plano de aplicações</CardTitle>
            <CardDescription>
              Configure cada aplicação planejada com tempo, dose e medicamento específicos.
            </CardDescription>
          </div>
          <Button type="button" variant="outline" onClick={handleAddSchedule} className="mt-2 w-full md:mt-0 md:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Adicionar aplicação
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {scheduleFields.map((field, index) => {
            const fieldErrors = errors.aplicacoesPlanejadas?.[index];
            return (
              <div key={field.id} className="space-y-4 rounded-2xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex-1 min-w-[200px]">
                    <Label htmlFor={`aplicacao-titulo-${field.id}`}>Título</Label>
                    <Input
                      id={`aplicacao-titulo-${field.id}`}
                      placeholder={`Aplicação ${index + 1}`}
                      disabled={isSubmitting}
                      {...register(`aplicacoesPlanejadas.${index}.titulo` as const)}
                    />
                    {fieldErrors?.titulo && (
                      <p className="text-xs text-destructive mt-1">{fieldErrors.titulo.message}</p>
                    )}
                  </div>
                  <div className="flex-1 min-w-[160px]">
                    <Label htmlFor={`aplicacao-intervalo-${field.id}`}>Intervalo temporal</Label>
                    <Input
                      id={`aplicacao-intervalo-${field.id}`}
                      placeholder="Ex: Dia 0, Semana 4"
                      disabled={isSubmitting}
                      {...register(`aplicacoesPlanejadas.${index}.intervalo` as const)}
                    />
                    {fieldErrors?.intervalo && (
                      <p className="text-xs text-destructive mt-1">{fieldErrors.intervalo.message}</p>
                    )}
                  </div>
                  <div className="flex-1 min-w-[200px]">
                    <Label>Data e hora previstas</Label>
                    <Controller
                      control={control}
                      name={`aplicacoesPlanejadas.${index}.dataPrevista`}
                      render={({ field: controllerField }) => (
                        <Input
                          type="datetime-local"
                          disabled={isSubmitting}
                          value={
                            controllerField.value instanceof Date && !isNaN(controllerField.value.getTime())
                              ? toDateTimeInputValue(controllerField.value)
                              : ""
                          }
                          onChange={(event) =>
                            controllerField.onChange(
                              event.target.value ? new Date(event.target.value) : new Date()
                            )
                          }
                        />
                      )}
                    />
                    {fieldErrors?.dataPrevista && (
                      <p className="text-xs text-destructive mt-1">{fieldErrors.dataPrevista.message}</p>
                    )}
                  </div>
                  <div className="w-40">
                    <Label>Duração (min)</Label>
                    <Input
                      type="number"
                      min={5}
                      max={480}
                      disabled={isSubmitting}
                      {...register(`aplicacoesPlanejadas.${index}.duracaoMinutos` as const, {
                        valueAsNumber: true,
                      })}
                    />
                    {fieldErrors?.duracaoMinutos && (
                      <p className="text-xs text-destructive mt-1">{fieldErrors.duracaoMinutos.message}</p>
                    )}
                  </div>
                  {scheduleFields.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      className="text-destructive"
                      disabled={isSubmitting}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Medicamento</Label>
                    <Select
                      disabled={isSubmitting || noMedicamentos}
                      {...register(`aplicacoesPlanejadas.${index}.medicamentoId` as const)}
                    >
                      <option value="" disabled>
                        {noMedicamentos ? "Cadastre medicamentos primeiro" : "Selecione"}
                      </option>
                      {medicamentos?.map((medicamento) => (
                        <option key={medicamento.id} value={medicamento.id}>
                          {medicamento.nome} • {medicamento.apresentacao}
                        </option>
                      ))}
                    </Select>
                    {fieldErrors?.medicamentoId && (
                      <p className="text-xs text-destructive mt-1">{fieldErrors.medicamentoId.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Dose desta aplicação</Label>
                    <Input
                      placeholder="Ex: 5mg, 2ml"
                      disabled={isSubmitting}
                      {...register(`aplicacoesPlanejadas.${index}.dose` as const)}
                    />
                    {fieldErrors?.dose && (
                      <p className="text-xs text-destructive mt-1">{fieldErrors.dose.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Via</Label>
                    <Select disabled={isSubmitting} {...register(`aplicacoesPlanejadas.${index}.via` as const)}>
                      {viaOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                    {fieldErrors?.via && (
                      <p className="text-xs text-destructive mt-1">{fieldErrors.via.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Observações</Label>
                    <Textarea
                      rows={2}
                      placeholder="Ex: Monitorar sinais vitais antes da aplicação."
                      disabled={isSubmitting}
                      {...register(`aplicacoesPlanejadas.${index}.observacoes` as const)}
                    />
                  </div>
                </div>
              </div>
            );
          })}

          {scheduleErrorMessage && <p className="text-sm text-destructive">{scheduleErrorMessage}</p>}
        </CardContent>
      </Card>

      <div className="flex flex-col items-center justify-between gap-4 border-t pt-4 text-sm text-gray-500 md:flex-row">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Pill className="h-4 w-4 text-primary" />
          Campos marcados com * são obrigatórios para garantir a rastreabilidade.
        </div>
        <Button type="submit" className="min-w-[220px]" disabled={disableSubmit}>
          {isSubmitting ? "Salvando..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}


