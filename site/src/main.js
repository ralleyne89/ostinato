import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { tune, setPins, SATIE, ROWS, COLS, STEPS, TEETH } from './tune.js';
import { enable, disable, pluck, revive, sound } from './audio.js';
import { FitWord } from './type.js';
import { Stage } from './stage.js';
import { Film } from './film.js';
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches, test = /[?&]test/.test(location.search);
const END = 62; // timeline units: 48 beats, then the composer, then the close
try { history.scrollRestoration = 'manual'; } catch (e) { }
let stage; try { stage = new Stage($('#gl'), coarse || innerWidth < 800); } catch (e) { $('#pct').textContent = 'This page needs WebGL'; throw e; }
const words = Object.fromEntries($$('.word').map(w => [w.classList[1].slice(2), $$('.fit', w).map(f => new FitWord(f, { base: w.classList.contains('w-hero2') ? 92 : 76, max: innerWidth > innerHeight ? .46 : Infinity }))]));
const one1 = () => port() && innerWidth / innerHeight > .53, hero = () => port() && !one1() ? '.w-hero2' : '.w-hero';
const port = () => innerWidth <= innerHeight;
const film = new Film($('#film'));
let hole = null, hold = null, lenis = null, tl = null, pos = 0, target = 0, tu = 0, motor = null, auto = false, shown = null;

/* ---------- colour fields: a circle of the next colour opens from the mechanism (Mint Tin's wipe, scrubbed) ---------- */
const FIELDS = [[0, '#cf2409', '#fff1e6', [.5, .68]], [7, '#a9c8ec', '#101c3a', [.5, .55]], [16, '#f5b3c2', '#3b0819', [.4, .6]], [25, '#0e3f34', '#f3ead2', [.5, .5]], [33.5, '#090f33', '#dfe7ff', [.5, .62]], [43.4, '#ffc32e', '#3a1100', [.5, .6]], [57, '#cf2409', '#fff1e6', [.5, .62]]];
const WIPE = 1.5, lerpC = gsap.utils.interpolate, bg = $('.bg'), bg2 = $('.bg2');
let fk = '';
function field(t) {
  let i = 0; while (i < FIELDS.length - 1 && t >= FIELDS[i + 1][0]) i++;
  const cur = FIELDS[i], w = i ? Math.min(1, (t - cur[0]) / WIPE) : 1, prev = FIELDS[Math.max(0, i - 1)], key = i + ':' + w.toFixed(4); if (key === fk) return; fk = key;
  const ink = w > .42 ? cur[2] : prev[2], col = w > .42 ? cur[1] : prev[1]; bg.style.background = w < 1 ? prev[1] : cur[1]; bg2.style.background = cur[1];
  const e = w * w * (3 - 2 * w), R = Math.hypot(innerWidth, innerHeight) * .86; bg2.style.clipPath = w < 1 ? `circle(${e * R}px at ${cur[3][0] * 100}% ${cur[3][1] * 100}%)` : 'circle(0)';
  hole = i === 5 && w < 1 ? { r: e * R, x: cur[3][0] * innerWidth, y: cur[3][1] * innerHeight } : i > 5 || (i === 5 && w >= 1) ? { r: 1e5, x: 0, y: 0 } : null;
  const r = w < 1 ? e * R : 1e9, cx = cur[3][0] * innerWidth, cy = cur[3][1] * innerHeight, side = (x, y) => r > Math.hypot(Math.max(x - cx, cx - x), y - cy) ? cur[2] : prev[2];
  $('header').style.setProperty('--ink', side(40, 36)); const ri = side(innerWidth * .12, innerHeight - 36); $('.roll').style.color = ri;
  root.style.setProperty('--ink', ink); root.style.setProperty('--field', col); stage.tone.wall.set(lerpC(prev[1], cur[1], e)); ROLL.ink = ri;
  document.body.dataset.field = w > .5 ? i : i - 1;
}
const ROLL = { ink: '#fff1e6' };

