#!/bin/bash

cd "D:\dev\Banco de Emails Marketing\Emails Black"

echo "Iniciando classificacao de emails..."
echo ""

PRE=0
CAMP=0
POS=0
TOTAL=0

# Processar cada arquivo .eml
for file in *.eml; do
    [ -e "$file" ] || continue

    TOTAL=$((TOTAL + 1))
    filename=$(basename "$file")

    # Fazer backup
    cp "$file" "00_ORIGINAIS/"

    # Ler primeiras 500 linhas do email (assunto e inicio do corpo)
    content=$(head -n 500 "$file" | tr '[:upper:]' '[:lower:]')

    # Classificar
    category=""

    # PRE-CAMPANHA - palavras chave
    if echo "$content" | grep -Eq "(esta chegando|vem ai|faltam [0-9]+ dias|esquenta|pre-black|antecipada|countdown|lista vip|acesso antecipado|pre-aprovado|amanha.*black)"; then
        if ! echo "$content" | grep -Eq "(hoje|agora|ao vivo|liberado|inscricoes abertas)"; then
            category="01_PRE_CAMPANHA"
            PRE=$((PRE + 1))
        fi
    fi

    # POS-CAMPANHA - palavras chave
    if [ -z "$category" ]; then
        if echo "$content" | grep -Eq "(depois da black|pos-black|apos a black|o que acontece depois|crm|retencao|recompra|cohort|d\+[0-9]+|conversao conversacional)"; then
            category="03_POS_CAMPANHA"
            POS=$((POS + 1))
        fi
    fi

    # CAMPANHA - default ou palavras especificas
    if [ -z "$category" ]; then
        category="02_CAMPANHA"
        CAMP=$((CAMP + 1))
    fi

    # Mover arquivo
    cp "$file" "$category/"

    echo "[$TOTAL] $filename -> $category"
done

echo ""
echo "============================================"
echo "ESTATISTICAS"
echo "============================================"
echo "Total processado: $TOTAL"
echo ""
echo "Pre-campanha:  $PRE"
echo "Campanha:      $CAMP"
echo "Pos-campanha:  $POS"
echo ""
echo "Emails organizados!"
echo "============================================"
