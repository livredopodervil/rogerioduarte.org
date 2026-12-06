#!/usr/bin/env python3
"""Revisa a prévia isolada. Reutiliza o conteúdo e servidor do pacote v1, sem publicar.

Uso: python scripts/revisar_previa_visual_v2.py
Entrada: ../rd-previa-20261206/index.html e assets pessoais/fontes deste checkout.
Saída: ../rd-previa-v2-20261206/ e ../rd-previa-v2-20261206.zip.
"""
from pathlib import Path
from html.parser import HTMLParser
import hashlib
import json
import re
import shutil
import zipfile

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT.parent / 'rd-previa-20261206'
OUT = ROOT.parent / 'rd-previa-v2-20261206'
OUT.mkdir(exist_ok=True)
source = (BASE / 'index.html').read_text()
for directory in ['assets', 'data']:
    shutil.copytree(BASE / directory, OUT / directory, dirs_exist_ok=True)
shutil.copytree(ROOT / 'assets/retratos-pessoais', OUT / 'assets/retratos', dirs_exist_ok=True)
shutil.copytree(ROOT / 'assets/fontes-previa', OUT / 'assets/fontes', dirs_exist_ok=True)
for name in ['iniciar.sh', 'servidor.py']:
    shutil.copyfile(BASE / name, OUT / name)


class Sections(HTMLParser):
    """Preserva os fragmentos existentes sem reserializar os projetos."""
    def __init__(self, text):
        super().__init__(convert_charrefs=False)
        self.text, self.depth, self.sections, self.lines = text, 0, {}, [0]
        for line in text.splitlines(keepends=True):
            self.lines.append(self.lines[-1] + len(line))

    def position(self):
        line, column = self.getpos()
        return self.lines[line - 1] + column

    def handle_starttag(self, tag, attrs):
        if tag == 'section':
            if self.depth == 0:
                self.start, self.key = self.position(), dict(attrs).get('id')
            self.depth += 1

    def handle_endtag(self, tag):
        if tag == 'section':
            self.depth -= 1
            if self.depth == 0 and self.key:
                end = self.text.index('>', self.position()) + 1
                self.sections[self.key] = self.text[self.start:end]


parsed = Sections(source)
parsed.feed(source)
sections = parsed.sections
petals = ''.join(
    '<path class="' + ('alternate' if i % 2 else '') + '" '
    f'd="M0 0 C18 -20 50 -112 105 -16 C61 -43 39 18 0 0Z" transform="rotate({i*22.5})"/>'
    for i in range(16)
)
rosette = '<svg viewBox="-115 -115 230 230" aria-hidden="true">' + petals + '</svg>'
hero = '''<section class="intro" id="apresentacao" aria-labelledby="intro-title">
<div class="hero-poster">
  <img class="hero-photo" src="./assets/retratos/gesto.jpg" width="1152" height="1536" fetchpriority="high" alt="Rogério Duarte em preto e branco, piscando um olho e apontando para o alto, com a mão em primeiro plano.">
  <span class="hero-counter">PÁGINA PESSOAL / 01</span>
  <h1 class="hero-title" id="intro-title"><span>Rogério</span><em>Duarte</em></h1>
  <p class="hero-strap">Medicina.<br>Sistemas.<br>Artes e filosofia.</p>
  <img class="hero-inset" src="./assets/retratos/camisa-azul.jpg" width="1536" height="691" alt="Rogério de camisa azul, em fotografia colorida.">
  <span class="hero-side">MEDICINA / SISTEMAS / ARTES</span>
  ROSETTE
  <svg class="hero-linework" viewBox="0 0 250 250" aria-hidden="true"><path d="M231 230C-80 180 32-75 172 30C304 129 124 293 55 158C-8 37 209 11 195 131C183 235 55 154 104 93C150 39 207 132 144 145C104 154 123 104 144 114"/></svg>
</div>
<div class="wrap hero-caption">
 <div class="caption-heading"><span>Medicina e sistemas.</span><span>Artes e filosofia.</span></div>
 <p class="intro-lead"><strong>Rogério Duarte é médico e analista autodidata de sistemas.</strong> Também transita pelas artes e pela filosofia, com experiência acadêmica em matemática, sociologia, antropologia, geofísica e geologia.</p>
 <div class="intro-foot"><a href="#sobre">Sobre a trajetória ↗</a><a href="#projetos">Explorar os projetos ↗</a><a href="#contato">Correspondência ↗</a></div>
</div></section>'''.replace('ROSETTE', rosette.replace('<svg ', '<svg class="hero-rosette" ', 1))