/* ---------- camera, landscape and portrait ---------- */
const K = (t, p, g, fov, o = {}) => ({ t, v: { px: p[0], py: p[1], pz: p[2], tx: g[0], ty: g[1], tz: g[2], fov, ap: 0, fx: 0, fy: 1.35, fz: 1, sx: 0, sy: 0, ...o } });
const CAMS = () => port() ? [
  K(0, [-5, 13, 43], [.75, 2.6, 0], 25, { sy: .035 }), K(5, [-3, 9, 25], [.3, 1.8, 0], 27, { sy: .02 }),
  K(8.5, [-7, 9.5, 23], [.5, 1.3, .3], 33, { sy: -.04 }), K(12, [-3.5, 8.5, 23.5], [.5, 1.3, .3], 33, { sy: -.04 }), K(15.2, [4.2, 5.2, 10], [.4, 1.2, .5], 33, { ap: .014, fz: 1 }),
  K(18.2, [-4.2, 8, 17.5], [.35, 1.2, 1], 33, { sy: -.06 }), K(21.6, [-2, 7.6, 17.5], [.25, 1.2, 1], 33, { sy: -.06 }), K(24.6, [1.2, 4.2, 7.6], [.1, 1.2, 1.1], 34, { ap: .022, fz: 1.3 }),
  K(28.5, [-13, 13.5, 52], [.7, 3.7, 0], 27, { sy: .015 }), K(32.2, [-8, 12.5, 53], [.7, 3.7, 0], 27, { sy: .015 }),
  K(36, [-1.1, 2.22, 4.6], [.05, 1.75, -1], 52, { sy: .02, ap: .02, fz: .6 }), K(38.6, [.9, 1.98, 3.4], [.1, 1.8, -1], 56, { sy: .02, ap: .02, fz: .4 }), K(42.6, [.9, 1.98, 3.4], [.1, 1.8, -1], 56, { sy: .02, ap: .02, fz: .4 }),
  K(45.6, [-5, 13, 43], [.75, 2.6, 0], 25, { sy: .02 }), K(47.2, [-5, 13, 43], [.75, 2.6, 0], 25, { sy: .02 }), K(50, [-5, 9.5, 22], [.6, 1.3, .3], 33, { sy: -.315 }), K(56.5, [-4, 9.5, 22], [.6, 1.3, .3], 33, { sy: -.315 }), K(60.5, [-5, 11, 44], [.7, 1.4, 0], 25, { sy: .07 }), K(62, [-5, 11, 44], [.7, 1.4, 0], 25, { sy: .07 })
] : [
  K(0, [-4.5, 9.2, 29.5], [.45, 2.5, 0], 23, { sx: -.022, sy: .105 }), K(5, [-3, 7.2, 17], [.2, 1.6, 0], 25, { sy: .05 }),
  K(8.5, [-4.6, 5.4, 11.4], [.3, 1.3, .2], 28, { sx: .13, sy: .1 }), K(12, [-2, 5, 11], [.3, 1.3, .3], 28, { sx: .13, sy: .1 }), K(15.2, [4.2, 3.7, 6.4], [.5, 1.25, .6], 28, { sy: .05, ap: .016, fz: 1 }),
  K(18.2, [-3.8, 4.6, 9.2], [.5, 1.25, .8], 30, { sx: -.13, sy: .07 }), K(21.6, [-2, 4.3, 9.2], [.5, 1.25, .9], 30, { sx: -.13, sy: .07 }), K(24.6, [.9, 2.9, 5.4], [.2, 1.25, 1.2], 30, { sy: .05, ap: .03, fz: 1.2 }),
  K(28.5, [-11, 8.8, 33], [.5, 3.5, 0], 27, { sx: .07, sy: -.015 }), K(32.2, [-5, 7.6, 33], [.5, 3.5, 0], 27, { sx: .07, sy: -.015 }),
  K(36, [-1.5, 2.1, 3.7], [0, 1.72, -1], 46, { sy: .2, ap: .02, fz: .5 }), K(38.6, [.5, 1.9, 2.9], [.1, 1.75, -1], 54, { sy: .17, ap: .02, fz: .3 }), K(42.6, [.5, 1.9, 2.9], [.1, 1.75, -1], 54, { sy: .17, ap: .02, fz: .3 }),
  K(46, [-5, 8.8, 26], [.4, 2.4, 0], 23, { sx: .07, sy: .12 }), K(50, [-5.5, 8.6, 17], [.6, 1.9, 0], 30, { sx: -.23, sy: .05 }), K(56.5, [-4.6, 8.6, 17], [.6, 1.9, 0], 30, { sx: -.23, sy: .05 }), K(60.5, [-4, 7.8, 34], [.4, 1.4, 0], 23, { sy: .01 }), K(62, [-4, 7.8, 34], [.4, 1.4, 0], 23, { sy: .01 })
];

