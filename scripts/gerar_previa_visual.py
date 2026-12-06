#!/usr/bin/env python3
"""Gera uma prévia isolada; não substitui index.html nem publica o site."""
from pathlib import Path
from html.parser import HTMLParser
import base64
import re

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT.parent / 'rogerio-previa-visual.html'
source = (ROOT / 'index.html').read_text()


class Sections(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=False)
        self.text = text
        self.lines = [0]
        for line in text.splitlines(keepends=True):
            self.lines.append(self.lines[-1] + len(line))
        self.depth = 0
        self.sections = {}

    def position(self):
        line, col = self.getpos()
        return self.lines[line - 1] + col

    def handle_starttag(self, tag, attrs):
        if tag == 'section':
            if self.depth == 0:
                self.start = self.position()
                self.key = dict(attrs).get('id', '')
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


def photo(path):
    return 'data:image/jpeg;base64,' + base64.b64encode(path.read_bytes()).decode()


portrait = photo(ROOT / 'assets/caricatura-contato.jpg')
statue_path = ROOT.parent / 'chrysippos.jpg'
statue = photo(statue_path) if statue_path.exists() else portrait
petals = ''.join(f'<path d="M0 0 C22 -25 78 -39 111 0 C78 39 22 25 0 0Z" transform="rotate({i*22.5})"/>' for i in range(16))
rosette = '<svg class="rosette" viewBox="-120 -120 240 240" aria-hidden="true">' + petals + '</svg>'
wave = '''<svg class="wave" viewBox="0 0 1000 130" preserveAspectRatio="none" aria-hidden="true"><path d="M0 130 C50 130 90 0 160 0 C120 48 150 110 215 125 C280 110 315 50 280 0 C350 0 390 130 440 130 C490 130 530 0 600 0 C560 48 590 110 655 125 C720 110 755 50 720 0 C790 0 830 130 880 130 C930 130 970 0 1000 0 L1000 130Z"/></svg>'''

