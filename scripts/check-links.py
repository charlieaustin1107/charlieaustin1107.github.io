#!/usr/bin/env python3
"""Check relative links and showcase paths. Exit 1 on a broken reference."""
import re, sys
from pathlib import Path
root = Path(__file__).resolve().parents[1]
errors = []
link_re = re.compile(r'\[[^\]]+\]\(([^)]+)\)')
md_files = list(root.rglob('*.md'))
for md in md_files:
    text = md.read_text(encoding='utf-8')
    for m in link_re.finditer(text):
        target = m.group(1).strip()
        if target.startswith(('http://', 'https://', 'mailto:')):
            continue
        if target.startswith('#'):
            continue
        path_part, _, frag = target.partition('#')
        if not path_part:
            continue
        dest = (md.parent / path_part).resolve()
        if not dest.exists():
            errors.append(f'{md.relative_to(root)} -> {target}')
html = (root / 'index.html').read_text(encoding='utf-8')
for src in re.findall(r'src="([^"]+)"', html):
    if src.startswith('http'):
        continue
    if not (root / src).exists():
        errors.append(f'index.html src {src}')
for href in re.findall(r'href="#([^"]+)"', html):
    if f'id="{href}"' not in html:
        errors.append(f'index.html missing id {href}')
gi = (root / '.gitignore').read_text(encoding='utf-8')
for needle in ('*.dbn', 'data/**/*.csv'):
    if needle not in gi:
        errors.append(f'.gitignore missing {needle}')
tracked_bad = []
for p in root.rglob('*'):
    if not p.is_file() or '.git' in p.parts:
        continue
    name = p.name.lower()
    if p.suffix.lower() in {'.dbn', '.zst'} or 'candle' in name or name.endswith('.parquet'):
        tracked_bad.append(str(p.relative_to(root)))
if tracked_bad:
    errors.append('market-data-like files present: ' + ', '.join(tracked_bad))
if errors:
    print('BROKEN')
    print('\n'.join(errors))
    sys.exit(1)
print(f'ok: {len(md_files)} markdown files, showcase images, gitignore')