/* fit an object (H by W model units, centred dy above the look-at point) into the gap between two lines of real text */
const box = s => $(s).getBoundingClientRect();
function fit(cams, at, y0, y1, H, W, dy = 0, room = .97) {
  const h = h0, w = w0; for (const c of cams) if (at.includes(c.t)) { const v = c.v, k = Math.tan(v.fov * Math.PI / 360), ppu = Math.min((y1 - y0) / H, w * room / W), D = h / (2 * k * ppu), d = [v.px - v.tx, v.py - v.ty, v.pz - v.tz], n = Math.hypot(...d); v.px = v.tx + d[0] / n * D; v.py = v.ty + d[1] / n * D; v.pz = v.tz + d[2] / n * D; v.sy = ((y0 + y1) / 2 + dy * ppu) / h - .5; }
}
function fitAll(cams) {
  const H = h0, hw = hero(), low = s => box(s).bottom, foot = H - 84;
  if (port()) {
    const wb = low(hw), hb = box('.hero .lede').top; fit(cams, [0], wb - 10, hb - 6, 9, 9.5, .6, 1);
    fit(cams, [8.5, 12], low('.w-pins') + 8, box('.pins h2').top - 16, 3.6, 7.9); fit(cams, [18.2, 21.6], low('.w-teeth') + 8, box('.teeth h2').top - 16, 3.4, 6.1);
    fit(cams, [28.5, 32.2], box('.parts h2').bottom + 12, foot, 16.6, 12.6, .3); fit(cams, [45.6, 47.2], low('.w-turn') - 4, box('.turn h2').top - 8, 9, 9.5, .6, 1);
    const m = box('.make .mh').top - 6; const tight = m < 170; document.body.classList.toggle('tight', tight); if (tight) cams.forEach(c => { if (c.t === 50 || c.t === 56.5) c.v.sx = -.15; }); fit(cams, [50, 56.5], tight ? 4 : 58, m, 3.1, 7.2, 0, tight ? .68 : .97);
  } else fit(cams, [28.5, 32.2], 10, H - 70, 16.6, 22, .3);
  const ep = box('.end p').top - 12; fit(cams, [60.5, 62], port() ? low(hw) + 8 : Math.min(low(hw) + 8, ep - H * .36), ep, port() ? 5.8 : 5.6, 9.6, port() ? .3 : .3, 1);
}

/* ---------- labels for the exploded view ---------- */
const PARTS = [['Lid', 'The whole tune, drawn in dots', () => [2.9, stage.n.Lid.position.y + stage.n.Box.position.y + 3.2, -2], 1], ['Cylinder', '90 pins, one per note', () => [port() ? -3 : -2.2, stage.n.Cylinder.position.y, 0], 0], ['Crank', 'Six turns to one of the cylinder', () => [5.1, stage.n.Crank.position.y, 1.3], 1], ['Comb', '20 steel teeth, G3 to A6', () => [-2.2, 1.4 + stage.n.CombBase.position.y, 2.3], 0], ['Bedplate', 'Keeps brass and steel in line', () => [3.1, .3 + stage.n.Bed.position.y, 1.5], 1], ['Box', 'Lacquer outside, felt inside', () => [-3.7, 1 + stage.n.Box.position.y, 2], 0]];
$('#labels').innerHTML = PARTS.map(([n, d, , r]) => `<li class="${r ? 'rt' : 'lf'}"><i></i><b>${n}</b><span>${d}</span></li>`).join('');
const LI = $$('#labels li');
function labels(o) { if (o < .01) return; const pt = port(); LI.forEach((li, i) => { const [x, y] = stage.project(...PARTS[i][2]()), r = PARTS[i][3], lw = pt ? 12 : 64, w = pt ? 80 : 232, g = pt ? 6 : 12, low = pt && i === 2; let X = r ? x + lw + g : x - lw - g - w; if (pt) X = Math.max(4, Math.min(innerWidth - w - 4, X)); li.style.transform = `translate(${X.toFixed(1)}px,${(y - (pt ? 10 : 13) + (low ? -24 : 0)).toFixed(1)}px)`; li.firstChild.style.visibility = low ? 'hidden' : ''; }); }

