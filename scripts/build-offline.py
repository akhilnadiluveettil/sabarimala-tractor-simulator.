from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
release = root / 'release/index.html'
html = release.read_text(encoding='utf-8')

for module in ('world', 'crossings', 'traffic', 'snapshots', 'voice-session', 'relay-client', 'cameras', 'exhaust'):
    source = (root / 'src/game' / f'{module}.js').read_text(encoding='utf-8-sig')
    source = re.sub(r'^(?:import .*|export \{.*\};)\n?', '', source, flags=re.M).rstrip()
    marker = module.upper()
    begin, end = f'// BEGIN GENERATED {marker}', f'// END GENERATED {marker}'
    html, count = re.subn(f'{begin}.*?{end}', lambda _: f'{begin}\n{source}\n{end}', html, flags=re.S)
    if count != 1:
        raise RuntimeError(f'Expected one insertion point for {module}')

release.write_text(html, encoding='utf-8', newline='\n')
offline = re.sub(r'<link rel="(?:manifest|icon)"[^>]*>', '', html)
offline = re.sub(r'<script>\(\(\)=>\{let pending;.*?</script>', '', offline, flags=re.S)
(root / 'play-offline.html').write_text(offline, encoding='utf-8', newline='\n')
