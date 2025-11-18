# Arquitetura do InjectApp

## Visão Geral

O InjectApp é construído usando uma arquitetura moderna de aplicações web, focada em performance, segurança e escalabilidade.

## Stack Tecnológica

### Frontend Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Next.js 14 (App Router)              │
│                                                          │
│  ┌────────────┐  ┌────────────┐  ┌──────────────┐      │
│  │   Pages    │  │ Components │  │  API Routes  │      │
│  │  (Routes)  │  │   (UI)     │  │  (Server)    │      │
│  └────────────┘  └────────────┘  └──────────────┘      │
│         │               │                 │             │
│         └───────────────┴─────────────────┘             │
│                         │                               │
│              ┌──────────▼──────────┐                    │
│              │  State Management   │                    │
│              │  (Zustand + Query)  │                    │
│              └──────────┬──────────┘                    │
└─────────────────────────┼──────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│                    Firebase Backend                      │
│                                                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────┐  │
│  │Firestore │  │   Auth   │  │ Storage  │  │  Funcs │  │
│  └──────────┘  └──────────┘  └──────────┘  └────────┘  │
└─────────────────────────────────────────────────────────┘
```

## Fluxo de Dados

### 1. Autenticação

```
User → Login Form → Firebase Auth → Set User Context → Redirect to Dashboard
```

### 2. CRUD Operations

```
User Action → Component
            ↓
    Validation (Zod Schema)
            ↓
    Firestore Helper Function
            ↓
    Firebase Firestore
            ↓
    Update Local State (React Query)
            ↓
    Audit Log Creation
            ↓
    UI Update
```

### 3. Checklist 5 Certos (Aplicação)

```
1. Scan Patient QR Code → Validate Patient
2. Scan Medicine Barcode → Validate Against Prescription
3. Display Dose → Confirm/Calculate Dilution
4. Display Route → Show Visual Guide
5. Check Time → Validate Therapeutic Window
   ↓
All 5 Validated → Allow Application
   ↓
Record Application → Update Stock → Schedule Next Dose
```

## Estrutura de Dados (Firestore)

### Collections Schema

```typescript
// users
{
  id: string,
  email: string,
  nome: string,
  sobrenome: string,
  role: "admin" | "medico" | "enfermeiro" | "recepcionista",
  // ... outros campos
}

// pacientes
{
  id: string,
  nome: string,
  cpf: string,
  alergias: Array<Alergia>,
  comorbidades: Array<Comorbidade>,
  qrCode: string, // Unique identifier
  // ... outros campos
}

// medicamentos
{
  id: string,
  nome: string,
  categoriaRisco: "baixo" | "medio" | "alto",
  viasAdministracao: Array<ViaAdministracao>,
  medicamentoLASA: boolean,
  // ... outros campos
}

// lotes
{
  id: string,
  medicamentoId: string,
  numeroLote: string,
  dataValidade: Timestamp,
  quantidadeAtual: number,
  alertaValidade: boolean,
  // ... outros campos
}

// aplicacoes
{
  id: string,
  pacienteId: string,
  prescricaoId: string,
  medicamentoId: string,
  loteId: string,
  status: "agendada" | "em_preparacao" | "concluida" | "cancelada",
  checklist: ChecklistCincoC,
  localAplicacao: LocalAplicacao,
  // ... outros campos
}
```

### Indexes (firestore.indexes.json)

```json
{
  "indexes": [
    {
      "collectionGroup": "aplicacoes",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "pacienteId", "order": "ASCENDING" },
        { "fieldPath": "dataAgendada", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "lotes",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "medicamentoId", "order": "ASCENDING" },
        { "fieldPath": "dataValidade", "order": "ASCENDING" }
      ]
    }
  ]
}
```

## Security Rules (Firestore)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }

    function hasRole(role) {
      return isAuthenticated() &&
             get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == role;
    }

    function isAdmin() {
      return hasRole('admin');
    }

    function isMedico() {
      return hasRole('medico');
    }

    function isEnfermeiro() {
      return hasRole('enfermeiro');
    }

    // Users collection
    match /users/{userId} {
      allow read: if isAuthenticated();
      allow write: if isAdmin() || request.auth.uid == userId;
    }

    // Pacientes collection
    match /pacientes/{pacienteId} {
      allow read: if isAuthenticated();
      allow create: if isAuthenticated();
      allow update: if isAuthenticated();
      allow delete: if isAdmin();
    }

    // Medicamentos collection
    match /medicamentos/{medicamentoId} {
      allow read: if isAuthenticated();
      allow write: if isAdmin() || isMedico();
    }

    // Prescricoes collection
    match /prescricoes/{prescricaoId} {
      allow read: if isAuthenticated();
      allow create, update: if isMedico();
      allow delete: if isAdmin() || isMedico();
    }

    // Aplicacoes collection
    match /aplicacoes/{aplicacaoId} {
      allow read: if isAuthenticated();
      allow create, update: if isEnfermeiro() || isMedico();
      allow delete: if isAdmin();
    }

    // Audit logs - read only for admin
    match /logs_auditoria/{logId} {
      allow read: if isAdmin();
      allow write: if false; // Only server-side
    }
  }
}
```