CSS = r'''
:root{--paper:#f4f0e7;--ink:#1d1c1a;--red:#ab3048;--teal:#297c78;--ochre:#c5984c;--pink:#ce93a0;--sans:Arial,Helvetica,sans-serif;--serif:Georgia,serif;--line:#1d1c1a3b;--tone:var(--teal)}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:100px}body{margin:0;background:var(--paper);color:var(--ink);font:18px/1.6 var(--sans);overflow-x:clip}a{color:inherit;text-underline-offset:5px}button{font:inherit}button,a{-webkit-tap-highlight-color:transparent}a:focus-visible,button:focus-visible{outline:3px solid var(--red);outline-offset:5px}[hidden]{display:none!important}img{max-width:100%}::selection{background:#ce93a0;color:#111}.wrap{width:min(1260px,calc(100% - 88px));margin:auto}.skip{position:fixed;top:-200px;left:20px;z-index:100;padding:12px;background:white}.skip:focus{top:12px}
.site-header{border-bottom:1px solid var(--ink);background:var(--paper);position:relative;z-index:20}.header-row{display:flex;align-items:center;justify-content:space-between;gap:28px;min-height:91px}.brand{text-decoration:none;font-size:21px;font-weight:800;letter-spacing:-1px;line-height:1.1}.brand small{display:block;font-size:12px;font-weight:400;letter-spacing:.11em;text-transform:uppercase;margin-top:7px}.nav{display:flex;gap:30px;font-size:14px}.nav a{text-decoration:none}.nav a:hover{color:var(--red)}.menu-toggle{display:none}.top-note{font-size:12px;text-transform:uppercase;letter-spacing:.1em;color:var(--red)}
.intro{position:relative;isolation:isolate;min-height:725px;overflow:hidden}.intro-grid{display:grid;grid-template-columns:1.1fr 1fr;gap:10px;align-items:center;padding-top:72px;padding-bottom:62px}.intro-copy{position:relative;z-index:3;max-width:640px}.eyebrow,.kicker,.project-type{font-size:12px;letter-spacing:.09em;text-transform:uppercase;font-weight:700}.eyebrow{margin:0 0 28px;color:var(--red)}h1{font-size:clamp(68px,8.5vw,128px);line-height:.88;letter-spacing:-.075em;margin:0 0 36px;color:var(--red);font-weight:800}h1 span{color:var(--ink);display:block}h1 em{font-style:normal}.intro-lead{max-width:38ch;font-size:22px;line-height:1.45;letter-spacing:-.025em;margin:0 0 20px}.intro-detail{max-width:47ch;font-size:16px;line-height:1.65}.intro-foot{margin-top:30px;display:flex;flex-wrap:wrap;gap:24px;font-size:14px;font-weight:700}.intro-foot a{color:var(--red)}
.collage{position:relative;height:590px;margin-right:-110px;min-width:0}.color-disc{position:absolute;inset:28px 0 40px 0;background:var(--teal);border-radius:51% 49% 0 0;transform:rotate(-9deg);z-index:-1}.halftone{position:absolute;overflow:hidden;isolation:isolate;filter:contrast(1.15)}.halftone img{width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.35)}.halftone:after{content:"";position:absolute;inset:0;background-image:radial-gradient(circle,#f4f0e7 1.2px,transparent 1.7px);background-size:7px 7px;mix-blend-mode:screen;opacity:.77;pointer-events:none}.statue{left:-18px;top:11px;width:55%;height:395px;transform:rotate(-10deg);clip-path:polygon(14% 0,100% 3%,97% 83%,34% 100%,0 68%)}.statue img{object-position:center 18%}.portrait{right:9%;top:151px;width:55%;height:400px;transform:rotate(8deg);clip-path:polygon(0 5%,88% 0,100% 91%,12% 100%)}.portrait img{object-position:50% 17%}.rosette{position:absolute;width:245px;right:15%;top:-2px;fill:var(--ochre);transform:rotate(12deg)}.collage .rosette:nth-of-type(2){width:130px;left:0;top:400px;fill:var(--red);transform:rotate(-14deg)}.spiral{position:absolute;left:-39px;bottom:52px;width:260px;height:180px;fill:none;stroke:var(--ink);stroke-width:1.5;z-index:2}.collage-caption{position:absolute;bottom:0;right:17%;max-width:240px;font-size:11px;line-height:1.5;text-align:right}.wave{display:block;width:100%;height:80px;fill:var(--pink);position:absolute;bottom:-1px;left:0;z-index:-1}
.section-index{border-block:1px solid var(--ink);background:var(--paper);padding-block:23px 18px;scroll-margin-top:0}.index-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:15px;gap:15px}.index-head h2{font-size:14px;letter-spacing:.09em;text-transform:uppercase;color:var(--red);margin:0}.index-head span{font-size:12px}.section-rail{display:flex;gap:18px;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:auto;scrollbar-color:var(--red) #dfd9cd;padding-bottom:15px}.section-rail::-webkit-scrollbar{height:9px}.section-rail::-webkit-scrollbar-track{background:#dfd9cd}.section-rail::-webkit-scrollbar-thumb{background:var(--red);border-radius:0}.section-link{flex:0 0 184px;scroll-snap-align:start;text-decoration:none;border-top:3px solid transparent;padding-top:7px}.section-link[aria-current="page"]{border-color:var(--red)}.thumb{height:104px;display:block;overflow:hidden;position:relative;background:var(--tile);margin-bottom:10px}.thumb img{width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.3);mix-blend-mode:multiply;opacity:.8}.thumb:after{content:"";position:absolute;inset:0;background:radial-gradient(circle,#f4f0e7 1px,transparent 1.6px) 0 0/6px 6px;opacity:.5}.thumb svg{position:absolute;width:110px;height:110px;top:-6px;left:40px;fill:#1d1c1a}.section-link strong{display:block;font-size:16px;line-height:1.2;letter-spacing:-.03em}.section-link small{display:block;font-size:12px;line-height:1.4;margin-top:5px}.section-link:hover strong{color:var(--red)}
.view{padding-block:58px 74px;position:relative;min-height:420px;border-bottom:1px solid var(--ink)}.view[style]{border-top:8px solid var(--tone)}.view p,.view li{color:var(--ink)!important}.view h2{font-size:clamp(35px,4vw,64px);line-height:1.04;letter-spacing:-.05em;color:var(--red)!important;max-width:21ch;margin:15px 0 30px;font-weight:750}.view h3{font-size:24px;line-height:1.15;letter-spacing:-.04em;color:var(--red)}.view section{background:transparent!important;color:var(--ink)!important;border:0!important}.view>section+section{border-top:1px solid var(--line)!important;padding-top:52px!important;margin-top:50px}.section-head{display:flex;gap:30px;justify-content:space-between;align-items:start;margin-bottom:32px}.section-head .section-text{max-width:40ch;font-size:17px;margin:15px 0}.kicker{color:var(--red)}.about,.interest-layout{display:grid;grid-template-columns:1fr 1fr;gap:70px}.about-copy{font-size:21px;max-width:45ch}.about-copy p:first-child{margin-top:15px}.bio-facts{font-size:17px;border-top:1px solid var(--ink);padding-top:22px;margin-top:28px}.section-photo{height:260px;overflow:hidden;margin:35px -25px 0 40px;position:relative;background:var(--tone)}.section-photo img{width:100%;height:100%;object-fit:cover;filter:grayscale(1);mix-blend-mode:multiply}.section-photo:after{content:"";position:absolute;inset:0;background:radial-gradient(circle,#f4f0e7 1.2px,transparent 1.7px) 0 0/8px 8px;mix-blend-mode:screen}
.discipline-grid,.project-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px}.discipline,.project{border-top:2px solid var(--ink);padding-top:20px;min-width:0}.discipline .card-index{font-size:12px;letter-spacing:.1em;color:var(--red)}.discipline p,.project p{font-size:16px;line-height:1.65}.project-visual{display:block;width:100%;height:170px;overflow:hidden;background:var(--tone)!important}.project-visual svg{width:100%;height:100%;mix-blend-mode:multiply}.project-body{padding-top:20px}.project-type{font-size:11px}.more{font-size:14px;font-weight:700;color:var(--red)}.project-grid{margin-top:36px}.project:last-child{grid-column:1/-1;display:grid;grid-template-columns:1fr 2fr;gap:28px}.project:last-child .project-body{padding:0}.button{display:inline-block;padding:12px 17px;border:1px solid var(--ink);border-radius:0!important;text-decoration:none;font-size:14px;font-weight:700;line-height:1.3;background:transparent;color:var(--ink)!important}.button-primary{background:var(--red);border-color:var(--red);color:var(--paper)!important}.button:hover{background:var(--ink);color:var(--paper)!important}.rd-home-media{display:grid;grid-template-columns:1.2fr 1fr;gap:28px}.rd-youtube-stage{aspect-ratio:16/9;position:relative;background:var(--ink);overflow:hidden}.rd-youtube-stage iframe{position:absolute;inset:0;width:100%;height:100%;border:0}.rd-youtube-trigger{position:absolute;inset:0;width:100%;height:100%;border:0;padding:0;background:var(--ink);cursor:pointer}.rd-youtube-image{width:100%;height:100%;object-fit:cover}.rd-youtube-action{position:absolute;bottom:14px;left:14px;padding:10px 14px;background:var(--red);color:#fff;font-size:14px}.rd-youtube-mask{position:absolute;inset:0;background:linear-gradient(transparent,#1115)}.rd-youtube-info p{font-size:15px}.rd-youtube-links{display:flex;flex-wrap:wrap;gap:14px;font-size:13px}.rd-studio-grid{display:grid;grid-template-columns:1fr 1.2fr;gap:38px}.rd-studio-iframe{width:100%;min-height:420px;border:1px solid var(--ink);background:#111}.rd-studio-actions{display:flex;flex-wrap:wrap;gap:10px}.rd-studio-note{font-size:13px}.interest-line{display:flex;gap:20px;padding:15px 0;border-top:1px solid var(--line)}.interest-line>span{font-size:12px;color:var(--red);padding-top:7px}.interest-line h3{font-size:21px;margin:0 0 5px}.interest-line p{font-size:16px;margin:0}.rd-editorial-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:0 30px}.rd-editorial-cards a{display:block;border-top:2px solid var(--ink);padding:23px 0 30px;text-decoration:none}.rd-editorial-cards strong{font-size:23px;line-height:1.1;display:block;color:var(--red);letter-spacing:-.04em}.rd-editorial-cards span{display:block;font-size:16px;margin-top:15px}.rd-editorial-foot{display:flex;flex-wrap:wrap;gap:20px;align-items:center;font-size:14px}.contact-inner{display:flex;gap:35px;align-items:center;justify-content:space-between}.contact-identity{display:flex;gap:30px;align-items:center}.contact-portrait{width:150px;height:200px;object-fit:cover;filter:grayscale(1);border-radius:0}.contact-inner p{font-size:17px;max-width:43ch}.mail-link{white-space:nowrap}.footer{padding:25px 0 35px;font-size:12px}.footer-row{display:flex;justify-content:space-between;gap:25px}.footer a{color:var(--red)}.preview-note{padding:13px 0;font-size:12px;border-bottom:1px solid var(--line)}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(min-width:1500px){.collage{margin-right:-150px}.intro{min-height:770px}}
@media(max-width:950px){.wrap{width:calc(100% - 48px)}.intro-grid{grid-template-columns:1fr 1fr;padding-top:54px}.intro-lead{font-size:19px}.collage{height:530px;margin-right:-80px}.portrait{height:330px;top:160px}.statue{height:340px;top:50px}.collage .rosette{width:190px;top:30px}.rosette{width:200px}.about,.interest-layout{gap:35px}.discipline-grid,.project-grid{grid-template-columns:repeat(2,1fr)}.project:last-child{grid-template-columns:1fr;grid-column:auto}.contact-inner{display:block}.mail-link{margin-top:22px}.rd-editorial-cards{grid-template-columns:1fr 1fr}.nav{gap:18px}}
@media(max-width:640px){.wrap{width:calc(100% - 40px)}.header-row{min-height:76px;gap:10px}.brand{font-size:18px}.brand small{font-size:10px}.top-note{display:none}.menu-toggle{display:block;border:1px solid var(--ink);background:transparent;font-size:13px;padding:7px 10px}.nav{display:none;position:absolute;top:100%;left:0;right:0;background:var(--paper);padding:20px;border-bottom:1px solid var(--ink);flex-direction:column}.nav[data-open="true"]{display:flex}.intro-grid{display:block;padding-top:44px;padding-bottom:36px}.intro h1{font-size:82px;margin-bottom:25px}.intro-lead{font-size:19px;line-height:1.5}.intro-detail{font-size:15px}.intro-foot{margin-top:24px;gap:18px;font-size:13px}.eyebrow{font-size:11px;margin-bottom:21px}.collage{height:400px;margin:28px -40px 20px 15px}.color-disc{inset:0 0 20px 12px}.statue{height:286px;top:0;width:53%;left:-16px}.portrait{top:90px;height:280px;right:8%;width:53%}.collage .rosette{width:170px;top:-8px;right:9%}.collage .rosette:nth-of-type(2){width:100px;top:280px;left:-20px}.spiral{width:180px;left:-25px;bottom:15px}.collage-caption{right:14%;bottom:-17px;font-size:10px;max-width:190px}.wave{height:50px}.section-index{padding-top:18px}.index-head span{max-width:17ch;text-align:right;font-size:11px}.section-rail{gap:14px}.section-link{flex-basis:153px}.thumb{height:92px}.section-link strong{font-size:15px}.section-link small{font-size:12px}.view{padding-block:38px 48px}.view h2{font-size:42px}.section-head{display:block}.section-head .section-text{margin-top:0}.about,.interest-layout,.rd-home-media,.rd-studio-grid{display:block}.about-copy{font-size:19px}.section-photo{margin:25px -20px 30px 25px;height:220px}.discipline-grid,.project-grid,.rd-editorial-cards{grid-template-columns:1fr}.project-grid{gap:34px}.discipline-grid{gap:25px}.rd-youtube-info{margin-top:25px}.rd-studio-iframe{margin-top:25px;min-height:440px}.contact-identity{gap:20px;align-items:start}.contact-portrait{width:85px;height:125px}.contact-inner h2{font-size:35px}.footer-row{display:block}.footer-row>span{display:block;margin-top:10px}.preview-note{font-size:11px}.button{font-size:13px}.interest-copy{font-size:18px}.mail-link{font-size:13px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
'''

