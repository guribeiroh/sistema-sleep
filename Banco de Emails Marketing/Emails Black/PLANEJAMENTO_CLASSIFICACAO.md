# PLANEJAMENTO COMPLETO - CLASSIFICAÇÃO DE EMAILS BLACK FRIDAY

## VISÃO GERAL
Sistema inteligente para classificar 130+ emails de Black Friday em três categorias principais:
- **Pré-campanha**: Emails de aquecimento e preparação
- **Campanha**: Emails durante a Black Friday
- **Pós-campanha**: Emails de follow-up e retenção

---

## 1. CRITÉRIOS DE CLASSIFICAÇÃO

### 1.1 PRÉ-CAMPANHA (Aquecimento)
**Objetivo**: Gerar expectativa, educar e preparar a audiência

**Palavras-chave identificadoras**:
- "está chegando", "vem aí", "se prepara", "prepare-se"
- "em breve", "aguarde", "faltam X dias"
- "esquenta", "pré-black", "antecipada", "pré-lançamento"
- "countdown", "contagem regressiva"
- "lista VIP", "acesso antecipado", "pré-aprovado"
- "aviso", "alerta", "notificação"

**Padrões temporais**:
- Emails enviados 7-30 dias antes da Black Friday
- Menções a "semana que vem", "próxima semana"
- Datas como "23 de outubro" (se BF é em novembro)

**Exemplos identificados**:
- "A Black Friday está chegando... 👀"
- "Esquenta Black Friday 🔥"
- "Faltam 7 dias para a melhor Black da história"
- "Você foi pré-aprovado com 25% OFF"
- "É amanhã: está chegando a hora de revelarmos a Black"

---

### 1.2 CAMPANHA (Durante a Black Friday)
**Objetivo**: Converter vendas, criar urgência, maximizar receita

**Palavras-chave identificadoras**:
- "black friday", "BF", "BFCM"
- "hoje", "agora", "últimas horas", "última chance"
- "faltam X horas", "encerra", "termina"
- "ao vivo", "live", "começou", "liberado"
- "inscrições abertas", "disponível agora"
- "oferta especial", "desconto", "promoção"
- "40% off", "50% off", "maior desconto"

**Padrões temporais**:
- Emails enviados durante a semana da Black Friday
- Múltiplos emails no mesmo dia
- Horários específicos ("19h", "meio-dia")

**Indicadores de urgência**:
- Emojis: ⏰, 🔥, 🚨, 🔴, ⚠️
- "ÚLTIMA", "ENCERRA", "HOJE"
- Contadores regressivos

**Exemplos identificados**:
- "[Black Friday] Faltam 2 horas."
- "🔴 AO VIVO AGORA: Black Friday"
- "INSCRIÇÕES LIBERADAS: Black Friday Extrema Vitalícia"
- "COMEÇOU a Black! E eu tenho um Checklist"
- "1️⃣ EM 1 HORA: Black Friday Extrema Vitalícia"
- "Biggest Discount Of The Year 🎉 — 40% OFF"

---

### 1.3 PÓS-CAMPANHA (Retenção e Follow-up)
**Objetivo**: Recuperar carrinho, agradecer, educar sobre uso, reativar

**Palavras-chave identificadoras**:
- "depois da black", "pós-black", "após a black friday"
- "o que acontece depois", "agora que comprou"
- "obrigado", "agradecimento", "parabéns"
- "como usar", "guia", "tutorial", "onboarding"
- "perdeu", "última oportunidade", "extensão"
- "recuperação", "carrinho abandonado"
- "recompra", "2ª compra", "cliente recorrente"

**Padrões de conteúdo**:
- CRM e automações pós-venda
- Estratégias de retenção
- Análises e retrospectivas
- Educação sobre produto/serviço

**Exemplos identificados**:
- "O que acontece depois da Black Friday?"
- "P\u00f3s-Black: o CRM perfeito para transformar pico em previsibilidade"
- "Do pico ao hábito: CRM conversacional na prática"
- Emails sobre estratégias pós-Black Friday
- Conteúdos educacionais sobre maximizar resultados

---

## 2. SISTEMA DE PONTUAÇÃO INTELIGENTE

### Algoritmo de Classificação
Cada email recebe uma pontuação para cada categoria (0-100):

```
SCORE_PRE = (
    palavras_chave_pre * 30 +
    indicadores_temporais_pre * 25 +
    ausência_urgência * 20 +
    tom_educacional * 15 +
    menção_preparação * 10
)

SCORE_CAMPANHA = (
    palavras_chave_campanha * 25 +
    urgência_alta * 30 +
    menção_desconto * 20 +
    horário_específico * 15 +
    call_to_action_forte * 10
)

SCORE_POS = (
    palavras_chave_pos * 30 +
    ausência_desconto * 20 +
    tom_educacional * 25 +
    foco_retenção * 15 +
    análise_dados * 10
)
```

### Regras de Desempate
1. Se múltiplas categorias têm score alto (>70), usar data do email
2. Se data indisponível, priorizar: Campanha > Pré > Pós
3. Emails com "AO VIVO" sempre são Campanha
4. Emails com "CRM" e "retenção" sempre são Pós

---

## 3. ESTRUTURA DE DIRETÓRIOS

