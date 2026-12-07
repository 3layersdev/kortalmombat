import type { FinishEffect } from './finishers';
import { FINISH_TIMING } from './finishers';
import bloodBurstAsset from '@/assets/fatality-fx/blood-burst-clean.png.asset.json';
import bloodDripAsset from '@/assets/fatality-fx/blood-drip-clean.png.asset.json';
import fireAsset from '@/assets/fatality-fx/fire-smoke-clean.png.asset.json';
import iceAsset from '@/assets/fatality-fx/ice-crystals-clean.png.asset.json';
import tombAsset from '@/assets/fatality-fx/stone-tomb-clean.png.asset.json';
import ravenAsset from '@/assets/fatality-fx/raven-clean.png.asset.json';
import bladesAsset from '@/assets/fatality-fx/spinning-blades-clean.png.asset.json';

const sources = { blood: bloodBurstAsset.url, drip: bloodDripAsset.url, fire: fireAsset.url, ice: iceAsset.url, tomb: tombAsset.url, raven: ravenAsset.url, blades: bladesAsset.url };
type FxName = keyof typeof sources;
const images: Partial<Record<FxName, HTMLImageElement>> = {};
const fx = (name: FxName) => {
  let im = images[name];
  if (!im) { im = new Image(); im.decoding = 'async'; im.src = sources[name]; images[name] = im; }
  return im.complete && im.naturalWidth ? im : null;
};
export function warmFinisherEffects() {
  return Promise.all((Object.keys(sources) as FxName[]).map(n => { fx(n); return images[n]?.decode().catch(() => {}); }));
}
/** Deterministic pseudo-random, so host and guest draw identical gore. */
const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const GIB_EFFECTS: readonly FinishEffect[] = ['ravens', 'blades', 'hunt', 'thunder', 'ice', 'hellfire', 'magma', 'tide'];
export const isDismemberment = (e: FinishEffect) => GIB_EFFECTS.includes(e);

function stamp(ctx: CanvasRenderingContext2D, name: FxName, x: number, y: number, size: number, rot = 0, alpha = 1, flip = 1) {
  const im = fx(name); if (!im || alpha <= 0) return;
  const h = size, w = im.naturalWidth / im.naturalHeight * h;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(flip, 1); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
}
function bloodDrops(ctx: CanvasRenderingContext2D, x: number, y: number, age: number, seed: number, count: number, ground: number, power = 1) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (rnd(seed + i) - .5) * 2.6, v = (5 + rnd(seed + i * 3) * 11) * power;
    const t = age, px = x + Math.cos(a) * v * t, py = Math.min(ground - 1, y + Math.sin(a) * v * t + .32 * t * t);
    const r = 1.6 + rnd(seed + i * 7) * 4.2;
    ctx.fillStyle = i % 3 ? '#7a0408' : '#b3080f';
    ctx.beginPath(); ctx.ellipse(px, py, py >= ground - 2 ? r * 2.4 : r, py >= ground - 2 ? r * .55 : r * 1.4, 0, 0, 7); ctx.fill();
  }
}
function pool(ctx: CanvasRenderingContext2D, x: number, ground: number, grow: number, width = 150) {
  const g = ctx.createRadialGradient(x, ground, 4, x, ground, width * grow);
  g.addColorStop(0, 'rgba(90,0,4,.95)'); g.addColorStop(.7, 'rgba(70,0,3,.85)'); g.addColorStop(1, 'rgba(40,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, ground + 2, width * grow, 16 * grow, 0, 0, 7); ctx.fill();
}
function bolt(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, seed: number) {
  ctx.save(); ctx.strokeStyle = '#eaf4ff'; ctx.shadowColor = '#6aa8ff'; ctx.shadowBlur = 28; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1);
  for (let i = 1; i <= 9; i++) { const t = i / 9; ctx.lineTo(x1 + (x2 - x1) * t + (rnd(seed + i) - .5) * 60 * (1 - t * .5), y1 + (y2 - y1) * t); }
  ctx.stroke(); ctx.lineWidth = 2; ctx.shadowBlur = 0; ctx.stroke(); ctx.restore();
}

