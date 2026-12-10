from pathlib import Path
import subprocess,sys,json,hashlib
from PIL import Image, ImageDraw
root=Path(__file__).resolve().parents[1]; out=root/'release';out.mkdir(exist_ok=True)
subprocess.run([sys.executable,str(root/'scripts/build-offline.py')],check=True)
html=(root/'play-offline.html').read_text().replace('</head>','<meta name="theme-color" content="#17291f"><link rel="manifest" href="./manifest.webmanifest"><link rel="icon" href="./icon-192.png"></head>')
html=html.replace('<div class="small" id="saveStatus"></div>','<button id="installGame" hidden>Install game</button><div class="small" id="installStatus"></div><div class="small" id="saveStatus"></div>')
html=html.replace('</body>','''<script>(()=>{let pending;const btn=document.getElementById('installGame'),status=document.getElementById('installStatus');window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pending=e;btn.hidden=false;});btn.onclick=async()=>{if(!pending)return;try{await pending.prompt();const result=await pending.userChoice;status.textContent=result.outcome==='accepted'?'Installation requested.':'Installation dismissed.';}catch{status.textContent='Use the browser install menu.';}pending=null;btn.hidden=true;};window.addEventListener('appinstalled',()=>{btn.hidden=true;status.textContent='Game installed.';});if('serviceWorker'in navigator&&isSecureContext){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{status.textContent='Offline cache ready · use browser menu to install.';}).catch(()=>{status.textContent='Offline caching unavailable; online play still works.';});}})();</script></body>''')
(out/'index.html').write_text(html)
for n in [192,512]:
 im=Image.new('RGB',(n,n),'#193124');d=ImageDraw.Draw(im);d.polygon([(0,n*.65),(n*.28,n*.26),(n*.60,n*.65),(n*.8,n*.40),(n,n*.63),(n,n),(0,n)],fill='#41623b');d.rounded_rectangle((n*.22,n*.44,n*.78,n*.68),radius=n*.03,fill='#b63028');d.rectangle((n*.34,n*.30,n*.55,n*.53),fill='#d84b38');
 for x,r in [(.31,.12),(.72,.085)]:
  d.ellipse((n*(x-r),n*(.68-r),n*(x+r),n*(.68+r)),fill='#151b17');d.ellipse((n*(x-r*.4),n*(.68-r*.4),n*(x+r*.4),n*(.68+r*.4)),fill='#d1a35e')
 im.save(out/f'icon-{n}.png')
(out/'manifest.webmanifest').write_text(json.dumps({'name':'Sabarimala Tractor Simulator','short_name':'Sabarimala','id':'./','start_url':'./','scope':'./','display':'standalone','background_color':'#17291f','theme_color':'#17291f','icons':[{'src':f'icon-{n}.png','sizes':f'{n}x{n}','type':'image/png','purpose':'any'} for n in [192,512]]},indent=2))
version=hashlib.sha256(html.encode()).hexdigest()[:12]
(out/'sw.js').write_text('''const CACHE='sabarimala-rc-'''+version+'''', ASSETS=['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('sabarimala-rc-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.open(CACHE).then(c=>c.match('./index.html'))));return;}e.respondWith(caches.open(CACHE).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)));});''')
print('Static release built:',out)
