# ============================================================================
# CLASSIFICADOR DE EMAILS - BLACK FRIDAY (PowerShell)
# Versão sem necessidade de Python
# ============================================================================

Write-Host "`n" -NoNewline
Write-Host "=" -ForegroundColor Cyan -NoNewline; Write-Host ("=" * 59) -ForegroundColor Cyan
Write-Host "  " -NoNewline -ForegroundColor Cyan
Write-Host "CLASSIFICADOR INTELIGENTE DE EMAILS - BLACK FRIDAY" -ForegroundColor White
Write-Host "=" -ForegroundColor Cyan -NoNewline; Write-Host ("=" * 59) -ForegroundColor Cyan
Write-Host "`n"

$baseDir = "D:\dev\Banco de Emails Marketing\Emails Black"
Write-Host "Diretório: " -NoNewline -ForegroundColor Yellow
Write-Host $baseDir -ForegroundColor White

# Estatísticas
$stats = @{
    total = 0
    pre_campanha = 0
    campanha = 0
    pos_campanha = 0
    erros = 0
}

# Palavras-chave para classificação
$keywords = @{
    pre = @(
        'está chegando', 'vem aí', 'se prepar', 'em breve', 'aguarde',
        'faltam \d+ dias', 'esquenta', 'pré-black', 'antecipada',
        'pré-lançamento', 'countdown', 'contagem', 'lista vip',
        'acesso antecipado', 'pré-aprovado', 'aviso', 'alerta',
        'amanhã.*black', 'semana que vem'
    )
    campanha = @(
        'black friday', '\[black', 'hoje', 'agora', 'últimas horas',
        'última chance', 'faltam \d+ horas', 'encerra', 'termina',
        'ao vivo', 'live', 'começou', 'liberado', 'inscrições abertas',
        'disponível agora', 'oferta especial', 'desconto', 'promoção',
        '\d+% off', 'maior desconto', '\bbf\b', 'bfcm',
        '🔴', '🔥', '⏰', '🚨', '⚠️', 'em 1 hora'
    )
    pos = @(
        'depois da black', 'pós-black', 'após a black friday',
        'o que acontece depois', 'agora que comprou', 'obrigado',
        'agradecimento', 'parabéns', 'como usar', 'guia', 'tutorial',
        'onboarding', 'perdeu', 'última oportunidade', 'extensão',
        'recuperação', 'carrinho abandonado', 'recompra', '2ª compra',
        'cliente recorrente', 'crm.*pós', 'retenção', 'd\+\d+'
    )
}

# ============================================================================
# FUNÇÃO: Criar estrutura de diretórios
# ============================================================================
function Create-DirectoryStructure {
    Write-Host "`nCriando estrutura de diretórios..." -ForegroundColor Cyan

    $directories = @(
        '00_ORIGINAIS',
        '01_PRE_CAMPANHA\Aquecimento',
        '01_PRE_CAMPANHA\Lista_VIP',
        '01_PRE_CAMPANHA\Countdown',
        '01_PRE_CAMPANHA\Educacional',
        '02_CAMPANHA\Lancamento',
        '02_CAMPANHA\Meio_Campanha',
        '02_CAMPANHA\Urgencia',
        '02_CAMPANHA\Lives',
        '02_CAMPANHA\Ofertas_Especiais',
        '03_POS_CAMPANHA\Agradecimento',
        '03_POS_CAMPANHA\Onboarding',
        '03_POS_CAMPANHA\Retencao',
        '03_POS_CAMPANHA\Analises',
        '03_POS_CAMPANHA\Recuperacao'
    )

    foreach ($dir in $directories) {
        $fullPath = Join-Path $baseDir $dir
        if (-not (Test-Path $fullPath)) {
            New-Item -ItemType Directory -Path $fullPath -Force | Out-Null
        }
    }

    Write-Host "Estrutura criada com sucesso!" -ForegroundColor Green
}

