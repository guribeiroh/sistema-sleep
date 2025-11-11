import email
from email import policy
from email.header import decode_header
import re
import os

def clean_filename(filename):
    # Remove invalid characters for filenames
    filename = re.sub(r'[\\/:*?"<>|]', '', filename)
    # Replace spaces with underscores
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
    if msg.is_multipart():
        for part in msg.walk():
            ctype = part.get_content_type()
            cdispo = part.get('Content-Disposition')

            # Prioritize plain text
            if ctype == 'text/plain' and 'attachment' not in (cdispo or ''):
                try:
                    charset = part.get_content_charset() or 'utf-8'
                    body_content = part.get_payload(decode=True).decode(charset, errors='ignore')
                    break # Found plain text, stop searching
                except Exception as e:
                    print(f"Error decoding plain text part: {e}")
            elif ctype == 'text/html' and 'attachment' not in (cdispo or ''):
                # If plain text not found yet, store HTML to process later
                if not body_content:
                    try:
                        charset = part.get_content_charset() or 'utf-8'
                        html_content = part.get_payload(decode=True).decode(charset, errors='ignore')
                        # Basic HTML to text conversion - replace <p> with newlines, strip other tags
                        body_content = re.sub(r'<br\s*?/?\s*?>', '\n', html_content, flags=re.IGNORECASE)
                        body_content = re.sub(r'</?p\s*?/?\s*?>', '\n\n', body_content, flags=re.IGNORECASE)
                        body_content = re.sub(r'<[^>]+>', '', body_content) # Strip remaining HTML tags
                        body_content = body_content.replace('=\n', '') # Remove soft line breaks from quoted-printable
                        body_content = re.sub(r'={2,}', '', body_content) # Remove multiple '='
                        body_content = re.sub(r'\s{2,}', ' ', body_content).strip() # Reduce multiple spaces
                    except Exception as e:
                        print(f"Error decoding HTML part: {e}")
    else:
        ctype = msg.get_content_type()
        if ctype == 'text/plain':
            charset = msg.get_content_charset() or 'utf-8'
            body_content = msg.get_payload(decode=True).decode(charset, errors='ignore')
        elif ctype == 'text/html':
            charset = msg.get_content_charset() or 'utf-8'
            html_content = msg.get_payload(decode=True).decode(charset, errors='ignore')
            body_content = re.sub(r'<br\s*?/?\s*?>', '\n', html_content, flags=re.IGNORECASE)
            body_content = re.sub(r'</?p\s*?/?\s*?>', '\n\n', body_content, flags=re.IGNORECASE)
            body_content = re.sub(r'<[^>]+>', '', body_content)
            body_content = body_content.replace('=\n', '')
            body_content = re.sub(r'={2,}', '', body_content)
            body_content = re.sub(r'\s{2,}', ' ', body_content).strip()


    # Decode quoted-printable if any remains
    body_content = re.sub(r'=\\r\\n', '', body_content) # Remove quoted printable line breaks
    body_content = re.sub(r'=\\?', '', body_content) # Remove remaining '=' signs often used for special chars

    # Clean up common quoted-printable artifacts for UTF-8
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

# Example usage:
# convert_eml_to_md("Emails Black\\03_POS_CAMPANHA\\INSCRIÇÕES LIBERADAS_ Black Friday Extrema Vitalícia.eml")
