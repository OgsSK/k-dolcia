# Scan code for selects on orders that include '*' or delivery_otp (breaks with column-level grants on user client)
import re, pathlib
for p in pathlib.Path('/app/src').rglob('*.ts*'):
    s = p.read_text(errors='ignore')
    for m in re.finditer(r"from\(['\"]orders['\"]\)\s*\.select\(\s*([`'\"])(.*?)\1", s, re.S):
        sel = m.group(2)
        top = re.sub(r"\([^()]*(\([^()]*\))*[^()]*\)", "", sel)  # drop nested embeds
        if re.search(r"(^|[\s,])\*", top) or 'delivery_otp' in top:
            before = s[max(0, m.start()-400):m.start()]
            client = 'ADMIN' if re.search(r"admin|createAdminClient", before.split('\n')[-1] + before[-200:]) else '?'
            line = s[:m.start()].count('\n') + 1
            print(f"{p}:{line} client~{client} :: {' '.join(top.split())[:120]}")
