# 🚀 Guia Rápido de Início - InjectApp

## Bem-vindo ao InjectApp!

Este guia vai te levar de **zero a um sistema funcionando** em menos de 10 minutos.

## ✅ Pré-requisitos

Antes de começar, certifique-se de ter instalado:

- ✅ **Node.js 18+** - [Download aqui](https://nodejs.org/)
- ✅ **npm 9+** (vem com o Node.js)
- ✅ **Git** - [Download aqui](https://git-scm.com/)
- ✅ **Conta Google** (para Firebase)
- ✅ **Editor de código** (recomendamos VS Code)

## 🎯 Instalação Rápida (5 minutos)

### Passo 1: Clone ou extraia o projeto

```bash
cd InjectAPP
```

### Passo 2: Instale as dependências

```bash
npm install
```

**⏱️ Isso pode levar 2-3 minutos na primeira vez.**

### Passo 3: Configure o Firebase

#### 3.1 Crie um projeto Firebase

1. Acesse [Firebase Console](https://console.firebase.google.com/)
2. Clique em "Adicionar projeto"
3. Nome: `injectapp-dev` (ou o nome que preferir)
4. Desabilite Google Analytics (não necessário agora)
5. Clique em "Criar projeto"

#### 3.2 Ative os serviços necessários

No menu lateral do Firebase Console:

**Authentication:**
1. Vá em "Authentication" → "Get Started"
2. Ative "Email/Password"

**Firestore Database:**
1. Vá em "Firestore Database" → "Create Database"
2. Selecione "Start in test mode" (temporário)
3. Escolha a região `us-east1` (ou mais próxima)

**Storage:**
1. Vá em "Storage" → "Get Started"
2. Use as regras padrão de segurança
3. Escolha a mesma região do Firestore

#### 3.3 Obtenha as credenciais

1. Vá em "Project Settings" (ícone de engrenagem)
2. Em "Your apps", clique em `</>`  (Web)
3. Registre o app: nome `InjectApp Web`
4. **Copie as credenciais** que aparecem

#### 3.4 Configure as variáveis de ambiente

1. Copie o arquivo de exemplo:
```bash
cp .env.example .env.local
```

2. Abra `.env.local` e preencha com suas credenciais:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=seu-projeto.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=seu-projeto
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=seu-projeto.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123

NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development
```

### Passo 4: Inicie o servidor

```bash
npm run dev
```

**🎉 Pronto!** Acesse [http://localhost:3000](http://localhost:3000)

## 🎨 Primeiro Acesso

Você verá a página inicial do InjectApp com:
- Apresentação do sistema
- Cards com as principais funcionalidades
- Botão para fazer login

### Criar Primeiro Usuário

Como ainda não temos usuários, você precisará criar um via Firebase Console:

1. Vá em Firebase Console → Authentication → Users
2. Clique em "Add User"
3. Email: `admin@injectapp.com`
4. Senha: `Admin123!`
5. Clique em "Add User"

Depois, crie o documento do usuário no Firestore:

1. Vá em Firestore Database
2. Crie uma collection `users`
3. Adicione um documento com o **mesmo UID** do usuário criado
4. Campos:
```json
{
  "email": "admin@injectapp.com",
  "nome": "Admin",
  "sobrenome": "Sistema",
  "role": "admin",
  "ativo": true,
  "cpf": "00000000000",
  "telefone": "11999999999",
  "createdAt": [timestamp atual],
  "updatedAt": [timestamp atual]
}
```

**Importante:** O ID do documento deve ser o mesmo UID do usuário no Authentication!

## 🛠️ Próximos Passos de Desenvolvimento

Agora que está tudo configurado, você pode começar a desenvolver:

### 1. Implementar Autenticação (Prioridade 1)

```bash
# Criar página de login
src/app/auth/login/page.tsx

# Criar contexto de autenticação
src/contexts/AuthContext.tsx

# Criar hook de autenticação
src/hooks/useAuth.ts
```

### 2. Criar Dashboard (Prioridade 2)

```bash
# Layout do dashboard
src/app/dashboard/layout.tsx

# Página principal
src/app/dashboard/page.tsx

# Componentes
src/components/layout/Sidebar.tsx
src/components/layout/Header.tsx
```

### 3. Módulo de Pacientes (Prioridade 3)

```bash
# CRUD de pacientes
src/app/pacientes/page.tsx
src/app/pacientes/[id]/page.tsx
src/app/pacientes/novo/page.tsx

# Componentes
src/components/modules/pacientes/PacienteForm.tsx
src/components/modules/pacientes/PacienteCard.tsx
```

## 📚 Documentação Completa

Para entender melhor o projeto, leia:

1. **README.md** - Visão geral e features
2. **ARCHITECTURE.md** - Arquitetura técnica detalhada
3. **DEVELOPMENT.md** - Guia completo de desenvolvimento
4. **PROJECT_SUMMARY.md** - Resumo executivo

## 🐛 Solução de Problemas Comuns

### "Firebase not initialized"
**Solução:** Verifique se todas as variáveis de ambiente em `.env.local` estão preenchidas corretamente.

### "Permission denied" no Firestore
**Solução:**
1. Vá em Firestore → Rules
2. Temporariamente use (apenas em desenvolvimento):
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```
3. Depois implemente as regras de segurança corretas do arquivo `firestore.rules`

### "Module not found"
**Solução:**
```bash
rm -rf node_modules
rm package-lock.json
npm install
```

### Servidor não inicia
**Solução:**
```bash
# Limpe o cache do Next.js
rm -rf .next
npm run dev
```

### Porta 3000 já em uso
**Solução:**
```bash
# Use outra porta
PORT=3001 npm run dev
```

## 🎓 Recursos de Aprendizado

### Next.js
- [Documentação Oficial](https://nextjs.org/docs)
- [Learn Next.js](https://nextjs.org/learn)

### Firebase
- [Documentação](https://firebase.google.com/docs)
- [Firestore Quickstart](https://firebase.google.com/docs/firestore/quickstart)

### TypeScript
- [Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)
- [React + TypeScript Cheatsheet](https://react-typescript-cheatsheet.netlify.app/)

### Tailwind CSS
- [Documentação](https://tailwindcss.com/docs)
- [UI Components (shadcn)](https://ui.shadcn.com/)

## 📞 Ajuda

Se encontrar problemas:

1. **Verifique a documentação** acima
2. **Console do navegador** - F12 para ver erros
3. **Terminal** - Veja logs do servidor
4. **Firebase Console** - Verifique configurações

## ✨ Dicas Pro

### VS Code Extensions Recomendadas

Instale estas extensões para melhor experiência de desenvolvimento:

1. **ES7+ React/Redux/React-Native snippets**
2. **Tailwind CSS IntelliSense**
3. **Prettier - Code formatter**
4. **ESLint**
5. **Firebase**
6. **Path Intellisense**

### Atalhos Úteis

```bash
# Type check (verifica erros TypeScript)
npm run type-check

# Lint (verifica padrões de código)
npm run lint

# Format (formata todo o código)
npm run format

# Build de produção (testa antes de deploy)
npm run build
```

### Firebase Emulators (Desenvolvimento Local)

Para desenvolver sem consumir quota do Firebase:

```bash
# Instale Firebase CLI globalmente
npm install -g firebase-tools

# Login no Firebase
firebase login

# Inicie os emulators
npm run firebase:emulators
```

Acesse a UI dos emuladores em: http://localhost:4000

## 🎯 Checklist de Configuração

- [ ] Node.js instalado
- [ ] Projeto clonado/extraído
- [ ] `npm install` executado
- [ ] Projeto Firebase criado
- [ ] Authentication ativado
- [ ] Firestore criado
- [ ] Storage criado
- [ ] `.env.local` configurado
- [ ] Primeiro usuário admin criado
- [ ] Servidor iniciado (`npm run dev`)
- [ ] Página abrindo em localhost:3000

**Quando todos os itens estiverem marcados, você está pronto para começar! 🚀**

---

**Dúvidas?** Consulte os outros arquivos de documentação ou abra uma issue no GitHub.

**Boa sorte com o desenvolvimento!** 💪
