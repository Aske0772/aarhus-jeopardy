import { forbind, tilfaeldigId } from './net.js?v=9';
import { FARVER } from './data.js?v=9';
import { visVaert } from './vaertmobil.js?v=9';
const VAERT = '__vaert';
const $ = id => document.getElementById(id);
const husk = { get: k => { try { return localStorage.getItem('aaj-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('aaj-' + k, v); } catch { /* privat fane */ } } };
let mig = null; try { mig = sessionStorage.getItem('aaj-id'); } catch { /* */ }
if (!mig) { mig = tilfaeldigId(); try { sessionStorage.setItem('aaj-id', mig); } catch { /* */ } }
let vaertId = husk.get('vaert-id'); if (!vaertId) { vaertId = tilfaeldigId(); husk.set('vaert-id', vaertId); }
let kode = '', jeg = '', vt = null, net = null, st = null, sidst = 0, servere = 0, trykket = -1, visteNavne = '';

const trin = t => { document.body.dataset.trin = t; };
const farv = (e, i) => { const f = FARVER[i % FARVER.length]; e.style.setProperty('--ha', f[0]); e.style.setProperty('--hb', f[1]); return e; };
function saetKode(k) {
  k = k.toUpperCase().replace(/[^A-Z]/g, ''); if (k.length !== 4) return;
  if (k !== kode) { kode = k; net?.luk(); st = null; visteNavne = ''; net = forbind(kode, 'mobil', modtag, n => { servere = n; if (n) hej(); vis(); }); }
  if (location.hash !== '#' + k) history.replaceState(null, '', '#' + k);
  jeg = husk.get('navn-' + k) || ''; trin(jeg === VAERT ? 'vaert' : jeg ? 'buzz' : 'vaelg'); vis(); if (jeg) vaagen();
}
function vaelg(navn) { jeg = navn; husk.set('navn-' + kode, navn); trin(navn === VAERT ? 'vaert' : 'buzz'); hej(); vis(); vaagen(); }
const hej = () => { if (jeg) net?.send({ k: 'hej', id: jeg === VAERT ? vaertId : mig, s: jeg }); };
setInterval(() => { hej(); vis(); }, 4000);

const kommando = (c, a) => { net.send({ k: 'v', id: vaertId, s: VAERT, c, a, r: vt?.r }); navigator.vibrate?.(20); };
const skift = () => { jeg = ''; husk.set('navn-' + kode, ''); vt = null; document.body.className = ''; trin('vaelg'); vis(); };
function modtag(m) {
  if (m.k === 'vt') { if (jeg === VAERT && m.til === vaertId) { if (m.q?.buzz && !vt?.q?.buzz) navigator.vibrate?.([120, 60, 120]); vt = m; sidst = Date.now(); vis(); } return; }
  if (m.k !== 'st' || !Array.isArray(m.hold)) return; const foer = st; st = m; sidst = Date.now();
  if (m.aaben && !foer?.aaben) navigator.vibrate?.(40);
  if (m.vinder && !foer?.vinder && m.vid === mig) navigator.vibrate?.([90, 50, 160]);
  vis();
}
function visNavne() {
  $('hvem').textContent = st ? 'Hvem er du?' : 'Finder spillet …';
  const optaget = !!st?.vaert && st.vaert !== vaertId, n = JSON.stringify([st?.hold.map(h => h.s), optaget]); if (n === visteNavne) return; visteNavne = n;
  $('navne').replaceChildren(...(st?.hold || []).map((h, i) => { const b = farv(document.createElement('button'), i); b.textContent = h.s; b.onclick = () => vaelg(h.s); return b; }));
  if (st) { const b = document.createElement('button'); b.className = 'vaertknap'; b.textContent = optaget ? 'Vært (optaget)' : 'Vært'; b.disabled = optaget; b.onclick = () => vaelg(VAERT); $('navne').append(b); }
}
function vis() {
  visNavne(); if (!jeg) return;
  if (jeg === VAERT) { document.body.className = 'er-vaert'; return visVaert($('vaert'), { vt, levende: st && Date.now() - sidst < 7000, optaget: !!st?.vaert && st.vaert !== vaertId, servere, kommando, skift }); }
  const nr = st ? st.hold.findIndex(h => h.s === jeg) : -1, h = st?.hold[nr];
  if (st && !h) { jeg = ''; trin('vaelg'); return; }         // værten har fjernet navnet
  const b = $('tryk'), t = $('tryktekst'), s = $('status'), levende = st && Date.now() - sidst < 7000;
  if (h) farv(document.body, nr);
  $('hold').textContent = h?.n || jeg; $('hold').style.setProperty('--len', (h?.n || jeg).length); $('point').textContent = h?.lyd ? `${h.p} point. Din lyd: ${h.lyd}` : '';
  const laast = st?.laast.includes(nr + 1), kan = levende && st.aaben && !laast && trykket !== st.r, fri = levende && !!st.fri;
  document.body.className = 'med' + (st?.vinder && st.vid === mig ? ' foerst' : '') + (fri ? ' fri' : '');
  b.disabled = !kan && !fri; t.textContent = kan ? 'Tryk!' : fri ? 'Prøv lyden' : 'Vent';
  if (!levende) { t.textContent = '…'; s.textContent = servere ? 'Venter på værtens skærm' : 'Forbinder …'; }
  else if (st.slut) s.textContent = 'Spillet er slut';
  else if (st.vinder) { t.textContent = st.vinder === nr + 1 ? 'Først!' : 'For sent'; s.textContent = st.vid === mig ? 'Du var først. Svar nu!' : `${st.hold[st.vinder - 1]?.n} trykkede først`; }
  else if (st.ude === nr + 1) { t.textContent = 'Ikke dig'; s.textContent = 'Den her handler om dig'; }
  else if (laast) { t.textContent = 'Forkert'; s.textContent = 'De andre må svare'; }
  else if (kan) s.textContent = 'Første tryk får ordet';
  else if (st.laeser) { t.textContent = 'Klar …'; s.textContent = 'Værten læser op. Gør dig klar!'; }
  else if (!st.igang) s.textContent = h?.lyd ? 'Du har fået din lyd. Prøv den!' : 'Du er med. Vent på hjulet.';
  else s.textContent = 'Vent på næste spørgsmål';
}
function tryk(e) {
  e.preventDefault(); if ($('tryk').disabled || !st) return;
  net.send({ k: 'tryk', id: mig, s: jeg, r: st.r }); navigator.vibrate?.(30);
  if (!st.aaben) return;
  trykket = st.r; const r = st.r; setTimeout(() => { if (st?.r === r) { trykket = -1; vis(); } }, 900); vis();   // kan trykke igen, hvis beskeden ikke nåede frem
}
$('tryk').addEventListener('pointerdown', tryk);
$('tryk').addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') tryk(e); });
$('skift').onclick = skift;
$('kodeform').onsubmit = e => { e.preventDefault(); saetKode($('kodefelt').value); };
addEventListener('hashchange', () => saetKode(location.hash.slice(1)));
async function vaagen() { try { await navigator.wakeLock?.request('screen'); } catch { /* */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && jeg) { vaagen(); hej(); } });
if (location.hash.length === 5) saetKode(location.hash.slice(1));
