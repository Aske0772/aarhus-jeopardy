import { SPILLERE, SPILLER_ID, LYDE, FARVER, KATEGORIER, BATTLES, BATTLE_POINT, SANGPULJE } from './data.js?v=7';
import * as lyd from './lyd.js?v=7';
import { forbind, nyKode } from './net.js?v=7';
import { findSang, forberedSange } from './sange.js?v=7';
import { lavHjul } from './hjul.js?v=7';
import { konfetti } from './konfetti.js?v=7';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...born) => { const e = Object.assign(document.createElement(tag), props); e.append(...born); return e; };
const vent = ms => new Promise(r => setTimeout(r, ms));
const bland = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const en = a => a[Math.floor(Math.random() * a.length)];
const MAKS = FARVER.length;
const ALLE = KATEGORIER.flatMap(k => k.spm.map(s => ({ ...s, kat: k })));
const GEM = 'aarhus-jeopardy-4';

/* ---------- tilstand ---------- */
let S = nytSpil();
let R = null;                         // den aktuelle runde (spørgsmål eller battle)
let runde = 0, net = null, mixer = false;
const mobiler = new Map();            // id -> {spiller, set}

// Hver spiller er sit eget hold. Et hold kendes på sit nummer: 1 er den første i S.spillere.
const holdene = () => S.spillere.map((_, i) => i + 1);
const lydId = h => S.lyde[h];
const holdnavn = h => S.spillere[h - 1];
const lydnavn = h => LYDE.find(x => x.id === S.lyde[h])?.navn || '';
const sigFor = (f, h) => SPILLER_ID[holdnavn(h)] ? lyd.sig(f + SPILLER_ID[holdnavn(h)]) : true;   // tilføjede navne har ingen stemme
const farve = h => FARVER[(h - 1) % MAKS];
const kast = h => [farve(h)[0], farve(h)[2], '#f6f1e3'];
const plads = h => (h - .5) / S.spillere.length;
const malet = (e, h) => { const [a, b, c] = farve(h); e.style.setProperty('--ha', a); e.style.setProperty('--hb', b); e.style.setProperty('--hl', c); return e; };

function nytSpil(behold = {}) {
  // Battles spredes tilfældigt mellem spørgsmålene, aldrig to lige efter hinanden og ikke efter det første.
  const n = ALLE.length - 2, k = Math.min(BATTLES.length, Math.floor((n + 1) / 2));
  const vaelg = bland(Array.from({ length: n - k + 1 }, (_, i) => i)).slice(0, k).sort((a, b) => a - b);
  return { kode: nyKode(), spillere: [...SPILLERE], lyde: {}, point: {}, brugt: [], spillet: 0,
    battles: bland(BATTLES.map(b => b.id)), battleEfter: vaelg.map((v, i) => v + i + 2), set: {}, log: [], igang: false, ...behold };
}
const gem = () => { try { localStorage.setItem(GEM, JSON.stringify(S)); } catch { /* privat fane */ } };
const hentGemt = () => { try { return JSON.parse(localStorage.getItem(GEM)); } catch { return null; } };

const skaerm = navn => { document.body.dataset.skaerm = navn; opdater(); };

