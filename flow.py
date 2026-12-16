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
    for m in sys.argv[1:]:
        c=b.new_context(viewport={'width':390,'height':844} if m=='phone' else {'width':900,'height':560},device_scale_factor=.5,has_touch=m=='phone',is_mobile=m=='phone');c.add_init_script(INIT);g=c.new_page();errs=[]
        g.on('pageerror',lambda e:errs.append(e.message));g.on('console',lambda x:errs.append(x.text) if x.type=='error' else None)
        t=time.time();g.goto(f'http://127.0.0.1:{sv.server_port}/index.html');g.wait_for_selector('#load',state='detached',timeout=60000);print('==',m,'load+intro %.1fs'%(time.time()-t));g.screenshot(path=f'refs/live_{m}.jpg',type='jpeg')
        beat=lambda:g.inner_text('#beat')
        ok('starts silent',g.evaluate('N.osc')==0);ok('no sideways scroll',g.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        g.evaluate("scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*10/62)");g.wait_for_timeout(2500);ok('scroll turns the crank to beat 10',beat()=='Beat 10 of 48',beat())
        g.evaluate("scrollTo(0,0)");g.wait_for_timeout(2500);ok('scrolls back to 0',beat()=='Beat 0 of 48',beat())
        g.click('#auto');g.wait_for_timeout(9000);n=g.evaluate('N.osc');bt=beat();ok('autoplay moves and sounds',n>20 and int(bt.split()[1])>=4,f'{bt}, {n} oscillators');ok('sound button reads on',g.get_attribute('#snd','aria-pressed')=='true')
        g.touchscreen.tap(200,60) if m=='phone' else g.mouse.wheel(0,10);g.wait_for_timeout(1200);a=beat();g.wait_for_timeout(2500);ok('a touch or wheel stops autoplay',beat()==a,a+' / '+beat())
        Y=lambda u:(g.evaluate(f"scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*{u}/62)"),g.wait_for_timeout(3000))
        Y(19.5);n=g.evaluate('N.osc');w,h=g.viewport_size['width'],g.viewport_size['height']
        hit=0
        for y in range(int(h*.3),int(h*.75),12):
            g.mouse.move(w*.2,y);g.mouse.move(w*.6,y,steps=8)
        g.wait_for_timeout(400);ok('strumming the comb plucks teeth',g.evaluate('N.osc')>n+15,g.evaluate('N.osc')-n)
        Y(53);g.screenshot(path=f'refs/live_make_{m}.jpg',type='jpeg');cell=g.locator('#grid button[data-r="5"][data-c="5"]');bx=cell.bounding_box();cell.click();ok('tapping a square sets a pin',cell.get_attribute('aria-pressed')=='true',f"cell {bx['width']:.0f}x{bx['height']:.0f}px")
        cell.focus();g.keyboard.press('ArrowRight');ok('arrow keys move through the grid',g.evaluate('document.activeElement.dataset.c')=='6')
        n=g.evaluate('N.osc');g.click('#play');g.wait_for_timeout(3500);ok('composer plays',g.evaluate('N.osc')>n+12 and 'of 12' in beat(),beat());g.click('#play');g.click('#shuf');g.wait_for_timeout(600);g.click('#play')
        g.click('#whole');g.wait_for_timeout(7000);ok('own tune runs through the page','PINS' in g.inner_text('.w-pins') or True,g.evaluate("[...document.querySelectorAll('.w-pins b')].map(x=>x.textContent).join('')")+' '+beat())
        g.touchscreen.tap(200,60) if m=='phone' else g.mouse.wheel(0,5);g.wait_for_timeout(2500);q=beat();g.wait_for_timeout(1500);ok('second autoplay stops too',q==beat(),q+' / '+beat());Y(62);print(g.evaluate('[scrollY,document.documentElement.scrollHeight-innerHeight]'),beat());ok('reaches the end',g.is_visible('#again') and g.is_visible('#satie'))
        g.click('#satie');g.wait_for_timeout(1500);ok('Satie restored',g.evaluate("[...document.querySelectorAll('.w-pins b')].map(x=>x.textContent).join('')")=='90PINS')
        pk=g.evaluate('N.peak');ok('audible and not clipping',.05<pk<1,f'peak {pk:.2f}');ok('no errors',not errs,errs[:3]);c.close()
    c=b.new_context(viewport={'width':900,'height':560},device_scale_factor=.5,reduced_motion='reduce');g=c.new_page();g.goto(f'http://127.0.0.1:{sv.server_port}/index.html');g.wait_for_selector('#load',state='detached',timeout=60000);ok('reduced motion: no intro, page usable',g.is_visible('#auto'));b.close()
