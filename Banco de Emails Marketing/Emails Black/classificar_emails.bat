@echo off
chcp 65001 >nul
echo.
echo ============================================================
echo   CLASSIFICADOR DE EMAILS - BLACK FRIDAY
echo ============================================================
echo.

cd /d "D:\dev\Banco de Emails Marketing\Emails Black"

powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "& {

    $baseDir = 'D:\dev\Banco de Emails Marketing\Emails Black'

    # Criar pastas
    Write-Host 'Criando estrutura de diretorios...' -ForegroundColor Cyan

    $dirs = @(
        '00_ORIGINAIS',
        '01_PRE_CAMPANHA', '02_CAMPANHA', '03_POS_CAMPANHA'
    )

    foreach ($d in $dirs) {
        $p = Join-Path $baseDir $d
        if (!(Test-Path $p)) { New-Item -ItemType Directory -Path $p -Force | Out-Null }
    }

    Write-Host 'Estrutura criada!' -ForegroundColor Green
    Write-Host ''

    # Processar emails
    $files = Get-ChildItem -Path $baseDir -Filter '*.eml' -File
    $total = $files.Count

    if ($total -eq 0) {
        Write-Host 'Nenhum arquivo .eml encontrado!' -ForegroundColor Red
        exit
    }

    Write-Host \"Encontrados $total emails\" -ForegroundColor White
    Write-Host ''

    $stats = @{ pre=0; camp=0; pos=0; total=0 }
    $counter = 0
    $results = @()

    foreach ($file in $files) {
        $counter++
        $name = $file.Name
        if ($name.Length -gt 50) { $name = $name.Substring(0,47) + '...' }

        Write-Host \"[$counter/$total] $name\" -ForegroundColor Gray

        try {
            $content = (Get-Content $file.FullName -Raw -Encoding UTF8 -ErrorAction SilentlyContinue).ToLower()

            if ([string]::IsNullOrWhiteSpace($content)) {
                Write-Host '  Vazio, pulando...' -ForegroundColor Yellow
                continue
            }

            # Extrair assunto
            $subj = ''
            if ($content -match 'subject:\s*(.+)') {
                $subj = $Matches[1].Trim()
                if ($subj.Length -gt 80) { $subj = $subj.Substring(0,77) + '...' }
            }

            # Classificar
            $scorePre = 0
            $scoreCamp = 0
            $scorePos = 0

            # PRE-CAMPANHA
            if ($content -match 'esta chegando|vem ai|faltam.+dias|esquenta|pre-black|antecipada|countdown|lista vip|acesso antecipado') { $scorePre += 40 }
            if ($content -match 'faltam\s+\d+\s+dias') { $scorePre += 30 }
            if ($content -notmatch '\bhoje\b|\bagora\b') { $scorePre += 20 }
            if ($content -match 'prepar|guia|dicas') { $scorePre += 10 }

            # CAMPANHA
            if ($content -match 'black friday|\[black|hoje|agora|ultimas horas|ultima chance|encerra|termina|ao vivo|live|liberado|inscricoes abertas') { $scoreCamp += 40 }
            if ($content -match 'hoje|agora|encerra|termina') { $scoreCamp += 30 }
            if ($content -match '\d+%\s*off|desconto|promocao') { $scoreCamp += 20 }
            if ($content -match '\d{1,2}h') { $scoreCamp += 10 }

            # POS-CAMPANHA
            if ($content -match 'depois da black|pos-black|apos a black|o que acontece depois|obrigado|como usar|tutorial|onboarding|retencao|recompra|crm') { $scorePos += 40 }
            if ($content -notmatch '\d+%\s*off|desconto') { $scorePos += 20 }
            if ($content -match 'como usar|onboarding|tutorial') { $scorePos += 25 }
            if ($content -match 'retencao|recompra|crm|cohort') { $scorePos += 15 }

            # Regras especiais
            if ($content -match 'ao vivo') { $scoreCamp += 50 }
            if ($content -match 'crm.+pos|cohort') { $scorePos += 50 }
            if ($content -match 'faltam\s+\d+\s+dias' -and $content -match 'black') { $scorePre += 50 }

            # Determinar categoria
            $cat = 'campanha'
            $maxScore = $scoreCamp

            if ($scorePre -gt $maxScore) {
                $cat = 'pre_campanha'
                $maxScore = $scorePre
            }

            if ($scorePos -gt $maxScore) {
                $cat = 'pos_campanha'
                $maxScore = $scorePos
            }

            $conf = if ($maxScore -gt 0) { [math]::Min(100, $maxScore) } else { 50 }

            # Mapear para diretório
            $destDir = switch ($cat) {
                'pre_campanha' { '01_PRE_CAMPANHA' }
                'campanha' { '02_CAMPANHA' }
                'pos_campanha' { '03_POS_CAMPANHA' }
            }

            # Copiar arquivo
            $dest = Join-Path $baseDir \"$destDir\$($file.Name)\"
            Copy-Item $file.FullName -Destination $dest -Force

            # Backup
            $bkp = Join-Path $baseDir \"00_ORIGINAIS\$($file.Name)\"
            if (!(Test-Path $bkp)) {
                Copy-Item $file.FullName -Destination $bkp -Force
            }

            # Estatísticas
            $stats.total++
            switch ($cat) {
                'pre_campanha' { $stats.pre++ }
                'campanha' { $stats.camp++ }
                'pos_campanha' { $stats.pos++ }
            }

            # Emoji
            $emoji = if ($conf -ge 80) { 'OK' } elseif ($conf -ge 60) { '!!' } else { '??' }

            Write-Host \"  $emoji $destDir (conf: $conf%)\" -ForegroundColor Cyan

            # Resultado
            $results += [PSCustomObject]@{
                Arquivo = $file.Name
                Assunto = $subj
                Categoria = $destDir
                Confianca = $conf
                Score_Pre = $scorePre
                Score_Campanha = $scoreCamp
                Score_Pos = $scorePos
            }

        } catch {
            Write-Host \"  ERRO: $($_.Exception.Message)\" -ForegroundColor Red
        }
    }

    # Salvar relatório
    if ($results.Count -gt 0) {
        $csv = Join-Path $baseDir 'relatorio_classificacao.csv'
        $results | Export-Csv -Path $csv -NoTypeInformation -Encoding UTF8
        Write-Host ''
        Write-Host \"Relatorio salvo: $csv\" -ForegroundColor Green
    }

    # Estatísticas
    Write-Host ''
    Write-Host '============================================================' -ForegroundColor Cyan
    Write-Host '  ESTATISTICAS' -ForegroundColor White
    Write-Host '============================================================' -ForegroundColor Cyan
    Write-Host ''
    Write-Host \"Total processado: $($stats.total)\" -ForegroundColor Green
    Write-Host ''

    if ($stats.total -gt 0) {
        $prePct = [math]::Round(($stats.pre / $stats.total) * 100, 1)
        $campPct = [math]::Round(($stats.camp / $stats.total) * 100, 1)
        $posPct = [math]::Round(($stats.pos / $stats.total) * 100, 1)

        Write-Host \"Pre-campanha:  $($stats.pre) ($prePct%)\" -ForegroundColor Yellow
        Write-Host \"Campanha:      $($stats.camp) ($campPct%)\" -ForegroundColor Yellow
        Write-Host \"Pos-campanha:  $($stats.pos) ($posPct%)\" -ForegroundColor Yellow
    }

    Write-Host ''
    Write-Host '============================================================' -ForegroundColor Cyan
    Write-Host '  CONCLUIDO!' -ForegroundColor Green
    Write-Host '============================================================' -ForegroundColor Cyan
    Write-Host ''
    Write-Host 'Emails organizados em:' -ForegroundColor White
    Write-Host \"  $baseDir\01_PRE_CAMPANHA\" -ForegroundColor Gray
    Write-Host \"  $baseDir\02_CAMPANHA\" -ForegroundColor Gray
    Write-Host \"  $baseDir\03_POS_CAMPANHA\" -ForegroundColor Gray
    Write-Host \"  $baseDir\00_ORIGINAIS (backup)\" -ForegroundColor Gray
    Write-Host ''
}"

echo.
echo Pressione qualquer tecla para sair...
pause >nul
