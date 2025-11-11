# powershell_converter.ps1

# --- Configuration ---
$emlFiles = Get-ChildItem -Path ".\Emails academia lendária", ".\Emails Afya", ".\Emails Black", ".\Emails Editora h1", ".\Emails Marcelo Távora" -Include "*.eml" -Recurse -File | Select-Object -ExpandProperty FullName
$txtFiles = Get-ChildItem -Path ".\Emails Black" -Include "*.txt" -Recurse -File | Select-Object -ExpandProperty FullName

# --- Python Path Detection ---
# function Find-Python { ... } # A função Find-Python não será mais necessária.

$pythonExecutable = "<COLOQUE_AQUI_O_CAMINHO_COMPLETO_DO_SEU_PYTHON.EXE>" # SUBSTITUA POR SEU CAMINHO REAL DO PYTHON.EXE!

if (-not (Test-Path $pythonExecutable)) {
    Write-Error "O Python não foi encontrado no caminho especificado: '$pythonExecutable'. Por favor, verifique o caminho no script."
    Exit 1
}

Write-Host "Usando Python: $($pythonExecutable)"

# --- Install Python Dependencies ---
Write-Host "Installing Python dependencies (beautifulsoup4, html2text)..."
try {
    & $pythonExecutable -m pip install beautifulsoup4 html2text
} catch {
    Write-Error "Failed to install Python dependencies: $_"
    Exit 1
}

# --- EML to MD Conversion Logic (Python script content) ---
$pythonScriptContent = @'
import email
from email import policy
from email.header import decode_header
import re
import os
from bs4 import BeautifulSoup
import html2text

def clean_filename(filename):
    filename = re.sub(r'[\/:*?"<>|]', '', filename)
    filename = filename.replace(' ', '_')
    return filename

