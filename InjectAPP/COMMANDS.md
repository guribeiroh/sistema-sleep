# 🚀 Comandos Úteis - InjectApp

## 📦 Instalação e Setup

```bash
# Instalar dependências
npm install

# Copiar variáveis de ambiente
cp .env.example .env.local

# Verificar versões
node --version        # Deve ser 18+
npm --version         # Deve ser 9+
```

## 🔥 Desenvolvimento

```bash
# Iniciar servidor de desenvolvimento (porta 3000)
npm run dev

# Iniciar em porta diferente
PORT=3001 npm run dev

# Build de produção
npm run build

# Iniciar servidor de produção
npm run start

# Verificar tipos TypeScript
npm run type-check

# Lint (verificar padrões de código)
npm run lint

# Formatar código com Prettier
npm run format
```

## 🔥 Firebase

### Instalação do Firebase CLI

```bash
# Instalar globalmente
npm install -g firebase-tools

# Verificar instalação
firebase --version

# Login no Firebase
firebase login

# Listar projetos
firebase projects:list
```

### Emulators (Desenvolvimento Local)

```bash
# Iniciar todos os emulators
npm run firebase:emulators
# ou
firebase emulators:start

# UI dos emulators
# http://localhost:4000

# Iniciar emulators específicos
firebase emulators:start --only firestore
firebase emulators:start --only auth,firestore
```

### Deploy

```bash
# Deploy completo
firebase deploy

# Deploy apenas hosting
firebase deploy --only hosting

# Deploy apenas regras do Firestore
firebase deploy --only firestore:rules

# Deploy apenas índices do Firestore
firebase deploy --only firestore:indexes

# Deploy apenas regras do Storage
firebase deploy --only storage

# Deploy apenas functions
firebase deploy --only functions
```

### Firestore

```bash
# Backup do Firestore
firebase firestore:export gs://[BUCKET_NAME]/backups/$(date +%Y%m%d)

# Restore do Firestore
firebase firestore:import gs://[BUCKET_NAME]/backups/20240101

# Deletar todos os documentos (CUIDADO!)
firebase firestore:delete --all-collections
```

## 🔍 Debugging e Logs

```bash
# Logs do Firebase Functions
firebase functions:log

# Logs em tempo real
firebase functions:log --only funcaoNome

# Logs do deploy
firebase deploy --debug
```

## 🧪 Testing (Quando implementado)

```bash
# Executar todos os testes
npm test

# Testes em modo watch
npm run test:watch

# Testes com coverage
npm run test:coverage

# Testes E2E
npm run test:e2e
```

## 📦 Dependências

```bash
# Adicionar nova dependência
npm install nome-do-pacote

# Adicionar dependência de desenvolvimento
npm install --save-dev nome-do-pacote

# Atualizar dependências
npm update

# Verificar dependências desatualizadas
npm outdated

# Limpar cache do npm
npm cache clean --force

# Reinstalar node_modules
rm -rf node_modules package-lock.json
npm install
```

## 🧹 Limpeza

```bash
# Limpar cache do Next.js
rm -rf .next

# Limpar build
rm -rf out

# Limpar tudo e reinstalar
rm -rf node_modules .next out package-lock.json
npm install
```

## 🔧 Git

```bash
# Inicializar repositório (se necessário)
git init

# Adicionar remote
git remote add origin <url-do-repositorio>

# Status
git status

# Adicionar arquivos
git add .

# Commit
git commit -m "feat: adiciona nova funcionalidade"

# Push
git push origin main

# Pull
git pull origin main

# Criar nova branch
git checkout -b feature/nome-da-feature

# Voltar para main
git checkout main

# Merge
git merge feature/nome-da-feature

# Ver histórico
git log --oneline
```

## 📊 Análise de Código

```bash
# Analisar bundle size
npm run build
# Depois verificar .next/analyze

# Verificar performance
npm run lighthouse
```

## 🌐 Deployment (Vercel)

```bash
# Instalar Vercel CLI
npm install -g vercel

# Login na Vercel
vercel login

# Deploy
vercel

# Deploy para produção
vercel --prod

# Ver logs
vercel logs
```

## 🔐 Segurança

```bash
# Verificar vulnerabilidades
npm audit

# Corrigir vulnerabilidades automaticamente
npm audit fix

# Corrigir forçadamente (cuidado!)
npm audit fix --force
```

## 💾 Database (Firestore)

### Comandos úteis no Firebase Console

