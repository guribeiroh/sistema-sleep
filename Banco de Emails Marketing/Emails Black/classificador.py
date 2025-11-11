#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
CLASSIFICADOR INTELIGENTE DE EMAILS - BLACK FRIDAY
==================================================
Sistema automatizado para classificar emails em:
- Pré-campanha
- Campanha
- Pós-campanha

Autor: TDX Agency
Data: 2025-11-10
Versão: 1.0
"""

import os
import re
import email
import shutil
import csv
from datetime import datetime
from email import policy
from email.parser import BytesParser
from pathlib import Path
from typing import Dict, Tuple, List
import unicodedata


class EmailClassifier:
    """Classificador inteligente de emails de Black Friday"""

    def __init__(self, base_dir: str):
        self.base_dir = Path(base_dir)
        self.stats = {
            'total': 0,
            'pre_campanha': 0,
            'campanha': 0,
            'pos_campanha': 0,
            'erros': 0
        }

        # Definir palavras-chave para cada categoria
        self.keywords_pre = [
            r'\bestá chegando\b', r'\bvem aí\b', r'\bse prepar[ae]\b',
            r'\bem breve\b', r'\baguarde\b', r'\bfaltam \d+ dias\b',
            r'\besquenta\b', r'\bpré-black\b', r'\bantecipada\b',
            r'\bpré-lan[çc]amento\b', r'\bcountdown\b', r'\bcontagem\b',
            r'\blista vip\b', r'\bacesso antecipado\b', r'\bpré-aprovado\b',
            r'\baviso\b', r'\balerta\b', r'\bnotifica[çc][ãa]o\b',
            r'\bamanhã\b.*\bblack\b', r'\bsemana que vem\b'
        ]

        self.keywords_campanha = [
            r'\bblack friday\b', r'\bblack-friday\b', r'\b\[black\b',
            r'\bhoje\b', r'\bagora\b', r'\b[úu]ltimas horas\b',
            r'\b[úu]ltima chance\b', r'\bfaltam \d+ horas\b',
            r'\bencerra\b', r'\btermina\b', r'\bao vivo\b',
            r'\blive\b', r'\bcomeçou\b', r'\bliberado\b',
            r'\binscri[çc][õo]es abertas\b', r'\bdispon[íi]vel agora\b',
            r'\boferta especial\b', r'\bdesconto\b', r'\bpromo[çc][ãa]o\b',
            r'\d+%\s*off\b', r'\bmaior desconto\b', r'\bbf\b',
            r'\bbfcm\b', r'🔴', r'🔥', r'⏰', r'🚨', r'⚠️',
            r'\binscrições liberadas\b', r'\b1️⃣\s*em\s*\d+\s*hora'
        ]

        self.keywords_pos = [
            r'\bdepois da black\b', r'\bp[óo]s-black\b',
            r'\bap[óo]s a black friday\b', r'\bo que acontece depois\b',
            r'\bagora que comprou\b', r'\bobrigado\b',
            r'\bagradecimento\b', r'\bparab[ée]ns\b',
            r'\bcomo usar\b', r'\bguia\b', r'\btutorial\b',
            r'\bonboarding\b', r'\bperdeu\b', r'\b[úu]ltima oportunidade\b',
            r'\bextens[ãa]o\b', r'\brecupera[çc][ãa]o\b',
            r'\bcarrinho abandonado\b', r'\brecompra\b',
            r'\b2[ªa] compra\b', r'\bcliente recorrente\b',
            r'\bcrm\b.*\bp[óo]s\b', r'\breten[çc][ãa]o\b',
            r'\bconvers[ãa]o conversacional\b', r'\bcohort\b',
            r'\bd\+\d+\b'  # D+1, D+30, etc.
        ]

        # Pesos para o algoritmo de pontuação
        self.weights = {
            'pre': {
                'keywords': 30,
                'temporal': 25,
                'no_urgency': 20,
                'educational': 15,
                'preparation': 10
            },
            'campanha': {
                'keywords': 25,
                'urgency': 30,
                'discount': 20,
                'specific_time': 15,
                'cta': 10
            },
            'pos': {
                'keywords': 30,
                'no_discount': 20,
                'educational': 25,
                'retention': 15,
                'analytics': 10
            }
        }

    def normalize_text(self, text: str) -> str:
        """Normaliza texto removendo acentos e convertendo para minúsculas"""
        if not text:
            return ""
        # Remover acentos
        nfkd = unicodedata.normalize('NFKD', text)
        text_without_accents = "".join([c for c in nfkd if not unicodedata.combining(c)])
        return text_without_accents.lower()

    def extract_email_content(self, filepath: Path) -> Dict[str, str]:
        """Extrai conteúdo relevante do arquivo .eml"""
        try:
            with open(filepath, 'rb') as f:
                msg = BytesParser(policy=policy.default).parse(f)

            subject = str(msg.get('subject', ''))
            date_str = str(msg.get('date', ''))
            from_addr = str(msg.get('from', ''))

            # Extrair corpo do email
            body = ""
            if msg.is_multipart():
                for part in msg.walk():
                    if part.get_content_type() == "text/plain":
                        body += part.get_payload(decode=True).decode('utf-8', errors='ignore')
                    elif part.get_content_type() == "text/html" and not body:
                        body += part.get_payload(decode=True).decode('utf-8', errors='ignore')
            else:
                body = msg.get_payload(decode=True).decode('utf-8', errors='ignore')

            return {
                'subject': subject,
                'body': body[:5000],  # Primeiros 5000 caracteres
                'date': date_str,
                'from': from_addr,
                'full_text': f"{subject} {body[:5000]}"
            }
        except Exception as e:
            print(f"❌ Erro ao ler {filepath.name}: {e}")
            return {'subject': '', 'body': '', 'date': '', 'from': '', 'full_text': ''}

    def count_keywords(self, text: str, keywords: List[str]) -> int:
        """Conta quantas palavras-chave foram encontradas"""
        text_normalized = self.normalize_text(text)
        count = 0
        for pattern in keywords:
            pattern_normalized = self.normalize_text(pattern)
            if re.search(pattern_normalized, text_normalized, re.IGNORECASE):
                count += 1
        return count

    def calculate_scores(self, email_content: Dict[str, str]) -> Dict[str, float]:
        """Calcula pontuação para cada categoria"""
        text = email_content['full_text']
        subject = email_content['subject']

        scores = {
            'pre_campanha': 0,
            'campanha': 0,
            'pos_campanha': 0
        }

        # PRÉ-CAMPANHA
        pre_keywords = self.count_keywords(text, self.keywords_pre)
        scores['pre_campanha'] += pre_keywords * self.weights['pre']['keywords']

        # Indicadores temporais (faltam X dias)
        if re.search(r'faltam\s+\d+\s+dias', text, re.IGNORECASE):
            scores['pre_campanha'] += self.weights['pre']['temporal']

        # Ausência de urgência extrema
        if not re.search(r'\bhoje\b|\bagora\b|\bjá\b', text, re.IGNORECASE):
            scores['pre_campanha'] += self.weights['pre']['no_urgency']

        # Tom educacional
        if re.search(r'\bprepar[ae]\b|\bguia\b|\bdicas\b', text, re.IGNORECASE):
            scores['pre_campanha'] += self.weights['pre']['educational']

        # CAMPANHA
        camp_keywords = self.count_keywords(text, self.keywords_campanha)
        scores['campanha'] += camp_keywords * self.weights['campanha']['keywords']

        # Urgência alta
        urgency_patterns = [r'\bhoje\b', r'\bagora\b', r'\b[úu]ltimas?\s+horas?\b',
                          r'\bencerra\b', r'\btermina\b', r'\bliberado\b']
        for pattern in urgency_patterns:
            if re.search(pattern, text, re.IGNORECASE):
                scores['campanha'] += self.weights['campanha']['urgency'] / len(urgency_patterns)

        # Menção de desconto
        if re.search(r'\d+%\s*off|\bdesconto\b|\bpromo[çc][ãa]o\b', text, re.IGNORECASE):
            scores['campanha'] += self.weights['campanha']['discount']

        # Horário específico
        if re.search(r'\d{1,2}h\d{0,2}|\bmeio-dia\b|\bmeia-noite\b', text, re.IGNORECASE):
            scores['campanha'] += self.weights['campanha']['specific_time']

        # CTA forte
        if re.search(r'\bgaranta\b|\bgarantir\b|\binscreva\b|\bclique\b', text, re.IGNORECASE):
            scores['campanha'] += self.weights['campanha']['cta']

        # PÓS-CAMPANHA
        pos_keywords = self.count_keywords(text, self.keywords_pos)
        scores['pos_campanha'] += pos_keywords * self.weights['pos']['keywords']

        # Ausência de desconto (foco em valor)
        if not re.search(r'\d+%\s*off|\bdesconto\b', text, re.IGNORECASE):
            scores['pos_campanha'] += self.weights['pos']['no_discount']

        # Tom educacional pós-venda
        if re.search(r'\bcomo usar\b|\bonboarding\b|\bguia\b|\btutorial\b', text, re.IGNORECASE):
            scores['pos_campanha'] += self.weights['pos']['educational']

        # Foco em retenção
        if re.search(r'\breten[çc][ãa]o\b|\brecompra\b|\bfideliza[çc][ãa]o\b', text, re.IGNORECASE):
            scores['pos_campanha'] += self.weights['pos']['retention']

        # Análise de dados/métricas
        if re.search(r'\bcrm\b|\bcohort\b|\bd\+\d+\b|\bm[ée]tricas\b', text, re.IGNORECASE):
            scores['pos_campanha'] += self.weights['pos']['analytics']

        # Normalizar scores para 0-100
        max_score = max(scores.values()) if max(scores.values()) > 0 else 1
        for key in scores:
            scores[key] = (scores[key] / max_score) * 100 if max_score > 0 else 0

        return scores

    def classify_email(self, email_content: Dict[str, str]) -> Tuple[str, float, Dict[str, float]]:
        """Classifica um email e retorna categoria, confiança e todos os scores"""
        scores = self.calculate_scores(email_content)

        # Determinar categoria com maior score
        category = max(scores, key=scores.get)
        confidence = scores[category]

        # Regras de desempate especiais
        subject = email_content['subject'].lower()
        text = email_content['full_text'].lower()

        # Emails com "AO VIVO" sempre são Campanha
        if re.search(r'\bao vivo\b|🔴', text, re.IGNORECASE):
            category = 'campanha'
            confidence = max(confidence, 85)

        # Emails com "CRM" e análise pós-venda
        if re.search(r'\bcrm\b.*\bp[óo]s\b|\bcohort\b', text, re.IGNORECASE):
            category = 'pos_campanha'
            confidence = max(confidence, 80)

        # Emails com "faltam X dias" são pré-campanha
        if re.search(r'\bfaltam\s+\d+\s+dias\b', text, re.IGNORECASE) and 'black' in text:
            category = 'pre_campanha'
            confidence = max(confidence, 75)

        return category, confidence, scores

    def create_directory_structure(self):
        """Cria estrutura de diretórios para organização"""
        print("\n📁 Criando estrutura de diretórios...")

        directories = [
            '00_ORIGINAIS',
            '01_PRE_CAMPANHA/Aquecimento',
            '01_PRE_CAMPANHA/Lista_VIP',
            '01_PRE_CAMPANHA/Countdown',
            '01_PRE_CAMPANHA/Educacional',
            '02_CAMPANHA/Lancamento',
            '02_CAMPANHA/Meio_Campanha',
            '02_CAMPANHA/Urgencia',
            '02_CAMPANHA/Lives',
            '02_CAMPANHA/Ofertas_Especiais',
            '03_POS_CAMPANHA/Agradecimento',
            '03_POS_CAMPANHA/Onboarding',
            '03_POS_CAMPANHA/Retencao',
            '03_POS_CAMPANHA/Analises',
            '03_POS_CAMPANHA/Recuperacao'
        ]

        for dir_path in directories:
            full_path = self.base_dir / dir_path
            full_path.mkdir(parents=True, exist_ok=True)

        print("✅ Estrutura de diretórios criada!")

    def classify_all_emails(self):
        """Classifica todos os emails do diretório"""
        print("\n🤖 INICIANDO CLASSIFICAÇÃO AUTOMÁTICA DE EMAILS")
        print("=" * 60)

        # Criar estrutura de diretórios
        self.create_directory_structure()

        # Listar todos os arquivos .eml
        eml_files = list(self.base_dir.glob('*.eml'))
        total_files = len(eml_files)

        if total_files == 0:
            print("⚠️  Nenhum arquivo .eml encontrado!")
            return

        print(f"\n📧 Encontrados {total_files} emails para classificar\n")

        results = []

        for idx, filepath in enumerate(eml_files, 1):
            print(f"[{idx}/{total_files}] Processando: {filepath.name[:60]}...")

            try:
                # Extrair conteúdo
                email_content = self.extract_email_content(filepath)

                if not email_content['full_text'].strip():
                    print(f"   ⚠️  Email vazio, pulando...")
                    self.stats['erros'] += 1
                    continue

                # Classificar
                category, confidence, scores = self.classify_email(email_content)

                # Mapear categoria para diretório
                category_map = {
                    'pre_campanha': '01_PRE_CAMPANHA',
                    'campanha': '02_CAMPANHA',
                    'pos_campanha': '03_POS_CAMPANHA'
                }

                dest_dir = self.base_dir / category_map[category]

                # Copiar arquivo para categoria
                dest_file = dest_dir / filepath.name
                shutil.copy2(filepath, dest_file)

                # Backup do original
                backup_file = self.base_dir / '00_ORIGINAIS' / filepath.name
                if not backup_file.exists():
                    shutil.copy2(filepath, backup_file)

                # Atualizar estatísticas
                self.stats['total'] += 1
                self.stats[category] += 1

                # Registrar resultado
                results.append({
                    'arquivo': filepath.name,
                    'assunto': email_content['subject'][:100],
                    'categoria': category_map[category],
                    'confianca': round(confidence, 2),
                    'score_pre': round(scores['pre_campanha'], 2),
                    'score_campanha': round(scores['campanha'], 2),
                    'score_pos': round(scores['pos_campanha'], 2)
                })

                # Emoji baseado na confiança
                if confidence >= 80:
                    emoji = "✅"
                elif confidence >= 60:
                    emoji = "⚠️ "
                else:
                    emoji = "❓"

                print(f"   {emoji} Categoria: {category_map[category]} (confiança: {confidence:.1f}%)")

            except Exception as e:
                print(f"   ❌ Erro: {e}")
                self.stats['erros'] += 1

        # Salvar relatório CSV
        self.save_report(results)

        # Exibir estatísticas finais
        self.print_statistics()

    def save_report(self, results: List[Dict]):
        """Salva relatório em CSV"""
        report_file = self.base_dir / 'relatorio_classificacao.csv'

        with open(report_file, 'w', newline='', encoding='utf-8') as f:
            if results:
                writer = csv.DictWriter(f, fieldnames=results[0].keys())
                writer.writeheader()
                writer.writerows(results)

        print(f"\n📊 Relatório salvo em: {report_file}")

    def print_statistics(self):
        """Exibe estatísticas finais"""
        print("\n" + "=" * 60)
        print("📊 ESTATÍSTICAS DA CLASSIFICAÇÃO")
        print("=" * 60)
        print(f"\n✅ Total de emails processados: {self.stats['total']}")
        print(f"\n📁 Distribuição por categoria:")
        print(f"   • Pré-campanha:  {self.stats['pre_campanha']:3d} ({self.stats['pre_campanha']/self.stats['total']*100:.1f}%)")
        print(f"   • Campanha:      {self.stats['campanha']:3d} ({self.stats['campanha']/self.stats['total']*100:.1f}%)")
        print(f"   • Pós-campanha:  {self.stats['pos_campanha']:3d} ({self.stats['pos_campanha']/self.stats['total']*100:.1f}%)")

        if self.stats['erros'] > 0:
            print(f"\n⚠️  Erros encontrados: {self.stats['erros']}")

        print("\n" + "=" * 60)
        print("✨ CLASSIFICAÇÃO CONCLUÍDA COM SUCESSO!")
        print("=" * 60)


def main():
    """Função principal"""
    # Diretório base (ajuste se necessário)
    base_dir = r"D:\dev\Banco de Emails Marketing\Emails Black"

    print("\n" + "=" * 60)
    print("🚀 CLASSIFICADOR INTELIGENTE DE EMAILS - BLACK FRIDAY")
    print("=" * 60)
    print(f"\n📂 Diretório: {base_dir}")

    # Verificar se diretório existe
    if not Path(base_dir).exists():
        print(f"\n❌ ERRO: Diretório não encontrado!")
        print(f"   Certifique-se de que o caminho está correto:")
        print(f"   {base_dir}")
        return

    # Criar classificador e executar
    classifier = EmailClassifier(base_dir)
    classifier.classify_all_emails()

    print(f"\n📁 Emails organizados em:")
    print(f"   • {base_dir}/01_PRE_CAMPANHA")
    print(f"   • {base_dir}/02_CAMPANHA")
    print(f"   • {base_dir}/03_POS_CAMPANHA")
    print(f"   • {base_dir}/00_ORIGINAIS (backup)")


if __name__ == "__main__":
    main()
