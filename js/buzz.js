import { forbind, tilfaeldigId } from './net.js';
const $ = id => document.getElementById(id);
const husk = { get: k => { try { return localStorage.getItem('aaj-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('aaj-' + k, v); } catch { /* privat fane */ } } };
let mig = sessionStorage.getItem('aaj-id'); if (!mig) { mig = tilfaeldigId(); try { sessionStorage.setItem('aaj-id', mig); } catch { /* */ } }
let kode = '', hold = 0, net = null, st = null, sidst = 0, servere = 0, trykket = -1;

const trin = t => { document.body.dataset.trin = t; };
function saetKode(k) {
  k = k.toUpperCase().replace(/[^A-Z]/g, ''); if (k.length !== 4) return;
  if (k !== kode) { kode = k; net?.luk(); st = null; net = forbind(kode, 'mobil', modtag, n => { servere = n; if (n) hej(); vis(); }); }
  if (location.hash !== '#' + k) history.replaceState(null, '', '#' + k);
  const h = +husk.get('hold-' + k); if (h) vaelg(h); else trin('vaelg');
}
function vaelg(h) { hold = h; husk.set('hold-' + kode, h); document.body.className = 'er' + h; trin('buzz'); hej(); vis(); vaagen(); }
const hej = () => { if (hold) net?.send({ k: 'hej', id: mig, h: hold }); };
setInterval(() => { hej(); vis(); }, 4000);

function modtag(m) {
  if (m.k !== 'st') return; const foer = st; st = m; sidst = Date.now();
  if (m.aaben && !foer?.aaben) navigator.vibrate?.(40);
  if (m.vinder && !foer?.vinder && m.vid === mig) navigator.vibrate?.([90, 50, 160]);
  vis();
}
function vis() {
  if (!hold) return;
  const b = $('tryk'), t = $('tryktekst'), s = $('status'), levende = st && Date.now() - sidst < 7000;
  $('hold').textContent = `Hold ${hold}`; $('point').textContent = st ? `${st.p[hold - 1]} point` : '';
  const laast = st?.laast.includes(hold), kan = levende && st.aaben && !laast && trykket !== st.r;
  document.body.classList.toggle('foerst', !!(st?.vinder && st.vid === mig));
  b.disabled = !kan; t.textContent = kan ? 'Tryk!' : 'Vent';
  if (!levende) { t.textContent = '…'; s.textContent = servere ? 'Venter på værtens skærm' : 'Forbinder …'; }
  else if (st.slut) s.textContent = 'Spillet er slut';
  else if (!st.igang) s.textContent = 'Du er med. Spillet starter snart.';
  else if (st.vinder) { t.textContent = st.vinder === hold ? 'Først!' : 'For sent'; s.textContent = st.vid === mig ? 'Du var først. Svar nu!' : `Hold ${st.vinder} trykkede først`; }
  else if (laast) { t.textContent = 'Forkert'; s.textContent = 'Det andet hold må svare'; }
  else s.textContent = kan ? 'Første tryk får ordet' : 'Vent på næste spørgsmål';
}
function tryk(e) {
  e.preventDefault(); if ($('tryk').disabled || !st) return;
  trykket = st.r; net.send({ k: 'tryk', id: mig, h: hold, r: st.r }); navigator.vibrate?.(30);
  const r = st.r; setTimeout(() => { if (st?.r === r) { trykket = -1; vis(); } }, 900); vis();   // kan trykke igen, hvis beskeden ikke nåede frem
}
$('tryk').addEventListener('pointerdown', tryk);
$('tryk').addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') tryk(e); });
document.querySelectorAll('#vaelg button').forEach(b => { b.onclick = () => vaelg(+b.dataset.hold); });
$('skift').onclick = () => { hold = 0; document.body.className = ''; trin('vaelg'); };
$('kodeform').onsubmit = e => { e.preventDefault(); saetKode($('kodefelt').value); };
addEventListener('hashchange', () => saetKode(location.hash.slice(1)));
async function vaagen() { try { await navigator.wakeLock?.request('screen'); } catch { /* */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && hold) { vaagen(); hej(); } });
if (location.hash.length === 5) saetKode(location.hash.slice(1));
