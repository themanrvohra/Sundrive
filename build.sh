#!/bin/bash
set -e
export PATH=/tmp/toolchain/usr/bin:$PATH
export LD_LIBRARY_PATH=/tmp/toolchain/usr/lib/x86_64-linux-gnu
if [[ -n "${ZIG:-}" ]]; then
 "$ZIG" c++ -target wasm32-freestanding -std=c++17 -nostdlib -O3 -ffast-math -mbulk-memory -flto -c -o /tmp/engine.o src/engine.cpp
 "$ZIG" wasm-ld --no-entry --export-all -z stack-size=524288 --strip-all /tmp/engine.o -o /tmp/sun.wasm
elif command -v clang++-19 >/dev/null && command -v wasm-ld-19 >/dev/null; then
clang++-19 --target=wasm32 -std=c++17 -nostdlib -O3 -ffast-math -flto -mbulk-memory -Wl,--no-entry -Wl,--export-all -Wl,-z,stack-size=524288 -Wl,--strip-all -o /tmp/sun.wasm src/engine.cpp
else
 cp vendor/engine.wasm /tmp/sun.wasm
fi
cp sw.js dist/sw.js
python3 - <<'PY'
from pathlib import Path
import base64,re
seen=set()
data=Path('src/index.html').read_text()
for f in ['world.js','geometry.js','car.js','physics.js','impacts.js','roadfleet.js','footpaths.js','actors.js','events.js','contacts.js','motors.js','resonance.js','gps.js','gpu.js','region.js','districts.js','frontier.js','marina.js','shower.js','transit.js','aero.js','propulsion.js','horizon.js','approach.js','aircraft.js','lands.js','racepark.js','landmarks.js','highlands.js','aurelia.js','specs.js','collection.js','rivalphysics.js','drivers.js','recovery.js','rivalfx.js','rivalmodels.js','coastcup.js','tour.js','paddock.js','condition.js','company.js','business.js','passport.js','dispatch.js','links-cart.js','peninsula.js','pilot.js','wheel.js','game.js']:
 src=Path('src/'+f).read_text()
 for ident in re.findall(r'^function (\w+)\(',src,re.MULTILINE):
  if ident in seen:raise RuntimeError('Conflicting function '+ident+' in '+f)
  seen.add(ident)
 if data.count('@'+f)!=1: raise RuntimeError('Missing or repeated script slot '+f)
 data=data.replace('@'+f,src)
data=data.replace('/*local-controls*/',Path('src/x7.js').read_text())
data=data.replace('@audio-credits.html',Path('src/audio-credits.html').read_text())
for sheet in ['transport.css','passport.css','business.css','paddock.css']:
 data=data.replace('@'+sheet,Path('src',sheet).read_text())
for f in ['/tmp/sun.wasm','src/inter.ttf','src/sport.ttf','src/icon.svg','src/gallery.webp','src/designer.webp','src/landscape.webp','src/relief.webp','src/botany.bin','src/air-lod.pack','src/pacifica.webp','src/departure.webp',*[f'src/fleet{i}.webp' for i in (0,1,2,3,4,6)]]:
 data=data.replace('@'+f,base64.b64encode(Path(f).read_bytes()).decode())
assert Path('dist/coach/x7.sdc').is_file(), 'Missing BMW X7 game asset'
Path('dist/index.html').write_text(data)
import json,os
if os.environ.get('STANDALONE'):
 cars={p.stem:base64.b64encode(p.read_bytes()).decode() for p in Path('dist/coach').glob('*.sdc')}
 data=data.replace('/*sdc-data*/{}',json.dumps(cars))
 for token,name in [('sdc-driver','driver.js')]:
  if not Path('dist/coach',name).is_file():continue
  data=data.replace('/*'+token+"*/''",json.dumps(base64.b64encode(Path('dist/coach',name).read_bytes()).decode()))
 air={p.name if p.suffix=='.uv' else p.stem:base64.b64encode(p.read_bytes()).decode() for p in Path('dist/aircraft').glob('flight-*')}
 data=data.replace('/*aircraft-data*/{}',json.dumps(air))
 audio={p.stem:base64.b64encode(p.read_bytes()).decode() for p in Path('dist/audio').glob('*.sfx')}
 data=data.replace('/*audio-data*/{}',json.dumps(audio))
 assets={p.stem:base64.b64encode(p.read_bytes()).decode() for p in Path('dist/vehicles').glob('*.bin')}
 Path(os.environ['STANDALONE']).write_text(data.replace('/*vehicle-data*/{}',json.dumps(assets)))
PY
node -e "new Function(require('fs').readFileSync('dist/index.html','utf8').split('<script>')[1].split('</script>')[0])"