# ============================================================================
# FUNÇÃO: Normalizar texto (remover acentos)
# ============================================================================
function Normalize-Text {
    param([string]$text)

    if ([string]::IsNullOrEmpty($text)) { return "" }

    $text = $text.ToLower()

    # Remover acentos comuns
    $text = $text -replace '[áàâãä]', 'a'
    $text = $text -replace '[éèêë]', 'e'
    $text = $text -replace '[íìîï]', 'i'
    $text = $text -replace '[óòôõö]', 'o'
    $text = $text -replace '[úùûü]', 'u'
    $text = $text -replace '[ç]', 'c'

    return $text
}

# ============================================================================
# FUNÇÃO: Contar palavras-chave
# ============================================================================
function Count-Keywords {
    param(
        [string]$text,
        [array]$keywordList
    )

    $count = 0
    $textNorm = Normalize-Text $text

    foreach ($keyword in $keywordList) {
        $keywordNorm = Normalize-Text $keyword
        if ($textNorm -match $keywordNorm) {
            $count++
        }
    }

    return $count
}

# ============================================================================
# FUNÇÃO: Classificar email
# ============================================================================
function Classify-Email {
    param([string]$content)

    $scores = @{
        pre_campanha = 0
        campanha = 0
        pos_campanha = 0
    }

    # PRÉ-CAMPANHA
    $preCount = Count-Keywords -text $content -keywordList $keywords.pre
    $scores.pre_campanha += $preCount * 30

    if ($content -match 'faltam\s+\d+\s+dias') { $scores.pre_campanha += 25 }
    if ($content -notmatch '\bhoje\b|\bagora\b') { $scores.pre_campanha += 20 }
    if ($content -match '\bprepar[ae]\b|\bguia\b|\bdicas\b') { $scores.pre_campanha += 15 }

    # CAMPANHA
    $campCount = Count-Keywords -text $content -keywordList $keywords.campanha
    $scores.campanha += $campCount * 25

    if ($content -match '\bhoje\b|\bagora\b|\búltimas?\s+horas?\b|\bencerra\b|\btermina\b') {
        $scores.campanha += 30
    }
    if ($content -match '\d+%\s*off|\bdesconto\b|\bpromoção\b') { $scores.campanha += 20 }
    if ($content -match '\d{1,2}h\d{0,2}|\bmeio-dia\b') { $scores.campanha += 15 }
    if ($content -match '\bgaranta\b|\binscreva\b|\bclique\b') { $scores.campanha += 10 }

    # PÓS-CAMPANHA
    $posCount = Count-Keywords -text $content -keywordList $keywords.pos
    $scores.pos_campanha += $posCount * 30

    if ($content -notmatch '\d+%\s*off|\bdesconto\b') { $scores.pos_campanha += 20 }
    if ($content -match '\bcomo usar\b|\bonboarding\b|\bguia\b|\btutorial\b') {
        $scores.pos_campanha += 25
    }
    if ($content -match '\bretenção\b|\brecompra\b') { $scores.pos_campanha += 15 }
    if ($content -match '\bcrm\b|\bcohort\b|\bd\+\d+\b') { $scores.pos_campanha += 10 }

    # Normalizar scores para 0-100
    $maxScore = ($scores.Values | Measure-Object -Maximum).Maximum
    if ($maxScore -eq 0) { $maxScore = 1 }

    $scores.pre_campanha = [math]::Round(($scores.pre_campanha / $maxScore) * 100, 2)
    $scores.campanha = [math]::Round(($scores.campanha / $maxScore) * 100, 2)
    $scores.pos_campanha = [math]::Round(($scores.pos_campanha / $maxScore) * 100, 2)

    # Determinar categoria
    $category = ($scores.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 1).Name
    $confidence = $scores[$category]

    # Regras especiais
    if ($content -match '\bao vivo\b|🔴') {
        $category = 'campanha'
        $confidence = [math]::Max($confidence, 85)
    }

    if ($content -match '\bcrm\b.*\bpós\b|\bcohort\b') {
        $category = 'pos_campanha'
        $confidence = [math]::Max($confidence, 80)
    }

    if ($content -match '\bfaltam\s+\d+\s+dias\b' -and $content -match 'black') {
        $category = 'pre_campanha'
        $confidence = [math]::Max($confidence, 75)
    }

    return @{
        category = $category
        confidence = $confidence
        scores = $scores
    }
}