```
D:\dev\Banco de Emails Marketing\Emails Black\
│
├── 📁 01_PRE_CAMPANHA/
│   ├── 📁 Aquecimento/          (7-14 dias antes)
│   ├── 📁 Lista_VIP/            (Acesso antecipado)
│   ├── 📁 Countdown/            (Últimos dias antes)
│   └── 📁 Educacional/          (Preparação da audiência)
│
├── 📁 02_CAMPANHA/
│   ├── 📁 Lancamento/           (Primeiro dia)
│   ├── 📁 Meio_Campanha/        (Dias intermediários)
│   ├── 📁 Urgencia/             (Últimas horas)
│   ├── 📁 Lives/                (Eventos ao vivo)
│   └── 📁 Ofertas_Especiais/    (Promoções específicas)
│
├── 📁 03_POS_CAMPANHA/
│   ├── 📁 Agradecimento/        (Thank you emails)
│   ├── 📁 Onboarding/           (Como usar o produto)
│   ├── 📁 Retencao/             (CRM e recompra)
│   ├── 📁 Analises/             (Retrospectivas)
│   └── 📁 Recuperacao/          (Carrinho abandonado)
│
├── 📁 00_ORIGINAIS/             (Backup dos originais)
├── 📄 PLANEJAMENTO_CLASSIFICACAO.md
├── 📄 classificador.py          (Script de classificação)
└── 📄 relatorio_classificacao.csv
```

---

## 4. IMPLEMENTAÇÃO TÉCNICA

### 4.1 Tecnologias
- **Python 3.8+**
- **Bibliotecas**:
  - `email` (parse de arquivos .eml)
  - `pandas` (organização de dados)
  - `re` (regex para padrões)
  - `datetime` (análise temporal)
  - `shutil` (movimentação de arquivos)

### 4.2 Fluxo do Script

```
1. LEITURA
   ├─ Escanear diretório
   ├─ Ler todos arquivos .eml
   └─ Extrair: assunto, corpo, data, remetente

2. ANÁLISE
   ├─ Aplicar regex para palavras-chave
   ├─ Calcular score para cada categoria
   ├─ Aplicar regras de desempate
   └─ Classificar email

3. ORGANIZAÇÃO
   ├─ Criar estrutura de pastas
   ├─ Copiar email para categoria correta
   ├─ Manter original em 00_ORIGINAIS
   └─ Registrar em CSV

4. RELATÓRIO
   ├─ Gerar estatísticas
   ├─ Criar visualizações
   └─ Exportar CSV com classificação
```

### 4.3 Validação e Qualidade

**Amostragem Manual**:
- Revisar 20% dos emails classificados
- Validar casos limítrofes
- Ajustar pesos do algoritmo

**Métricas de Qualidade**:
- Confiança da classificação (score)
- Taxa de emails "incertos" (scores próximos)
- Distribuição por categoria

---

## 5. PRÓXIMOS PASSOS

### Fase 1: Preparação (30 min)
- [x] Criar PLANEJAMENTO_CLASSIFICACAO.md
- [ ] Criar estrutura de diretórios
- [ ] Fazer backup dos originais

### Fase 2: Desenvolvimento (2h)
- [ ] Desenvolver script classificador.py
- [ ] Implementar sistema de pontuação
- [ ] Criar função de análise de padrões
- [ ] Implementar logger de progresso

### Fase 3: Execução (30 min)
- [ ] Executar classificação automatizada
- [ ] Validar amostra de 20%
- [ ] Ajustar classificações incorretas

### Fase 4: Relatórios (30 min)
- [ ] Gerar relatório CSV
- [ ] Criar estatísticas descritivas
- [ ] Documentar insights

---

## 6. CASOS ESPECIAIS

### Emails Híbridos
Alguns emails podem ter características de múltiplas categorias:
- **Solução**: Usar subcategorias ou tags múltiplas
- **Exemplo**: "Pré-Black com Oferta Antecipada"

### Emails de Parceiros
Emails de terceiros sobre ferramentas/serviços:
- **Categoria**: Baseada no contexto da mensagem
- **Tag adicional**: "Parceiro" ou "Ferramenta"

### Newsletters Gerais
Emails informativos sem foco em venda:
- **Análise**: Verificar se há menção à Black Friday
- **Se não**: Categoria "Informacional" separada

---

## 7. KPIs E MÉTRICAS

### Distribuição Esperada
```
Pré-campanha:    25-35% dos emails
Campanha:        40-50% dos emails
Pós-campanha:    20-30% dos emails
```

### Métricas de Sucesso
- **Precisão**: >90% na classificação
- **Cobertura**: 100% dos emails classificados
- **Tempo**: Classificação em <5 minutos
- **Confiabilidade**: Score médio >75

---

## 8. MANUTENÇÃO E EVOLUÇÃO

### Aprendizado Contínuo
1. Registrar classificações manuais corrigidas
2. Atualizar dicionário de palavras-chave
3. Ajustar pesos do algoritmo
4. Documentar novos padrões

### Expansão Futura
- Classificação por vertical/nicho
- Análise de sentimento
- Identificação de melhores práticas
- Geração de templates baseados em top performers

---

## CONTATO E SUPORTE

**Responsável**: Equipe TDX
**Data de Criação**: 2025-11-10
**Versão**: 1.0

---

*Este planejamento está pronto para ser executado. Próximo passo: desenvolver o script classificador.py*