/* ---------- master timeline, one unit per beat ---------- */
function build() {
  const was = tl?.time() || 0; tl?.kill(); const P = port(), t = tl = gsap.timeline({ paused: true, defaults: { ease: 'power1.inOut' } }), v = stage.view, s = stage.s; Object.assign(s, { drop: 0, floor: 1, ex: 0, night: 0, bed: 0 });
  gsap.set($$('.p,.word,.p *,.fit b').filter(e => !e.closest('#labels,#grid')), { clearProps: 'opacity,visibility,transform' });
  const cams = CAMS(); fitAll(cams); Object.assign(v, cams[0].v); for (let i = 1; i < cams.length; i++) t.fromTo(v, { ...cams[i - 1].v }, { ...cams[i].v, duration: cams[i].t - cams[i - 1].t, ease: i === 1 ? 'power1.in' : 'sine.inOut', immediateRender: false }, cams[i - 1].t);
  t.fromTo(s, { drop: 0, floor: 1 }, { drop: 1, duration: 2.6, ease: 'power2.in', immediateRender: false }, 5).to(s, { floor: 0, duration: 1.2 }, 5).to(s, { bed: 1, duration: 2.2, ease: 'power2.in' }, 5.6).to(s, { bed: 0, duration: 2.4, ease: 'power2.out' }, 24.6)
    .to(s, { drop: 0, duration: 2.6, ease: 'power2.out' }, 24.4).fromTo(s, { ex: 0 }, { ex: 1, duration: 3.2, ease: 'power2.inOut', immediateRender: false }, 24.6)
    .to(s, { ex: 0, duration: 2, ease: 'power2.inOut' }, 32.3).to(s, { drop: 1, duration: 2, ease: 'power2.in' }, 32.1).fromTo(s, { night: 0 }, { night: 1, duration: 1.6, immediateRender: false }, 33.4).to(s, { bed: 1, duration: 1.6 }, 33.2)
    .to(s, { night: 0, duration: 1.4 }, 43.1).to(s, { bed: 0, duration: 1.6 }, 43).to(s, { drop: 0, duration: 2.2, ease: 'power3.out' }, 43.3).to(s, { floor: 1, duration: 1 }, 44.6)
    .fromTo(s, { lid: 1 }, { lid: 0, duration: 2.8, ease: 'power2.inOut', immediateRender: false }, 57.6);
  if (P) t.to(s, { drop: 1, bed: 1, floor: 0, duration: 1.7, ease: 'power2.in' }, 47.6).to(s, { drop: 0, bed: 0, floor: 1, duration: 2, ease: 'power3.out' }, 56.6);
  const word = (sel, a, b, first) => { const el = $(sel), L = $$('b', el); t.set(el, { visibility: 'visible' }, first ? 0 : a); if (!first) t.fromTo(L, { yPercent: 108 }, { yPercent: 0, duration: 1, stagger: .1, ease: 'power3.out', immediateRender: false }, a); if (b < END) { t.to(L, { yPercent: -108, duration: .9, stagger: .07, ease: 'power3.in' }, b); t.set(el, { visibility: 'hidden' }, b + 1.8); } };
  const h = hero(); word(h, 0, 4.4, true); word('.w-pins', 7.6, 14.2); word('.w-teeth', 16.7, 23); word('.w-turn', 44, 47);
  const wt = $(h); t.set(wt, { visibility: 'visible' }, 58); t.fromTo($$('b', wt), { yPercent: 108 }, { yPercent: 0, duration: 1.2, stagger: .12, ease: 'power3.out', immediateRender: false }, 58.2);
  const panel = (sel, a, b, first) => { const el = $(sel), c = [...el.children].filter(x => x.id !== 'labels' && !x.classList.contains('do') || x.classList.contains('do')); const kids = [...el.children].filter(x => x.id !== 'labels');
    t.set(el, { visibility: 'visible' }, first ? 0 : a); if (!first) t.fromTo(kids, { y: 48, opacity: 0 }, { y: 0, opacity: 1, duration: .9, stagger: .16, ease: 'power3.out', immediateRender: false }, a); if (b < END) { t.to(kids, { y: -40, opacity: 0, duration: .8, stagger: .06, ease: 'power2.in' }, b); t.set(el, { visibility: 'hidden' }, b + 1.05); } };
  panel('.hero', 0, 2.4, true); panel('.pins', 8.4, 12.2); panel('.teeth', 17.4, 21.6); panel('.parts', 26.2, 31.4); panel('.night', 34.8, 37.4); panel('.harbor', 40.2, 42.9); panel('.turn', 44.9, 47.3); panel('.make', 49.4, 56.2); panel('.end', 59.4, END);
  t.fromTo(LI, { opacity: 0 }, { opacity: 1, duration: .5, stagger: .22, immediateRender: false }, 27.2).fromTo($$('#labels i'), { scaleX: 0 }, { scaleX: 1, duration: .7, stagger: .22, ease: 'power2.out', immediateRender: false }, 27.2).to(LI, { opacity: 0, duration: .5 }, 31.3);
  t.set({}, {}, END); t.time(.001).time(was || 0);
}

