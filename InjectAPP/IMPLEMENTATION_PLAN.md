# 📋 Plano de Implementação - InjectApp MVP

## 🎯 Objetivo

Desenvolver um **MVP funcional** do InjectApp em **4-6 semanas**, priorizando as funcionalidades essenciais para operação segura de uma clínica de injetáveis.

## 📊 Visão Geral das Fases

```
Fase 1: Autenticação e Layout (1 semana)
         ↓
Fase 2: Pacientes e Medicamentos (1-2 semanas)
         ↓
Fase 3: Estoque e Prescrições (1-2 semanas)
         ↓
Fase 4: Aplicações e Dashboard (1-2 semanas)
         ↓
Fase 5: Testes e Deploy (1 semana)
```

---

## 🔐 FASE 1: Autenticação e Layout Base (Semana 1)

### Objetivos
- ✅ Sistema de login funcional
- ✅ Layout base do dashboard
- ✅ Proteção de rotas
- ✅ Gerenciamento de sessão

### Tarefas Detalhadas

#### 1.1 Context de Autenticação (1 dia)

**Arquivo**: `src/contexts/AuthContext.tsx`

```typescript
- [ ] Criar AuthProvider
- [ ] Implementar login com email/senha
- [ ] Implementar logout
- [ ] Implementar recuperação de senha
- [ ] Persistir sessão do usuário
- [ ] Hook useAuth
```

#### 1.2 Páginas de Autenticação (1 dia)

```
- [ ] src/app/auth/login/page.tsx
- [ ] src/app/auth/registro/page.tsx
- [ ] src/app/auth/recuperar-senha/page.tsx
- [ ] Formulários com validação
- [ ] Mensagens de erro
- [ ] Loading states
```

#### 1.3 Layout do Dashboard (2 dias)

```
- [ ] src/app/dashboard/layout.tsx
- [ ] src/components/layout/Sidebar.tsx
- [ ] src/components/layout/Header.tsx
- [ ] src/components/layout/Footer.tsx
- [ ] Menu de navegação
- [ ] Avatar do usuário
- [ ] Dropdown de perfil
- [ ] Responsividade mobile
```

#### 1.4 Middleware de Proteção (1 dia)

**Arquivo**: `src/middleware.ts`

```typescript
- [ ] Verificar autenticação
- [ ] Verificar role do usuário
- [ ] Redirecionar não autenticados
- [ ] Controle de acesso por rota
```

#### 1.5 Store de UI (1 dia)

**Arquivo**: `src/store/useUIStore.ts`

```typescript
- [ ] Estado do sidebar (aberto/fechado)
- [ ] Tema (light/dark - futuro)
- [ ] Notificações toast
- [ ] Loading global
```

**Entregável Fase 1**: Usuário pode fazer login, logout e navegar no dashboard protegido.

---

## 👥 FASE 2: Gestão de Pacientes e Medicamentos (Semanas 2-3)

### Objetivos
- ✅ CRUD completo de pacientes
- ✅ CRUD completo de medicamentos
- ✅ Busca e filtros
- ✅ Validações completas

### 2.1 Módulo de Pacientes (4 dias)

#### Hooks e Queries

**Arquivo**: `src/hooks/usePacientes.ts`

```typescript
- [ ] usePacientes() - lista todos
- [ ] usePaciente(id) - busca por ID
- [ ] useCreatePaciente() - criar
- [ ] useUpdatePaciente() - atualizar
- [ ] useDeletePaciente() - deletar (soft delete)
- [ ] usePacientesPorCPF() - busca por CPF
```

#### Páginas

```
- [ ] src/app/pacientes/page.tsx (lista)
  - Tabela com paginação
  - Busca por nome/CPF
  - Filtros (ativo/inativo)
  - Botão "Novo Paciente"

- [ ] src/app/pacientes/novo/page.tsx (criar)
  - Formulário completo
  - Upload de foto
  - Cadastro de endereço via CEP
  - Lista de alergias
  - Lista de comorbidades

- [ ] src/app/pacientes/[id]/page.tsx (detalhes)
  - Informações completas
  - Histórico de aplicações
  - QR Code do paciente
  - Botão editar
```

#### Componentes

