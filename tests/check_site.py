"""Check generated public HTML, links and shared navigation using stdlib."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import posixpath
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
assert len(public) >= 31, f"Páginas ausentes: {len(public)}"
for page in public:
    source = page.read_text(encoding='utf-8')
    assert '{{' not in source and '{%' not in source, f"Liquid não renderizado: {page}"
    parser = Inspect()
    parser.feed(source)
    assert (parser.header, parser.main, parser.footer) == (1, 1, 1), page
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
print(f'OK: {len(public)} páginas públicas com layout compartilhado e links locais válidos.')
