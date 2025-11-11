# CLASSIFICADOR INTELIGENTE DE EMAILS - BLACK FRIDAY

## 🎯 Objetivo

Sistema automatizado para classificar emails de Black Friday em três categorias principais:
- **Pré-campanha**: Emails de aquecimento e preparação
- **Campanha**: Emails durante a Black Friday
- **Pós-campanha**: Emails de follow-up e retenção

---

## 📋 Requisitos

### Software Necessário
- **Python 3.8+** (obrigatório)
- Bibliotecas Python (instalação abaixo)

### Instalação Rápida

```bash
# Verificar versão do Python
python --version

# Se não tiver Python instalado, baixe em: https://www.python.org/downloads/
```

As bibliotecas necessárias já fazem parte da biblioteca padrão do Python, não sendo necessário instalar nada adicional.

---

## 🚀 Como Usar

### Passo 1: Verificar Arquivos

Certifique-se de que você tem os seguintes arquivos no diretório:

```
D:\dev\Banco de Emails Marketing\Emails Black\
│
├── classificador.py                    (Script principal)
├── PLANEJAMENTO_CLASSIFICACAO.md       (Documentação completa)
├── README.md                            (Este arquivo)
├── *.eml                                (Seus emails - 130+ arquivos)
```

### Passo 2: Executar o Classificador

**Opção 1: Via Terminal/CMD**
```bash
cd "D:\dev\Banco de Emails Marketing\Emails Black"
python classificador.py
```

**Opção 2: Via PowerShell**
```powershell
cd "D:\dev\Banco de Emails Marketing\Emails Black"
python .\classificador.py
```

**Opção 3: Duplo clique**
- Duplo clique em `classificador.py`
- Selecione "Abrir com Python" (se disponível)

### Passo 3: Aguardar Processamento

O script irá:
1. ✅ Criar estrutura de pastas
2. 📧 Ler todos os emails (.eml)
3. 🤖 Classificar automaticamente
4. 📁 Organizar em pastas
5. 💾 Fazer backup dos originais
6. 📊 Gerar relatório CSV

**Tempo estimado**: 2-5 minutos para 130 emails

### Passo 4: Revisar Resultados

Após a execução, você terá:

```
D:\dev\Banco de Emails Marketing\Emails Black\
│
├── 00_ORIGINAIS/                (Backup de todos os originais)
│
├── 01_PRE_CAMPANHA/
│   ├── Aquecimento/
│   ├── Lista_VIP/
│   ├── Countdown/
│   └── Educacional/
│
├── 02_CAMPANHA/
│   ├── Lancamento/
│   ├── Meio_Campanha/
│   ├── Urgencia/
│   ├── Lives/
│   └── Ofertas_Especiais/
│
├── 03_POS_CAMPANHA/
│   ├── Agradecimento/
│   ├── Onboarding/
│   ├── Retencao/
│   ├── Analises/
│   └── Recuperacao/
│
└── relatorio_classificacao.csv  (Relatório detalhado)
```

---

## 📊 Entendendo o Relatório

O arquivo `relatorio_classificacao.csv` contém:

| Coluna | Descrição | Exemplo |
|--------|-----------|---------|
| **arquivo** | Nome do arquivo .eml | `email001.eml` |
| **assunto** | Assunto do email | `[Black Friday] Faltam 2 horas.` |
| **categoria** | Categoria classificada | `02_CAMPANHA` |
| **confianca** | Nível de confiança (0-100) | `92.5` |
| **score_pre** | Pontuação Pré-campanha | `15.3` |
| **score_campanha** | Pontuação Campanha | `92.5` |
| **score_pos** | Pontuação Pós-campanha | `8.2` |

### Interpretação da Confiança

- **🟢 80-100%**: Alta confiança - classificação muito precisa
- **🟡 60-79%**: Média confiança - revisar se necessário
- **🔴 <60%**: Baixa confiança - revisar manualmente

---

## 🔍 Como Funciona o Algoritmo

### Sistema de Pontuação

O classificador analisa cada email e atribui pontos baseado em:

#### 1. Pré-Campanha (Aquecimento)
```
✅ Palavras-chave: "está chegando", "vem aí", "faltam X dias"
✅ Tom educacional: preparação, guias, dicas
✅ Ausência de urgência extrema
✅ Menções a "próxima semana", "aguarde"
```

