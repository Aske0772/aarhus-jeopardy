import { SPILLERE, NAVNE_LYD, MAKKERE, KATEGORIER, BATTLES, BATTLE_POINT, SANGPULJE } from './data.js';
import * as lyd from './lyd.js';
import { forbind, nyKode } from './net.js';
import { findSang, forberedSange } from './sange.js';
import { lavHjul } from './hjul.js';
import { konfetti } from './konfetti.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...born) => { const e = Object.assign(document.createElement(tag), props); e.append(...born); return e; };
const vent = ms => new Promise(r => setTimeout(r, ms));
const bland = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const en = a => a[Math.floor(Math.random() * a.length)];
const FARVE = { 1: ['#1b57f0', '#8fb0ff', '#f6f1e3'], 2: ['#e3242b', '#ff9a9d', '#f6f1e3'] };
const ALLE = KATEGORIER.flatMap(k => k.spm.map(s => ({ ...s, kat: k })));
const GEM = 'aarhus-jeopardy';

/* ---------- tilstand ---------- */
let S = nytSpil();
let R = null;                         // den aktuelle runde (spørgsmål eller battle)
let runde = 0, net = null, mixer = false;
const mobiler = new Map();            // id -> {hold, set}

function nytSpil(behold = {}) {
  // 9 battles spredes tilfældigt mellem spørgsmålene, aldrig to lige efter hinanden og ikke efter det første.
  const n = ALLE.length - 2, k = Math.min(BATTLES.length, Math.floor((n + 1) / 2));
  const vaelg = bland(Array.from({ length: n - k + 1 }, (_, i) => i)).slice(0, k).sort((a, b) => a - b);
  return { kode: nyKode(), spillere: [...SPILLERE], hold: { 1: [], 2: [] }, point: { 1: 0, 2: 0 }, brugt: [], spillet: 0,
    battles: bland(BATTLES.map(b => b.id)), battleEfter: vaelg.map((v, i) => v + i + 2), set: {}, log: [], igang: false, ...behold };
}
const gem = () => { try { localStorage.setItem(GEM, JSON.stringify(S)); } catch { /* privat fane */ } };
const hentGemt = () => { try { return JSON.parse(localStorage.getItem(GEM)); } catch { return null; } };

const skaerm = navn => { document.body.dataset.skaerm = navn; };