/* ---------- notes ---------- */
function strike(step, dir, delay, vel) {
  const st = ((step % STEPS) + STEPS) % STEPS, hit = tune.bySteps[st]; if (!hit.length) return;
  hit.forEach(({ t, i }, k) => { pluck(t, vel, delay + k * .012); stage.pluck(t, i, vel); }); film.flash = Math.min(1, film.flash + .5 * vel); bump(hit.map(h => h.t), vel); ROLL.hit = performance.now();
}
function bump(ts, vel = 1) { if (calm) return; for (const n in words) for (const w of words[n]) { if (w.el.offsetParent !== null && getComputedStyle(w.el).visibility === 'visible') ts.forEach(t => w.hit(Math.floor(t / 20 * w.lt.length), vel)); } }
function advance(to) {
  if (to === pos) return; const dir = to > pos ? 1 : -1; stage.dir = dir; const a = dir > 0 ? Math.floor(pos) + 1 : Math.ceil(pos) - 1, b = dir > 0 ? Math.floor(to) : Math.ceil(to); const n = (b - a) * dir + 1;
  if (n > 0 && n <= 14) for (let k = 0; k < n; k++) strike(a + k * dir, dir, k * .045, n > 4 ? .5 : 1); else if (n > 14) { for (let k = 0; k < n; k++) for (const { i } of tune.bySteps[(((a + k * dir) % STEPS) + STEPS) % STEPS]) stage.lit[i] = 1; }
  pos = to; if (!motor && hold === null) for (let i = 0; i < tune.pins.length; i++) stage.lit[i] = tune.pins[i][0] <= pos ? 1 : 0;
}

/* ---------- piano roll along the foot of the page ---------- */
const rc = $('#roll'), rx = rc.getContext('2d'); let rw = 0, rh = 0;
function roll() {
  const d = Math.min(2, devicePixelRatio || 1); if (rc.clientWidth !== rw || rc.clientHeight !== rh) { rw = rc.clientWidth; rh = rc.clientHeight; rc.width = rw * d; rc.height = rh * d; }
  rx.setTransform(d, 0, 0, d, 0, 0); rx.clearRect(0, 0, rw, rh); const px = Math.max(18, rw / 34), hx = Math.round(rw * .3); rx.fillStyle = rx.strokeStyle = ROLL.ink;
  rx.globalAlpha = .9; rx.fillRect(hx - 1, 0, 2, rh); const now = pos, loop = !!motor;
  for (let s = Math.floor(now - hx / px) - 1; s < now + (rw - hx) / px + 1; s++) {
    if (!loop && (s < 0 || s > STEPS)) continue; const x = hx + (s - now) * px; rx.globalAlpha = .22; if (((s % 3) + 3) % 3 === 0) rx.fillRect(x - .5, rh - 5, 1, 5); if (!loop && s === STEPS) { rx.globalAlpha = .7; rx.fillRect(x - 1, 0, 2, rh); continue; }
    const age = now - s; for (const { t } of tune.bySteps[((s % STEPS) + STEPS) % STEPS]) { const y = 4 + (1 - t / 19) * (rh - 14), near = age >= 0 && age < 1 ? (1 - age) : 0; rx.globalAlpha = age > 0 ? .34 + near * .66 : 1; rx.beginPath(); rx.arc(x, y, 2.2 + near * 3.4, 0, 7); rx.fill(); }
  }
  rx.globalAlpha = 1; const bt = motor ? `Beat ${(((Math.floor(pos) % 12) + 12) % 12) + 1} of 12` : `Beat ${Math.min(48, Math.floor(pos))} of 48`; if (bt !== shown) $('#beat').textContent = shown = bt;
}

