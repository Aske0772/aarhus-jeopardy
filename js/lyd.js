// Al lyd kører gennem WebAudio, så musikken kan dæmpes under stemmen (iPad ignorerer <audio>.volume).
import { VO, SFX, MUSIK } from './data.js?v=8';

const AC = window.AudioContext || window.webkitAudioContext;
let ctx, master, busMusik, busVo, busSfx, busSang;
const raa = new Map();      // id -> ArrayBuffer
const klar = new Map();     // id -> AudioBuffer (korte lyde, der skal svare med det samme)
let nuMusik = null, musikTil = true, voNu = null, vaertLaeser = false;
const MUSIK_NIVEAU = { lobby: .5, taenk: .42, battle: .55, baby90: .75, hjul: .6, vinder: .8 };

export async function hentAlt(fremdrift) {
  const alle = [...VO.map(i => 'vo/' + i), ...SFX.map(i => 'sfx/' + i), ...MUSIK.map(i => 'musik/' + i)];
  let faerdig = 0; const mangler = [];
  const hent = async id => {
    for (let f = 0; f < 3; f++) {
      try {
        const r = await fetch(`audio/${id}.mp3?v=8`);
        if (!r.ok) throw new Error(r.status);
        raa.set(id, await r.arrayBuffer());
        break;
      } catch (e) { if (f === 2) mangler.push(id); else await new Promise(r => setTimeout(r, 400 * (f + 1))); }
    }
    fremdrift?.(++faerdig / alle.length);
  };
  const koe = [...alle];
  await Promise.all(Array.from({ length: 8 }, async () => { while (koe.length) await hent(koe.shift()); }));
  return mangler;
}

export function taend() {
  if (!ctx) {
    ctx = new AC();
    master = ctx.createDynamicsCompressor(); master.threshold.value = -8; master.ratio.value = 6; master.connect(ctx.destination);
    const bus = v => { const g = ctx.createGain(); g.gain.value = v; g.connect(master); return g; };
    busMusik = bus(1); busVo = bus(1); busSfx = bus(.8); busSang = bus(1);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) ctx.resume(); });
    addEventListener('pointerdown', () => { if (ctx.state !== 'running') ctx.resume(); });
  }
  return ctx.resume();
}
export const afkod = ab => new Promise((ok, nej) => { const p = ctx.decodeAudioData(ab.slice(0), ok, nej); p?.catch?.(nej); });
export async function forbered() {
  const korte = [...SFX.map(i => 'sfx/' + i), ...VO.filter(i => /^n_/.test(i)).map(i => 'vo/' + i)];
  await Promise.all(korte.map(async id => { if (raa.has(id)) try { klar.set(id, await afkod(raa.get(id))); } catch { /* spil uden */ } }));
}
async function buffer(id) {
  if (klar.has(id)) return klar.get(id);
  if (!raa.has(id)) return null;
  try { return await afkod(raa.get(id)); } catch { return null; }
}
const glid = (param, v, t = .25) => { const n = ctx.currentTime; param.cancelScheduledValues(n); param.setValueAtTime(param.value, n); param.linearRampToValueAtTime(v, n + t); };

/* ---------- effekter ---------- */
export function sfx(id, { vol = 1, rate = 1 } = {}) {
  if (!ctx) return { dur: 0, stop() {}, daemp() {} };
  const b = klar.get('sfx/' + id); if (!b) return { dur: 0, stop() {}, daemp() {} };
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(busSfx); s.start();
  return { dur: b.duration, daemp() { glid(g.gain, vol * .3, .25); }, stop() { glid(g.gain, 0, .12); try { s.stop(ctx.currentTime + .15); } catch { /* allerede stoppet */ } } };
}

/* ---------- musik ---------- */
let musikNr = 0;
export async function musik(id, { fra = 0, loop = true } = {}) {
  if (!ctx) return;
  if (id && nuMusik?.id === id && !fra) return;
  const nr = ++musikNr;
  stopKilde(nuMusik); nuMusik = null;
  if (!id) return;
  const b = await buffer('musik/' + id);
  if (!b || nr !== musikNr) return;
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = b; s.loop = loop; g.gain.value = 0; s.connect(g).connect(busMusik); s.start(0, fra);
  glid(g.gain, MUSIK_NIVEAU[id] ?? .5, .35);
  nuMusik = { id, s, g };
}
function stopKilde(m) { if (!m) return; glid(m.g.gain, 0, .3); try { m.s.stop(ctx.currentTime + .35); } catch { /* */ } }
export const musikErTil = () => musikTil;
export function musikKnap() { musikTil = !musikTil; daemp(); return musikTil; }
function daemp() { if (ctx) glid(busMusik.gain, !musikTil ? 0 : voNu ? .28 : vaertLaeser ? .32 : 1, voNu ? .15 : .5); }
export function laeser(ja) { if (vaertLaeser === ja) return; vaertLaeser = ja; daemp(); }   // lav musik, mens værten læser op

/* ---------- stemme ---------- */
// sig() løser, når linjen er færdig, eller når den bliver afbrudt.
let sigNr = 0;
export async function sig(id) {
  stille();
  const nr = ++sigNr;
  const b = ctx && await buffer('vo/' + id);
  if (nr !== sigNr) return false;
  if (!b) return true;
  return new Promise(ok => {
    const s = ctx.createBufferSource(); s.buffer = b; s.connect(busVo);
    const slut = helt => { if (voNu?.s !== s) return; voNu = null; daemp(); clearTimeout(vagt); ok(helt); };
    const vagt = setTimeout(() => slut(true), b.duration * 1000 + 600);
    s.onended = () => slut(true);
    voNu = { s, slut }; daemp(); s.start();
  });
}
export function stille() { sigNr++; if (voNu) { const v = voNu; try { v.s.onended = null; v.s.stop(); } catch { /* */ } v.slut(false); } }

/* ---------- sange (30 sek. officielle previews) ---------- */
let sang = null;
export function sangSpil(b, vedSlut) {
  sangStop();
  sang = { b, pos: 0, vedSlut, spiller: false, g: ctx.createGain() };
  sang.g.gain.value = .95; sang.g.connect(busSang); sangFortsaet();
}
export function sangFortsaet() {
  if (!sang || sang.spiller) return;
  const mig = sang; const s = ctx.createBufferSource(); s.buffer = mig.b; s.connect(mig.g);
  if (mig.pos >= mig.b.duration - .2) mig.pos = 0;
  s.start(0, mig.pos); mig.s = s; mig.t0 = ctx.currentTime - mig.pos; mig.spiller = true;
  s.onended = () => { if (sang === mig && mig.s === s && mig.spiller) { mig.spiller = false; mig.pos = 0; mig.vedSlut?.(); } };
}
export function sangPause() {
  if (!sang?.spiller) return; sang.pos = ctx.currentTime - sang.t0; sang.spiller = false;
  try { sang.s.onended = null; sang.s.stop(); } catch { /* */ }
}
export function sangStop() { sangPause(); sang = null; }
export const sangSpiller = () => !!sang?.spiller;