# Título como parte da composição; no celular, colagem antes da legenda.
CSS += '''h1{transform:perspective(1000px) rotateY(-12deg) rotate(-3deg);transform-origin:0 60%}
@media(max-width:640px){.intro-grid{display:flex;flex-direction:column;align-items:stretch}.intro-copy{display:contents}.eyebrow{order:0}.intro h1{order:1;position:relative;z-index:3;align-self:flex-start;margin-bottom:-28px}.collage{order:2;flex:none;margin-top:-15px}.intro-lead{order:3;font-size:16px;max-width:none;margin-top:24px}.intro-detail{order:4;font-size:14px}.intro-foot{order:5}}'''

intro = f'''<section class="intro" id="apresentacao" aria-labelledby="intro-title"><div class="wrap intro-grid"><div class="intro-copy"><p class="eyebrow">Medicina · Sistemas · Artes</p><h1 id="intro-title"><span>Rogério</span>Duarte.</h1><p class="intro-lead">Médico e analista autodidata de sistemas. Artes, filosofia e experiência acadêmica em matemática, sociologia, antropologia, geofísica e geologia.</p><p class="intro-detail">Organização de exposições de arte e shows musicais. Literatura concreta e constrangida, incluindo palíndromos. Na medicina, atenção à pessoa, ao sofrimento e à alma humana.</p><div class="intro-foot"><a href="#sobre">Sobre a trajetória</a><a href="#projetos">Explorar os projetos</a><a href="#contato">Contato</a></div></div><div class="collage"> <div class="color-disc"></div>{rosette}{rosette}<div class="halftone statue"><img src="{statue}" alt="Fotografia de escultura de Crisipo, acervo do Metropolitan Museum of Art"></div><div class="halftone portrait"><img src="{portrait}" alt="Retrato ilustrado de Rogério Duarte, reaproveitado do site atual"></div><svg class="spiral" viewBox="0 0 260 180" aria-hidden="true"><path d="M246 161 C60 197 -37 80 50 29 C124 -15 223 39 203 105 C184 169 61 161 60 91 C59 35 160 27 167 84 C175 132 103 137 98 93 C94 61 144 59 141 87 C138 107 120 101 122 87"/></svg><p class="collage-caption">Colagem provisória · escultura do acervo The Met e ilustração existente do site.</p></div></div>{wave}</section>'''

