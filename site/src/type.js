/* A word that always fills its line. Striking a letter swells its width axis; its neighbours squeeze to make room. */
const W = [50, 75, 100, 125, 150];
export class FitWord {
  constructor(el, { base = 78, max = Infinity } = {}) {
    this.el = el; this.base = base; this.max = max; this.text(el.dataset.word);
  }
  set(txt) { this.text(txt); this.measure(); }
  text(txt) {
    const el = this.el;
    el.innerHTML = [...txt].map(c => c === ' ' ? '<i class="sp"></i>' : `<i class="lt"><b>${c}</b></i>`).join('');
    this.lt = [...el.querySelectorAll('.lt')]; this.in = this.lt.map(l => l.firstChild); this.e = this.lt.map(() => 0); this.v = this.lt.map(() => 0); this.hot = true;
    this.chars = this.in.map(b => b.textContent); this.spaces = txt.split(' ').length - 1;
  }
  measure() {
    const c = document.createElement('canvas').getContext('2d'); const s = document.createElement('span');
    s.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:800 200px Anybody;line-height:1'; document.body.append(s);
    this.adv = this.chars.map(ch => W.map(w => { s.style.fontVariationSettings = `"wdth" ${w},"wght" 800`; s.textContent = ch; return s.getBoundingClientRect().width / 200; })); s.remove();
    this.resize();
  }
  a(i, w) { const x = Math.min(3.999, Math.max(0, (w - 50) / 25)), k = x | 0; return this.adv[i][k] + (this.adv[i][k + 1] - this.adv[i][k]) * (x - k); }
  total(b) { let t = this.spaces * .22; for (let i = 0; i < this.lt.length; i++) t += this.a(i, this.w(i, b)); return t; }
  w(i, b) { return Math.min(150, Math.max(50, b + this.e[i] * 95)); }
  resize() { if (!this.adv) return; const e = this.e; this.e = e.map(() => 0); this.W = this.el.clientWidth; this.fs = Math.min(this.max === Infinity ? 1e4 : this.max * innerHeight, this.W / this.total(this.base)); this.e = e; this.el.style.fontSize = this.fs + 'px'; this.hot = true; this.draw(); }
  hit(k, amt = 1) { const i = k % this.lt.length; this.v[i] += 9 * amt; this.hot = true; }
  tick(dt) {
    if (!this.hot || !this.adv) return; let live = false; const h = Math.min(dt, .033);
    for (let i = 0; i < this.e.length; i++) { this.v[i] += (-60 * this.e[i] - 7 * this.v[i]) * h; this.e[i] = Math.max(-.25, Math.min(1.1, this.e[i] + this.v[i] * h)); if (Math.abs(this.e[i]) + Math.abs(this.v[i]) > .004) live = true; }
    this.draw(); this.hot = live;
  }
  draw() {
    if (!this.adv) return; const target = this.W / this.fs; let lo = 20, hi = 150;
    for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; this.total(m) > target ? hi = m : lo = m; }
    for (let i = 0; i < this.lt.length; i++) this.in[i].style.fontVariationSettings = `"wdth" ${this.w(i, lo).toFixed(1)},"wght" 800`;
  }
}
