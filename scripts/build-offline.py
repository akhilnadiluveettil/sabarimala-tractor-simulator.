from pathlib import Path
import re
base=Path(__file__).resolve().parents[1]
parts=[]
for name in ['polish','engineSample','audio','world','paClips','defaultMusic','publicAddress','drive','mission','traffic','multiplayer','webgl','software','offline']:
 s=(base/'src/game'/f'{name}.js').read_text()
 s=re.sub(r'import[^;]+;', '',s)
 s=re.sub(r'\bexport\s+', '',s)
 parts.append(s)
html=(base/'scripts/offline-template.html').read_text().replace('/*STYLE*/',(base/'src/style.css').read_text()).replace('/*SCRIPT*/','\n'.join(parts))
(base/'play-offline.html').write_text(html)
