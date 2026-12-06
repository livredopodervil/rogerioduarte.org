#!/usr/bin/env python3
"""Empacota a prévia para execução isolada no Android/Termux."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit
import concurrent.futures
import hashlib
import json
import re
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT.parent
PACKAGE = WORK / 'rd-previa-20261206'
PACKAGE.mkdir(exist_ok=True)
(PACKAGE / 'assets').mkdir(exist_ok=True)
(PACKAGE / 'data').mkdir(exist_ok=True)
html = (WORK / 'rogerio-previa-visual.html').read_text()


class Media(HTMLParser):
    def __init__(self):super().__init__();self.images=[];self.frames=[];self.links=[]
    def handle_starttag(self, tag, attrs):
        d=dict(attrs)
        if tag=='img' and d.get('src') and not d['src'].startswith('data:'):self.images.append(d['src'])
        if tag=='iframe' and d.get('src'):self.frames.append(d['src'])
        if tag=='a' and d.get('href') and not d['href'].startswith(('#','mailto:','https:','http:','data:')):self.links.append(d['href'])


media=Media();media.feed(html)
downloads=[]
for index,src in enumerate(sorted(set(media.images))):
    url=urljoin('https://rogerioduarte.org/',src)
    suffix=Path(urlsplit(url).path).suffix or '.jpg'
    local='assets/youtube.jpg' if 'ytimg.com' in url else f'assets/image-{index}{suffix}'
    downloads.append((url,local,src))
downloads.append(('https://rogerioduarte.org/data/social-latest.json','data/social-latest.json',None))


def download(item):
    url,local,src=item
    if (PACKAGE/local).is_file():
        return src,local,(PACKAGE/local).stat().st_size
    with urllib.request.urlopen(url,timeout=25) as response:data=response.read()
    (PACKAGE/local).write_bytes(data)
    return src,local,len(data)


with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    results=list(pool.map(download,downloads))
for src,local,size in results:
    if src:html=html.replace('src="'+src+'"','src="./'+local+'"')
    print(local,size)
for src in set(media.frames):
    html=html.replace('src="'+src+'"','src="'+urljoin('https://rogerioduarte.org/',src)+'"')
for href in set(media.links):
    html=html.replace('href="'+href+'"','href="'+urljoin('https://rogerioduarte.org/',href)+'"')
html=html.replace('<base href="https://rogerioduarte.org/">','')
html=html.replace("fetch('https://rogerioduarte.org/data/social-latest.json'", "fetch('./data/social-latest.json'")
html=html.replace("thumb.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';", "thumb.src = './assets/youtube.jpg';")
(PACKAGE/'index.html').write_text(html)

SERVER=r'''#!/usr/bin/env python3
"""Servidor local da prévia. Python padrão; nenhuma instalação de dependências."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import argparse
import hashlib
import json
import shutil
import socket
import subprocess

root=Path(__file__).resolve().parent
cli=argparse.ArgumentParser(description=__doc__)
cli.add_argument('--port',type=int,default=None)
cli.add_argument('--no-open',action='store_true')
args=cli.parse_args()
manifest=json.loads((root/'MANIFESTO.json').read_text())
for name,expected in manifest['sha256'].items():
    path=root/name
    if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest()!=expected:
        raise SystemExit('Arquivo ausente ou alterado: '+name+'; instalação preservada.')

handler=partial(SimpleHTTPRequestHandler,directory=str(root))
ports=[args.port] if args.port is not None else range(8784,8791)
server=None
for port in ports:
    try:server=ThreadingHTTPServer(('127.0.0.1',port),handler);break
    except OSError:pass
if server is None:raise SystemExit('Portas locais ocupadas. Use: python servidor.py --port 8791')
url=f'http://127.0.0.1:{server.server_address[1]}/index.html'
print('Diretório real: '+str(root),flush=True)
print('URL: '+url,flush=True)
print('Encerre o servidor com Ctrl+C.',flush=True)
if not args.no_open and shutil.which('termux-open-url'):
    try:subprocess.run(['termux-open-url',url],check=False,timeout=10)
    except (OSError,subprocess.TimeoutExpired):print('Abra manualmente o URL acima.',flush=True)
try:server.serve_forever()
except KeyboardInterrupt:pass
finally:server.server_close()
'''
(PACKAGE/'servidor.py').write_text(SERVER)
(PACKAGE/'iniciar.sh').write_text('''#!/data/data/com.termux/files/usr/bin/bash
set -eu
rd_preview_dir="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
exec python "$rd_preview_dir/servidor.py" "$@"
''')
(PACKAGE/'LEIA-ME.txt').write_text('''PRÉVIA VISUAL — ROGÉRIO DUARTE — 06/12/2026

Pacote isolado. Não altera o repositório ou o site publicado.

No Termux, execute: bash iniciar.sh
O servidor mostra o diretório real e abre o navegador automaticamente.
Endereço padrão: http://127.0.0.1:8784/index.html
Se a porta estiver ocupada, procura uma porta livre até 8790 e informa o URL.
Para sair: Ctrl+C no terminal do servidor.

Apresentação, colagem principal, tipografia, miniaturas, navegação e imagens
de apoio estão incluídas. Os links para jogos/projetos e os vídeos/demonstrações
incorporados abrem serviços já publicados e requerem internet.
Nenhum pacote npm, fonte externa ou aplicativo adicional é necessário.

Fotografia da escultura de Crisipo: The Metropolitan Museum of Art,
objeto 24.243, domínio público (Open Access):
https://www.metmuseum.org/art/collection/search/251787
Retrato ilustrado e demais peças: reutilizados do site atual.
Fotografias pessoais novas ainda não foram fornecidas.

Validação: sintaxe JavaScript, IDs, rotas e integridade dos arquivos.
A avaliação visual e de toque no aparelho do autor permanece pendente.
Não há integração SpatialSeed nova nesta versão. Analytics foi preparado
separadamente no código do site, sem publicação nesta sessão.
''')
files=[p for p in PACKAGE.rglob('*') if p.is_file() and p.name!='MANIFESTO.json']
manifest={'name':'Prévia visual Rogério Duarte','version':'20261206-v1','sha256':{
    str(p.relative_to(PACKAGE)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(files)}}
(PACKAGE/'MANIFESTO.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
archive=WORK/'rd-previa-20261206.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as out:
    for path in sorted(PACKAGE.rglob('*')):
        if path.is_file():out.write(path,path.relative_to(PACKAGE))
print(archive)
print('ZIP bytes:',archive.stat().st_size)
print('SHA256:',hashlib.sha256(archive.read_bytes()).hexdigest())
