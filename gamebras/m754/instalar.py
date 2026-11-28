from pathlib import Path
import argparse, subprocess, runpy, json, hashlib, shutil, html
P=Path(__file__).resolve().parent
L=runpy.run_path(str(P/'gamebras-m641.py'))
def build(b):
 assert L['verify'](b),'Manifesto de origem inválido'
 raw,m=L['unpack'](b);assert raw.count(b'</body>')==1
 runtime=(P/'svg-runtime.js').read_bytes();raw=raw.replace(b'</body>',b'<script id="gb-svg-runtime">'+runtime+b'</script>\n</body>')
 m.update(parents=[m['version_id']],parent_urls=[],milestone='M7.5.4 SVG experimental',content_hash=L['digest'](raw));m['version_id']=L['identity'](m)
 out=raw.replace(b'</head>',b'<script id="gb-lineage" type="application/json">'+L['canonical'](m)+b'</script>\n</head>',1);assert L['verify'](out);assert L['bundle'](raw)==L['bundle'](L['unpack'](b)[0]);return out
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--site',type=Path,required=True);p.add_argument('--commit',action='store_true');a=p.parse_args();site=a.site.expanduser().resolve();root=site/'gamebras'
 def git(*args):return subprocess.check_output(['git','-C',str(site),*args],text=True).strip()
 assert 'rogerioduarte.org' in git('remote','get-url','origin');assert git('branch','--show-current')=='main';assert not git('status','--porcelain'),'Preserve alterações locais antes de instalar.'
 dest=root/'m754';assert not dest.exists();page=root/'index.html';s=page.read_text();assert s.count('</body>')==1
 report=json.loads((P/'sizes.json').read_text());out={}
 for v,r in report.items():
  b=(root/'m74'/f'{v}-real.html').read_bytes();assert hashlib.sha256(b).hexdigest()==r['parent_sha256'],'Base M7.4 diferente';out[v]=build(b);assert len(out[v])==r['new_bytes']
 dest.mkdir();
 for v,b in out.items():(dest/f'{v}-svg.html').write_bytes(b)
 for n in ['editor.html','svg-runtime.js','instalar.py','gamebras-m641.py','sizes.json','M7.5.4.md']:shutil.copy2(P/n,dest/n)
 panel='<section id="gb-svg-m754" style="padding:16px"><h2>Motor SVG experimental M7.5.4</h2><p>Personagem principal articulado; cenário e pacientes semirrealistas preservados.</p><p><a href="m754/m72-svg.html">M7.2 + SVG</a> · <a href="m754/m71-svg.html">M7.1 + SVG</a> · <a href="m754/editor.html">Editor de texturas</a></p></section>'
 page.write_text(s.replace('</body>',panel+'</body>'))
 if a.commit:
  git('add','--','gamebras/index.html','gamebras/m754');git('diff','--cached','--check');print(git('commit','-m','feat(gamebras): add experimental articulated SVG visual adapter'));print(git('rev-parse','HEAD'))
 print('Sem push. /gamebras/m754/m72-svg.html')