# ============================================================================
# FUNÇÃO: Processar emails
# ============================================================================
function Process-Emails {
    Write-Host "`nIniciando classificação..." -ForegroundColor Cyan

    $emlFiles = Get-ChildItem -Path $baseDir -Filter "*.eml" -File
    $total = $emlFiles.Count

    if ($total -eq 0) {
        Write-Host "Nenhum arquivo .eml encontrado!" -ForegroundColor Red
        return
    }

    Write-Host "Encontrados $total emails para classificar`n" -ForegroundColor White

    $results = @()
    $counter = 0

    foreach ($file in $emlFiles) {
        $counter++

        $fileName = $file.Name
        if ($fileName.Length -gt 60) {
            $displayName = $fileName.Substring(0, 57) + "..."
        } else {
            $displayName = $fileName
        }

        Write-Host "[$counter/$total] " -NoNewline -ForegroundColor Yellow
        Write-Host "Processando: " -NoNewline
        Write-Host $displayName -ForegroundColor Gray

        try {
            # Ler conteúdo do arquivo
            $content = Get-Content -Path $file.FullName -Raw -Encoding UTF8 -ErrorAction SilentlyContinue

            if ([string]::IsNullOrWhiteSpace($content)) {
                Write-Host "   Email vazio, pulando..." -ForegroundColor DarkYellow
                $stats.erros++
                continue
            }

            # Extrair assunto
            $subject = ""
            if ($content -match 'Subject:\s*(.+)') {
                $subject = $Matches[1].Trim()
                if ($subject.Length -gt 100) {
                    $subject = $subject.Substring(0, 97) + "..."
                }
            }

            # Classificar
            $result = Classify-Email -content $content

            # Mapear categoria para diretório
            $categoryMap = @{
                'pre_campanha' = '01_PRE_CAMPANHA'
                'campanha' = '02_CAMPANHA'
                'pos_campanha' = '03_POS_CAMPANHA'
            }

            $destDir = Join-Path $baseDir $categoryMap[$result.category]
            $destFile = Join-Path $destDir $fileName

            # Copiar arquivo
            Copy-Item -Path $file.FullName -Destination $destFile -Force

            # Backup
            $backupFile = Join-Path $baseDir "00_ORIGINAIS\$fileName"
            if (-not (Test-Path $backupFile)) {
                Copy-Item -Path $file.FullName -Destination $backupFile -Force
            }

            # Atualizar estatísticas
            $stats.total++
            $stats[$result.category]++

            # Registrar resultado
            $results += [PSCustomObject]@{
                Arquivo = $fileName
                Assunto = $subject
                Categoria = $categoryMap[$result.category]
                Confianca = $result.confidence
                Score_Pre = $result.scores.pre_campanha
                Score_Campanha = $result.scores.campanha
                Score_Pos = $result.scores.pos_campanha
            }

            # Emoji baseado na confiança
            $emoji = if ($result.confidence -ge 80) { "✅" }
                     elseif ($result.confidence -ge 60) { "⚠️ " }
                     else { "❓" }

            Write-Host "   $emoji " -NoNewline
            Write-Host "Categoria: " -NoNewline
            Write-Host $categoryMap[$result.category] -NoNewline -ForegroundColor Cyan
            Write-Host " (confiança: " -NoNewline
            Write-Host "$($result.confidence)%" -NoNewline -ForegroundColor $(if ($result.confidence -ge 80) { "Green" } elseif ($result.confidence -ge 60) { "Yellow" } else { "Red" })
            Write-Host ")"

        } catch {
            Write-Host "   Erro: $($_.Exception.Message)" -ForegroundColor Red
            $stats.erros++
        }
    }

    # Salvar relatório CSV
    if ($results.Count -gt 0) {
        $reportFile = Join-Path $baseDir "relatorio_classificacao.csv"
        $results | Export-Csv -Path $reportFile -NoTypeInformation -Encoding UTF8
        Write-Host "`nRelatório salvo em: " -NoNewline -ForegroundColor Cyan
        Write-Host $reportFile -ForegroundColor White
    }

    # Exibir estatísticas
    Show-Statistics
}

