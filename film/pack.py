"""film/ostinato-night.mp4 (Higgsfield) -> site/public/film-wide.js and film-tall.js.
Every second frame as WebP, base64 in a script, so it loads in one request and inside sandboxed frames. Phones get their own crop."""
import subprocess,base64,glob,os,tempfile
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.makedirs(f'{R}/site/public',exist_ok=True)
for n,vf,q in(('wide','scale=1280:720',58),('tall','crop=608:1080:618:0,scale=608:1080',52)):
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(['ffmpeg','-v','error','-i',f'{R}/film/ostinato-night.mp4','-vf',f"select='not(mod(n,2))',hqdn3d=1.5:1.5:3:3,{vf}:flags=lanczos",'-fps_mode','vfr','-c:v','libwebp','-quality',str(q),'-compression_level','6',f'{d}/%03d.webp'],check=True)
        F=sorted(glob.glob(f'{d}/*.webp'));o=f'{R}/site/public/film-{n}.js'
        open(o,'w').write('window.OSTINATO_FILM=['+','.join('"'+base64.b64encode(open(f,'rb').read()).decode()+'"' for f in F)+'];');print(n,len(F),'frames',os.path.getsize(o)//1024,'KB')
