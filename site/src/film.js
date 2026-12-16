/* The Higgsfield harbour, scrubbed by scroll. Sits over the 3D canvas from the dive into the comb until the next colour wipe cuts it away. */
const IN = 37.7, FULL = 38.7, OUT = 44.6;
export class Film {
  constructor(el) { this.el = el; this.x = el.getContext('2d', { alpha: false }); this.f = []; this.flash = 0; this.last = -1; this.state = 'idle'; }
  load(tall) {
    const kind = tall ? 'tall' : 'wide'; if (this.kind === kind) return; this.kind = kind; this.state = 'loading'; this.f.forEach(i => URL.revokeObjectURL(i.src)); this.f = []; this.last = -1;
    const s = document.createElement('script'); s.src = `./film-${kind}.js`;
    s.onload = () => { const d = window.OSTINATO_FILM; delete window.OSTINATO_FILM; s.remove(); if (this.kind !== kind) return; this.f = d.map(b => { const n = atob(b), u = new Uint8Array(n.length); for (let i = 0; i < n.length; i++) u[i] = n.charCodeAt(i); const im = new Image(); im.src = URL.createObjectURL(new Blob([u], { type: 'image/webp' })); return im; }); Promise.all(this.f.map(i => i.decode().catch(() => { }))).then(() => { if (this.kind === kind) { this.state = 'ready'; this.last = -1; } }); };
    s.onerror = () => { this.state = 'failed'; }; document.head.append(s); // without it the live 3D night simply carries on
  }
  resize(w, h) { const d = Math.min(devicePixelRatio || 1, 1.5); this.w = this.el.width = Math.round(w * d); this.h = this.el.height = Math.round(h * d); this.last = -1; }
  /* hole: the colour wipe that replaces the film, as {r,x,y} in CSS pixels. Returns true while the 3D behind is fully covered. */
  draw(t, dt, hole) {
    const on = this.state === 'ready' && t > IN && t < OUT + .6, s = this.el.style; this.flash *= Math.exp(-dt * 3.2); if (!on) { if (this.on) s.visibility = 'hidden'; this.on = false; return false; }
    if (!this.on) s.visibility = 'visible'; this.on = true; const a = Math.min(1, (t - IN) / (FULL - IN)), o = a * a * (3 - 2 * a); s.opacity = o;
    s.maskImage = s.webkitMaskImage = hole ? `radial-gradient(circle at ${hole.x}px ${hole.y}px,#0000 ${hole.r}px,#000 ${hole.r + 1}px)` : 'none';
    const n = this.f.length - 1, k = Math.max(0, Math.min(n, Math.round((t - IN) / (OUT - IN) * n))), im = this.f[k]; if (k === this.last && this.flash < .01) return o === 1 && !hole; this.last = this.flash < .01 ? k : -1;
    const c = Math.max(this.w / im.naturalWidth, this.h / im.naturalHeight) * (1.06 - .06 * o), W = im.naturalWidth * c, H = im.naturalHeight * c, x = (this.w - W) * .47, y = (this.h - H) * .5, g = this.x;
    g.drawImage(im, x, y, W, H); if (this.flash > .01) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(.5, this.flash * .42); g.drawImage(im, x, y, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    return o === 1 && !hole;
  }
}