about = '''<section id="sobre" aria-labelledby="sobre-title"><div class="wrap about"><div><div class="kicker">Apresentação</div><h2 id="sobre-title" tabindex="-1">Uma trajetória<br>por vários campos.</h2><div class="section-photo"><img src="''' + statue + '''" alt="Detalhe da fotografia da escultura de Crisipo" loading="lazy"></div></div><div class="about-copy"><p>Medicina, sistemas, artes e filosofia. Experiência acadêmica em matemática, sociologia, antropologia, geofísica e geologia.</p><p>Participação na organização de exposições de arte e shows musicais. Interesse por literatura concreta e literatura constrangida, incluindo palíndromos.</p><p>Na medicina, a atenção se volta à pessoa: sua história, seu sofrimento e sua vida interior.</p><div class="bio-facts"><p><strong>Paciente.</strong> Do latim <em>patiens</em>, ligado a sofrer e suportar. A pessoa e sua experiência dão sentido ao cuidado.</p></div></div></div></section>'''

sections['contato'] = sections['contato'].replace('Projetos relevantes começam com uma boa pergunta.', 'Contato.').replace('Para conversar sobre ciência, tecnologia, desenvolvimento de software e iniciativas interdisciplinares, o contato pode ser feito diretamente por e-mail.', 'Correspondência sobre medicina, sistemas, artes e pesquisa.')
sections['atuacao'] = sections['atuacao'].replace('Três perspectivas complementares.', 'Medicina e sistemas.').replace('A experiência profissional e o estudo contínuo orientam projetos que combinam rigor, praticidade e atenção ao contexto.', 'Prática clínica, desenvolvimento de ferramentas e estudo.')
sections['interesses'] = sections['interesses'].replace('Questões que atravessam disciplinas.', 'Artes, ciência<br>e filosofia.')
groups = [
    ('sobre','Trajetória','Medicina, sistemas e formação.','#ce93a0',about),
    ('atuacao','Atuação','Cuidado, software e investigação.','#8caaa0',sections['atuacao']),
    ('projetos','Projetos','SpatialSeed, Gamebras e Estúdio SVG.','#c8a35e',''.join(sections[k] for k in ['spatialseed-p5a','projetos','gamebras','experimentos','estudio-como-funciona'])),
    ('caderno','Caderno','Textos e estudos por assunto.','#b18eaf',sections['caderno']),
    ('interesses','Artes e ideias','Matemática, linguagem e filosofia.','#86a8a1',sections['interesses']),
    ('contato','Contato','Correspondência e projetos.','#c98b73',sections['contato'])
]
rail = '<nav class="section-index" id="secoes" aria-label="Explorar as seções"><div class="wrap"><div class="index-head"><h2>Explore as seções</h2><span>Deslize as miniaturas para navegar.</span></div><div class="section-rail">'
for i,(key,title,desc,color,_) in enumerate(groups):
    art = '<img src="'+statue+'" alt="" loading="lazy" style="object-position:'+str(30+i*10)+'% '+str(15+i*12)+'%">' if i%2==0 else rosette
    rail += f'<a class="section-link" href="#{key}" data-section="{key}" style="--tile:{color}"><span class="thumb">{art}</span><strong>{title}</strong><small>{desc}</small></a>'