about = '''<section id="sobre" aria-labelledby="sobre-title"><div class="wrap">
<div class="about"><div><div class="kicker">01 / Trajetória</div><h2 id="sobre-title" tabindex="-1">Entre<br>campos.</h2>
 <figure class="section-photo"><img src="./assets/retratos/ceu.jpg" width="1152" height="1536" alt="Rogério ao ar livre, entre folhas, galhos e céu azul." loading="lazy"><figcaption>Rogério Duarte · fotografias do acervo pessoal.</figcaption></figure>
</div><div class="about-copy">
 <p>Medicina e programação fazem parte de uma trajetória que passa também pela matemática, sociologia, antropologia, geofísica e geologia, em experiências acadêmicas nessas áreas.</p>
 <p>Participação na organização de exposições de arte e shows musicais. Literatura concreta e literatura constrangida (palíndromos).</p>
 <p>Na medicina, atenção à pessoa, à sua história, ao sofrimento e à alma humana.</p>
 <div class="bio-facts"><p>Ciência, arte e filosofia aparecem aqui em textos, ferramentas e experiências.</p></div>
</div></div>
<div class="phase-strip" aria-label="Fotografias de diferentes fases"><img src="./assets/retratos/sorriso.jpg" width="691" height="1536" loading="lazy" alt="Retrato de Rogério sorrindo."><img src="./assets/retratos/retrato.jpg" width="691" height="1536" loading="lazy" alt="Retrato de Rogério com cabelos longos e barba."><img src="./assets/retratos/perfil.jpg" width="1536" height="1152" loading="lazy" alt="Rogério em perfil, com uma bicicleta ao fundo."></div>
</div></section>'''

banner = '''<figure class="section-banner"><img src="./assets/retratos/camisa-azul.jpg" width="1536" height="691" loading="lazy" alt="Retrato colorido de Rogério de camisa azul."><figcaption>Medicina<br>e sistemas.</figcaption>ROSETTE</figure>'''.replace('ROSETTE', rosette)
sections['atuacao'] = sections['atuacao'].replace('</section>', '<div class="wrap">' + banner + '</div></section>')
study = '''<div class="wrap"><div class="portrait-study">
 <div class="tonal-image" data-halftone data-pitch="6" data-paper="#f6f0df" data-ink="#921332"><img src="./assets/retratos/olhar.jpg" width="1229" height="1536" loading="lazy" alt="Rogério olhando para o alto, reproduzido em retícula bordô sobre fundo claro."></div>
 <div class="study-copy"><span>Artes / linguagem</span><p>Literatura concreta.<br>Literatura constrangida.<br>Palíndromos.</p>ROSETTE</div>
</div></div>'''.replace('ROSETTE', rosette.replace('<svg ', '<svg class="rosette" ', 1))
sections['interesses'] = sections['interesses'].replace('</section>', '</section>' + study)
sections['contato'] = re.sub(r'<img\b[^>]*class="contact-portrait"[^>]*>', '<img class="contact-portrait" src="./assets/retratos/sorriso.jpg" width="691" height="1536" loading="lazy" alt="Rogério Duarte sorrindo.">', sections['contato'])
sections['contato'] = sections['contato'].replace('Contato.</h2>', 'Contato.</h2>')
# Corrige uma referência semântica já ausente no conteúdo de origem.
sections['gamebras'] = sections['gamebras'].replace('<h2>', '<h2 id="gamebras-title">', 1)
sections['caderno'] = sections['caderno'].replace('Ideias que podem ser examinadas em profundidade.', 'Caderno<br>de estudos.')
sections['interesses'] = sections['interesses'].replace('Artes, ciência<br>e filosofia.', 'Artes, ciência<br>e filosofia.')

