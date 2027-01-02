from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import sys

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else "_site")
BASE = "/CapyIsland"

class Inspect(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []
        self.footer = 0
        self.header = 0
        self.main = 0
        self.images = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'footer' and 'site-footer' in attrs.get('class', '').split():
            self.footer += 1
        if tag == 'header' and 'site-header' in attrs.get('class', '').split():
            self.header += 1
        if tag == 'main':
            self.main += 1
        if tag == 'img':
            self.images += 1
        for attr in ('href', 'src'):
            if attr in attrs:
                self.refs.append(attrs[attr])

public = [ROOT / 'index.html', ROOT / '404.html', ROOT / 'main/inicio.html',
          ROOT / 'main/sobre.html', ROOT / 'main/novidades.html', ROOT / 'main/capyoscar.html']
public += sorted((ROOT / 'articles').glob('*.html'))
public += sorted((ROOT / 'main').glob('jornal*.html'))
public += sorted((ROOT / 'wiki').glob('*.html'))
assert len(public) >= 48, f"Páginas ausentes: {len(public)}"
for page in public:
    source = page.read_text(encoding='utf-8')
    assert '{{' not in source and '{%' not in source, f"Liquid não renderizado: {page}"
    parser = Inspect()
    parser.feed(source)
    redirects = {'arcade.html': 'minigames.html', 'moradores.html': 'residentes.html'}
    if page.parent == ROOT / 'wiki' and page.name in redirects:
        target = BASE + '/wiki/' + redirects[page.name]
        assert 'http-equiv="refresh"' in source and 'noindex' in source and target in parser.refs, page
    else:
        assert (parser.header, parser.main, parser.footer) == (1, 1, 1), page
    assert "sound-toggle" not in source, page
    for ref in parser.refs:
        url = urlsplit(ref)
        if url.netloc or url.scheme or not url.path:
            continue
        path = unquote(url.path)
        if path.startswith(BASE + '/'):
            target = ROOT / path[len(BASE) + 1:]
        elif path.startswith('/'):
            raise AssertionError(f"Caminho absoluto sem baseurl: {page}: {ref}")
        else:
            target = page.parent / path
        if target.is_dir():
            target /= 'index.html'
        assert target.exists(), f"Link local quebrado: {page}: {ref}"
special = [ROOT / 'main' / name for name in ('C-637.html', 'PbQdphLvY.html', 'projeto.html', 'timer.html', 'profundezas.html', 'profundezas-3d.html')]
special += [ROOT / 'internal/index.html', *sorted((ROOT / 'internal/src').glob('*.html'))]
for page in special:
    source = page.read_text(encoding='utf-8')
    assert '{{' not in source and '{%' not in source, page
    assert 'assets/css/special.css' in source and 'assets/js/site.js' in source, page
    assert 'sound-toggle' not in source, page
    parser = Inspect()
    parser.feed(source)
    for ref in parser.refs:
        url = urlsplit(ref)
        if url.netloc or url.scheme or not url.path: continue
        path = unquote(url.path)
        target = ROOT / path[len(BASE) + 1:] if path.startswith(BASE + '/') else page.parent / path
        if target.is_dir(): target /= 'index.html'
        assert target.exists(), f"Link local quebrado: {page}: {ref}"
assert len(list((ROOT / 'assets/wiki').glob('*.webp'))) == 11
print(f'OK: {len(public)} páginas públicas e {len(special)} páginas especiais.')


assert (ROOT / 'assets/glyphs/glyph_F1.webp').exists()
assert (ROOT / 'glyphs/index.html').exists()
assert 'opacity: .7' in (ROOT / 'assets/css/site.css').read_text()
assert '.site-header { background: #080808; color: #fff;' in (ROOT / 'assets/css/site.css').read_text()

assert '.wiki-navigation a .capy-glyph, .wiki-grid li a .capy-glyph, .wiki-article h1 .capy-glyph { width: 2em; height: 2em;' in (ROOT / 'assets/css/site.css').read_text()

assert 'profundezas-3d.html' in (ROOT / 'main/profundezas.html').read_text()
assert 'assets/js/depths-3d.js' in (ROOT / 'main/profundezas-3d.html').read_text()

css = (ROOT / 'assets/css/site.css').read_text()
assert '.slide img { object-fit: cover;' in css
assert 'object-fit: cover; object-position: center;' in css
special_css = (ROOT / 'assets/css/special.css').read_text()
assert 'animation: bubble 12s linear infinite' in special_css
assert 'data-boot-audio' in (ROOT / 'internal/src/teste.html').read_text()
assert 'contextmenu' in (ROOT / 'assets/js/site.js').read_text()
