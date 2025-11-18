# InjectApp - Sistema de Gestão de Injetáveis

Sistema completo para gestão segura e eficiente de medicamentos injetáveis em clínicas e consultórios médicos.

## 📋 Sobre o Projeto

O **InjectApp** é uma solução moderna desenvolvida para garantir a **segurança** e **eficiência** na administração de medicamentos injetáveis. O sistema implementa as melhores práticas médicas, incluindo o **Checklist dos 5 Certos**, rastreabilidade completa de medicamentos e gestão inteligente de estoque.

### Principais Funcionalidades

#### 🏥 Módulo 1: Gestão de Pacientes e Prescrições
- **Cadastro Completo**: Dados demográficos, foto, alergias conhecidas e comorbidades
- **Prescrição Eletrônica**: Campos obrigatórios para fármaco, dose, via, frequência e duração
- **Protocolos de Tratamento**: Templates para tratamentos comuns (ex: Mounjaro, Ozempic)
- **Histórico Unificado**: Todas as aplicações realizadas com rastreabilidade completa
- **Alertas de Segurança**: Detecção automática de alergias e interações medicamentosas

#### 📦 Módulo 2: Controle de Estoque Inteligente
- **Código de Barras**: Cadastro rápido via câmera do dispositivo
- **Rastreabilidade por Lote**: Registro obrigatório de lote e validade
- **Alertas de Validade**: Notificações automáticas para produtos próximos ao vencimento
- **Controle de Temperatura**: Monitoramento e alertas de desvios
- **Estoque Mínimo**: Alertas automáticos para reposição
- **Medicamentos LASA**: Identificação visual para medicamentos parecidos

#### ✅ Módulo 3: Preparo e Administração Segura (5 Certos)
1. **Paciente Certo**: Confirmação via QR Code ou verificação dupla
2. **Medicamento Certo**: Leitura obrigatória de código de barras
3. **Dose Certa**: Calculadora de diluição integrada
4. **Via Certa**: Suporte visual para técnica correta
5. **Hora Certa**: Verificação de janela terapêutica

- **Mapa Corporal**: Registro visual do local da aplicação
- **Dupla Checagem**: Configurável para medicamentos de alto risco
- **Acesso à Bula**: Link direto para informações do medicamento

#### 📅 Módulo 4: Pós-Aplicação e Acompanhamento
- **Registro de Eventos Adversos**: Formulário padronizado com fotos
- **Agendamento Automatizado**: Sugestão da próxima dose baseada no protocolo
- **Comunicação com Paciente**: Lembretes automáticos e orientações

#### 📊 Módulo 5: Gestão e Relatórios
- **Dashboard Gerencial**: Métricas em tempo real
- **Relatórios de Consumo**: Análise de utilização de medicamentos
- **Relatórios de Segurança**: Consolidação de eventos adversos
- **Log de Auditoria**: Rastreabilidade completa de todas as ações

#### 🔒 Módulo 6: Infraestrutura e Segurança
- **Perfis de Acesso**: Admin, Médico, Enfermeiro, Recepcionista
- **LGPD Compliant**: Criptografia e segurança de dados
- **Modo Offline**: Sincronização automática quando online
- **Integração via API**: Compatível com prontuários eletrônicos

## 🚀 Tecnologias

### Frontend
- **Next.js 14+** (App Router)
- **React 18**
- **TypeScript**
- **Tailwind CSS**
- **Shadcn/ui** (componentes)

### Backend & Database
- **Firebase** (Firestore, Auth, Storage, Functions)
- **Zod** (validação de schemas)
- **React Hook Form** (formulários)

### Bibliotecas Principais
- **TanStack Query** (gerenciamento de estado servidor)
- **Zustand** (gerenciamento de estado cliente)
- **date-fns** (manipulação de datas)
- **html5-qrcode** (leitura QR Code)
- **qrcode.react** (geração QR Code)
- **Recharts** (gráficos e dashboards)
- **Lucide React** (ícones)

## 📁 Estrutura do Projeto