```
- [ ] src/components/modules/pacientes/PacienteForm.tsx
- [ ] src/components/modules/pacientes/PacienteCard.tsx
- [ ] src/components/modules/pacientes/AlergiasList.tsx
- [ ] src/components/modules/pacientes/ComorbidadesList.tsx
- [ ] src/components/modules/pacientes/PacienteQRCode.tsx
```

### 2.2 Módulo de Medicamentos (3 dias)

#### Hooks e Queries

**Arquivo**: `src/hooks/useMedicamentos.ts`

```typescript
- [ ] useMedicamentos() - lista todos
- [ ] useMedicamento(id) - busca por ID
- [ ] useCreateMedicamento() - criar
- [ ] useUpdateMedicamento() - atualizar
- [ ] useMedicamentosPorCategoria() - filtrar
- [ ] useMedicamentosLASA() - filtrar LASA
```

#### Páginas

```
- [ ] src/app/estoque/medicamentos/page.tsx
- [ ] src/app/estoque/medicamentos/novo/page.tsx
- [ ] src/app/estoque/medicamentos/[id]/page.tsx
```

#### Componentes

```
- [ ] src/components/modules/estoque/MedicamentoForm.tsx
- [ ] src/components/modules/estoque/MedicamentoCard.tsx
- [ ] src/components/modules/estoque/BadgeLASA.tsx (alerta visual)
```

**Entregável Fase 2**: Cadastro completo de pacientes e medicamentos funcionando.

---

## 📦 FASE 3: Estoque e Prescrições (Semanas 3-4)

### Objetivos
- ✅ Controle de estoque por lote
- ✅ Alertas de validade
- ✅ Prescrições eletrônicas
- ✅ Protocolos de tratamento

### 3.1 Controle de Estoque (4 dias)

#### Hooks

**Arquivo**: `src/hooks/useEstoque.ts`

```typescript
- [ ] useLotes() - lista lotes
- [ ] useLote(id) - busca lote
- [ ] useCreateLote() - novo lote
- [ ] useUpdateLote() - atualizar
- [ ] useLotesProximosVencimento() - alertas
- [ ] useLotesPorMedicamento(medicamentoId)
- [ ] useMovimentacoes(loteId)
```

#### Páginas

```
- [ ] src/app/estoque/lotes/page.tsx
  - Lista de lotes
  - Filtro por medicamento
  - Alertas de validade (badge vermelho)
  - Quantidade disponível

- [ ] src/app/estoque/lotes/novo/page.tsx
  - Entrada de novo lote
  - Scanner de código de barras (câmera)
  - Campos: lote, validade, quantidade, fornecedor

- [ ] src/app/estoque/movimentacoes/page.tsx
  - Histórico de movimentações
  - Filtros por tipo (entrada/saída/ajuste)
  - Gráfico de movimentação
```

#### Componentes

```
- [ ] src/components/modules/estoque/LoteCard.tsx
- [ ] src/components/modules/estoque/AlertaValidade.tsx
- [ ] src/components/modules/estoque/BarcodeScanner.tsx
- [ ] src/components/modules/estoque/MovimentacaoForm.tsx
```

### 3.2 Prescrições (3 dias)

#### Hooks

**Arquivo**: `src/hooks/usePrescricoes.ts`

```typescript
- [ ] usePrescricoes()
- [ ] usePrescricao(id)
- [ ] useCreatePrescricao()
- [ ] usePrescricoesPorPaciente(pacienteId)
- [ ] usePrescricoesAtivas(pacienteId)
- [ ] useProtocolos()
```

#### Páginas

```
- [ ] src/app/prescricoes/page.tsx
- [ ] src/app/prescricoes/nova/page.tsx
  - Selecionar paciente
  - Selecionar medicamento
  - Dose, via, frequência
  - Duração do tratamento
  - Ou usar protocolo pré-definido

- [ ] src/app/prescricoes/[id]/page.tsx
```

#### Componentes

```
- [ ] src/components/modules/prescricoes/PrescricaoForm.tsx
- [ ] src/components/modules/prescricoes/ProtocoloSelector.tsx
- [ ] src/components/modules/prescricoes/AlertaInteracao.tsx
- [ ] src/components/modules/prescricoes/AlertaAlergia.tsx
```

**Entregável Fase 3**: Controle de estoque e prescrições funcionando.

