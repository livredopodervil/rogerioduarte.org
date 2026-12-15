#!/usr/bin/env python3
"""Verificação somente leitura: candidato isolado, não altera o R17."""
import argparse, hashlib, json, subprocess
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--base',type=Path,default=Path.home()/'rd-r17-consolidacao-d91f/source/apps/web/player/gil-v01');a=p.parse_args();root=Path(__file__).resolve().parent
manifest=json.loads((root/'base-manifest.json').read_text())['files']
for n,digest in manifest.items():
 f=a.base/n
 if not f.is_file() or hashlib.sha256(f.read_bytes()).hexdigest()!=digest:
  raise SystemExit(f'INTERROMPIDO: base R17 ausente ou divergente: {f}. Nenhum arquivo modificado.')
print('PASS base: '+str(a.base),flush=True)
subprocess.run(['node','--test',str(root/'tests/test-geometry.mjs')],check=True)
subprocess.run(['node',str(root/'tests/compare-legacy.mjs'),str(a.base.resolve())],check=True)
print('PASS: candidato isolado. Nenhuma alteração no Studio ou na R17; nenhum Git push.',flush=True)