/** Body destruction: the victim's own sprite is cut into pieces that fly, spin and land in blood. */
export function drawBodyDestruction(ctx: CanvasRenderingContext2D, img: HTMLImageElement, effect: FinishEffect, tick: number, x: number, ground: number, height: number, face: number, filter: string) {
  if (!isDismemberment(effect) || tick < FINISH_TIMING.impact || !img.complete || !img.naturalWidth) return;
  const age = tick - FINISH_TIMING.impact, h = height, w = img.naturalWidth / img.naturalHeight * h;
  const pieces = [[0, 0, 1, .3], [0, .3, .5, .32], [.5, .3, .5, .32], [0, .62, .5, .38], [.5, .62, .5, .38]] as const; // head, torso halves, legs
  const tint = effect === 'ice' ? 'saturate(.3) brightness(1.5) hue-rotate(160deg)' : effect === 'hellfire' || effect === 'magma' ? 'brightness(.35) sepia(.7) contrast(1.4)' : '';
  pieces.forEach(([sx, sy, sw, sh], i) => {
    const vx = (rnd(i * 9 + 2) - .5) * 15 + (i === 0 ? -face * 3 : 0), vy = -9 - rnd(i * 5) * 8 - (i === 0 ? 6 : 0);
    let t = age, px = x - w / 2 + (sx + sw / 2) * w + vx * t, py = ground - h + (sy + sh / 2) * h + vy * t + .45 * t * t;
    const rest = ground - sh * h * .25; let rot = (rnd(i) - .5) * .24 * t;
    if (py > rest) { // landed: freeze where it hit the floor
      const land = (-vy + Math.sqrt(vy * vy + 1.8 * (rest - (ground - h + (sy + sh / 2) * h)))) / .9;
      t = Math.max(0, land); px = x - w / 2 + (sx + sw / 2) * w + vx * t; py = rest; rot = (rnd(i) - .5) * .24 * t;
    }
    ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.scale(face, 1);
    ctx.filter = [filter, tint].filter(Boolean).join(' ') || 'none';
    ctx.drawImage(img, sx * img.naturalWidth, sy * img.naturalHeight, sw * img.naturalWidth, sh * img.naturalHeight, -sw * w / 2, -sh * h / 2, sw * w, sh * h);
    ctx.filter = 'none';
    if (effect !== 'ice') { ctx.fillStyle = 'rgba(120,0,6,.92)'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc((rnd(i * 4 + k) - .5) * sw * w * .7, (k % 2 ? -1 : 1) * sh * h * .45, 5 + rnd(k + i) * 6, 0, 7); ctx.fill(); } }
    ctx.restore();
    if (effect !== 'ice' && age < 120 && age % 1 === 0) bloodDrops(ctx, px, py, Math.min(age, 40) * .5, i * 40 + 7, 6, ground, .5);
  });
}