---

## 💉 FASE 4: Aplicações e Dashboard (Semanas 4-5)

### Objetivos
- ✅ Fluxo completo de aplicação
- ✅ Checklist "5 Certos" obrigatório
- ✅ Dashboard com métricas
- ✅ Agendamentos

### 4.1 Checklist de Aplicação (5 dias)

#### Hooks

**Arquivo**: `src/hooks/useAplicacoes.ts`

```typescript
- [ ] useAplicacoes()
- [ ] useAplicacao(id)
- [ ] useCreateAplicacao()
- [ ] useUpdateAplicacao()
- [ ] useAplicacoesDoDia()
- [ ] useAplicacoesPorPaciente(pacienteId)
```

#### Páginas

```
- [ ] src/app/aplicacoes/page.tsx
  - Lista de aplicações agendadas
  - Status (agendada, em preparação, concluída)
  - Filtros por data e paciente

- [ ] src/app/aplicacoes/nova/page.tsx
  *** PÁGINA MAIS IMPORTANTE ***

  FLUXO DO CHECKLIST:

  Passo 1: Paciente Certo
    - Scanner QR Code ou busca manual
    - Confirmação com foto
    - Verificação dupla (nome + data nascimento)

  Passo 2: Medicamento Certo
    - Scanner código de barras
    - Validação contra prescrição
    - Alerta se divergência

  Passo 3: Dose Certa
    - Exibir dose prescrita
    - Calculadora de diluição (se necessário)
    - Confirmação

  Passo 4: Via Certa
    - Exibir via prescrita
    - Guia visual da técnica
    - Confirmação

  Passo 5: Hora Certa
    - Verificar janela terapêutica
    - Alerta se fora do horário
    - Confirmar mesmo assim (com justificativa)

  Dupla Checagem (se medicamento alto risco):
    - Segundo profissional autentica

  Local da Aplicação:
    - Mapa corporal interativo
    - Marcar local
    - Foto (opcional)

  Finalização:
    - Registrar aplicação
    - Dar baixa no estoque
    - Agendar próxima dose

- [ ] src/app/aplicacoes/[id]/page.tsx
  - Detalhes da aplicação
  - Checklist completo
  - Profissional responsável
  - Horário exato
```

#### Componentes

```
- [ ] src/components/modules/aplicacoes/ChecklistCincoCertos.tsx
- [ ] src/components/modules/aplicacoes/QRScanner.tsx
- [ ] src/components/modules/aplicacoes/BarcodeScanner.tsx
- [ ] src/components/modules/aplicacoes/CalculadoraDiluicao.tsx
- [ ] src/components/modules/aplicacoes/MapaCorporal.tsx
- [ ] src/components/modules/aplicacoes/DuplaChecagem.tsx
- [ ] src/components/modules/aplicacoes/StatusBadge.tsx
```

### 4.2 Dashboard (3 dias)

#### Página Principal

**Arquivo**: `src/app/dashboard/page.tsx`

```typescript
- [ ] Cards com métricas:
  - Aplicações hoje
  - Aplicações pendentes
  - Estoque baixo
  - Lotes próximos ao vencimento

- [ ] Gráficos:
  - Aplicações por dia (últimos 30 dias)
  - Medicamentos mais usados
  - Eventos adversos

- [ ] Alertas:
  - Lotes vencendo (< 30 dias)
  - Estoque crítico
  - Agendamentos de hoje

- [ ] Atalhos rápidos:
  - Nova aplicação
  - Novo paciente
  - Consultar estoque
```

#### Componentes

```
- [ ] src/components/modules/dashboard/MetricCard.tsx
- [ ] src/components/modules/dashboard/AplicacoesChart.tsx
- [ ] src/components/modules/dashboard/AlertasList.tsx
- [ ] src/components/modules/dashboard/AgendamentosDia.tsx
```

### 4.3 Agendamentos (2 dias)

```
- [ ] src/app/agendamentos/page.tsx
  - Calendário
  - Lista de agendamentos
  - Criar novo agendamento

- [ ] Componentes:
  - CalendarioSemanal.tsx
  - AgendamentoForm.tsx
  - AgendamentoCard.tsx
```

**Entregável Fase 4**: Sistema completo de aplicação com checklist funcionando.

