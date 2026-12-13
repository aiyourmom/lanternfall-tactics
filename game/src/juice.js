// Presentation-only game feel: trauma screen shake, hit-stop, pooled
// particles, floating damage numbers, hit flash. Juice reads battle
// events and never touches rules; its visual RNG is separate from the
// gameplay RNG so replays and dossiers stay byte-identical.
import { mulberry32 } from './rules.js';

const vrng = mulberry32(0x1a2b3c4d);
const pool = Array.from({ length: 320 }, () => ({ life: 0 }));
let poolIdx = 0;
const floaters = [];
let trauma = 0;
let freezeT = 0;

export function addTrauma(amount) { trauma = Math.min(1, trauma + amount); }
export function hitStop(seconds) { freezeT = Math.max(freezeT, seconds); }
export function consumeFreeze(dt) {
  if (freezeT > 0) { freezeT -= dt; return true; }
  return false;
}

export function burst(x, y, count, color, power) {
  const p = power || 1;
  for (let i = 0; i < count; i++) {
    const pt = pool[poolIdx++ % pool.length];
    const a = vrng() * Math.PI * 2;
    const sp = (50 + vrng() * 170) * p;
    pt.x = x; pt.y = y;
    pt.vx = Math.cos(a) * sp;
    pt.vy = Math.sin(a) * sp - 70;
    pt.life = 0.5; pt.max = 0.5;
    pt.r = 2 + vrng() * 3.5;
    pt.color = color;
  }
}

export function floatText(x, y, text, color, size) {
  floaters.push({ x, y, text, color, size: size || 30, t: 0, dur: 0.95 });
}

export function tickJuice(dt) {
  trauma = Math.max(0, trauma - 1.7 * dt);
  for (const pt of pool) {
    if (pt.life <= 0) continue;
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 340 * dt;
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    floaters[i].t += dt;
    if (floaters[i].t >= floaters[i].dur) floaters.splice(i, 1);
  }
}

export function shakeOffset(nowMs) {
  const s = trauma * trauma;
  const t = nowMs * 0.001;
  return { x: s * 13 * Math.sin(t * 91), y: s * 10 * Math.cos(t * 113) };
}

export function drawJuice(ctx) {
  for (const pt of pool) {
    if (pt.life <= 0) continue;
    const k = pt.life / pt.max;
    ctx.globalAlpha = Math.min(1, k * 1.6);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r * k + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of floaters) {
    const k = f.t / f.dur;
    const rise = 46 * (1 - Math.pow(1 - k, 3));
    const pop = k < 0.18 ? 0.7 + (k / 0.18) * 0.45 : 1.15 - (k - 0.18) * 0.18;
    ctx.globalAlpha = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
    ctx.font = '800 ' + Math.round(f.size * pop) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#171126';
    ctx.strokeText(f.text, f.x, f.y - rise);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - rise);
  }
  ctx.globalAlpha = 1;
}