/* ---------- composer ---------- */
const grid = $('#grid'), cells = []; let mine = new Set();
const PRE = ['0,11', '0,4', '1,7', '2,6', '3,8', '3,2', '4,6', '5,4', '6,10', '6,1', '7,7', '8,5', '9,8', '9,3', '10,6', '11,4']; // a small waltz to start from
grid.innerHTML = ROWS.map((t, r) => `<div class="row">${Array.from({ length: COLS }, (_, c) => `<button tabindex="${r + c ? -1 : 0}" aria-pressed="false" data-r="${r}" data-c="${c}" aria-label="${TEETH[t].replace('#', ' sharp ')}, beat ${c + 1}"></button>`).join('')}</div>`).join('');
$$('button', grid).forEach(b => (cells[b.dataset.r] ||= [])[b.dataset.c] = b);
const minePins = () => { const p = []; for (const k of mine) { const [c, r] = k.split(',').map(Number); for (let q = 0; q < 4; q++) p.push([c + q * 12, ROWS[r]]); } return p; };
let dirty = false;
function relabel() { dirty = false; $$('.w-pins .fit').forEach((f, i) => words.pins[i].set(`${tune.pins.length} PINS`)); $('.pins p').textContent = tune.own ? MINE : HIS; $('#labels li:nth-child(2) span').textContent = `${tune.pins.length} pins, one per note`; $('#satie').hidden = !tune.own; build(); }
const HIS = $('.pins p').textContent, MINE = 'The cylinder holds the tune: where a pin sits along the brass sets the pitch, how far round it sits sets the time. You set every pin on this one.';
function commit() { setPins(minePins(), true); stage.setPins(); $('#satie').hidden = false; dirty = true; }
const paint = () => cells.forEach((row, r) => row.forEach((b, c) => b.setAttribute('aria-pressed', mine.has(c + ',' + r))));
function toggle(b) { const k = b.dataset.c + ',' + b.dataset.r, on = !mine.has(k); on ? mine.add(k) : mine.delete(k); b.setAttribute('aria-pressed', on); commit(); if (on) { const t = ROWS[b.dataset.r]; wake().then(() => { pluck(t); stage.pluck(t); }); if (!calm) gsap.fromTo(b, { scale: .5 }, { scale: 1, duration: .6, ease: 'elastic.out(1,.4)', clearProps: 'transform' }); } }
grid.addEventListener('click', e => { const b = e.target.closest('button'); if (b) toggle(b); });
grid.addEventListener('keydown', e => { const m = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key], b = e.target.closest('button'); if (!m || !b) return; e.preventDefault(); const n = cells[(+b.dataset.r + m[0] + 12) % 12][(+b.dataset.c + m[1] + 12) % 12]; b.tabIndex = -1; n.tabIndex = 0; n.focus(); });
const rnd = a => a[Math.floor(Math.random() * a.length)];
function shuffle() { mine.clear(); const roots = [rnd([11, 8]), rnd([11, 10]), rnd([8, 9]), rnd([11, 8])]; let r = rnd([2, 3, 4]); for (let b = 0; b < 4; b++) { mine.add(b * 3 + ',' + roots[b]); for (let k = 0; k < 3; k++) if (Math.random() < (k ? .78 : .9)) { r = Math.max(0, Math.min(7, r + rnd([-2, -1, -1, 1, 1, 2]))); mine.add(b * 3 + k + ',' + r); if (Math.random() < .25) mine.add(b * 3 + k + ',' + Math.min(9, r + 2)); } } paint(); commit(); }
let nowC = -1; function playhead(c) { if (c === nowC) return; cells.forEach(r => { r[nowC]?.classList.remove('now'); r[c]?.classList.add('now'); }); nowC = c; }
function run(on) { if (on && !motor) { if (!tune.own) { commit(); } motor = { p: Math.floor(pos) }; hold = null; } else if (!on && motor) { hold = motor.p; motor = null; playhead(-1); } $('#play').classList.toggle('on', !!motor); $('#play span').textContent = motor ? 'Stop' : 'Play'; }