// The victim remains the actual selected sprite until impact; these effects build around it.
export function drawFinisherEffects(ctx: CanvasRenderingContext2D, effect: FinishEffect, tick: number, x: number, attackerX: number, ground: number, color: string, variant: number) {
  if (tick < FINISH_TIMING.windup) return;
  const exec = tick - FINISH_TIMING.windup, progress = clamp(exec / 120), after = tick >= FINISH_TIMING.impact, age = tick - FINISH_TIMING.impact;
  const dir = attackerX < x ? 1 : -1;
  ctx.save();
  // Aura hits during the execution, each one with a fresh blood spray.
  if (!after) {
    const hitN = Math.floor(exec / 24), local = exec % 24;
    if (local < 12) { stamp(ctx, 'blood', x - dir * 20, ground - 120 - (hitN % 3) * 30, 70 + local * 7, hitN, 1 - local / 12); bloodDrops(ctx, x, ground - 120, local, hitN * 31 + variant, 16, ground); }
  }
  if (effect === 'ravens') {
    for (let i = 0; i < 9; i++) {
      const a = tick * .07 + i * .7, r = after ? 60 + age * 2.2 : 130 - progress * 70;
      stamp(ctx, 'raven', x + Math.cos(a) * r, ground - 130 + Math.sin(a * 1.3) * 70 - (after ? age * 1.2 : 0), 70 + (i % 3) * 18, Math.sin(a) * .3, after ? clamp(1 - age / 110) : .95, Math.cos(a) > 0 ? -1 : 1);
    }
  } else if (effect === 'blades' || effect === 'hunt') {
    for (let i = 0; i < 3; i++) stamp(ctx, 'blades', x + Math.sin(tick * .14 + i * 2) * (after ? 20 + age * 3 : 60), ground - 70 - i * 55, 120 - i * 15, tick * .55 + i, after ? clamp(1 - age / 40) : 1);
    if (effect === 'hunt' && !after) { ctx.strokeStyle = '#ff2a2a'; ctx.lineWidth = 2; ctx.globalAlpha = .8; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(attackerX, ground - 160); ctx.lineTo(x + (i - 1) * 6, ground - 150 + i * 4); ctx.stroke(); } ctx.globalAlpha = 1; }
  } else if (effect === 'hellfire' || effect === 'magma') {
    const s = 180 + progress * 160 + (after ? 40 : 0);
    for (let i = 0; i < 3; i++) stamp(ctx, 'fire', x + (i - 1) * 55, ground - s * .45, s * (1 - Math.abs(i - 1) * .25) * (1 + Math.sin(tick * .2 + i) * .04), 0, after ? clamp(1 - age / 100) : .95, i % 2 ? -1 : 1);
    if (effect === 'magma') { const g = ctx.createRadialGradient(x, ground, 5, x, ground, 170); g.addColorStop(0, 'rgba(255,140,30,.9)'); g.addColorStop(1, 'rgba(255,60,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 180, ground - 40, 360, 60); }
  } else if (effect === 'ice') {
    if (!after) stamp(ctx, 'ice', x, ground - 60 - progress * 50, 120 + progress * 200, 0, .55 + progress * .4);
    else for (let i = 0; i < 14; i++) { const a = rnd(i) * 6.28, d = ease(age / 45) * (90 + rnd(i + 3) * 160), y = ground - 110 + Math.sin(a) * d * .6 + .18 * age * age * .1; stamp(ctx, 'ice', x + Math.cos(a) * d, Math.min(ground - 10, y), 30 + rnd(i + 9) * 35, a + age * .1 * (rnd(i) - .5), clamp(1 - age / 115)); }
  } else if (effect === 'thunder') {
    if (!after || age < 18) for (let j = 0; j < 3; j++) if ((tick + j * 5) % 9 < 6) bolt(ctx, x + (j - 1) * 90, 0, x + (rnd(tick + j) - .5) * 40, ground - 60, tick * 7 + j);
    if (after && age < 30) { ctx.fillStyle = `rgba(200,225,255,${.25 * (1 - age / 30)})`; ctx.fillRect(0, 0, 2000, 2000); }
  } else if (effect === 'tide') {
    const g = ctx.createLinearGradient(0, ground - 260, 0, ground);
    g.addColorStop(0, 'rgba(20,80,110,0)'); g.addColorStop(1, `rgba(10,50,80,${after ? clamp(1 - age / 100) * .9 : .85})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 200, ground);
    for (let i = 0; i <= 20; i++) ctx.lineTo(x - 200 + i * 20, ground - 40 - progress * 180 * Math.sin(i / 20 * Math.PI) + Math.sin(tick * .2 + i) * 10);
    ctx.lineTo(x + 200, ground); ctx.fill();
  } else { // burial, iron, crush, throne: the ground swallows the victim and a tomb crashes down
    const drop = after ? 1 : ease((exec - 70) / 50);
    if (exec > 50) stamp(ctx, 'tomb', x, ground - 95 - (1 - drop) * 520, 200, (1 - drop) * .2, 1);
    if (after && age < 70) { for (let i = 0; i < 10; i++) { ctx.fillStyle = `rgba(80,70,60,${.6 * (1 - age / 70)})`; ctx.beginPath(); ctx.arc(x + (rnd(i) - .5) * 260 * ease(age / 30), ground - 20 - rnd(i + 2) * 70 * ease(age / 30), 18 + rnd(i) * 26, 0, 7); ctx.fill(); } bloodDrops(ctx, x, ground - 20, Math.min(age, 50), 91 + variant, 30, ground, 1.25); }
  }
  // Gore aftermath common to every finisher.
  if (after && effect !== 'ice') {
    pool(ctx, x, ground, ease(age / 90), effect === 'burial' || effect === 'iron' || effect === 'crush' || effect === 'throne' ? 120 : 170);
    if (age < 70) bloodDrops(ctx, x, ground - 110, age, 777 + variant, 44, ground, 1.4);
    if (age < 22) stamp(ctx, 'blood', x, ground - 110, 120 + age * 16, variant, 1 - age / 22);
  }
  ctx.restore();
}

/** Blood that hits the "camera lens" at impact and slowly drips down the screen. */
export function drawScreenBlood(ctx: CanvasRenderingContext2D, effect: FinishEffect, tick: number, width: number, height: number, variant: number) {
  if (effect === 'ice' || tick < FINISH_TIMING.impact + 4) return;
  const age = tick - FINISH_TIMING.impact - 4, fade = clamp((FINISH_TIMING.end - tick) / 40);
  ctx.save();
  const splats = 5;
  for (let i = 0; i < splats; i++) {
    const appear = i * 3; if (age < appear) continue;
    const local = age - appear, s = (150 + rnd(i + variant) * 210) * ease(local / 6);
    const px = width * (.08 + rnd(i * 13 + variant) * .84), py = height * (.08 + rnd(i * 7 + variant) * .5);
    stamp(ctx, i % 2 ? 'blood' : 'drip', px, py + (i % 2 ? 0 : local * .55), s, (rnd(i) - .5) * .8, .88 * fade);
  }
  ctx.restore();
}