```
InjectAPP/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── auth/              # Páginas de autenticação
│   │   ├── dashboard/         # Dashboard principal
│   │   ├── pacientes/         # Gestão de pacientes
│   │   ├── estoque/           # Controle de estoque
│   │   ├── aplicacoes/        # Aplicações de injetáveis
│   │   ├── relatorios/        # Relatórios e dashboards
│   │   ├── layout.tsx         # Layout principal
│   │   └── page.tsx           # Página inicial
│   │
│   ├── components/            # Componentes React
│   │   ├── ui/               # Componentes base (shadcn)
│   │   ├── forms/            # Formulários
│   │   ├── layout/           # Componentes de layout
│   │   └── modules/          # Componentes específicos por módulo
│   │
│   ├── lib/                   # Bibliotecas e utilidades
│   │   ├── firebase/         # Configuração e helpers Firebase
│   │   ├── validations/      # Schemas de validação (Zod)
│   │   └── utils.ts          # Funções utilitárias
│   │
│   ├── hooks/                 # Custom React Hooks
│   ├── store/                 # Zustand stores
│   ├── types/                 # TypeScript types
│   ├── config/                # Configurações
│   └── styles/                # Estilos globais
│
├── public/                    # Arquivos públicos
│   ├── icons/                # Ícones
│   └── images/               # Imagens
│
├── .env.example              # Exemplo de variáveis de ambiente
├── firebase.json             # Configuração Firebase
├── firestore.rules           # Regras de segurança Firestore
├── next.config.mjs           # Configuração Next.js
├── tailwind.config.ts        # Configuração Tailwind
└── tsconfig.json             # Configuração TypeScript
```

## 🛠️ Instalação e Configuração

### Pré-requisitos

- Node.js 18+
- npm 9+
- Conta Firebase (plano Blaze recomendado)

### Passo a Passo

1. **Clone o repositório**
```bash
git clone <repository-url>
cd InjectAPP
```

2. **Instale as dependências**
```bash
npm install
```

3. **Configure o Firebase**

- Acesse o [Firebase Console](https://console.firebase.google.com/)
- Crie um novo projeto
- Ative os serviços:
  - Authentication (Email/Password)
  - Firestore Database
  - Storage
  - Cloud Functions

4. **Configure as variáveis de ambiente**

Copie o arquivo `.env.example` para `.env.local`:

```bash
cp .env.example .env.local
```

Preencha com suas credenciais do Firebase:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

5. **Inicie o servidor de desenvolvimento**

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000)

## 📝 Scripts Disponíveis

```bash
npm run dev          # Inicia servidor de desenvolvimento
npm run build        # Build de produção
npm run start        # Inicia servidor de produção
npm run lint         # Executa ESLint
npm run type-check   # Verifica tipos TypeScript
npm run format       # Formata código com Prettier
```

## 🔐 Segurança e Conformidade

### LGPD
- Todos os dados pessoais são criptografados
- Logs de auditoria para todas as ações
- Consentimento explícito para tratamento de dados
- Direito ao esquecimento implementado

### Boas Práticas Médicas
- Implementação do protocolo "5 Certos"
- Rastreabilidade completa de medicamentos
- Alertas de segurança automáticos
- Dupla checagem para medicamentos de alto risco

### Segurança da Aplicação
- Autenticação Firebase
- Regras de segurança Firestore
- Validação de dados com Zod
- Headers de segurança configurados
- HTTPS obrigatório em produção

## 📱 PWA (Progressive Web App)

O InjectApp pode ser instalado como um aplicativo nativo em dispositivos móveis:

- **Modo Offline**: Funciona sem conexão com sincronização automática
- **Push Notifications**: Lembretes e alertas
- **Acesso à Câmera**: Para QR Code e código de barras
- **Responsivo**: Interface adaptada para mobile e desktop

## 🎯 Roadmap

### Fase 1 - MVP (Atual)
- ✅ Gestão de Pacientes
- ✅ Prescrições Eletrônicas
- ✅ Controle de Estoque
- ✅ Checklist 5 Certos
- ✅ Dashboard Básico

### Fase 2 - Expansão
- [ ] Integração com WhatsApp
- [ ] Assinatura Digital de Prescrições
- [ ] Relatórios Avançados
- [ ] Integração com Prontuários
- [ ] App Mobile Nativo (React Native)

### Fase 3 - IA e Automação
- [ ] Sugestões de Dose com IA
- [ ] Detecção de Padrões em Eventos Adversos
- [ ] Previsão de Demanda de Estoque
- [ ] Assistente Virtual para Dúvidas

## 🤝 Contribuindo

Contribuições são bem-vindas! Para contribuir:

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/MinhaFeature`)
3. Commit suas mudanças (`git commit -m 'Adiciona MinhaFeature'`)
4. Push para a branch (`git push origin feature/MinhaFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto é proprietário. Todos os direitos reservados.

## 👥 Suporte

Para suporte e dúvidas:
- Email: suporte@injectapp.com
- Documentação: [docs.injectapp.com](https://docs.injectapp.com)

---

**Desenvolvido com ❤️ para profissionais da saúde**