groups = [
    ('sobre', 'Trajetória', 'Medicina, sistemas e experiências acadêmicas.', '#ee7436', 'ceu', about),
    ('atuacao', 'Atuação', 'Prática clínica e desenvolvimento de sistemas.', '#edbd32', 'camisa-azul', sections['atuacao']),
    ('projetos', 'Projetos', 'SpatialSeed, Gamebras e Estúdio SVG.', '#35a8ab', None, ''.join(sections[k] for k in ['spatialseed-p5a','projetos','gamebras','experimentos','estudio-como-funciona'])),
    ('caderno', 'Caderno', 'Textos, estudos e ferramentas por assunto.', '#edbd32', None, sections['caderno']),
    ('interesses', 'Artes e ideias', 'Literatura, matemática e filosofia.', '#cf5181', 'olhar', sections['interesses']),
    ('contato', 'Contato', 'Correspondência por e-mail.', '#ee7436', 'sorriso', sections['contato']),
]
rail = '''<nav class="section-index" id="secoes" aria-label="Explorar as seções"><div class="wrap"><div class="index-head"><h2>Índice / Explore as seções</h2><span>Deslize para navegar.</span></div><div class="section-rail">'''
for i, (key, title, description, tone, portrait, content) in enumerate(groups, 1):
    art = f'<img src="./assets/retratos/{portrait}.jpg" alt="" loading="lazy">' if portrait else rosette
    rail += f'<a class="section-link" href="#{key}" data-section="{key}" style="--tile:{tone}"><span class="thumb">{art}<span class="tile-no" aria-hidden="true">{i:02}</span></span><strong>{title}</strong><small>{description}</small></a>'
rail += '</div></div></nav>'
views = ''.join(f'<div class="view" data-view="{key}" style="--tone:{tone}" hidden>{content}</div>' for key, _, _, tone, _, content in groups)
# Vídeos e aplicações incorporadas só são solicitados depois de um clique explícito.
def frame_button(match):
    markup = match.group(0)
    src = re.search(r'src="([^"]+)"', markup).group(1)
    title_match = re.search(r'title="([^"]+)"', markup)
    title = title_match.group(1) if title_match else 'Demonstração'
    return f'<div class="embed-launch"><button type="button" data-load-frame="{src}" data-title="{title}">Abrir demonstração</button></div><p class="embed-note">Demonstração online · abre ao tocar.</p>'
views = re.sub(r'<iframe\b[^>]*>\s*</iframe>', frame_button, views)

css = re.search(r'<style>(.*?)</style>', source, re.S).group(1)
css += '\n' + (ROOT / 'previews/v2/composicao.css').read_text()
tail = source.split('</main>', 1)[1]
scripts = re.findall(r'<script\b[^>]*>.*?</script>', tail, re.S | re.I)
# Mantém menu e integração de catálogo/vídeo; substitui apenas a navegação da prévia.
scripts = [s for s in scripts if 'const views = ' not in s]
navigation = '''(()=>{'use strict';
 const views=[...document.querySelectorAll('[data-view]')],intro=document.getElementById('apresentacao');
 const links=[...document.querySelectorAll('[data-section]')];
 const aliases={'spatialseed-p5a':'projetos',gamebras:'projetos',experimentos:'projetos','estudio-como-funciona':'projetos'};
 function select(id,scroll=false){
  const selected=aliases[id]||id,active=views.find(v=>v.dataset.view===selected);
  intro.hidden=!!active;for(const view of views)view.hidden=view!==active;
  for(const link of links){if(link.dataset.section===selected)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}
  document.getElementById('section-status').textContent=active?'Seção: '+links.find(a=>a.dataset.section===selected).querySelector('strong').textContent:'Apresentação';
  if(scroll){const target=active||((id==='secoes')?document.getElementById('secoes'):intro);target.scrollIntoView({block:'start',behavior:'auto'});const heading=target.querySelector('h1,h2');if(heading){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});}}
 }
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const id=a.getAttribute('href').slice(1);if(!['conteudo','apresentacao','secoes',...views.map(v=>v.dataset.view),...Object.keys(aliases)].includes(id))return;
  e.preventDefault();const target=id==='conteudo'?'apresentacao':id;
  if(location.hash!=='#'+target)history.pushState(null,'','#'+target);select(target,true);
 });
 window.addEventListener('popstate',()=>select(location.hash.slice(1),true));
 window.addEventListener('hashchange',()=>select(location.hash.slice(1),true));
 select(location.hash.slice(1));
})();'''
js = '\n'.join(scripts) + '<script>' + navigation + '</script><script>' + (ROOT/'previews/v2/interacao.js').read_text() + '</script>'
html = '''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#921332"><title>Rogério Duarte · Prévia 2</title><link rel="preload" href="./assets/fontes/NimbusSansNarrow-Bold.otf" as="font" type="font/otf" crossorigin><style>CSS</style></head><body>
<a class="skip" href="#conteudo">Ir para conteúdo</a><header class="site-header"><div class="wrap header-row"><a class="brand" href="#apresentacao">Rogério Duarte<small>Medicina · Sistemas · Artes</small></a><nav id="site-nav" class="nav" aria-label="Navegação principal"><a href="#apresentacao">Apresentação</a><a href="#secoes">Seções</a><a href="https://rogerioduarte.org/laboratorio/">Laboratório 3D</a><a href="#contato">Contato</a></nav><button id="menu-toggle" class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button><span class="top-note">Página pessoal</span></div></header>
<main id="conteudo">HERO RAIL <p class="sr-only" id="section-status" aria-live="polite"></p>VIEWS</main>
<footer class="footer"><div class="wrap"><div class="footer-row"><span>© <span id="year">2026</span> Rogério Duarte</span><span><a href="#apresentacao">Apresentação</a> · <a href="mailto:rd@rogerioduarte.org">rd@rogerioduarte.org</a></span></div><p class="preview-note">Prévia 2 · fotografias pessoais fornecidas pelo autor. Tipografia: Nimbus Sans / Nimbus Sans Narrow, URW. Projetos e demonstrações abrem os endereços publicados.</p></div></footer>JS</body></html>'''
for key, value in [('CSS',css),('HERO',hero),('RAIL',rail),('VIEWS',views),('JS',js)]:
    html = html.replace(key, value)