## Component Architecture

### Atomic Design Pattern

```
atoms/
  ├── Button
  ├── Input
  ├── Badge
  └── ...

molecules/
  ├── FormField
  ├── SearchBar
  ├── StatusIndicator
  └── ...

organisms/
  ├── PatientCard
  ├── MedicineTable
  ├── ChecklistForm
  └── ...

templates/
  ├── DashboardLayout
  ├── FormLayout
  └── ...

pages/
  ├── PacientesPage
  ├── EstoquePage
  ├── AplicacoesPage
  └── ...
```

## State Management

### Client State (Zustand)

```typescript
// UI State
interface UIStore {
  sidebarOpen: boolean;
  theme: 'light' | 'dark';
  toggleSidebar: () => void;
}

// User State
interface UserStore {
  user: User | null;
  setUser: (user: User) => void;
  logout: () => void;
}
```

### Server State (TanStack Query)

```typescript
// Fetching
useQuery({
  queryKey: ['pacientes'],
  queryFn: fetchPacientes,
  staleTime: 5 * 60 * 1000, // 5 minutes
});

// Mutations
useMutation({
  mutationFn: createPaciente,
  onSuccess: () => {
    queryClient.invalidateQueries(['pacientes']);
  },
});
```

## Performance Optimizations

### 1. Code Splitting
- Lazy loading de rotas
- Dynamic imports para componentes pesados

### 2. Caching Strategy
```typescript
// React Query configuration
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 min
      cacheTime: 10 * 60 * 1000, // 10 min
      refetchOnWindowFocus: false,
    },
  },
});
```

### 3. Firestore Offline Persistence
```typescript
enableIndexedDbPersistence(db)
  .catch((err) => {
    console.error('Persistence error:', err);
  });
```

### 4. Image Optimization
- Next.js Image component
- WebP format
- Lazy loading

## Security Best Practices

### 1. Input Validation
- Zod schemas em todos os formulários
- Sanitização de inputs
- Validação server-side

### 2. Authentication
- Firebase Auth com tokens JWT
- Refresh tokens automáticos
- Session management

### 3. Authorization
- Role-based access control (RBAC)
- Firestore security rules
- API route protection

### 4. Data Protection
- HTTPS obrigatório
- Criptografia de dados sensíveis
- LGPD compliance

## Monitoring & Logging

### Audit Trail
```typescript
async function createAuditLog(
  userId: string,
  acao: string,
  entidade: string,
  entidadeId: string,
  dadosAnteriores?: object,
  dadosNovos?: object
) {
  // Registra todas as ações críticas
}
```

### Error Tracking
- Console errors em desenvolvimento
- Sentry/LogRocket em produção (recomendado)

## Deployment

### Production Build
```bash
npm run build
npm run start
```

### Environment Variables
```env
NODE_ENV=production
NEXT_PUBLIC_FIREBASE_API_KEY=...
FIREBASE_ADMIN_PROJECT_ID=...
```

### Hosting Options
1. **Vercel** (Recomendado para Next.js)
2. **Firebase Hosting**
3. **AWS Amplify**
4. **Netlify**

## Escalabilidade

### Horizontal Scaling
- Serverless architecture (Firebase Functions)
- CDN para assets estáticos
- Database indexes otimizados

### Vertical Scaling
- Upgrade do plano Firebase conforme necessário
- Sharding de collections grandes
- Lazy loading de dados

## Backup & Recovery

### Firestore Backups
```bash
gcloud firestore export gs://[BUCKET_NAME]
```

### Disaster Recovery
- Backups diários automáticos
- Restore process documentado
- Testes periódicos de recovery
