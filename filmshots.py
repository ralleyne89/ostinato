# The film: loads, scrubs both ways, dims nothing it shouldn't, and is cut away by the next wipe. Also contact sheets.
import http.server,threading,functools,subprocess
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='site/dist'));threading.Thread(target=sv.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{sv.server_port}/index.html?test'
U=[35.6,37.2,38.1,38.9,40,41.3,42.6,43.7,44.1,44.8,45.8,36.5]
ok=lambda n,c,x='':print('PASS' if c else 'FAIL',n,x)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for w,h in((1440,900),(390,664),(390,844),(820,1180)):
        g=b.new_page(viewport={'width':w,'height':h});e=[];g.on('pageerror',lambda x:e.append(x.message));g.goto(URL);g.wait_for_function('window.__o',timeout=90000);g.evaluate('__o.seek(20)');g.wait_for_function("__o.film.state==='ready'",timeout=60000);F=[]
        st=lambda:g.evaluate("(()=>{const s=getComputedStyle(document.querySelector('#film'));return[s.visibility,+s.opacity]})()")
        for u in U:g.evaluate(f'__o.seek({u})');f=f'refs/f{w}_{u}.jpg';g.screenshot(path=f,type='jpeg',quality=82);F.append(f)
        r={u:(g.evaluate(f'__o.seek({u})'),st())[1] for u in(36,41,46,41,36)}
        ok(f'{w}x{h} film shows only in its own beats, both directions',r[36][0]==r[46][0]=='hidden' and r[41]==['visible',1],r);ok(f'{w}x{h} right cut loaded',g.evaluate('__o.film.kind')==('wide' if w>h else 'tall'));ok(f'{w}x{h} no errors',not e,e[:2])
        H=300 if w>h else 480;W=round(w*H/h/2)*2;c=4 if w>h else 6
        subprocess.run(['ffmpeg','-v','error','-y']+sum([['-i',f] for f in F],[])+['-filter_complex',''.join(f'[{i}]scale={W}:{H}[a{i}];' for i in range(12))+''.join(f'[a{i}]' for i in range(12))+'xstack=inputs=12:layout='+'|'.join(f'{i%c*W}_{i//c*H}' for i in range(12)),f'refs/F{w}x{h}.jpg'],check=True);g.close()
    g=b.new_page(viewport={'width':390,'height':664});g.route('**/film-*.js',lambda r:r.abort());g.goto(URL);g.wait_for_function('window.__o');g.evaluate('__o.seek(20)');g.wait_for_function("__o.film.state==='failed'");g.evaluate('__o.seek(41)');ok('if the film cannot load, the live 3D night carries on',g.evaluate("getComputedStyle(document.querySelector('#film')).visibility")=='hidden');b.close()
