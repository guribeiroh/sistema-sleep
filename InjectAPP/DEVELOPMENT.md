# Guia de Desenvolvimento - InjectApp

## Começando o Desenvolvimento

### Setup Inicial

1. **Instale as dependências**
```bash
npm install
```

2. **Configure o Firebase**
   - Crie um projeto no [Firebase Console](https://console.firebase.google.com/)
   - Copie `.env.example` para `.env.local`
   - Preencha as credenciais do Firebase

3. **Inicie os emuladores do Firebase (opcional mas recomendado)**
```bash
npm run firebase:emulators
```

4. **Inicie o servidor de desenvolvimento**
```bash
npm run dev
```

## Estrutura de Desenvolvimento

### Criando um Novo Módulo

Exemplo: Criar módulo de "Relatórios"

1. **Crie a estrutura de pastas**
```
src/app/relatorios/
├── page.tsx                    # Página principal
├── [id]/
│   └── page.tsx               # Página de detalhes
└── components/
    ├── RelatorioCard.tsx
    └── RelatorioForm.tsx
```

2. **Crie os tipos necessários** em `src/types/index.ts`

3. **Crie validações** em `src/lib/validations/schemas.ts`

4. **Crie hooks personalizados** em `src/hooks/`

### Padrão de Desenvolvimento de Features

#### 1. Tipos e Interfaces
```typescript
// src/types/index.ts
export interface NovaEntidade {
  id: string;
  campo1: string;
  campo2: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

#### 2. Schema de Validação
```typescript
// src/lib/validations/schemas.ts
export const novaEntidadeSchema = z.object({
  campo1: z.string().min(1, "Campo obrigatório"),
  campo2: z.number().min(0),
});

export type NovaEntidadeInput = z.infer<typeof novaEntidadeSchema>;
```

#### 3. Helpers do Firestore
```typescript
// src/lib/firebase/firestore-helpers.ts
export async function getNovaEntidade(id: string) {
  return getDocument<NovaEntidade>(COLLECTIONS.NOVA_ENTIDADE, id);
}

export async function createNovaEntidade(data: NovaEntidadeInput) {
  return createDocument(COLLECTIONS.NOVA_ENTIDADE, data);
}
```

#### 4. Custom Hook
```typescript
// src/hooks/useNovaEntidade.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export function useNovaEntidade(id: string) {
  return useQuery({
    queryKey: ['nova-entidade', id],
    queryFn: () => getNovaEntidade(id),
  });
}

export function useCreateNovaEntidade() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createNovaEntidade,
    onSuccess: () => {
      queryClient.invalidateQueries(['nova-entidade']);
    },
  });
}
```

#### 5. Componente de Formulário
```typescript
// src/components/forms/NovaEntidadeForm.tsx
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { novaEntidadeSchema, NovaEntidadeInput } from '@/lib/validations/schemas';
import { useCreateNovaEntidade } from '@/hooks/useNovaEntidade';