rail += '</div></div></nav>'
views = ''.join(f'<div class="view" data-view="{key}" style="--tone:{color}">{html}</div>' for key,_,_,color,html in groups)
tail = source.split('</main>',1)[1]
scripts = '\n'.join(re.findall(r'<script\b[^>]*>.*?</script>',tail,re.S|re.I))
scripts = scripts.replace("fetch('./data/social-latest.json'", "fetch('https://rogerioduarte.org/data/social-latest.json'")
JS = r'''
(() => {
  const views = [...document.querySelectorAll('[data-view]')];
  const intro = document.getElementById('apresentacao');
  const links = [...document.querySelectorAll('[data-section]')];
  const aliases = {'spatialseed-p5a':'projetos',gamebras:'projetos',experimentos:'projetos','estudio-como-funciona':'projetos'};
  function select(id, scroll=false) {
    const selected = aliases[id] || id;
    const valid = views.some(v => v.dataset.view === selected);
    intro.hidden = valid;
    for (const view of views) view.hidden = !valid || view.dataset.view !== selected;
    for (const link of links) {
      if (link.dataset.section === selected) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    if (valid) {
      const active = views.find(v => !v.hidden);
      document.body.style.setProperty('--tone',active.style.getPropertyValue('--tone'));
      document.getElementById('section-status').textContent = 'Seção: '+links.find(a=>a.dataset.section===selected).querySelector('strong').textContent;
      if (scroll) document.getElementById('secoes').scrollIntoView({block:'start',behavior:'auto'});
    } else if (scroll) window.scrollTo({top:0,behavior:'auto'});
  }
  document.addEventListener('click',event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const id = link.getAttribute('href').slice(1);
    if (!['conteudo','apresentacao','secoes',...views.map(v=>v.dataset.view),...Object.keys(aliases)].includes(id)) return;
    event.preventDefault();
    const target = id==='conteudo'?'apresentacao':id;
    select(target,true);
    if (location.hash !== '#'+target) location.hash = target;
    if(target==='secoes')document.getElementById('secoes').scrollIntoView();
  });
  window.addEventListener('hashchange',()=>select(location.hash.slice(1)));
  select(location.hash.slice(1));
})();
'''