/* ---------- controls ---------- */
async function wake() { if (!sound.on) await enable(); else revive(); snd(); }
function snd() { $('#snd').setAttribute('aria-pressed', sound.on); $('#snd span').textContent = sound.on ? 'Sound on' : 'Sound off'; }
$('#snd').onclick = async () => { sound.on ? disable() : await enable(); snd(); if (sound.on) [2, 9, 11, 14].forEach((t, i) => pluck(t, .8, i * .09)); };
const maxY = () => root.scrollHeight - innerHeight, yAt = u => maxY() * u / END;
const go = (y, o = {}) => lenis ? lenis.scrollTo(y, o) : scrollTo(0, y);
let af = 0;
function perform(on, from) {
  cancelAnimationFrame(af); auto = on; $('#auto span').textContent = on ? 'Stop' : 'Let it play itself'; if (!on) { lenis?.start(); return; }
  run(false); let y = from ?? scrollY, last = performance.now(); if (y > yAt(46)) y = 0; const end = yAt(51), sp = yAt(1) / .74;
  if (from !== undefined || y !== scrollY) { lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); }
  const step = n => { if (!auto) return; const dt = Math.min(.25, (n - last) / 1000); last = n; y += sp * dt; if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); y >= end ? perform(false) : af = requestAnimationFrame(step); }; af = requestAnimationFrame(step);
}
$('#auto').onclick = () => { if (auto) return perform(false); wake(); perform(true); };
['wheel', 'touchstart', 'keydown'].forEach(ev => addEventListener(ev, e => { if (auto && (ev === 'wheel' || !e.target.closest?.('#auto,#snd'))) perform(false); }, { passive: true }));
$('#top').onclick = () => { perform(false); go(0, { duration: 2.4 }); };
$('#play').onclick = () => { wake(); run(!motor); };
$('#shuf').onclick = () => { wake(); shuffle(); run(true); };
$('#clr').onclick = () => { mine.clear(); paint(); commit(); };
$('#whole').onclick = () => { wake(); if (!tune.own) commit(); relabel(); run(false); resetLit(); perform(true, 0); };
$('#again').onclick = () => { wake(); relabel(); resetLit(); perform(true, 0); };
$('#satie').onclick = () => { setPins(SATIE); stage.setPins(); relabel(); wake(); resetLit(); perform(true, 0); };
const resetLit = () => { hold = null; stage.lit.fill(0); pos = target = 0; };
/* strum */
let lt = -1; addEventListener('pointermove', e => {
  stage.ptr.x = e.pointerType === 'mouse' && !calm ? e.clientX / innerWidth * 2 - 1 : 0; stage.ptr.y = e.pointerType === 'mouse' && !calm ? -(e.clientY / innerHeight * 2 - 1) : 0; strum(e);
}, { passive: true });
addEventListener('pointerdown', e => { lt = -1; if (strumming() && !e.target.closest('button')) { if (stage.toothAt(e.clientX, e.clientY) >= 0) wake().then(() => strum(e)); } }); ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => lt = -1));
const strumming = () => stage.n?.CombBase && (tu > 15.5 && tu < 24.2 || tu > 35 && tu < 38);
function strum(e) { if (!strumming()) { lt = -1; return; } const t = stage.toothAt(e.clientX, e.clientY); document.body.style.cursor = t >= 0 ? 'grab' : ''; if (t >= 0 && t !== lt) { if (lt >= 0) for (let k = lt; k !== t; k += Math.sign(t - lt)) one(k + Math.sign(t - lt)); else one(t); } lt = t; }
const one = t => { pluck(t, .75); stage.pluck(t, -1, .9); bump([t], .7); };