export function NovaEntidadeForm() {
  const { register, handleSubmit, formState: { errors } } = useForm<NovaEntidadeInput>({
    resolver: zodResolver(novaEntidadeSchema),
  });

  const createMutation = useCreateNovaEntidade();

  const onSubmit = async (data: NovaEntidadeInput) => {
    await createMutation.mutateAsync(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {/* Campos do formulário */}
    </form>
  );
}
```

## Boas Práticas

### 1. TypeScript
- **Sempre** tipifique suas funções e componentes
- Use `interface` para objetos públicos
- Use `type` para unions e aliases
- Evite `any` - use `unknown` quando necessário

### 2. React
- Use **Server Components** por padrão
- Use **'use client'** apenas quando necessário (hooks, eventos, etc.)
- Componentes pequenos e focados (Single Responsibility)
- Extraia lógica complexa para custom hooks

### 3. Formulários
- Sempre use `react-hook-form` + `zod`
- Validação client-side E server-side
- Feedback de erro claro e em português

### 4. Estado
- **Server State**: React Query (dados do Firebase)
- **Client State**: Zustand (UI state, preferências)
- **Local State**: useState (estado de componente)

### 5. Segurança
```typescript
// ❌ NÃO FAÇA
const userInput = request.body.name; // Sem validação
db.collection('users').doc(userInput).set({...});

// ✅ FAÇA
const validatedData = userSchema.parse(request.body);
await createUser(validatedData);
```

### 6. Performance
- Use `React.memo()` para componentes pesados
- Use `useMemo()` e `useCallback()` com cuidado
- Lazy load componentes pesados
- Otimize queries do Firestore

### 7. Acessibilidade
- Use elementos semânticos HTML
- Labels em todos os inputs
- Navegação por teclado
- Contraste adequado de cores

## Comandos Úteis

```bash
# Desenvolvimento
npm run dev                    # Inicia servidor dev
npm run build                  # Build de produção
npm run start                  # Inicia servidor produção

# Qualidade de Código
npm run lint                   # ESLint
npm run type-check             # TypeScript check
npm run format                 # Prettier

# Firebase
npm run firebase:emulators     # Inicia emuladores
firebase deploy                # Deploy para produção
firebase deploy --only firestore:rules  # Deploy só das regras
```

## Debugging

### React Query DevTools
```typescript
// src/app/layout.tsx
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

// Adicione dentro do QueryClientProvider
<ReactQueryDevtools initialIsOpen={false} />
```

### Firebase Emulator UI
```
http://localhost:4000
```

### Next.js DevTools
- Use React DevTools Extension
- Console do navegador
- Network tab para requisições

## Testes (Futuro)

### Estrutura de Testes
```
__tests__/
├── unit/
│   ├── utils.test.ts
│   └── validations.test.ts
├── integration/
│   └── auth.test.ts
└── e2e/
    └── aplicacao-flow.test.ts
```

### Ferramentas Recomendadas
- **Jest**: Testes unitários
- **React Testing Library**: Testes de componentes
- **Cypress**: Testes E2E
- **Firebase Emulators**: Testes de integração

## Git Workflow

### Branches
```
main           # Produção
develop        # Desenvolvimento
feature/nome   # Features
bugfix/nome    # Correções
hotfix/nome    # Correções urgentes
```

### Commits
Use Conventional Commits:
```bash
feat: adiciona módulo de relatórios
fix: corrige validação de CPF
docs: atualiza README
style: formata código com prettier
refactor: reorganiza estrutura de pastas
test: adiciona testes para validações
chore: atualiza dependências
```

### Pull Requests
1. Crie uma branch a partir de `develop`
2. Desenvolva a feature
3. Teste localmente
4. Abra PR para `develop`
5. Code review
6. Merge

## Troubleshooting

### Erro: "Firebase not initialized"
```typescript
// Verifique se as variáveis de ambiente estão configuradas
console.log(process.env.NEXT_PUBLIC_FIREBASE_API_KEY);
```

### Erro: "Permission denied" no Firestore
```typescript
// Verifique as regras de segurança em firestore.rules
// Verifique se o usuário está autenticado
// Verifique se o usuário tem o role correto
```

### Erro: "Module not found"
```bash
# Limpe o cache e reinstale
rm -rf node_modules .next
npm install
```

### Build Error
```bash
# Type check primeiro
npm run type-check

# Se persistir, limpe e rebuilde
rm -rf .next
npm run build
```

## Recursos Úteis

### Documentação
- [Next.js Docs](https://nextjs.org/docs)
- [Firebase Docs](https://firebase.google.com/docs)
- [React Query Docs](https://tanstack.com/query/latest)
- [Zod Docs](https://zod.dev/)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)

### Ferramentas
- [Firebase Console](https://console.firebase.google.com/)
- [Vercel Dashboard](https://vercel.com/dashboard)
- [shadcn/ui Components](https://ui.shadcn.com/)

### Comunidades
- [Next.js Discord](https://nextjs.org/discord)
- [Firebase Community](https://firebase.google.com/community)
- [React Brasil](https://react.dev.br/)

## Próximos Passos

### MVP (Prioridade Alta)
1. [ ] Implementar autenticação completa
2. [ ] CRUD de Pacientes
3. [ ] CRUD de Medicamentos
4. [ ] CRUD de Estoque/Lotes
5. [ ] Fluxo de Prescrição
6. [ ] Fluxo de Aplicação com Checklist 5 Certos
7. [ ] Dashboard básico

### Features Avançadas (Fase 2)
1. [ ] Mapa corporal interativo
2. [ ] Scanner de código de barras
3. [ ] Scanner de QR Code
4. [ ] Geração de relatórios PDF
5. [ ] Notificações push
6. [ ] Integração WhatsApp
7. [ ] Assinatura digital

### Melhorias (Fase 3)
1. [ ] Dark mode
2. [ ] Internacionalização (i18n)
3. [ ] Testes automatizados
4. [ ] CI/CD pipeline
5. [ ] Monitoramento de erros (Sentry)
6. [ ] Analytics
7. [ ] Performance monitoring