def convert_eml_to_md(eml_file_path):
    with open(eml_file_path, 'rb') as f:
        msg = email.message_from_binary_file(f, policy=policy.default)

    subject, from_addr, to_addr, date = '', '', '', ''

    if msg['subject']:
        decoded_subject = decode_header(msg['subject'])
        subject = ' '.join([s.decode(charset or 'utf-8') if isinstance(s, bytes) else s for s, charset in decoded_subject])
    if msg['from']:
        from_addr = msg['from']
    if msg['to']:
        to_addr = msg['to']
    if msg['date']:
        date = msg['date']

    body_content = ""
    html_content_parts = []

    if msg.is_multipart():
        for part in msg.walk():
            ctype = part.get_content_type()
            cdispo = part.get('Content-Disposition')

            if ctype == 'text/plain' and 'attachment' not in (cdispo or ''):
                try:
                    charset = part.get_content_charset() or 'utf-8'
                    body_content = part.get_payload(decode=True).decode(charset, errors='ignore')
                    break # Prioritize plain text
                except Exception as e:
                    print(f"Error decoding plain text part: {e}")
            elif ctype == 'text/html' and 'attachment' not in (cdispo or ''):
                try:
                    charset = part.get_content_charset() or 'utf-8'
                    html_content_parts.append(part.get_payload(decode=True).decode(charset, errors='ignore'))
                except Exception as e:
                    print(f"Error decoding HTML part: {e}")
    else:
        ctype = msg.get_content_type()
        if ctype == 'text/plain':
            charset = msg.get_content_charset() or 'utf-8'
            body_content = msg.get_payload(decode=True).decode(charset, errors='ignore')
        elif ctype == 'text/html':
            charset = msg.get_content_charset() or 'utf-8'
            html_content_parts.append(msg.get_payload(decode=True).decode(charset, errors='ignore'))

    # If no plain text was found, convert HTML to Markdown
    if not body_content and html_content_parts:
        full_html = "".join(html_content_parts)
        h = html2text.HTML2Text()
        h.ignore_links = False
        h.ignore_images = False
        h.body_width = 0 # Disable line wrapping
        body_content = h.handle(full_html)
        
        # Clean up common quoted-printable artifacts that html2text might miss
        body_content = body_content.replace('=\n', '') 
        body_content = re.sub(r'={2,}', '', body_content) 
        body_content = body_content.replace('=C2=A0', ' ') # Non-breaking space
        
        # Decode common UTF-8 quoted-printable characters
        body_content = body_content.replace('=C3=8DC', 'Ü').replace('=C3=87', 'Ç').replace('=C3=83', 'Ã')
        body_content = body_content.replace('=C3=95', 'Õ').replace('=C3=AD', 'í').replace('=C3=A9', 'é')
        body_content = body_content.replace('=C3=A2', 'â').replace('=C3=AA', 'ê').replace('=C3=B4', 'ô')
        body_content = body_content.replace('=C3=BA', 'ú').replace('=C3=BC', 'ü').replace('=C3=A7', 'ç')
        body_content = body_content.replace('=C3=A3', 'ã').replace('=C3=B5', 'õ').replace('=C3=AE', 'î')
        body_content = body_content.replace('=C3=A1', 'á').replace('=C3=A0', 'à').replace('=C3=93', 'Ó')
        body_content = body_content.replace('=C3=89', 'É').replace('=C3=94', 'Ô').replace('=C2=A0', ' ')
        body_content = body_content.replace('=E2=9C=85', '✅') # Checkmark
        body_content = body_content.replace('=F0=9F=8E=AB', '🎟️') # Admission ticket
        body_content = body_content.replace('=F0=9F=9A=80', '🚀') # Rocket
        body_content = body_content.replace('=F0=9F=8E=9F=EF=B8=8F', '🎓') # Graduation cap
        body_content = body_content.replace('=F0=9F=8F=A2', '🏢') # Building
        body_content = body_content.replace('=F0=9F=8C=90', '🌍') # Globe with meridians
        body_content = body_content.replace('=F0=9F=93=96', '📖') # Open book
        body_content = body_content.replace('=F0=9F=A7=A0', '🧠') # Brain
        body_content = body_content.replace('=F0=9F=92=BC', '💼') # Briefcase
        body_content = body_content.replace('=F0=9F=94=81', '🔄') # Clockwise vertical arrows

    md_content = f"""---
Subject: {subject}
From: {from_addr}
To: {to_addr}
Date: {date}
---

{body_content.strip()}
"""

    output_filename = eml_file_path.replace('.eml', '.md')
    output_filename = clean_filename(output_filename)

    with open(output_filename, 'w', encoding='utf-8') as f:
        f.write(md_content)
    print(f"Converted '{eml_file_path}' to '{output_filename}'")

if __name__ == '__main__':
    eml_file = os.environ.get('EML_FILE_PATH')
    if eml_file:
        convert_eml_to_md(eml_file)
    else:
        print("EML_FILE_PATH environment variable not set.")
'@

# --- Save Python script to a temporary file ---
$tempPythonScriptPath = Join-Path $PSScriptRoot "temp_eml_converter.py"
Set-Content -Path $tempPythonScriptPath -Value $pythonScriptContent -Encoding UTF8

# --- Process EML files ---
Write-Host "Converting EML files to Markdown..."
foreach ($emlFile in $emlFiles) {
    Write-Host "Processing EML: $($emlFile)"
    $env:EML_FILE_PATH = $emlFile # Set environment variable for Python script
    try {
        & $pythonExecutable $tempPythonScriptPath
    } catch {
        Write-Error "Failed to convert $($emlFile): $_"
    }
}

# --- Process TXT files ---
Write-Host "Converting TXT files to Markdown..."
foreach ($txtFile in $txtFiles) {
    $newTxtFile = $txtFile -replace "\.txt$", ".md"
    try {
        Move-Item -Path $txtFile -Destination $newTxtFile -Force
        Write-Host "Converted TXT: $($txtFile) to $($newTxtFile)"
    } catch {
        Write-Error "Failed to convert $($txtFile): $_"
    }
}

# --- Clean up temporary Python script ---
Remove-Item -Path $tempPythonScriptPath -ErrorAction SilentlyContinue

Write-Host "Conversion process completed."