/* ---------- mobiler ---------- */
function start_net() {
  net?.luk();
  net = forbind(S.kode, 'vaert', m => {
    if (m.s === VAERT) return vaertBesked(m);
    const h = S.spillere.indexOf(m.s) + 1;
    if (m.k === 'hej') { const ny = mobiler.get(m.id)?.spiller !== m.s; mobiler.set(m.id, { spiller: m.s, set: Date.now() }); if (ny) { if (h && document.body.dataset.skaerm === 'lobby') lyd.sfx('pop'); visMobiler(); udsend(); } }
    if (m.k === 'tryk' && h) { mobiler.set(m.id, { spiller: m.s, set: Date.now() }); if (R) { if (m.r === runde) tryk(h, m.id); } else friTryk(h); }
  }, n => { $('net-status').textContent = n ? 'Klar til mobiler' : 'Ingen forbindelse. Tjek nettet på tabletten.'; udsend(); });
  const url = new URL('buzz/', location.href.split(/[?#]/)[0]).href + '#' + S.kode;
  for (const [q, u, k] of [['qr', 'buzz-url', 'kode'], ['qr2', 'buzz-url2', 'kode2']]) {
    const kode = qrcode(0, 'M'); kode.addData(url); kode.make();
    $(q).innerHTML = kode.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
    $(q).querySelectorAll('path').forEach(p => p.setAttribute('fill', '#1c1209')); $(q).querySelector('rect')?.setAttribute('fill', 'none');
    $(u).textContent = url.replace(/^https?:\/\//, '').replace(/#.*/, ''); $(k).textContent = S.kode;
  }
}
let ventende = 0;
const opdater = () => { clearTimeout(ventende); ventende = setTimeout(udsend, 40); };
function udsend() {
  sendTilVaert();
  net?.send({ k: 'st', r: runde, aaben: !!R?.aaben, vinder: R?.buzz || 0, vid: R?.buzzId || '', laast: R ? [...R.laast] : [], ude: R?.ude || 0, vaert: vaert.id, laeser: !!R && !R.startet && !R.givet && !R.afsloeret, hold: S.spillere.map((n, i) => ({ s: n, n: holdnavn(i + 1), p: S.point[i + 1] || 0, lyd: lydnavn(i + 1) })), fri: maaTrykkeFrit(), igang: S.igang, slut: document.body.dataset.skaerm === 'slut' });
}
setInterval(udsend, 1500);
setInterval(() => { let aendret = false; for (const [id, m] of mobiler) if (Date.now() - m.set > 14000) { mobiler.delete(id); aendret = true; } if (aendret) visMobiler(); }, 3000);
function visMobiler() {
  const med = n => [...mobiler.values()].some(m => m.spiller === n);
  $('mobiler').replaceChildren(...S.spillere.map((n, i) => malet(el('span', { className: med(n) ? 'klar' : '', textContent: med(n) ? `${n} ✓` : n, ariaLabel: `${n}: ${med(n) ? 'klar' : 'mangler'}` }), i + 1)));
  $('mobiler').prepend(el('span', { className: vaert.id ? 'klar' : '', textContent: vaert.id ? 'Vært ✓' : 'Vært' })); $('mobiler').firstChild.style.setProperty('--ha', '#8c5c00');
  opdater();
  $('t-mobil').textContent = `Mobiler (${S.spillere.filter(med).length} af ${S.spillere.length})`;
}
// Uden for et spørgsmål må knappen trykkes frit, så holdets lyd kommer hver gang.
const sidstFri = {};
const maaTrykkeFrit = () => !R && !mixer && !laaser && ['lobby', 'mix', 'tavle'].includes(document.body.dataset.skaerm);
function friTryk(h) {
  if (!maaTrykkeFrit() || Date.now() - (sidstFri[h] || 0) < 1200) return; sidstFri[h] = Date.now();
  lyd.sfx(lydId(h) ? 'h_' + lydId(h) : 'pop');
  const b = document.querySelector(`.holdknap[data-hold="${h}"], .daab[data-hold="${h}"]`); if (b) { b.classList.remove('ryk'); void b.offsetWidth; b.classList.add('ryk'); }
}

/* ---------- værtens mobil ---------- */
// Værtens mobil er en fjernbetjening: tabletten ejer spillet, sender hvad værten skal se (også svaret), og udfører hans tryk.
const VAERT = '__vaert';
const vaert = { id: '', set: 0 };
const FASTE = ['til-mix', 'start-spil', 'mix-start', 'mix-igen', 'mix-spil', 't-battle', 't-slut', 'q-igen', 'q-tilbage', 'nyt-spil', 'slut-tilbage'];
function vaertBesked(m) {
  const nu = Date.now();
  if (vaert.id && vaert.id !== m.id && nu - vaert.set < 14000) return;      // kun én vært ad gangen
  const ny = vaert.id !== m.id; vaert.id = m.id; vaert.set = nu;
  if (ny) { document.body.classList.add('fjern'); lyd.sfx('pop'); visMobiler(); udsend(); }
  if (m.k === 'v') { vaertKommando(m.c, m.a, m.r); opdater(); }
}
setInterval(() => { if (vaert.id && Date.now() - vaert.set > 14000) { vaert.id = ''; document.body.classList.remove('fjern'); visMobiler(); udsend(); } }, 2000);
function vaertKommando(c, a, r) {
  const sk = document.body.dataset.skaerm;
  if (c === 'id' && FASTE.includes(a)) { const b = $(a); if (!b.hidden && !b.disabled && b.closest('.skaerm')?.id === sk) b.click(); }
  else if (c === 'felt' && sk === 'tavle') document.querySelector(`.felt[data-id="${CSS.escape(String(a))}"]:not(:disabled)`)?.click();
  else if (c === 'knap' && R && r === runde) { const b = $('q-knapper').querySelectorAll('button')[a?.i]; if (b && b.textContent === a.t) b.click(); }
  else if (c === 'giv' && R && r === runde && holdene().includes(a)) giv(a);
  else if (c === 'valg' && R && r === runde) $('q-ekstra').querySelectorAll('.valg button')[a]?.click();
  else if (c === 'ret' && !R && holdene().includes(a?.h) && [-100, -50, 50, 100].includes(a.d)) { S.log.push([a.h, a.d]); saetPoint(a.h, a.d); lyd.sfx('pop'); }
  else if (c === 'fortryd' && !R && S.log.length) { const l = S.log.pop(); saetPoint(l[0], -l[1]); lyd.sfx('pop'); }
  else if (c === 'musik') document.querySelector('.musik-knap').click();
}
function svarTilVaert(r) {
  const s = r.s;
  if (r.type === 'million') return `${'ABCD'[s.rigtig]}: ${s.valg[s.rigtig]}`;
  if (r.sang) return s.sangpulje === 'titel' ? `${r.sang.titel} (${r.sang.kunstner})` : `${r.sang.kunstner} (${r.sang.titel}${r.sang.aar ? `, ${r.sang.aar}` : ''})`;
  return s.svar || '';
}
function sendTilVaert() {
  if (!vaert.id || !net) return;
  const sk = document.body.dataset.skaerm, r = R;
  const kn = boks => [...$(boks).querySelectorAll('button')].filter(b => !b.hidden).map(b => ({ id: b.id, t: b.textContent, d: b.disabled }));
  const m = { k: 'vt', til: vaert.id, sk, r: runde, hold: S.spillere.map((n, i) => ({ s: n, n: holdnavn(i + 1), p: S.point[i + 1] || 0, lyd: lydnavn(i + 1) })), musik: lyd.musikErTil(), log: S.log.length };
  if (sk === 'lobby') { m.kn = kn('lobby-knapper'); m.klar = S.spillere.filter(n => [...mobiler.values()].some(x => x.spiller === n)); }
  else if (sk === 'mix') { m.kn = mixer ? [] : kn('mix-knapper'); m.drejer = mixer; }
  else if (sk === 'tavle') { m.brugt = S.brugt; m.battles = S.battles.length; m.battlePaaVej = laaser; }
  else if (sk === 'slut') m.kn = kn('slut-knapper');
  else if (sk === 'spoerg' && r) {
    m.q = { kat: r.type === 'battle' ? 'Battle' : r.s.kat.navn, type: r.type, point: r.point, tekst: r.s.tekst, note: [r.ude || r.s.ikke ? `${r.s.ikke || r.s.om} må ikke svare` : '', r.s.note || ''].filter(Boolean).join('. '), svar: svarTilVaert(r),
      aaben: r.aaben, startet: r.startet, buzz: r.buzz, givet: r.givet, afsl: r.afsloeret, ude: [...r.laast],
      kn: [...$('q-knapper').querySelectorAll('button')].map((b, i) => ({ i, t: b.textContent, h: b.classList.contains('hoved') })) };
    if (r.type === 'million') Object.assign(m.q, { valg: r.s.valg, rigtig: r.s.rigtig, valgt: [...$('q-ekstra').querySelectorAll('.valg button')].findIndex(b => b.classList.contains('laast')), tid: Math.ceil(90 - (r.gaaet || 0)), gaar: !!ur });
  }
  net.send(m);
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
  start_net(); bygHold(); visMobiler();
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
  $('spillere').replaceChildren(...S.spillere.map(n => { const b = el('button', { textContent: '×', ariaLabel: `Fjern ${n}` }); b.onclick = () => { S.spillere = S.spillere.filter(x => x !== n); S.lyde = {}; visSpillere(); }; return el('li', {}, n, b); }));
  $('til-mix').disabled = $('start-spil').disabled = S.spillere.length < 2; visMobiler(); udsend();
}
$('ny-spiller').onsubmit = e => { e.preventDefault(); const n = $('ny-navn').value.trim(); if (n && !S.spillere.includes(n) && S.spillere.length < MAKS) { S.spillere.push(n); S.lyde = {}; } $('ny-navn').value = ''; $('ny-navn').blur(); visSpillere(); };
$('start-spil').onclick = () => startSpil();
function startSpil() {
  const ledige = bland(LYDE.map(x => x.id).filter(id => !Object.values(S.lyde).includes(id)));
  for (const h of holdene()) { S.lyde[h] ||= ledige.pop(); S.point[h] ||= 0; }
  lyd.stille(); S.igang = true; gem(); lyd.sfx('airhorn'); tilTavle(); }

/* ---------- hjulet giver knaplyde ---------- */
const hjul = lavHjul($('hjul'), $('viser'));
document.fonts?.load('80px Shrikhand', 'Å').then(() => hjul.tegn());
let naeste = 1;
$('til-mix').onclick = () => { skaerm('mix'); nulMix(); lyd.musik('hjul'); lyd.sig('mix_start'); };
function nulMix() { S.lyde = {}; naeste = 1; hjul.saet(bland(LYDE.map(x => x.navn))); visDaab(); udsend(); }
function visDaab(ny) {
  $('daabsliste').replaceChildren(...S.spillere.map((n, i) => {
    const h = i + 1, li = malet(el('li', { className: 'daab' + (S.lyde[h] ? ' doebt' : '') + (h === ny ? ' ny' : ''), }, el('small', { textContent: n }), el('b', { textContent: S.lyde[h] ? lydnavn(h) : '?' })), h);
    li.dataset.hold = h; return li;
  }));
  const faerdig = naeste > S.spillere.length;
  $('mix-start').hidden = faerdig; $('mix-start').textContent = faerdig ? '' : `Drej for ${S.spillere[naeste - 1]}`;
  $('mix-igen').hidden = $('mix-spil').hidden = !faerdig; opdater();
}
async function drej() {
  if (mixer) return; mixer = true; const h = naeste, spiller = S.spillere[h - 1]; udsend();
  $('mix-start').hidden = true; lyd.stille(); sigFor('n_', h);
  const taget = Object.values(S.lyde), valgt = en(LYDE.filter(x => !taget.includes(x.id)));
  await hjul.drej(valgt.navn, 5); lyd.sfx('lander', { vol: .7 }); await vent(350);
  const tale = lyd.sig('d_' + valgt.id); await vent(1250);
  const m = $('mix-navn'); m.textContent = valgt.navn; m.style.setProperty('--len', valgt.navn.length); malet(m, h); m.classList.remove('vis'); void m.offsetWidth; m.classList.add('vis');
  konfetti(kast(h), 50, .5, .8); S.lyde[h] = valgt.id; naeste++; await tale;
  lyd.sfx('h_' + valgt.id); visDaab(h); $('mix-start').hidden = $('mix-igen').hidden = $('mix-spil').hidden = true; await vent(1500);
  hjul.saet(bland(LYDE.filter(x => !Object.values(S.lyde).includes(x.id)).map(x => x.navn)));
  mixer = false; visDaab(); gem(); udsend();
  if (naeste > S.spillere.length) { lyd.sfx('jubel'); konfetti([...holdene().flatMap(kast), '#f4b41a'], 120); lyd.sig('mix_done'); }
}
$('mix-start').onclick = drej;
$('mix-igen').onclick = () => { lyd.stille(); nulMix(); };
$('mix-spil').onclick = () => startSpil();

/* ---------- tavle ---------- */
$('braet').replaceChildren(...KATEGORIER.map(k => {
  const kol = el('div', { className: 'kol' }, el('h2', { textContent: k.navn }));
  kol.style.setProperty('--f', k.farve);
  for (const s of k.spm) { const b = el('button', { className: 'felt', textContent: s.point, ariaLabel: `${k.navn}, ${s.point} point` }); b.dataset.id = s.id; b.onclick = () => aabnFelt(s.id, b); kol.append(b); }
  return kol;
}));
function bygHold() {
  $('hold').style.setProperty('--n', S.spillere.length); $('hold').classList.toggle('taet', S.spillere.length > 3);
  $('hold').replaceChildren(...holdene().map(h => {
    const b = malet(el('button', { className: 'holdknap' }, el('span', { className: 'hn' }, el('b', { textContent: holdnavn(h) }), el('small', { textContent: lydnavn(h) }), el('span', { className: 'giv', id: 'giv' + h })), el('span', { className: 'tal', id: 'tal' + h, textContent: S.point[h] || 0 })), h);
    b.dataset.hold = h; b.style.setProperty('--len', holdnavn(h).length); b.onclick = () => { if (R) giv(h); else visRet(h); }; return b;
  }));
  // battle-skærmen deles i lige så mange skrå felter, som der er hold
  const n = S.spillere.length;
  $('battle').querySelectorAll('.halv').forEach(x => x.remove());
  $('battle').prepend(...holdene().map(h => { const v = (h - 1) / n * 100, hj = h / n * 100, k = h === 1 ? [0, 0] : [v + 9, v - 9], q = h === n ? [100, 100] : [hj + 9, hj - 9]; const d = malet(el('div', { className: 'halv' }), h); d.style.clipPath = `polygon(${k[0]}% 0,${q[0]}% 0,${q[1]}% 100%,${k[1]}% 100%)`; d.style.setProperty('--fra', h % 2 ? '-70%' : '70%'); return d; }));
  document.body.style.setProperty('--battle', `linear-gradient(110deg,${holdene().map(h => `${farve(h)[0]} ${(h - 1) / n * 100}% ${h / n * 100}%`).join(',')})`);
}
function visHold() { for (const h of holdene()) if ($('tal' + h)) $('tal' + h).textContent = S.point[h] || 0; }
function tilTavle() {
  R = null; runde++; document.body.classList.remove('kan-give', 'er-battle', 'moerk'); lyd.sangStop(); stopUr(); lyd.laeser(false);
  document.querySelectorAll('.felt').forEach(b => { const br = S.brugt.includes(b.dataset.id); b.classList.toggle('brugt', br); b.classList.remove('valgt'); b.disabled = br; });
  $('t-battle').disabled = !S.battles.length; $('t-battle').textContent = S.battles.length ? `Battle nu (${S.battles.length})` : 'Ingen battles tilbage';
  bygHold(); skaerm('tavle'); lyd.musik('lobby'); gem(); udsend();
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
document.querySelectorAll('.musik-knap').forEach(b => { b.onclick = () => { const til = lyd.musikKnap(); document.querySelectorAll('.musik-knap').forEach(x => { x.textContent = til ? 'Musik til' : 'Musik fra'; }); opdater(); }; });

/* ---------- spørgsmål ---------- */
const gaelder = r => R === r;         // er vi stadig i samme runde efter en await?

async function spoergsmaal(s, type, point) {
  runde++;
  const r = R = { s, type, point, aaben: false, buzz: 0, buzzId: '', laast: new Set(), ude: S.spillere.indexOf(s.ikke || s.om) + 1, startet: false, afsloeret: false, givet: 0 };
  if (r.ude) r.laast.add(r.ude);         // den, det handler om, kan ikke trykke
  document.body.classList.toggle('moerk', type === 'million'); document.body.classList.toggle('er-battle', type === 'battle');
  const e = $('etiket'); e.className = ''; e.style.setProperty('--f', s.kat?.farve || '#f4b41a'); e.classList.toggle('lang', s.tekst.length > 75);
  e.style.animation = 'none'; void e.offsetWidth; e.style.animation = '';
  $('q-kat').textContent = type === 'battle' ? 'Battle' : s.kat.navn; $('q-point').textContent = point; $('q-tekst').textContent = s.tekst;
  $('q-note').textContent = s.ikke ? `${s.ikke} må ikke svare` : S.spillere.includes(s.om) ? `${s.om} må ikke svare` : '';
  $('q-svar').className = ''; $('q-svar').replaceChildren(); $('q-buzz').textContent = '';
  for (const h of holdene()) $('giv' + h).textContent = `Giv ${point}`;
  bygEkstra(r); knapper(); holdKnapper(); document.body.classList.add('kan-give'); skaerm('spoerg'); udsend();
  if (type !== 'battle' && S.brugt.length === ALLE.length - 1) { lyd.musik(null); await lyd.sig('sidste'); if (!gaelder(r)) return; }
  await stil(r);
}
// Værten læser selv op. Almindelige spørgsmål er åbne med det samme. Ved battles, sange og 90 sekunder trykker værten i gang.
const skalStartes = r => ['million', 'sang', 'battle'].includes(r.type);
async function stil(r) {
  const { s, type } = r;
  lyd.laeser(true);
  if (['sandt', 'fakta', 'navn'].includes(type)) lyd.musik('taenk'); else if (type === 'battle' && !s.sangpulje) lyd.musik('battle'); else lyd.musik(null);
  if (type === 'navn' && !S.set.tilb) { S.set.tilb = 1; await lyd.sig('tilb_intro'); if (!gaelder(r)) return; }
  if (type === 'million' && !S.set.baby) { S.set.baby = 1; lyd.sfx('gong', { vol: .5 }); await lyd.sig('baby_intro'); if (!gaelder(r)) return; }
  if (skalStartes(r) || r.givet || r.afsloeret) return;
  r.startet = true; aabnBuzz(r);
  setTimeout(() => { if (gaelder(r)) lyd.laeser(false); }, 1500 + s.tekst.length * 70);
}
function start(r) {
  if (!gaelder(r) || r.startet) return; r.startet = true; lyd.stille(); lyd.laeser(false);
  if (r.type === 'million') startUr(r); else if (r.sang) startSang(r); else lyd.sfx('airhorn', { vol: .6 });
  aabnBuzz(r); knapper();
}
function aabnBuzz(r) { r.aaben = true; udsend(); }

function bygEkstra(r) {
  const boks = $('q-ekstra'); boks.replaceChildren(); boks.style.width = '100%'; boks.style.display = 'grid'; boks.style.justifyItems = 'center'; boks.style.gap = '16px';
  const { s, type } = r;
  if (s.note) boks.append(el('p', { className: 'hjaelp', textContent: s.note }));
  if (type === 'million') {
    boks.append(el('div', { id: 'ur', textContent: '90' }), el('div', { id: 'urbar' }, el('i')));
    const v = el('div', { className: 'valg' });
    s.valg.forEach((t, i) => { const b = el('button', {}, el('i', { textContent: 'ABCD'[i] }), t); b.onclick = () => { if (r.afsloeret) return; v.querySelectorAll('button').forEach(x => x.classList.remove('laast')); b.classList.add('laast'); lyd.sfx('pop'); opdater(); }; v.append(b); });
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
  else if (skalStartes(r) && !r.startet && !r.givet && !r.afsloeret) ud.push(kn(r.type === 'million' ? 'Start tiden' : r.sang ? 'Afspil sangen' : 'Åbn for knapperne', () => start(r), 'hoved start'));
  else {
    if (r.sang && !r.afsloeret) ud.push(kn(lyd.sangSpiller() ? 'Pause' : 'Afspil sangen', () => { if (lyd.sangSpiller()) { lyd.sangPause(); plade(); } else startSang(r); }));
    if (!r.afsloeret) {
      if (r.type === 'sandt') ud.push(kn('Det er sandt', () => afsloerSandt(true)), kn('Det er falsk', () => afsloerSandt(false)));
      else if (r.type === 'navn') { const alle = S.spillere; ud.push(el('p', { className: 'hjaelp', textContent: 'Aske, hvem tænkte du på?' }), el('div', { className: 'navne' }, ...alle.map(n => kn(n, () => afsloerNavn(n))))); }
      else if (r.type !== 'battle' || r.sang) ud.push(kn('Vis svaret', () => afsloer()));
    }
    if (r.afsloeret || r.givet || r.type === 'battle') ud.push(kn('Til tavlen', () => luk(true), r.afsloeret || r.givet ? 'hoved' : ''));
  }
  k.replaceChildren(...ud); opdater();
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
  const knaplyd = lyd.sfx('h_' + lydId(h)); const e = malet($('etiket'), h); e.classList.remove('bz'); void e.offsetWidth; e.classList.add('bz');
  $('q-buzz').replaceChildren(holdnavn(h) + '!'); $('q-buzz').style.setProperty('--len', holdnavn(h).length); konfetti(kast(h), 22, plads(h), .95);
  knapper(); holdKnapper();
  setTimeout(() => { if (gaelder(r) && r.buzz === h && !r.givet) { knaplyd.daemp(); sigFor('n_', h); } }, Math.min(knaplyd.dur, 1.9) * 1000);
}
async function forkert() {
  const r = R; if (!r?.buzz) return; const h = r.buzz;
  r.laast.add(h); r.buzz = 0; r.buzzId = ''; $('etiket').classList.remove('bz'); $('q-buzz').textContent = '';
  $('etiket').querySelector('.laast')?.classList.replace('laast', 'forkert');
  lyd.sfx('forkert'); setTimeout(() => lyd.sfx('aww', { vol: .7 }), 350); knapper(); holdKnapper(); udsend();
  const alleUde = r.laast.size >= S.spillere.length;
  await vent(500); if (!gaelder(r)) return; await lyd.sig('no_' + en([1, 2, 3, 4]));
  if (!gaelder(r) || r.buzz || r.givet || r.afsloeret || alleUde) return;
  await lyd.sig('frit'); if (!gaelder(r) || r.givet || r.afsloeret) return;
  if (r.sang) startSang(r); else if (r.type === 'million') startUr(r); else lyd.musik(r.type === 'battle' ? 'battle' : 'taenk');
  aabnBuzz(r);
}

/* ---------- point ---------- */
function saetPoint(h, d) { S.point[h] = (S.point[h] || 0) + d; visHold(); const t = $('tal' + h); t.classList.remove('hop'); void t.offsetWidth; t.classList.add('hop'); gem(); udsend(); }
async function giv(h) {
  const r = R; if (!r || r.givet) return;
  r.givet = h; r.aaben = false; r.buzz = 0; S.log.push([h, r.point]); saetPoint(h, r.point);
  pauseUr(); lyd.musik(null); lyd.sangPause(); plade(); $('etiket').classList.remove('bz'); $('q-buzz').textContent = '';
  lyd.sfx('rigtig'); setTimeout(() => lyd.sfx('moenter', { vol: .8 }), 350); setTimeout(() => lyd.sfx('jubel', { vol: .8 }), 500);
  konfetti(kast(h), 90, plads(h), .9);
  if (!r.afsloeret && !['sandt', 'navn'].includes(r.type) && (r.type !== 'battle' || r.sang)) visSvar(r);
  knapper(); holdKnapper();
  await vent(500); if (!gaelder(r)) return;
  if (await lyd.sig('ok_' + en([1, 2, 3, 4])) && gaelder(r)) await sigFor('p_', h);
}

function visRet(h) {
  $('ret-titel').textContent = `Ret point for ${holdnavn(h)}`;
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
  await lyd.sig('tilb_svar'); if (!gaelder(r)) return; stempel(navn + '!'); konfetti(['#c3b0ff', '#f6f1e3'], 40, .5, .7); if (SPILLER_ID[navn]) await lyd.sig('n_' + SPILLER_ID[navn]);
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
  const stilling = holdene().map(h => [h, S.point[h] || 0]).sort((a, b) => b[1] - a[1]), v = stilling[0][1] === stilling[1]?.[1] ? 0 : stilling[0][0];
  const s = $('slut'); s.className = 'skaerm' + (v ? ' vundet' : ''); if (v) malet(s, v);
  const navn = v ? holdnavn(v) : 'Uafgjort'; $('slut-top').textContent = v ? 'Vinderen er' : 'Det ender'; $('slut-navn').textContent = navn; $('slut-navn').style.setProperty('--len', navn.length); $('slut-folk').textContent = '';
  $('slut-tal').replaceChildren(...stilling.map(([h, p]) => el('p', { textContent: `${holdnavn(h)}: ${p} point` }))); skaerm('slut'); udsend();
  if (v) { lyd.musik('vinder'); lyd.sfx('jubel'); const fest = () => { if (document.body.dataset.skaerm === 'slut') { konfetti([...kast(v), '#f4b41a'], 70, .15 + Math.random() * .7, 1); setTimeout(fest, 1500); } }; fest(); }
  await vent(900); if (v) { lyd.sfx('h_' + lydId(v)); await vent(1500); sigFor('v_', v); } else lyd.sig('uafgjort');
}
$('slut-tilbage').onclick = () => { lyd.stille(); tilTavle(); };
$('nyt-spil').onclick = () => { lyd.stille(); S = nytSpil({ kode: S.kode, spillere: S.spillere }); gem(); tilLobby(); lyd.musik('lobby'); };

window.__spil = { vaert,  get S() { return S; }, get R() { return R; }, tryk, lyd };   // til fejlsøgning
