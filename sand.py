# the published page runs in a sandboxed frame with an opaque origin: prove it loads there
import http.server,threading,functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='site/dist'));threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_page(viewport={'width':390,'height':844});e=[]
    g.on('console',lambda m:e.append(m.text[:200]) if m.type=='error' else None);g.on('pageerror',lambda x:e.append(x.message))
    for sb in('allow-scripts allow-same-origin','allow-scripts'):
        e.clear();g.set_content(f'<body style="margin:0"><iframe sandbox="{sb}" src="http://127.0.0.1:{sv.server_port}/index.html" style="border:0;width:390px;height:840px"></iframe>');f=g.frames[-1]
        g.wait_for_timeout(9000);print(sb,'| loaded:',g.frames[-1].locator('#load').count()==0,'|',e[:3])
    b.close()