/* ---------- frame ---------- */
let lastT = 0, slow = 0, frames = 0, dprNow = 1, w0 = 0, h0 = 0;
function size(force) {
  const w = innerWidth, h = Math.round($('#gl').getBoundingClientRect().height) || innerHeight; if (!force && w === w0 && Math.abs(h - h0) < 2) return; w0 = w; h0 = h;
  dprNow = Math.min(devicePixelRatio || 1, stage.low ? 2 : 1.75); stage.resize(w, h, dprNow); stage.low = coarse || Math.min(w, h) < 600; document.body.classList.toggle('one', one1()); film.resize(w, h); if (film.state !== 'idle') film.load(port()); for (const n in words) words[n].forEach(x => x.resize()); build(); fk = '';
}
function frame(now, dt) {
  if (dirty && tu < 48.9) relabel(); tl.time(tu); field(tu); target = Math.min(48, tu);
  if (motor) { motor.p += dt / .34; advance(motor.p); playhead(((Math.floor(pos) % 12) + 12) % 12); if (tu < 49 || tu > 57.4) run(false); }
  else if (hold !== null) { if (tu < 49 || tu > 57.4) { hold = null; pos = target; } }
  else advance(Math.abs(target - pos) < .002 ? target : pos + (target - pos) * (1 - Math.exp(-dt * (calm ? 60 : 16))));
  document.body.classList.toggle('composing', tu > 48.6 && tu < 57.5); stage.pose(pos, dt, now); if (tu > 14 && tu < 56) film.load(port()); const covered = film.draw(tu, dt, hole);
  if (!covered) stage.render(dt); if (tu > 25 && tu < 32.5) labels(1); for (const n in words) words[n].forEach(x => x.tick(dt)); roll();
}
function loop(now) {
  const dt = Math.min(.1, (now - lastT) / 1000) || .016; lastT = now; lenis?.raf(now); tu = Math.max(0, Math.min(END, scrollY / maxY() * END)); frame(now / 1000, dt);
  if (++frames > 40) { slow = slow * .95 + dt * .05; if (slow > .027 && dprNow > 1 && frames % 60 === 0) { dprNow = Math.max(1, dprNow - .3); stage.resize(w0, h0, dprNow); } }
  requestAnimationFrame(loop);
}
async function start() {
  const pr = $('.pr'), ok = document.fonts ? Promise.all([document.fonts.load('800 100px Anybody'), document.fonts.load('500 18px Familjen')]) : 0;
  try { await stage.load(import.meta.env.BASE_URL, p => { pr.style.strokeDashoffset = 1 - p; }); } catch (e) { $('#pct').textContent = 'Couldn’t load the model'; console.error(e); return; }
  await ok; for (const n in words) words[n].forEach(x => x.measure());
  PRE.forEach(k => mine.add(k)); paint(); scrollTo(0, 0); size(true); addEventListener('resize', () => size());
  if (!calm && !test) { lenis = new Lenis({ lerp: .085, wheelMultiplier: .9 }); }
  if (test) { stage.s.lid = 1; $('#load').remove(); window.__o = { film, seek(u, d = .016) { tu = u; pos = target = Math.min(48, u); for (let i = 0; i < stage.lit.length && i < tune.pins.length; i++) stage.lit[i] = tune.pins[i][0] <= pos ? 1 : 0; tl.time(u); fk = ''; frame(3, d); }, stage, words, tune, get pos() { return pos; }, get motor() { return motor; }, get auto() { return auto; } }; window.__o.seek(0); return; }
  frame(0, .016); lastT = performance.now(); requestAnimationFrame(loop);
  const s = stage.s; if (calm) { s.lid = 1; $('#load').remove(); return; }
  const hw = hero();
  gsap.timeline({ onComplete: () => $('#load').remove() }).to('.ring', { scale: .6, opacity: 0, duration: .5, ease: 'power3.in' }).to('#load', { clipPath: 'circle(0% at 50% 68%)', duration: 0 }, '<.45')
    .from(hw + ' b', { yPercent: 108, duration: 1.1, stagger: .06, ease: 'power4.out' }, '<').to(s, { lid: 1, duration: 2.2, ease: 'back.out(1.1)' }, '<.35').from('h1 .ln>span', { yPercent: 110, duration: 1, stagger: .09, ease: 'power4.out' }, '<.5').from('.hero .r>*', { y: 28, opacity: 0, duration: 1, stagger: .12, ease: 'power3.out' }, '<.2').from('.roll', { opacity: 0, duration: 1 }, '<');
}
start();
