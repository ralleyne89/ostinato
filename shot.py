import sys,http.server,threading,functools,os
from playwright.sync_api import sync_playwright
us=[float(x) for x in sys.argv[2].split(',')];mode=sys.argv[1];W,H,d=(1440,900,1) if mode=='d' else (390,844,2)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='site/dist'));threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);c=b.new_context(viewport={'width':W,'height':H},device_scale_factor=d,has_touch=mode=='m',is_mobile=mode=='m');g=c.new_page()
    g.on('console',lambda m:print('LOG',m.text[:300]) if m.type in('error','warning') and 'GPU stall' not in m.text else None);g.on('pageerror',lambda e:print('ERR',e.message[:400], (e.stack or '')[:300]))
    g.goto(f'http://127.0.0.1:{sv.server_port}/index.html?test');g.wait_for_function('window.__o',timeout=90000)
    for u in us:
        g.evaluate(f'__o.seek({u},0.4);__o.seek({u},0.3)');g.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');g.screenshot(path=f'refs/{mode}{u:g}.jpg',type='jpeg',quality=82,timeout=90000)
    b.close()
