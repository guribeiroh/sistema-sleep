# Guia de Resolução de Problemas - InjectAPP

## Problemas de Autenticação e Permissões

### Erro: "Missing or insufficient permissions"

Este erro ocorre quando o documento do usuário não existe no Firestore ou está incompleto.

#### Solução Rápida:

```bash
npm run verify-admin
```

Este script irá:
1. Fazer login com o usuário admin
2. Verificar se o documento existe no Firestore
3. Criar ou atualizar o documento com todos os campos necessários
4. Validar que todos os campos obrigatórios estão presentes

#### Solução Manual:

1. Abra o Firebase Console
2. Vá para Firestore Database
3. Procure a coleção `users`
4. Verifique se existe um documento com o UID do seu usuário
5. O documento DEVE conter os seguintes campos:
   - `email` (string)
   - `nome` (string)
   - `sobrenome` (string)
   - `cpf` (string)
   - `role` (string: "admin", "medico", "enfermeiro", ou "recepcionista")
   - `telefone` (string)
   - `ativo` (boolean: true)
   - `createdAt` (timestamp)
   - `updatedAt` (timestamp)

### Erro: "Perfil de usuário não encontrado no sistema"

Isso significa que o usuário existe no Firebase Authentication, mas não tem documento no Firestore.

#### Solução:

```bash
npm run verify-admin
```

ou

```bash
npm run setup-admin
```

### Erro: "ERRO DE PERMISSÃO: Verifique se o documento existe..."

Este erro aparece no console do navegador quando as regras do Firestore bloqueiam o acesso.

#### Causas Comuns:

1. **Documento do usuário não existe**: Execute `npm run verify-admin`
2. **Campo `ativo` é `false`**: Um admin precisa ativar o usuário
3. **Campo `role` inválido**: Deve ser: "admin", "medico", "enfermeiro", ou "recepcionista"
4. **Regras do Firestore desatualizadas**: Faça deploy das regras

#### Para fazer deploy das regras:

```bash
firebase deploy --only firestore:rules
```

## Scripts Disponíveis

### `npm run create-admin`
Cria um novo usuário admin no Firebase Authentication E no Firestore.

**Quando usar:** Primeira configuração do sistema ou criar novo admin.

### `npm run setup-admin`
Adiciona o documento do admin no Firestore (usuário já deve existir no Authentication).

**Quando usar:** Admin existe no Authentication mas não no Firestore.

### `npm run verify-admin`
Verifica e corrige o documento do admin no Firestore.

**Quando usar:** Problemas de permissão ou documento incompleto.

## Problemas com Firestore Rules

### Erro: "get() evaluation failed"

Isso ocorre quando as regras tentam acessar um documento que não existe.

#### Solução:

As novas regras em `firestore.rules` incluem validação com `userDocExists()` que previne este erro.

Para aplicar:
```bash
firebase deploy --only firestore:rules
```

### Como verificar se as regras estão corretas:

1. Abra o Firebase Console
2. Vá para Firestore Database > Rules
3. As regras devem incluir a função `userDocExists()`
4. Data da última modificação deve ser recente

## Estrutura de Dados

### Documento User (coleção: `users`)

```typescript
{
  id: string                    // UID do Firebase Auth
  email: string                 // Email do usuário
  nome: string                  // Primeiro nome
  sobrenome: string            // Sobrenome
  cpf: string                  // CPF (11 dígitos)
  role: "admin" | "medico" | "enfermeiro" | "recepcionista"
  telefone: string             // Telefone com DDD
  crm?: string                 // Opcional - para médicos
  coren?: string               // Opcional - para enfermeiros
  foto?: string                // Opcional - URL da foto
  ativo: boolean               // DEVE ser true para acesso
  createdAt: Timestamp         // Data de criação
  updatedAt: Timestamp         // Data de atualização
}
```

## Checklist de Verificação

Ao encontrar problemas de permissão, verifique:

- [ ] Usuário existe no Firebase Authentication?
- [ ] Documento existe na coleção `users` no Firestore?
- [ ] Documento contém todos os campos obrigatórios?
- [ ] Campo `ativo` é `true`?
- [ ] Campo `role` tem valor válido?
- [ ] Regras do Firestore estão atualizadas?
- [ ] Console do navegador mostra erros específicos?

## Logs Úteis

O sistema agora inclui logs detalhados. Abra o Console do navegador (F12) e procure por:

- ✅ Mensagens de sucesso em verde
- ⚠️ Avisos em amarelo
- ❌ Erros em vermelho

### Exemplo de logs:

```
Documento do usuário não existe no Firestore: xyz123
ERRO DE PERMISSÃO: Verifique se o documento existe e se as regras do Firestore estão corretas
Documento do usuário está incompleto: {hasEmail: true, hasNome: true, hasRole: false, hasAtivo: true}
```

## Contato e Suporte

Se após seguir este guia o problema persistir:

1. Capture o log completo do console (F12)
2. Capture o erro exato que aparece
3. Verifique se executou `npm run verify-admin`
4. Verifique se fez deploy das regras atualizadas

## Mudanças nas Regras do Firestore

### O que foi corrigido:

1. **Adicionada função `userDocExists()`**: Previne erros ao verificar documentos inexistentes
2. **Validação de dados**: `isValidUserData()` garante campos obrigatórios
3. **Melhor tratamento de primeiro acesso**: Admin pode criar seu próprio documento
4. **Logs detalhados**: Erros específicos para facilitar diagnóstico
5. **Permissões granulares**: Usuários podem atualizar dados básicos (exceto role e ativo)

### Principais funções das regras:

- `isAuthenticated()`: Verifica se usuário está logado
- `userDocExists()`: Verifica se documento existe (evita erros)
- `getUserData()`: Busca dados do usuário com segurança
- `hasRole(role)`: Verifica role específica
- `isActive()`: Verifica se usuário está ativo
- `isValidUserData()`: Valida estrutura de dados