# ============================================================================
# FUNÇÃO: Exibir estatísticas
# ============================================================================
function Show-Statistics {
    Write-Host "`n" -NoNewline
    Write-Host "=" -ForegroundColor Cyan -NoNewline; Write-Host ("=" * 59) -ForegroundColor Cyan
    Write-Host "  ESTATÍSTICAS DA CLASSIFICAÇÃO" -ForegroundColor White
    Write-Host "=" -ForegroundColor Cyan -NoNewline; Write-Host ("=" * 59) -ForegroundColor Cyan

    Write-Host "`nTotal de emails processados: " -NoNewline
    Write-Host $stats.total -ForegroundColor Green

    Write-Host "`nDistribuição por categoria:" -ForegroundColor Yellow

    if ($stats.total -gt 0) {
        $prePct = [math]::Round(($stats.pre_campanha / $stats.total) * 100, 1)
        $campPct = [math]::Round(($stats.campanha / $stats.total) * 100, 1)
        $posPct = [math]::Round(($stats.pos_campanha / $stats.total) * 100, 1)

        Write-Host "   • Pré-campanha:  " -NoNewline
        Write-Host ("{0,3}" -f $stats.pre_campanha) -NoNewline -ForegroundColor Cyan
        Write-Host " ($prePct%)"

        Write-Host "   • Campanha:      " -NoNewline
        Write-Host ("{0,3}" -f $stats.campanha) -NoNewline -ForegroundColor Cyan
        Write-Host " ($campPct%)"

        Write-Host "   • Pós-campanha:  " -NoNewline
        Write-Host ("{0,3}" -f $stats.pos_campanha) -NoNewline -ForegroundColor Cyan
        Write-Host " ($posPct%)"
    }

    if ($stats.erros -gt 0) {
        Write-Host "`nErros encontrados: " -NoNewline -ForegroundColor Yellow
        Write-Host $stats.erros -ForegroundColor Red
    }

    Write-Host "`n" -NoNewline
    Write-Host "=" -ForegroundColor Cyan -NoNewline; Write-Host ("=" * 59) -ForegroundColor Cyan
    Write-Host "  CLASSIFICAÇÃO CONCLUÍDA COM SUCESSO!" -ForegroundColor Green
    Write-Host "=" -ForegroundColor Cyan -NoNewline; Write-Host ("=" * 59) -ForegroundColor Cyan

    Write-Host "`nEmails organizados em:" -ForegroundColor Yellow
    Write-Host "   • $baseDir\01_PRE_CAMPANHA" -ForegroundColor Gray
    Write-Host "   • $baseDir\02_CAMPANHA" -ForegroundColor Gray
    Write-Host "   • $baseDir\03_POS_CAMPANHA" -ForegroundColor Gray
    Write-Host "   • $baseDir\00_ORIGINAIS (backup)" -ForegroundColor Gray
    Write-Host ""
}

# ============================================================================
# EXECUÇÃO PRINCIPAL
# ============================================================================

# Verificar se diretório existe
if (-not (Test-Path $baseDir)) {
    Write-Host "`nERRO: Diretório não encontrado!" -ForegroundColor Red
    Write-Host "Certifique-se de que o caminho está correto:" -ForegroundColor Yellow
    Write-Host $baseDir -ForegroundColor White
    exit 1
}

# Criar estrutura
Create-DirectoryStructure

# Processar emails
Process-Emails

Write-Host "Pressione qualquer tecla para sair..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