html = f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="https://rogerioduarte.org/"><meta name="robots" content="noindex,nofollow"><title>Rogério Duarte · Prévia visual</title><style>{CSS}</style></head><body><a class="skip" href="#conteudo">Ir para conteúdo</a><header class="site-header"><div class="wrap header-row"><a class="brand" href="#apresentacao">Rogério Duarte<small>Medicina · Sistemas · Artes</small></a><nav id="site-nav" class="nav" aria-label="Navegação principal"><a href="#apresentacao">Apresentação</a><a href="#secoes">Seções</a><a href="https://rogerioduarte.org/laboratorio/">Laboratório 3D</a><a href="#contato">Contato</a></nav><button id="menu-toggle" class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button><span class="top-note">Página pessoal</span></div></header><main id="conteudo">{intro}{rail}<p class="sr-only" id="section-status" aria-live="polite"></p>{views}</main><footer class="footer"><div class="wrap"><div class="footer-row"><span>© <span id="year">2026</span> Rogério Duarte</span><span><a href="#apresentacao">Apresentação</a> · <a href="mailto:rd@rogerioduarte.org">rd@rogerioduarte.org</a></span></div><p class="preview-note">Prévia de design. Os projetos abrem os endereços já publicados. Fotografia de escultura: The Metropolitan Museum of Art, objeto 24.243, domínio público. Retrato ilustrado: acervo do site; substituição por fotografias pessoais prevista.</p></div></footer>{scripts}<script>{JS}</script></body></html>'''
# Mantém o retrato local autocontido também na seção de contato.
html = html.replace('src="./assets/caricatura-contato.jpg"', 'src="'+portrait+'"')
html = html.replace('Médico e analista autodidata de sistemas. Artes, filosofia e experiência acadêmica em matemática, sociologia, antropologia, geofísica e geologia.', 'Rogério Duarte é médico e analista autodidata de sistemas. Também transita pelas artes e pela filosofia, com experiência acadêmica em matemática, sociologia, antropologia, geofísica e geologia.')
html = html.replace('Medicina, sistemas, artes e filosofia. Experiência acadêmica em matemática, sociologia, antropologia, geofísica e geologia.', 'Rogério Duarte é médico e analista autodidata de sistemas. Também transita pelas artes e pela filosofia, com experiência acadêmica em matemática, sociologia, antropologia, geofísica e geologia.')
html = html.replace('Participação na organização de exposições de arte e shows musicais. Interesse por literatura concreta e literatura constrangida, incluindo palíndromos.', 'Participou da organização de exposições de arte e shows musicais. Seus interesses incluem literatura concreta e literatura constrangida, como os palíndromos.')
OUT.write_text(html)
print(OUT)
print('Bytes:',OUT.stat().st_size)