#### 2. Campanha (Ativa)
```
✅ Palavras-chave: "hoje", "agora", "últimas horas"
✅ Urgência alta: "encerra", "termina", "liberado"
✅ Descontos: "40% off", "promoção especial"
✅ Horários específicos: "19h", "meio-dia"
✅ Emojis de urgência: 🔥, 🔴, ⏰, 🚨
```

#### 3. Pós-Campanha (Retenção)
```
✅ Palavras-chave: "pós-black", "depois da black"
✅ Foco em CRM e retenção
✅ Conteúdo educacional: "como usar", "onboarding"
✅ Análise de dados: "cohort", "D+30", "métricas"
✅ Ausência de descontos agressivos
```

### Regras Especiais

1. **Emails "AO VIVO"** → Sempre Campanha (confiança 85%+)
2. **Emails com "CRM pós-Black"** → Sempre Pós-campanha (confiança 80%+)
3. **Emails "faltam X dias"** → Sempre Pré-campanha (confiança 75%+)

---

## 🛠️ Personalização

### Ajustar Palavras-Chave

Edite o arquivo `classificador.py` nas linhas 30-80:

```python
self.keywords_pre = [
    r'\bestá chegando\b',
    r'\bsua_palavra_aqui\b',  # Adicione suas palavras
]
```

### Ajustar Pesos do Algoritmo

Edite as linhas 85-115 para modificar os pesos:

```python
self.weights = {
    'pre': {
        'keywords': 30,      # Ajuste de 0-100
        'temporal': 25,
        ...
    }
}
```

---

## ❓ Solução de Problemas

### Erro: "Python não reconhecido"
```
Solução: Instale Python 3.8+ de https://www.python.org/downloads/
Durante a instalação, marque "Add Python to PATH"
```

### Erro: "Diretório não encontrado"
```
Solução: Verifique o caminho na linha 525 do classificador.py:
base_dir = r"D:\dev\Banco de Emails Marketing\Emails Black"
```

### Erro: "Permissão negada"
```
Solução: Execute como Administrador
Clique direito em PowerShell/CMD → "Executar como Administrador"
```

### Emails não estão sendo classificados corretamente
```
Solução 1: Verifique o relatório CSV para ver os scores
Solução 2: Ajuste as palavras-chave conforme sua base
Solução 3: Ajuste os pesos do algoritmo
```

---

## 📈 Estatísticas Esperadas

Após a classificação, você deverá ver uma distribuição similar a:

```
Total de emails: 130

Pré-campanha:   30-40 emails  (25-35%)
Campanha:       55-65 emails  (40-50%)
Pós-campanha:   25-35 emails  (20-30%)
```

---

## 🎓 Próximos Passos

Depois de classificar seus emails:

### 1. Análise Estratégica
- [ ] Identificar melhores práticas de cada categoria
- [ ] Analisar taxas de abertura por categoria
- [ ] Mapear jornada do cliente

### 2. Criação de Templates
- [ ] Extrair padrões de emails com melhor performance
- [ ] Criar templates baseados em top performers
- [ ] Documentar fórmulas vencedoras

### 3. Otimização
- [ ] Testar variações de copy
- [ ] A/B testing de assuntos
- [ ] Melhorar timing de envios

### 4. Automação
- [ ] Configurar sequências automáticas
- [ ] Integrar com CRM
- [ ] Setup de gatilhos comportamentais

---

## 📚 Documentação Adicional

- **PLANEJAMENTO_CLASSIFICACAO.md**: Documentação completa do sistema
- **relatorio_classificacao.csv**: Relatório detalhado de cada email
- **classificador.py**: Código-fonte comentado

---

## 🤝 Suporte

**Desenvolvido por**: TDX Agency
**Data**: 2025-11-10
**Versão**: 1.0

Para dúvidas ou suporte adicional, consulte a documentação completa em `PLANEJAMENTO_CLASSIFICACAO.md`.

---

## ✅ Checklist de Execução

Antes de rodar o classificador:

- [ ] Python 3.8+ instalado
- [ ] Arquivos .eml no diretório correto
- [ ] `classificador.py` e `README.md` presentes
- [ ] Caminho do diretório verificado
- [ ] Backup manual feito (opcional, mas recomendado)

Execute e aguarde:

- [ ] Script executado sem erros
- [ ] Estrutura de pastas criada
- [ ] Emails organizados em categorias
- [ ] Relatório CSV gerado
- [ ] Estatísticas exibidas

---

**🎉 Tudo pronto! Execute o classificador e organize seus emails de forma inteligente!**