(OUT / 'index.html').write_text(html)
(OUT / 'LEIA-ME.txt').write_text('''PRÉVIA VISUAL 2 — ROGÉRIO DUARTE — 06/12/2026

Execute no Termux: bash iniciar.sh
URL padrão: http://127.0.0.1:8784/index.html
O servidor informa a pasta real e abre o navegador com termux-open-url.
Se 8784 estiver ocupada, procura uma porta até 8790. Para encerrar: Ctrl+C.
Sem dependências adicionais de Python ou npm. Interface, fontes e fotografias locais.
Links externos, vídeos e demonstrações precisam de internet; demonstrações só carregam ao tocar.
As fotografias originais foram copiadas sem alteração; enquadramentos são feitos em CSS.
A retícula é gerada no Canvas a partir dos tons da foto, com área variável por célula.
Não é uma textura de pontos uniformes. Fallback sem Canvas: fotografia original.
Fontes URW sem modificação; licença e indicação de origem em assets/fontes/LICENCA.txt.
Nenhuma publicação ou mudança na página principal do site nesta revisão.
Para reverter, encerre este servidor e use a pasta da prévia anterior.
''')
(OUT / 'REFERENCIAS.md').write_text('''# Referências e decisões

Direção do autor: Tschichold/Nova Tipografia, formalismo suíço, influência russa,
colagem e cores das referências enviadas de Rogério Duarte (designer).
As imagens de referência orientam a composição; não foram usadas como peças do site.
Retrato principal escolhido pelo autor: fotografia com mão em perspectiva.
Originais e seus hashes: assets/retratos/ORIGENS.json.

Retícula tonal: Adobe, Prepress Terms, páginas 3–4:
https://www.adobe.com/studio/print/pdf/prepress_terms.pdf
Pontos de tinta com área variável reconstituem os tons sobre um suporte claro.
A simulação AM (amplitude modulada) usa grade regular a 45° e pontos redondos.
O parâmetro é em pixels CSS, não uma lineatura física de impressão.
É uma interpretação gráfica em tela; não é uma separação CMYK para gráfica.

Fontes sem modificação: URW base35 Nimbus Sans/Nimbus Sans Narrow.
Origem e código-fonte: https://github.com/ArtifexSoftware/urw-base35-fonts
Licença completa e exceção: assets/fontes/LICENCA.txt.
''')
def package():
    files = [p for p in OUT.rglob('*') if p.is_file() and p.name != 'MANIFESTO.json']
    manifest = {'name':'Prévia visual Rogério Duarte','version':'20261206-v2','sha256':{
        str(p.relative_to(OUT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(files)}}
    (OUT/'MANIFESTO.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    archive=OUT.with_suffix('.zip')
    with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for p in sorted(OUT.rglob('*')):
            if p.is_file():z.write(p,p.relative_to(OUT))
    print(json.dumps({'directory':str(OUT),'zip':str(archive),'bytes':archive.stat().st_size,'sha256':hashlib.sha256(archive.read_bytes()).hexdigest()},ensure_ascii=False))
package()