---

## 🧪 FASE 5: Testes, Refinamentos e Deploy (Semana 6)

### Objetivos
- ✅ Testes de todas as funcionalidades
- ✅ Correção de bugs
- ✅ Performance e otimizações
- ✅ Deploy em produção

### 5.1 Testes (3 dias)

```
- [ ] Teste de autenticação
  - Login correto
  - Login com credenciais erradas
  - Recuperação de senha
  - Logout

- [ ] Teste CRUD Pacientes
  - Criar, editar, visualizar, deletar
  - Validação de CPF
  - Upload de foto

- [ ] Teste CRUD Medicamentos
  - Criar, editar, visualizar

- [ ] Teste de Estoque
  - Entrada de lote
  - Baixa de estoque na aplicação
  - Alertas de validade

- [ ] Teste Checklist 5 Certos
  - Fluxo completo
  - QR Code scanner
  - Barcode scanner
  - Validações
  - Dupla checagem

- [ ] Teste Dashboard
  - Métricas corretas
  - Gráficos renderizando
  - Alertas funcionando
```

### 5.2 Performance (1 dia)

```
- [ ] Otimizar queries do Firestore
- [ ] Lazy loading de componentes
- [ ] Compressão de imagens
- [ ] Cache strategy
- [ ] Lighthouse audit (>90)
```

### 5.3 Segurança (1 dia)

```
- [ ] Deploy das Firestore Rules
- [ ] Deploy das Storage Rules
- [ ] Verificar HTTPS
- [ ] Testar permissões por role
- [ ] Audit log funcionando
```

### 5.4 Deploy (1 dia)

```
- [ ] Configurar variáveis de ambiente produção
- [ ] Build de produção
- [ ] Deploy no Firebase Hosting ou Vercel
- [ ] Configurar domínio customizado
- [ ] Testar em produção
- [ ] Monitoramento de erros
```

**Entregável Fase 5**: MVP em produção, funcionando e testado.

---

## 📅 Cronograma Resumido

| Semana | Fase | Entregável |
|--------|------|------------|
| 1 | Autenticação e Layout | Login + Dashboard protegido |
| 2 | Pacientes | CRUD Pacientes completo |
| 3 | Medicamentos + Estoque | CRUD Medicamentos + Controle de estoque |
| 4 | Prescrições + Aplicações | Prescrições + Checklist 5 Certos |
| 5 | Dashboard + Agendamentos | Dashboard completo + Agendamentos |
| 6 | Testes e Deploy | MVP em produção |

## 🎯 KPIs de Sucesso do MVP

### Funcionalidade
- ✅ 100% do checklist 5 Certos implementado
- ✅ 0 aplicações sem validação completa
- ✅ Auditoria de 100% das ações críticas

### Performance
- ✅ Lighthouse Score > 90
- ✅ Tempo de carregamento < 2s
- ✅ Funciona offline

### Segurança
- ✅ Todas as regras Firestore implantadas
- ✅ 100% das rotas protegidas
- ✅ LGPD compliance

### UX
- ✅ Responsivo em mobile/tablet/desktop
- ✅ Mensagens de erro claras
- ✅ Loading states em todas as ações

---

## 🚀 Próximos Passos Após MVP

### Versão 1.1 (Pós-MVP)
- [ ] Relatórios em PDF
- [ ] Notificações push
- [ ] Integração WhatsApp
- [ ] Dark mode
- [ ] Multi-idioma

### Versão 2.0
- [ ] App mobile nativo
- [ ] Assinatura digital
- [ ] IA para sugestões
- [ ] Integração prontuários
- [ ] Multi-clínica

---

## 📝 Notas Importantes

1. **Priorize o Checklist 5 Certos** - É o core do produto
2. **Teste em dispositivos reais** - Especialmente scanner QR/Barcode
3. **Comece simples** - MVP não precisa de todas as features
4. **Itere rápido** - Deploy frequente, feedback rápido
5. **Documente** - Cada funcionalidade importante

---

**🎯 Meta Final**: MVP funcional, seguro e pronto para uso real em clínicas.

**⏱️ Tempo Estimado**: 4-6 semanas de desenvolvimento focado.

**👥 Time Recomendado**: 1-2 desenvolvedores full-stack.
