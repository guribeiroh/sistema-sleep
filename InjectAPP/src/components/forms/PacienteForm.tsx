"use client";

import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { pacienteSchema, type PacienteInput } from "@/lib/validations/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Plus, Trash2, AlertCircle } from "lucide-react";
import { formatCPF, formatPhone, formatCEP } from "@/lib/utils";
import { Paciente } from "@/types";

interface PacienteFormProps {
  defaultValues?: Partial<Paciente>;
  onSubmit: (data: PacienteInput) => Promise<void>;
  isLoading?: boolean;
  error?: string;
}

export function PacienteForm({ defaultValues, onSubmit, isLoading, error }: PacienteFormProps) {
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PacienteInput>({
    resolver: zodResolver(pacienteSchema),
    defaultValues: defaultValues
      ? {
          ...defaultValues,
          dataNascimento: defaultValues.dataNascimento
            ? new Date(defaultValues.dataNascimento)
            : undefined,
          endereco: defaultValues.endereco || {
            cep: "",
            logradouro: "",
            numero: "",
            complemento: "",
            bairro: "",
            cidade: "",
            estado: "",
          },
          alergias: defaultValues.alergias || [],
          comorbidades: defaultValues.comorbidades || [],
        }
      : {
          alergias: [],
          comorbidades: [],
          endereco: {
            cep: "",
            logradouro: "",
            numero: "",
            complemento: "",
            bairro: "",
            cidade: "",
            estado: "",
          },
        },
  });

  const {
    fields: alergiasFields,
    append: appendAlergia,
    remove: removeAlergia,
  } = useFieldArray({
    control,
    name: "alergias",
  });

  const {
    fields: comorbidadesFields,
    append: appendComorbidade,
    remove: removeComorbidade,
  } = useFieldArray({
    control,
    name: "comorbidades",
  });

  // Buscar CEP
  const buscarCEP = async (cep: string) => {
    const cepLimpo = cep.replace(/\D/g, "");
    if (cepLimpo.length !== 8) return;

    try {
      const response = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      const data = await response.json();

      if (!data.erro) {
        setValue("endereco.logradouro", data.logradouro);
        setValue("endereco.bairro", data.bairro);
        setValue("endereco.cidade", data.localidade);
        setValue("endereco.estado", data.uf);
      }
    } catch (error) {
      console.error("Erro ao buscar CEP:", error);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Dados Pessoais */}
      <Card>
        <CardHeader>
          <CardTitle>Dados Pessoais</CardTitle>
          <CardDescription>Informações básicas do paciente</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="nome">Nome *</Label>
              <Input id="nome" {...register("nome")} disabled={isLoading} />
              {errors.nome && <p className="text-sm text-destructive">{errors.nome.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="sobrenome">Sobrenome *</Label>
              <Input id="sobrenome" {...register("sobrenome")} disabled={isLoading} />
              {errors.sobrenome && (
                <p className="text-sm text-destructive">{errors.sobrenome.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="cpf">CPF *</Label>
              <Input
                id="cpf"
                maxLength={11}
                placeholder="00000000000"
                {...register("cpf")}
                disabled={isLoading}
              />
              {errors.cpf && <p className="text-sm text-destructive">{errors.cpf.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="dataNascimento">Data de Nascimento *</Label>
              <Input
                id="dataNascimento"
                type="date"
                {...register("dataNascimento", { valueAsDate: true })}
                disabled={isLoading}
              />
              {errors.dataNascimento && (
                <p className="text-sm text-destructive">{errors.dataNascimento.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="telefone">Telefone *</Label>
              <Input
                id="telefone"
                maxLength={11}
                placeholder="11999999999"
                {...register("telefone")}
                disabled={isLoading}
              />
              {errors.telefone && (
                <p className="text-sm text-destructive">{errors.telefone.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...register("email")} disabled={isLoading} />
            {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
          </div>
        </CardContent>
      </Card>

      {/* Endereço */}
      <Card>
        <CardHeader>
          <CardTitle>Endereço</CardTitle>
          <CardDescription>Endereço completo do paciente</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="cep">CEP *</Label>
              <Input
                id="cep"
                maxLength={8}
                placeholder="00000000"
                {...register("endereco.cep")}
                onBlur={(e) => buscarCEP(e.target.value)}
                disabled={isLoading}
              />
              {errors.endereco?.cep && (
                <p className="text-sm text-destructive">{errors.endereco.cep.message}</p>
              )}
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="logradouro">Logradouro *</Label>
              <Input id="logradouro" {...register("endereco.logradouro")} disabled={isLoading} />
              {errors.endereco?.logradouro && (
                <p className="text-sm text-destructive">{errors.endereco.logradouro.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="numero">Número *</Label>
              <Input id="numero" {...register("endereco.numero")} disabled={isLoading} />
              {errors.endereco?.numero && (
                <p className="text-sm text-destructive">{errors.endereco.numero.message}</p>
              )}
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="complemento">Complemento</Label>
              <Input id="complemento" {...register("endereco.complemento")} disabled={isLoading} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="bairro">Bairro *</Label>
              <Input id="bairro" {...register("endereco.bairro")} disabled={isLoading} />
              {errors.endereco?.bairro && (
                <p className="text-sm text-destructive">{errors.endereco.bairro.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="cidade">Cidade *</Label>
              <Input id="cidade" {...register("endereco.cidade")} disabled={isLoading} />
              {errors.endereco?.cidade && (
                <p className="text-sm text-destructive">{errors.endereco.cidade.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="estado">Estado *</Label>
              <Input
                id="estado"
                maxLength={2}
                placeholder="SP"
                {...register("endereco.estado")}
                disabled={isLoading}
              />
              {errors.endereco?.estado && (
                <p className="text-sm text-destructive">{errors.endereco.estado.message}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Alergias */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Alergias</CardTitle>
              <CardDescription>Registre todas as alergias conhecidas</CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                appendAlergia({
                  substancia: "",
                  tipo: "medicamento",
                  gravidade: "leve",
                  observacoes: "",
                })
              }
              disabled={isLoading}
            >
              <Plus className="mr-2 h-4 w-4" />
              Adicionar
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {alergiasFields.length === 0 ? (
            <p className="text-center text-sm text-gray-500 py-4">
              Nenhuma alergia registrada
            </p>
          ) : (
            alergiasFields.map((field, index) => (
              <div key={field.id} className="space-y-3 rounded-lg border p-4">
                <div className="flex items-start justify-between">
                  <h4 className="font-medium">Alergia #{index + 1}</h4>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeAlergia(index)}
                    disabled={isLoading}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label>Substância *</Label>
                    <Input {...register(`alergias.${index}.substancia`)} disabled={isLoading} />
                  </div>

                  <div className="space-y-2">
                    <Label>Tipo *</Label>
                    <Select {...register(`alergias.${index}.tipo`)} disabled={isLoading}>
                      <option value="medicamento">Medicamento</option>
                      <option value="alimento">Alimento</option>
                      <option value="outro">Outro</option>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Gravidade *</Label>
                    <Select {...register(`alergias.${index}.gravidade`)} disabled={isLoading}>
                      <option value="leve">Leve</option>
                      <option value="moderada">Moderada</option>
                      <option value="grave">Grave</option>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Observações</Label>
                  <Textarea
                    {...register(`alergias.${index}.observacoes`)}
                    disabled={isLoading}
                    rows={2}
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Comorbidades */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Comorbidades</CardTitle>
              <CardDescription>Condições de saúde relevantes</CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                appendComorbidade({
                  condicao: "",
                  diagnosticadoEm: new Date(),
                  observacoes: "",
                })
              }
              disabled={isLoading}
            >
              <Plus className="mr-2 h-4 w-4" />
              Adicionar
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {comorbidadesFields.length === 0 ? (
            <p className="text-center text-sm text-gray-500 py-4">
              Nenhuma comorbidade registrada
            </p>
          ) : (
            comorbidadesFields.map((field, index) => (
              <div key={field.id} className="space-y-3 rounded-lg border p-4">
                <div className="flex items-start justify-between">
                  <h4 className="font-medium">Comorbidade #{index + 1}</h4>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeComorbidade(index)}
                    disabled={isLoading}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Condição *</Label>
                    <Input {...register(`comorbidades.${index}.condicao`)} disabled={isLoading} />
                  </div>

                  <div className="space-y-2">
                    <Label>Diagnosticado em *</Label>
                    <Input
                      type="date"
                      {...register(`comorbidades.${index}.diagnosticadoEm`, {
                        valueAsDate: true,
                      })}
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Observações</Label>
                  <Textarea
                    {...register(`comorbidades.${index}.observacoes`)}
                    disabled={isLoading}
                    rows={2}
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Observações Gerais */}
      <Card>
        <CardHeader>
          <CardTitle>Observações Gerais</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            {...register("observacoes")}
            disabled={isLoading}
            rows={4}
            placeholder="Informações adicionais relevantes sobre o paciente..."
          />
        </CardContent>
      </Card>

      {/* Botões de Ação */}
      <div className="flex justify-end space-x-4">
        <Button type="button" variant="outline" disabled={isLoading}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Salvando..." : defaultValues ? "Atualizar" : "Cadastrar"}
        </Button>
      </div>
    </form>
  );
}
