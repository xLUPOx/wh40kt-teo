#!/usr/bin/env python3
# Lo zip da dare a chi gioca: solo quello che serve per avviare. Uso: python3 strumenti/impacchetta.py   ->  uscita/undaunted40k-online.zip
import os, zipfile, sys
Q = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); N = 'undaunted40k-online'; os.makedirs(Q + '/uscita', exist_ok=True); out = f'{Q}/uscita/{N}.zip'
dentro = ['avvia.bat', 'avvia.command', 'avvia.sh', 'LEGGIMI.txt', 'package.json', 'server', 'web', 'comune', 'motore/motore.wasm', 'node_modules/ws']; n = 0
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for d in dentro:
        p = os.path.join(Q, d); fs = [p] if os.path.isfile(p) else [os.path.join(r, f) for r, _, v in os.walk(p) for f in v]
        for f in sorted(fs):
            a = os.path.relpath(f, Q); i = zipfile.ZipInfo(f'{N}/{a}', (2026, 12, 31, 12, 0, 0)); i.compress_type = zipfile.ZIP_STORED if f.endswith(('.webp', '.woff2', '.mp3')) else zipfile.ZIP_DEFLATED; i.external_attr = (0o755 if f.endswith(('.command', '.sh')) else 0o644) << 16; z.writestr(i, open(f, 'rb').read()); n += 1
print(f'{out}: {n} file, {os.path.getsize(out) / 1048576:.1f} MB')
