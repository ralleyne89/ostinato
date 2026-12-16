import { FREQ } from './tune.js';
/* A plucked steel tooth: a clamped bar rings at roughly 1 : 6.27 : 17.5, so those partials carry the attack. */
let ctx, bus, voices = 0;
export const sound = { on: false };
function ir(sec, decay) {
  const n = ctx.sampleRate * sec, b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (.65 - .5 * t); d[i] = lp * (1 - t) ** decay; } }
  return b;
}
export async function enable() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ctx.destination);
      bus = ctx.createGain(); bus.gain.value = .9; bus.connect(comp);
      const rv = ctx.createConvolver(); rv.buffer = ir(2.4, 2.6); const wet = ctx.createGain(); wet.gain.value = .5; bus.connect(rv); rv.connect(wet); wet.connect(comp);
    }
    await ctx.resume(); sound.on = true;
  } catch (e) { sound.on = false; }
  return sound.on;
}
/* phones interrupt audio on a call, a lock or a tab switch: pick it up again */
export const revive = () => { if (sound.on && ctx && ctx.state !== 'running') ctx.resume().catch(() => { }); };
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) revive(); });
export function disable() { sound.on = false; ctx?.suspend(); }
export function pluck(t, vel = 1, delay = 0) {
  if (!sound.on || !ctx || voices > 26) return; if (ctx.state !== 'running') { revive(); return; }
  const f = FREQ[t], now = ctx.currentTime + .004 + delay, low = 1 - t / 19, g = ctx.createGain(), pan = ctx.createStereoPanner?.();
  const dur = 1.1 + low * 2.1; voices++;
  const out = pan || g; if (pan) { pan.pan.value = (t / 19 - .5) * .9; g.connect(pan); } out.connect(bus);
  g.gain.value = .2 * vel * (.8 + low * .5);
  let last;
  for (const [r, a, d] of [[1, 1, dur], [2.003, .16, dur * .55], [6.27, .2, .16 + low * .22], [17.5, .05, .05]]) {
    if (f * r > 15000) continue;
    const o = ctx.createOscillator(), e = ctx.createGain(); o.frequency.value = f * r;
    e.gain.setValueAtTime(0, now); e.gain.linearRampToValueAtTime(a, now + .002); e.gain.exponentialRampToValueAtTime(.0001, now + d);
    o.connect(e); e.connect(g); o.start(now); o.stop(now + d + .02); last ||= o;
  }
  last.onended = () => { voices--; out.disconnect(); };
}
