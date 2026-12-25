from pathlib import Path
from base64 import b64encode
root = Path(__file__).parent
html = (root / 'templates/index.html').read_text(encoding='utf8')
css = (root / 'static/style.css').read_text(encoding='utf8')
js = (root / 'static/app.js').read_text(encoding='utf8')
image = b64encode((root / 'static/repayment-example.png').read_bytes()).decode('ascii')
html = html.replace('src="/static/repayment-example.png"', f'src="data:image/png;base64,{image}"')
html = html.replace('<link rel="stylesheet" href="/static/style.css">', f'<style>{css}</style>')
html = html.replace('<script src="/static/app.js"></script>', f'<script>{js}</script>')
(root / 'KavachSync-Offline.html').write_text(html, encoding='utf8')
