import http.server,threading,functools,sys,time
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='site/dist'));threading.Thread(target=sv.serve_forever,daemon=True).start()
INIT="""window.N={osc:0,peak:0,f:[]};const A=AudioContext.prototype,c=A.createOscillator;A.createOscillator=function(){N.osc++;const o=c.call(this);setTimeout(()=>N.f.push(+o.frequency.value.toFixed(1)));return o};
const cn=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...r){if(d instanceof AudioDestinationNode){const a=this.context.createAnalyser();a.fftSize=8192;cn.call(this,a);setInterval(()=>{const b=new Float32Array(8192);a.getFloatTimeDomainData(b);for(const x of b)N.peak=Math.max(N.peak,Math.abs(x))},60)}return cn.call(this,d,...r)}"""
ok=lambda n,c,x='':print(('PASS ' if c else 'FAIL '),n,x)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    c=b.new_context(viewport={'width':390,'height':664},device_scale_factor=.5,has_touch=True,is_mobile=True);g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(e.message))
    c.add_init_script("const R=AudioContext.prototype.resume;AudioContext.prototype.resume=function(){window.AC=this;return R.call(this)}")
    g.goto(f'http://127.0.0.1:{sv.server_port}/index.html');g.wait_for_selector('#load',state='detached',timeout=60000)
    Y=lambda u:(g.evaluate(f"scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*{u}/62)"),g.wait_for_timeout(2500))
    W=lambda:g.evaluate("[...document.querySelectorAll('.w-pins b')].map(x=>x.textContent).join('')")
    Y(53);g.locator('#grid button[data-r="5"][data-c="5"]').click();Y(10);ok('copy follows an edited tune',W()=='68PINS' and 'You set every pin' in g.inner_text('.pins p'),W());ok('pins panel still visible after relabel',g.is_visible('.pins h2'))
    g.evaluate('AC.suspend()');g.wait_for_timeout(300);Y(14);ok('audio revives after an interruption',g.evaluate('AC.state')=='running')
    g.set_viewport_size({'width':844,'height':390});g.wait_for_timeout(1500);Y(0);ok('rotation: single-line word, hero visible',g.is_visible('.w-hero') and g.is_visible('#auto') and not g.is_visible('.w-hero2'));g.screenshot(path='refs/rot.jpg',type='jpeg')
    g.set_viewport_size({'width':390,'height':844});g.wait_for_timeout(1500);Y(0);ok('rotate back: stacked word',g.is_visible('.w-hero2') and not g.is_visible('.w-hero'));ok('no errors',not er,er[:2]);c.close()
    g=b.new_page(viewport={'width':390,'height':664});g.goto(f'http://127.0.0.1:{sv.server_port}/index.html?test');g.wait_for_function('window.__o',timeout=60000);b.close()
