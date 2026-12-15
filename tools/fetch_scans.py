"""Fetch the optional CC0 landscape source files. Web builds use only baked data."""
import hashlib
import json
from pathlib import Path
from urllib.request import urlopen, Request

assets = json.loads(Path('tools/scans.json').read_text())['assets']
cache = Path('scans')
cache.mkdir(exist_ok=True)
for family in assets.values():
    for name, item in family['files'].items():
        path = cache / name
        digest = item['sha256']
        if path.exists() and hashlib.sha256(path.read_bytes()).hexdigest() == digest:
            continue
        print('Fetching', name)
        request = Request(item['url'], headers={'User-Agent': 'Sundrive landscape asset preparation'})
        with urlopen(request, timeout=120) as source:
            data = source.read()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f'{name} failed verification. Check its source before updating scans.json.')
        path.write_bytes(data)
