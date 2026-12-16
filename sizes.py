import http.server,threading,functools,subprocess,sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='site/dist'));threading.Thread(target=sv.serve_forever,daemon=True).start()
S=[(390,664),(390,844),(360,640),(820,1180),(1280,640),(1440,900)];U=[0,10.5,29.5,43.3,46.4,53,57.9,60.8]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for w,h in S:
        g=b.new_page(viewport={'width':w,'height':h});g.on('pageerror',lambda e:print('ERR',e.message));g.goto(f'http://127.0.0.1:{sv.server_port}/index.html?test');g.wait_for_function('window.__o',timeout=90000)
        for u in U:
            g.evaluate(f'__o.seek({u},0.4);__o.seek({u},0.3)');g.screenshot(path=f'refs/z{w}_{u}.jpg',type='jpeg',quality=80)
        bad=g.evaluate("(()=>{__o.seek(53);return [...document.querySelectorAll('.make button')].filter(x=>{const r=x.getBoundingClientRect();return r.bottom>innerHeight-56||r.right>innerWidth||r.top<0}).length})()");print(w,h,'composer controls out of place:',bad);g.close()
        subprocess.run(['ffmpeg','-v','error','-y']+sum([['-i',f'refs/z{w}_{u}.jpg'] for u in U],[])+['-filter_complex',''.join(f'[{i}]scale=-1:{420 if w<900 else 300}[a{i}];' for i in range(8))+''.join(f'[a{i}]' for i in range(8))+('hstack=8' if w<900 else 'xstack=inputs=8:layout=0_0|w0_0|w0+w1_0|w0+w1+w2_0|0_h0|w0_h0|w0+w1_h0|w0+w1+w2_h0'),f'refs/Z{w}x{h}.jpg'])
    b.close()
