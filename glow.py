# Light over transparent canvas must be valid premultiplied colour (rgb <= alpha), or Chrome on a real GPU drops it.
import http.server,threading,functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='site/dist'));threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_page(viewport={'width':900,'height':560});g.goto(f'http://127.0.0.1:{sv.server_port}/index.html?test');g.wait_for_function('window.__o',timeout=60000)
    r=g.evaluate("""()=>{__o.seek(38);const c=document.querySelector('#gl'),x=c.getContext('webgl2'),n=c.width*c.height,d=new Uint8Array(n*4);x.readPixels(0,0,c.width,c.height,x.RGBA,x.UNSIGNED_BYTE,d);let bad=0,stars=0;for(let i=0;i<n;i++){const m=Math.max(d[i*4],d[i*4+1],d[i*4+2]),a=d[i*4+3];if(m>a+1)bad++;if(i>n*.6&&a>40&&a<250)stars++}return{bad,stars}}""")
    print('PASS' if r['bad']==0 and r['stars']>50 else 'FAIL','glow is valid premultiplied light',r);b.close()