```javascript
// No console do Firestore (browser):

// Buscar todos os pacientes ativos
db.collection('pacientes').where('ativo', '==', true).get()

// Buscar lotes próximos ao vencimento
const dataLimite = new Date();
dataLimite.setDate(dataLimite.getDate() + 30);
db.collection('lotes')
  .where('dataValidade', '<=', dataLimite)
  .where('quantidadeAtual', '>', 0)
  .get()

// Contar documentos
db.collection('pacientes').get().then(snap => console.log(snap.size))
```

## 🎨 UI/UX

```bash
# Adicionar novo componente shadcn/ui
npx shadcn-ui@latest add button
npx shadcn-ui@latest add input
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add dropdown-menu

# Ver componentes disponíveis
npx shadcn-ui@latest add
```

## 📱 PWA

```bash
# Gerar ícones PWA (usando um gerador online)
# https://realfavicongenerator.net/

# Testar PWA localmente
# Build de produção primeiro
npm run build
npm run start

# Depois abra Chrome DevTools > Application > Service Workers
```

## 🔢 Variáveis de Ambiente

```bash
# Desenvolvimento
.env.local

# Staging
.env.staging

# Produção
.env.production

# Ver variáveis carregadas (dev)
echo $NEXT_PUBLIC_FIREBASE_API_KEY
```

## 🚀 Checklist de Deploy

### Antes do Deploy

```bash
# 1. Type check
npm run type-check

# 2. Lint
npm run lint

# 3. Build
npm run build

# 4. Testar build localmente
npm run start

# 5. Verificar .env.production
cat .env.production
```

### Deploy para Produção

```bash
# Firebase
firebase deploy --only hosting

# ou Vercel
vercel --prod
```

### Após Deploy

```bash
# 1. Verificar site no ar
curl https://seu-dominio.com

# 2. Testar funcionalidades críticas
# - Login
# - CRUD básico
# - Checklist 5 Certos

# 3. Verificar logs
firebase functions:log
# ou
vercel logs
```

## 🆘 Comandos de Emergência

```bash
# Site fora do ar - rollback
firebase hosting:rollback

# Restaurar banco de dados
firebase firestore:import gs://bucket/backup-date

# Resetar projeto local
git reset --hard HEAD
npm install
npm run dev
```

## 📚 Documentação Rápida

```bash
# Abrir documentação do Next.js
open https://nextjs.org/docs

# Abrir documentação do Firebase
open https://firebase.google.com/docs

# Abrir documentação do Tailwind
open https://tailwindcss.com/docs

# Abrir shadcn/ui
open https://ui.shadcn.com
```

## 🎯 Aliases Úteis (Adicionar ao .bashrc ou .zshrc)

```bash
# Adicione ao seu ~/.bashrc ou ~/.zshrc

# InjectApp
alias ia-dev="cd ~/InjectAPP && npm run dev"
alias ia-build="cd ~/InjectAPP && npm run build"
alias ia-deploy="cd ~/InjectAPP && firebase deploy"
alias ia-logs="cd ~/InjectAPP && firebase functions:log"
alias ia-emulators="cd ~/InjectAPP && firebase emulators:start"

# Depois execute:
source ~/.bashrc  # ou source ~/.zshrc
```

## 🔄 Workflow Diário Recomendado

```bash
# 1. Manhã - Atualizar e verificar
git pull origin main
npm install  # se houver novas dependências
npm run dev

# 2. Durante desenvolvimento
# - Criar feature branch
git checkout -b feature/minha-feature

# - Desenvolver
# - Commitar frequentemente
git add .
git commit -m "feat: adiciona funcionalidade X"

# 3. Antes de fazer PR
npm run type-check
npm run lint
npm run build

# 4. Push e PR
git push origin feature/minha-feature
# Criar PR no GitHub

# 5. Após merge
git checkout main
git pull origin main
git branch -d feature/minha-feature
```

## 💡 Dicas Pro

```bash
# Ver tamanho do build
du -sh .next

# Ver arquivos maiores
du -sh .next/* | sort -hr

# Monitorar mudanças em arquivos
watch -n 2 'ls -lh .next'

# Abrir múltiplos terminais (usando tmux)
tmux new -s injectapp
# Ctrl+B depois C (nova janela)
# Ctrl+B depois N (próxima janela)
```

---

**💾 Salve este arquivo como referência rápida!**

Para mais detalhes, consulte:
- `DEVELOPMENT.md` - Guia completo de desenvolvimento
- `GETTING_STARTED.md` - Setup inicial
- `README.md` - Visão geral do projeto