/* ---------- mobiler ---------- */
function start_net() {
  net?.luk();
  net = forbind(S.kode, 'vaert', m => {
    if (m.k === 'hej') { const ny = !mobiler.has(m.id) || mobiler.get(m.id).hold !== m.h; mobiler.set(m.id, { hold: m.h, set: Date.now() }); if (ny) { if (m.h && document.body.dataset.skaerm === 'lobby') lyd.sfx('pop'); visMobiler(); udsend(); } }
    if (m.k === 'tryk') { mobiler.set(m.id, { hold: m.h, set: Date.now() }); if (m.r === runde) tryk(m.h, m.id); }
  }, n => { $('net-status').textContent = n ? 'Klar til mobiler' : 'Ingen forbindelse. Tjek nettet på tabletten.'; udsend(); });
  const url = new URL('buzz/', location.href.split(/[?#]/)[0]).href + '#' + S.kode;
  for (const [q, u, k] of [['qr', 'buzz-url', 'kode'], ['qr2', 'buzz-url2', 'kode2']]) {
    const kode = qrcode(0, 'M'); kode.addData(url); kode.make();
    $(q).innerHTML = kode.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
    $(q).querySelectorAll('path').forEach(p => p.setAttribute('fill', '#1c1209')); $(q).querySelector('rect')?.setAttribute('fill', 'none');
    $(u).textContent = url.replace(/^https?:\/\//, '').replace(/#.*/, ''); $(k).textContent = S.kode;
  }
}
function udsend() {
  net?.send({ k: 'st', r: runde, aaben: !!R?.aaben, vinder: R?.buzz || 0, vid: R?.buzzId || '', laast: R ? [...R.laast] : [], p: [S.point[1], S.point[2]], igang: S.igang, slut: document.body.dataset.skaerm === 'slut' });
}
setInterval(udsend, 1500);
setInterval(() => { let aendret = false; for (const [id, m] of mobiler) if (Date.now() - m.set > 14000) { mobiler.delete(id); aendret = true; } if (aendret) visMobiler(); }, 3000);
function visMobiler() {
  const n = h => [...mobiler.values()].filter(m => m.hold === h).length;
  $('mob1').textContent = n(1); $('mob2').textContent = n(2); $('t-mobil').textContent = `Mobiler (${n(1) + n(2)})`;
}

/* ---------- start og lobby ---------- */
const hentning = lyd.hentAlt(p => { $('aabn-bar').style.transform = `scaleX(${p})`; });
hentning.then(mangler => {
  $('aabn').disabled = false; $('aabn-tekst').textContent = 'Luk op';
  const g = hentGemt(); if (g?.igang) $('fortsaet').hidden = false;
  if (mangler.length) $('start-fejl').textContent = `${mangler.length} lydfiler kunne ikke hentes. Genindlæs siden, hvis der mangler lyd.`;
});
async function aabn(gemt) {
  await lyd.taend(); await lyd.forbered(); vaagen();
  if (gemt) S = gemt;
  start_net(); visHold(); visMobiler();
  forberedSange((n, alle, st) => { const mangler = Object.entries(st).filter(x => !x[1]).map(x => x[0].split('|')[1]); $('sang-status').textContent = n < alle ? `Finder sange: ${n} af ${alle}` : mangler.length ? `${alle - mangler.length} af ${alle} sange er klar. Mangler: ${mangler.join(', ')}` : `Alle ${alle} sange er klar`; });
  if (gemt) return tilTavle();
  tilLobby(); lyd.musik('lobby'); lyd.sfx('jubel', { vol: .6 }); lyd.sig('intro');
}
$('aabn').onclick = () => aabn(null);
$('fortsaet').onclick = () => aabn(hentGemt());
async function vaagen() { try { await navigator.wakeLock?.request('screen'); } catch { /* ikke understøttet */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) vaagen(); });

function tilLobby() { skaerm('lobby'); visSpillere(); }
function visSpillere() {
  $('spillere').replaceChildren(...S.spillere.map(n => { const b = el('button', { textContent: '×', ariaLabel: `Fjern ${n}` }); b.onclick = () => { S.spillere = S.spillere.filter(x => x !== n); visSpillere(); }; return el('li', {}, n, b); }));
  $('til-mix').disabled = S.spillere.length < 2;
}
$('ny-spiller').onsubmit = e => { e.preventDefault(); const n = $('ny-navn').value.trim(); if (n && !S.spillere.includes(n) && S.spillere.length < 12) S.spillere.push(n); $('ny-navn').value = ''; $('ny-navn').blur(); visSpillere(); };
$('start-spil').onclick = () => startSpil();
function startSpil() { lyd.stille(); S.igang = true; gem(); lyd.sfx('airhorn'); tilTavle(); }

/* ---------- mix hold ---------- */
const hjul = lavHjul($('hjul'), $('viser'));
document.fonts?.load('80px Shrikhand', 'Å').then(() => hjul.tegn());
$('til-mix').onclick = () => { skaerm('mix'); nulMix(); lyd.stille(); lyd.musik('hjul'); };
function nulMix() {
  S.hold = { 1: [], 2: [] }; $('mix1').replaceChildren(); $('mix2').replaceChildren();
  hjul.saet(bland(S.spillere)); $('mix-start').hidden = false; $('mix-igen').hidden = $('mix-spil').hidden = true;
}
function plan() {
  const hold = { 1: [], 2: [] }, a = en([1, 2]), b = 3 - a;
  MAKKERE.forEach((g, i) => hold[i ? b : a].push(...g.filter(n => S.spillere.includes(n))));
  for (const n of bland(S.spillere.filter(n => !MAKKERE.flat().includes(n)))) hold[hold[1].length <= hold[2].length ? 1 : 2].push(n);
  hold[1] = bland(hold[1]); hold[2] = bland(hold[2]);
  let h = hold[1].length === hold[2].length ? en([1, 2]) : hold[1].length > hold[2].length ? 1 : 2;
  const ud = [];
  while (hold[1].length || hold[2].length) { if (!hold[h].length) h = 3 - h; ud.push([hold[h].shift(), h]); h = 3 - h; }
  return ud;
}
async function mix() {
  if (mixer) return; mixer = true;
  $('mix-start').hidden = $('mix-igen').hidden = $('mix-spil').hidden = true;
  await lyd.sig('mix_start');
  const raekke = plan(); let tilbage = [...S.spillere];
  for (const [i, [navn, h]] of raekke.entries()) {
    await hjul.drej(navn, i === 0 ? 5 : tilbage.length === 1 ? 2.2 : 3.6);
    lyd.sfx('lander', { vol: .8 });
    const m = $('mix-navn'); m.textContent = navn; m.className = `c${h}`; m.style.setProperty('--mod', h === 1 ? '-120%' : '120%'); void m.offsetWidth; m.classList.add('vis');
    if (NAVNE_LYD[navn]) await lyd.sig(NAVNE_LYD[navn]); else await vent(700);
    await lyd.sig(h === 1 ? 'til_blaa' : 'til_roed');
    konfetti(FARVE[h], 36, h === 1 ? .16 : .84, .6);
    S.hold[h].push(navn); $('mix' + h).append(el('li', { textContent: navn }));
    tilbage = tilbage.filter(x => x !== navn); await vent(450);
    if (tilbage.length) hjul.saet(tilbage);
  }
  lyd.sfx('jubel'); konfetti([...FARVE[1], ...FARVE[2], '#f4b41a'], 120);
  gem(); visHold(); $('mix-igen').hidden = $('mix-spil').hidden = false; mixer = false;
  await lyd.sig('mix_done');
}
$('mix-start').onclick = mix;
$('mix-igen').onclick = () => { nulMix(); mix(); };
$('mix-spil').onclick = () => startSpil();

/* ---------- tavle ---------- */
$('braet').replaceChildren(...KATEGORIER.map(k => {
  const kol = el('div', { className: 'kol' }, el('h2', { textContent: k.navn }));
  kol.style.setProperty('--f', k.farve);
  for (const s of k.spm) { const b = el('button', { className: 'felt', textContent: s.point, ariaLabel: `${k.navn}, ${s.point} point` }); b.dataset.id = s.id; b.onclick = () => aabnFelt(s.id, b); kol.append(b); }
  return kol;
}));
function visHold() { for (const h of [1, 2]) { $('tal' + h).textContent = S.point[h]; $('folk' + h).textContent = S.hold[h].join(', '); } }
function tilTavle() {
  R = null; runde++; document.body.classList.remove('kan-give', 'er-battle', 'moerk'); lyd.sangStop(); stopUr();
  document.querySelectorAll('.felt').forEach(b => { const br = S.brugt.includes(b.dataset.id); b.classList.toggle('brugt', br); b.classList.remove('valgt'); b.disabled = br; });
  $('t-battle').disabled = !S.battles.length; $('t-battle').textContent = S.battles.length ? `Battle nu (${S.battles.length})` : 'Ingen battles tilbage';
  visHold(); skaerm('tavle'); lyd.musik('lobby'); gem(); udsend();
}
let laaser = false;
async function aabnFelt(id, b) {
  if (laaser || document.body.dataset.skaerm !== 'tavle') return; laaser = true;
  lyd.sfx('vaelg'); b.classList.add('valgt'); await vent(420); laaser = false;
  const s = ALLE.find(x => x.id === id);
  await spoergsmaal(s, s.kat.type, s.point);
}
$('t-battle').onclick = () => battle();
$('t-mobil').onclick = () => $('mobil').showModal(); $('mobil-luk').onclick = () => $('mobil').close();
$('t-fuld').onclick = () => { const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen)?.call(d.documentElement); };
$('t-slut').onclick = () => slut();
document.querySelectorAll('.musik-knap').forEach(b => { b.onclick = () => { const til = lyd.musikKnap(); document.querySelectorAll('.musik-knap').forEach(x => { x.textContent = til ? 'Musik til' : 'Musik fra'; }); }; });

/* ---------- spørgsmål ---------- */
const gaelder = r => R === r;         // er vi stadig i samme runde efter en await?

async function spoergsmaal(s, type, point) {
  runde++;
  const r = R = { s, type, point, aaben: false, buzz: 0, buzzId: '', laast: new Set(), afsloeret: false, givet: 0 };
  document.body.classList.toggle('moerk', type === 'million'); document.body.classList.toggle('er-battle', type === 'battle');
  const e = $('etiket'); e.className = ''; e.style.setProperty('--f', s.kat?.farve || '#f4b41a'); e.classList.toggle('lang', s.tekst.length > 75);
  e.style.animation = 'none'; void e.offsetWidth; e.style.animation = '';
  $('q-kat').textContent = type === 'battle' ? 'Battle' : s.kat.navn; $('q-point').textContent = point; $('q-tekst').textContent = s.tekst;
  const ikke = s.ikke || s.om; $('q-note').textContent = ikke ? (type === 'battle' ? `${ikke} må ikke svare` : ikke === 'Aske' ? '' : `${ikke} må ikke hjælpe`) : '';
  $('q-svar').className = ''; $('q-svar').replaceChildren(); $('q-buzz').textContent = '';
  for (const h of [1, 2]) $('giv' + h).textContent = `Giv ${point}`;
  bygEkstra(r); knapper(); holdKnapper(); document.body.classList.add('kan-give'); skaerm('spoerg'); udsend();
  if (type !== 'battle' && S.brugt.length === ALLE.length - 1) { lyd.musik(null); await lyd.sig('sidste'); if (!gaelder(r)) return; }
  await stil(r);
}
async function stil(r) {
  const { s, type } = r;
  if (['sandt', 'fakta', 'navn'].includes(type)) lyd.musik('taenk'); else if (type === 'battle' && !s.sangpulje) lyd.musik('battle'); else lyd.musik(null);
  if (type === 'navn' && !S.set.tilb) { S.set.tilb = 1; await lyd.sig('tilb_intro'); if (!gaelder(r)) return; }
  if (type === 'million' && !S.set.baby) { S.set.baby = 1; lyd.sfx('gong', { vol: .5 }); await lyd.sig('baby_intro'); if (!gaelder(r)) return; }
  if (['sandt', 'fakta', 'navn'].includes(type)) aabnBuzz(r);
  const faerdig = lyd.sig(s.id); await faerdig;
  if (!gaelder(r) || r.buzz || r.afsloeret || r.givet) return;
  if (r.sang) startSang(r);
  if (type === 'million') startUr(r);
  if (!r.aaben) { aabnBuzz(r); if (type === 'battle') lyd.sfx('airhorn', { vol: .5 }); }
}
function aabnBuzz(r) { r.aaben = true; udsend(); }

function bygEkstra(r) {
  const boks = $('q-ekstra'); boks.replaceChildren(); boks.style.width = '100%'; boks.style.display = 'grid'; boks.style.justifyItems = 'center'; boks.style.gap = '16px';
  const { s, type } = r;
  if (s.note) boks.append(el('p', { className: 'hjaelp', textContent: s.note }));
  if (type === 'million') {
    boks.append(el('div', { id: 'ur', textContent: '90' }), el('div', { id: 'urbar' }, el('i')));
    const v = el('div', { className: 'valg' });
    s.valg.forEach((t, i) => { const b = el('button', {}, el('i', { textContent: 'ABCD'[i] }), t); b.onclick = () => { if (r.afsloeret) return; v.querySelectorAll('button').forEach(x => x.classList.remove('laast')); b.classList.add('laast'); lyd.sfx('pop'); }; v.append(b); });
    boks.append(v);
  }
  r.sang = s.sang || (s.sangpulje ? en(SANGPULJE[s.sangpulje]) : null);
  if (r.sang) { findSang(r.sang); boks.append(el('div', { className: 'plade', id: 'plade' })); }
}
function knapper() {
  const r = R, k = $('q-knapper'); if (!r) return;
  const kn = (tekst, fn, klasse = '') => { const b = el('button', { className: 'knap ' + klasse, textContent: tekst }); b.onclick = fn; return b; };
  const ud = [];
  if (r.buzz && !r.givet) ud.push(kn(`Rigtigt, giv ${r.point}`, () => giv(r.buzz), 'hoved'), kn('Forkert', forkert));
  else {
    if (r.sang && !r.afsloeret) ud.push(kn(lyd.sangSpiller() ? 'Pause' : 'Afspil sangen', () => { if (lyd.sangSpiller()) { lyd.sangPause(); plade(); } else startSang(r); }));
    if (!r.afsloeret) {
      if (r.type === 'sandt') ud.push(kn('Det er sandt', () => afsloerSandt(true)), kn('Det er falsk', () => afsloerSandt(false)));
      else if (r.type === 'navn') { const alle = [...new Set([...S.hold[1], ...S.hold[2], ...S.spillere])]; ud.push(el('p', { className: 'hjaelp', textContent: 'Aske, hvem tænkte du på?' }), el('div', { className: 'navne' }, ...alle.map(n => kn(n, () => afsloerNavn(n))))); }
      else if (r.type !== 'battle' || r.sang) ud.push(kn('Vis svaret', () => afsloer()));
    }
    if (r.afsloeret || r.givet || r.type === 'battle') ud.push(kn('Til tavlen', () => luk(true), r.afsloeret || r.givet ? 'hoved' : ''));
  }
  k.replaceChildren(...ud);
}
function holdKnapper() {
  const r = R;
  document.querySelectorAll('.holdknap').forEach(b => { const h = +b.dataset.hold; b.classList.toggle('aktiv', r?.buzz === h && !r.givet); b.classList.toggle('sloev', !!r && !r.givet && (r.buzz ? r.buzz !== h : r.laast.has(h))); });
  if (r?.givet) document.body.classList.remove('kan-give');
}

/* ---------- buzz ---------- */
function tryk(h, id) {
  const r = R; if (!r?.aaben || r.buzz || r.givet || r.laast.has(h)) return;
  r.aaben = false; r.buzz = h; r.buzzId = id; udsend();
  lyd.stille(); pauseUr(); lyd.sangPause(); plade(); lyd.musik(null);
  lyd.sfx('buzz' + h); const e = $('etiket'); e.classList.remove('b1', 'b2'); void e.offsetWidth; e.classList.add('b' + h);
  $('q-buzz').textContent = `Hold ${h}!`; konfetti(FARVE[h], 22, h === 1 ? .15 : .85, .95);
  knapper(); holdKnapper();
  setTimeout(() => { if (gaelder(r) && r.buzz === h && !r.givet) lyd.sig(`buzz${h}_${en(['a', 'b', 'c'])}`); }, 420);
}
async function forkert() {
  const r = R; if (!r?.buzz) return; const h = r.buzz;
  r.laast.add(h); r.buzz = 0; r.buzzId = ''; $('etiket').classList.remove('b1', 'b2'); $('q-buzz').textContent = '';
  $('etiket').querySelector('.laast')?.classList.replace('laast', 'forkert');
  lyd.sfx('forkert'); setTimeout(() => lyd.sfx('aww', { vol: .7 }), 350); knapper(); holdKnapper(); udsend();
  const begge = r.laast.size === 2;
  await vent(500); if (!gaelder(r)) return; await lyd.sig('no_' + en([1, 2, 3, 4]));
  if (!gaelder(r) || r.buzz || r.givet || r.afsloeret || begge) return;
  await lyd.sig('frit'); if (!gaelder(r) || r.givet || r.afsloeret) return;
  if (r.sang) startSang(r); else if (r.type === 'million') startUr(r); else lyd.musik(r.type === 'battle' ? 'battle' : 'taenk');
  aabnBuzz(r);
}

/* ---------- point ---------- */
function saetPoint(h, d) { S.point[h] += d; visHold(); const t = $('tal' + h); t.classList.remove('hop'); void t.offsetWidth; t.classList.add('hop'); gem(); udsend(); }
async function giv(h) {
  const r = R; if (!r || r.givet) return;
  r.givet = h; r.aaben = false; r.buzz = 0; S.log.push([h, r.point]); saetPoint(h, r.point);
  pauseUr(); lyd.musik(null); lyd.sangPause(); plade(); $('etiket').classList.remove('b1', 'b2'); $('q-buzz').textContent = '';
  lyd.sfx('rigtig'); setTimeout(() => lyd.sfx('moenter', { vol: .8 }), 350); setTimeout(() => lyd.sfx('jubel', { vol: .8 }), 500);
  konfetti(FARVE[h], 90, h === 1 ? .22 : .78, .9);
  if (!r.afsloeret && !['sandt', 'navn'].includes(r.type) && (r.type !== 'battle' || r.sang)) visSvar(r);
  knapper(); holdKnapper();
  await vent(500); if (!gaelder(r)) return;
  if (await lyd.sig('ok_' + en([1, 2, 3, 4])) && gaelder(r)) await lyd.sig('point_' + h);
}
document.querySelectorAll('.holdknap').forEach(b => { b.onclick = () => { const h = +b.dataset.hold; if (R) giv(h); else visRet(h); }; });

function visRet(h) {
  $('ret-titel').textContent = `Ret point for hold ${h}`;
  $('ret-knapper').replaceChildren(...[-100, -50, 50, 100].map(d => { const b = el('button', { className: 'knap', textContent: (d > 0 ? '+' : '−') + Math.abs(d) }); b.onclick = () => { S.log.push([h, d]); saetPoint(h, d); lyd.sfx('pop'); $('ret-fortryd').disabled = false; }; return b; }));
  $('ret-fortryd').disabled = !S.log.length; $('ret').showModal();
}
$('ret-fortryd').onclick = () => { const l = S.log.pop(); if (l) { saetPoint(l[0], -l[1]); lyd.sfx('pop'); } $('ret-fortryd').disabled = !S.log.length; };
$('ret-luk').onclick = () => $('ret').close();

/* ---------- svar ---------- */
function visSvar(r) {
  r.afsloeret = true; r.aaben = false;
  if (r.type === 'million') { $('q-ekstra').querySelectorAll('.valg button').forEach((b, i) => { b.classList.remove('laast'); b.classList.add(i === r.s.rigtig ? 'rigtig' : 'forkert'); }); stopUr(); }
  else if (r.sang) stempel(r.s.sangpulje === 'titel' ? r.sang.titel : r.sang.kunstner, r.s.sangpulje === 'titel' ? r.sang.kunstner : r.sang.titel + (r.sang.aar ? `, ${r.sang.aar}` : ''));
  else if (r.s.svar) stempel(r.s.svar);
}
function stempel(t, lille) { $('etiket').classList.add('svaret'); const b = $('q-svar'); b.replaceChildren(t); if (lille) b.append(el('small', { textContent: lille })); b.className = 'vis'; }
function foerSvar(r) { r.afsloeret = true; r.aaben = false; lyd.stille(); pauseUr(); lyd.musik(null); lyd.sangPause(); plade(); knapper(); udsend(); }
async function afsloer() {
  const r = R; if (!r || r.afsloeret) return; foerSvar(r); lyd.sfx('afslor');
  if (r.type === 'million') { setTimeout(() => { if (gaelder(r)) { visSvar(r); lyd.sfx('rigtig'); } }, 1900); } else visSvar(r);
  if (r.type !== 'battle') await lyd.sig(r.s.id + '_s');
  if (gaelder(r) && r.sang && !r.givet) { lyd.sangFortsaet(); plade(); }
}
async function afsloerSandt(sandt) {
  const r = R; if (!r || r.afsloeret) return; foerSvar(r); lyd.sfx('trommer'); await vent(1300); if (!gaelder(r)) return;
  const tale = lyd.sig(sandt ? 'sandt' : 'falsk'); setTimeout(() => { if (gaelder(r)) { stempel(sandt ? 'Sandt!' : 'Falsk!'); konfetti(['#f4b41a', '#f6f1e3'], 40, .5, .7); } }, 1500); await tale;
}
async function afsloerNavn(navn) {
  const r = R; if (!r || r.afsloeret) return; foerSvar(r); lyd.sfx('trommer'); await vent(1100); if (!gaelder(r)) return;
  await lyd.sig('tilb_svar'); if (!gaelder(r)) return; stempel(navn + '!'); konfetti(['#c3b0ff', '#f6f1e3'], 40, .5, .7); if (NAVNE_LYD[navn]) await lyd.sig(NAVNE_LYD[navn]);
}

/* ---------- sange ---------- */
function plade() { $('plade')?.classList.toggle('koerer', lyd.sangSpiller()); if (R && !R.buzz) knapper(); }
async function startSang(r) {
  if (r.sangLyd) { lyd.sangFortsaet(); return plade(); }
  const f = await findSang(r.sang); if (!gaelder(r) || r.buzz) return;
  try { r.sangLyd = await lyd.afkod(f.data); } catch { r.sangLyd = null; }
  if (!gaelder(r) || r.buzz || r.afsloeret) return;
  if (!r.sangLyd) {
    const q = encodeURIComponent(`${r.sang.kunstner} ${r.sang.titel}`);
    $('plade')?.replaceWith(el('p', { className: 'sangfejl' }, 'Sangen kunne ikke hentes. ', el('a', { href: `https://open.spotify.com/search/${q}`, target: '_blank', rel: 'noopener', textContent: 'Åbn den i Spotify', style: 'color:inherit' })));
    return;
  }
  lyd.sangSpil(r.sangLyd, plade); plade();
}

/* ---------- 90 sekunder ---------- */
let ur = null;
function startUr(r) {
  const fra = r.gaaet || 0; stopUr(); lyd.musik('baby90', { fra, loop: false });
  ur = { r, t0: performance.now() - fra * 1000, ti: fra >= 80, id: setInterval(slag, 100) };
  function slag() {
    if (!gaelder(r)) return stopUr();
    const g = (performance.now() - ur.t0) / 1000, tilbage = Math.max(0, 90 - g), u = $('ur'); r.gaaet = g;
    u.textContent = Math.ceil(tilbage); u.classList.toggle('sidst', tilbage <= 10); $('urbar').firstChild.style.transform = `scaleX(${tilbage / 90})`;
    if (!ur.ti && tilbage <= 10.4) { ur.ti = true; ur.lyd = lyd.sfx('ur', { vol: .8 }); lyd.sig('baby_10'); }
    if (tilbage <= 0) { r.aaben = false; udsend(); stopUr(); lyd.musik(null); lyd.sfx('gong'); setTimeout(() => { if (gaelder(r) && !r.afsloeret) lyd.sig('baby_slut'); }, 500); }
  }
}
function stopUr() { if (ur) { clearInterval(ur.id); ur.lyd?.stop(); ur = null; } }
function pauseUr() { if (ur) { stopUr(); lyd.musik(null); } }

/* ---------- battle ---------- */
async function battle() {
  if (!S.battles.length || document.body.dataset.skaerm !== 'tavle' || laaser) return; laaser = true;
  const id = S.battles.shift(), b = BATTLES.find(x => x.id === id); gem();
  lyd.musik(null); lyd.sfx('alarm'); $('battle').classList.add('vis'); await vent(1100);
  lyd.musik('battle'); await lyd.sig('battle_' + en([1, 2, 3]));
  laaser = false; const visning = spoergsmaal(b, 'battle', BATTLE_POINT); $('battle').classList.remove('vis'); await visning;
}
$('battle').onclick = () => lyd.stille();
$('etiket').onclick = e => { if (R && !R.buzz && !R.afsloeret && !e.target.closest('button,a')) lyd.stille(); };   // tryk på etiketten springer stemmen over
$('q-igen').onclick = () => { const r = R; if (!r) return; if (r.afsloeret) return void (r.s.id && lyd.sig(['fakta', 'sang', 'million'].includes(r.type) ? r.s.id + '_s' : r.s.id)); lyd.sangPause(); plade(); lyd.sig(r.s.id).then(() => { if (gaelder(r) && r.sangLyd && !r.buzz && !r.givet) { lyd.sangFortsaet(); plade(); } }); };

/* ---------- luk ---------- */
async function luk(brugt) {
  const r = R; if (!r) return; lyd.stille(); 
  if (r.type === 'battle') { if (!brugt) S.battles.push(r.s.id); return faerdigEllerTavle(); }
  if (brugt) { S.brugt.push(r.s.id); S.spillet++; }
  const nu = brugt && S.battleEfter.includes(S.spillet) && S.battles.length;
  if (!nu) return faerdigEllerTavle();
  tilTavle(); laaser = true; await vent(1100); laaser = false; battle();
}
function faerdigEllerTavle() { tilTavle(); if (S.brugt.length === ALLE.length) setTimeout(() => { if (!R && document.body.dataset.skaerm === 'tavle') slut(); }, 1400); }
$('q-tilbage').onclick = () => luk(!!(R?.afsloeret || R?.givet));

/* ---------- slut ---------- */
async function slut() {
  lyd.musik(null); lyd.stille(); lyd.sfx('trommer'); await vent(2700);
  const [a, b] = [S.point[1], S.point[2]], v = a === b ? 0 : a > b ? 1 : 2;
  const s = $('slut'); s.className = 'skaerm s' + v; $('slut-top').textContent = v ? 'Vinderen er' : 'Det ender'; $('slut-navn').textContent = v ? `Hold ${v}` : 'Uafgjort'; $('slut-folk').textContent = v ? S.hold[v].join(', ') : '';
  $('slut-tal').textContent = `Hold 1: ${a} point. Hold 2: ${b} point.`; skaerm('slut'); udsend();
  if (v) { lyd.musik('vinder'); lyd.sfx('jubel'); const kast = () => { if (document.body.dataset.skaerm === 'slut') { konfetti([...FARVE[v], '#f4b41a'], 70, .15 + Math.random() * .7, 1); setTimeout(kast, 1500); } }; kast(); }
  await vent(900); lyd.sig(v ? 'vind_' + v : 'uafgjort');
}
$('slut-tilbage').onclick = () => { lyd.stille(); tilTavle(); };
$('nyt-spil').onclick = () => { lyd.stille(); S = nytSpil({ kode: S.kode, spillere: S.spillere }); gem(); visHold(); tilLobby(); lyd.musik('lobby'); };

window.__spil = { get S() { return S; }, get R() { return R; }, tryk, lyd };   // til fejlsøgning
