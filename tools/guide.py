"""Create the offline, searchable v30 flight and performance guide."""
import base64,json,re,sys,html
from pathlib import Path
src=Path('src')
def enc(file):
    return base64.b64encode((src/file).read_bytes()).decode()
def data(js):
    return json.dumps(js,ensure_ascii=False, separators=(',',':')).replace('</','<\\/')
names=re.findall(r"\{id:'[^']+',base:\d+,name:'([^']+)'",(src/'collection.js').read_text())
names+=re.findall(r'^ \["[^"]+","([^"]+)"',(src/'collection.js').read_text(),re.M)
names+=['BMW M4 Competition Club','Porsche 911 Carrera 4S Circuit','Lamborghini Lanzador R']
designer=[m+' '+n for m,n in re.findall(r"^ \['[^']+','([^']+)','([^']+)',\d+,",(src/'x7.js').read_text(),re.M)]
assert len(names)==152 and len(designer)==16
doc=Path('docs/Performance.md').read_text()
rows=[]
for line in doc.splitlines():
    if not line.startswith('| ') or line.startswith(('| Vehicle |','| ---')):continue
    title,sec,mph,kind,notes,links=line[2:-2].split(' | ')
    special=len(rows)<16
    i=(designer if special else names).index(title)
    urls=re.findall(r'\[([^\]]+)\]\((https?://.+?)\)(?: · |$)',links)
    assert urls or 'No verified' in links, links
    rows.append([title,None if sec=='N/A' else float(sec),int(mph),kind,notes,urls,special,i])
assert len(rows)==168
fleet=['Cessna 172','ATR 72-600','Embraer ERJ-135','F-15E Strike Eagle','Air France A318-100','Delta A350-900','Airbus A380-800']
art=[enc('departure.webp' if i==5 else 'fleet%d.webp'%i) for i in range(7)]
credits=(src/'index.html').read_text().split('<details id="modelNotes">')[1].split('<div class="row wide" id="garage"')[0]
credits=credits.replace('Model credits &amp; career unlocks','Model credits and licenses')
htmltext=Path('tools/guide-template.html').read_text()
for token,val in [('CARS',data(rows)),('NAMES',data(fleet)),('PLATES',data(art)),('CREDITS',credits),('LICENSES',html.escape((src/'inter-license.txt').read_text()+'\n'+(src/'barlow-condensed-license.txt').read_text())),('MARK',(src/'icon.svg').read_text()),('INTER',enc('inter.ttf')),('SPORT',enc('sport.ttf')),('CAR_SHEET',enc('gallery.webp')),('DESIGN_SHEET',enc('designer.webp'))]:
    htmltext=htmltext.replace('{{'+token+'}}',val)
Path(sys.argv[1]).write_text(htmltext)
