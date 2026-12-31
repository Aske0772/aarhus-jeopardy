// Værtens skærm på mobilen: spørgsmål, svar og alle knapper. Den viser kun, hvad tabletten sender, og sender tryk tilbage.
import { KATEGORIER, FARVER } from './data.js?v=6';
const el = (tag, props = {}, ...born) => { const e = Object.assign(document.createElement(tag), props); e.append(...born.filter(x => x !== null && x !== undefined && x !== false)); return e; };
const farv = (e, i) => { const f = FARVER[i % FARVER.length]; e.style.setProperty('--ha', f[0]); e.style.setProperty('--hb', f[1]); return e; };
let sidste = '', retHold = 0, sikker = 0, tidRef = null;

export function visVaert(boks, { vt, levende, optaget, servere, kommando, skift }) {
  if (vt?.q) { const n = performance.now(); if (!tidRef || tidRef.r !== vt.r || tidRef.sendt !== vt) tidRef = { r: vt.r, sendt: vt, tid: vt.q.tid, t0: n }; } else tidRef = null;
  const noegle = JSON.stringify([vt && { ...vt, _: 0, q: vt.q && { ...vt.q, tid: 0 } }, levende, optaget, servere > 0, retHold, sikker]);
  if (noegle === sidste) return; sidste = noegle;
  const igen = () => { sidste = ''; visVaert(boks, { vt, levende, optaget, servere, kommando, skift }); };
  const knap = (tekst, fn, klasse = '', fra = false) => { const b = el('button', { className: 'vk ' + klasse, textContent: tekst, disabled: fra }); b.onclick = () => { b.classList.add('trykket'); fn(); }; return b; };
  const id = k => knap(k.t, () => kommando('id', k.id), k.id === 'mix-igen' || k.id === 'slut-tilbage' || k.id === 'start-spil' ? 'let' : 'stor', k.d);
  const top = tekst => el('header', {}, el('b', { textContent: tekst }), knap('Skift navn', skift, 'mini'));

  if (!vt || !levende || optaget) return boks.replaceChildren(top('Vært'), el('p', { className: 'besked', textContent: optaget ? 'En anden mobil er vært lige nu.' : servere || vt ? 'Finder tabletten …' : 'Forbinder …' }));
  if (vt.sk !== 'tavle') { retHold = 0; sikker = 0; }

  if (vt.sk === 'spoerg' && vt.q) {
    const q = vt.q, bz = q.buzz ? vt.hold[q.buzz - 1] : null;
    const dele = [el('header', {}, el('b', { textContent: q.kat }), q.type === 'million' && el('span', { className: 'tid', id: 'vtid' }), el('span', { className: 'pt', textContent: q.point }))];
    dele.push(el('p', { className: 'laes' + (q.tekst.length > 90 ? ' lang' : ''), textContent: q.tekst }));
    if (q.note) dele.push(el('p', { className: 'note', textContent: q.note }));
    if (q.valg) dele.push(el('div', { className: 'vvalg' }, ...q.valg.map((t, i) => knap(`${'ABCD'[i]}: ${t}${i === q.rigtig ? ' ✓ rigtigt' : ''}`, () => kommando('valg', i), (i === q.rigtig ? 'ret ' : '') + (i === q.valgt ? 'valgt' : ''), q.afsl))));
    if (q.svar && !q.valg) dele.push(el('p', { className: 'svar' }, el('small', { textContent: 'Svar' }), q.svar));
    else if (!q.valg && !q.afsl && !q.givet) dele.push(el('p', { className: 'svar selv', textContent: 'Du kender svaret og afgør det selv.' }));
    if (bz) dele.push(farv(el('p', { className: 'buzzet' }, el('b', { textContent: bz.n }), `${bz.s} trykkede først`), q.buzz - 1));
    const navne = q.type === 'navn' && !q.afsl && !q.givet && !bz;
    if (navne) dele.push(el('p', { className: 'note', textContent: 'Hvem tænkte du på? Trykket afslører det på tabletten.' }));
    dele.push(el('div', { className: 'handling' + (q.kn.length > 2 ? ' tre' : '') }, ...q.kn.map(k => knap(k.t, () => kommando('knap', { i: k.i, t: k.t }), k.t === 'Forkert' ? 'nej stor' : bz && k.h ? 'ja stor' : k.h ? 'stor' : 'let'))));
    if (!q.givet && !bz) dele.push(el('p', { className: 'lille-overskrift', textContent: `Giv ${q.point} point til` }), el('div', { className: 'vhold' }, ...vt.hold.map((h, i) => farv(knap(h.n, () => kommando('giv', i + 1), 'hold' + (q.ude.includes(i + 1) ? ' ude' : '')), i))));
    if (q.givet) dele.push(farv(el('p', { className: 'buzzet' }, el('b', { textContent: vt.hold[q.givet - 1].n }), `fik ${q.point} point`), q.givet - 1));
    dele.push(el('footer', {}, !q.afsl && !q.givet && knap('Tilbage', () => kommando('id', 'q-tilbage'), 'mini'), knap(q.afsl ? 'Lad stemmen sige svaret' : 'Lad stemmen læse', () => kommando('id', 'q-igen'), 'mini'), knap(vt.musik ? 'Musik til' : 'Musik fra', () => kommando('musik'), 'mini')));
    boks.replaceChildren(...dele); return tik();
  }
  if (vt.sk === 'tavle') {
    const stilling = el('div', { className: 'vhold' }, ...vt.hold.map((h, i) => farv(knap('', () => { retHold = retHold === i + 1 ? 0 : i + 1; igen(); }, 'hold' + (retHold === i + 1 ? ' valgt' : '')), i)));
    [...stilling.children].forEach((b, i) => b.append(el('small', { textContent: vt.hold[i].n }), el('strong', { textContent: vt.hold[i].p })));
    const ret = retHold && el('div', { className: 'vret' }, ...[-100, -50, 50, 100].map(d => knap((d > 0 ? '+' : '−') + Math.abs(d), () => kommando('ret', { h: retHold, d }), 'let')), knap('Fortryd', () => kommando('fortryd'), 'let', !vt.log));
    const braet = el('div', { className: 'vbraet' }, ...KATEGORIER.map(k => { const kol = el('div', {}, el('h3', { textContent: k.kort })); kol.style.setProperty('--f', k.farve); for (const s of k.spm) kol.append(knap(s.point, () => kommando('felt', s.id), 'felt', vt.brugt.includes(s.id) || vt.battlePaaVej)); return kol; }));
    return boks.replaceChildren(top('Vælg et felt'), stilling, ...(ret ? [ret] : []), braet,
      knap(vt.battles ? `Battle nu (${vt.battles})` : 'Ingen battles tilbage', () => kommando('id', 't-battle'), 'stor battle', !vt.battles || vt.battlePaaVej),
      el('footer', {}, knap(vt.musik ? 'Musik til' : 'Musik fra', () => kommando('musik'), 'mini'), knap(sikker ? 'Sikker? Tryk igen' : 'Slut spillet', () => { if (sikker) { sikker = 0; kommando('id', 't-slut'); } else { sikker = 1; igen(); setTimeout(() => { if (sikker) { sikker = 0; igen(); } }, 3500); } }, 'mini')));
  }
  if (vt.sk === 'lobby') return boks.replaceChildren(top('Du er vært'), el('p', { className: 'besked', textContent: 'Tabletten er scenen. Du styrer spillet herfra og ser svarene her.' }), el('ul', { className: 'klar' }, ...vt.hold.map((h, i) => farv(el('li', { className: vt.klar.includes(h.s) ? 'ja' : '', textContent: `${h.s}${vt.klar.includes(h.s) ? ' er klar' : ' mangler'}` }), i))), ...vt.kn.map(id));
  if (vt.sk === 'mix') return boks.replaceChildren(top('Holdnavne'), el('ul', { className: 'klar' }, ...vt.hold.map((h, i) => farv(el('li', { className: h.n !== h.s ? 'ja' : '', textContent: h.n !== h.s ? `${h.s}: ${h.n}` : h.s }), i))), ...(vt.drejer ? [el('p', { className: 'besked', textContent: 'Hjulet drejer …' })] : vt.kn.map(id)));
  if (vt.sk === 'slut') return boks.replaceChildren(top('Spillet er slut'), el('ul', { className: 'klar' }, ...vt.hold.map((h, i) => [h, i]).sort((a, b) => b[0].p - a[0].p).map(([h, i]) => farv(el('li', { className: 'ja', textContent: `${h.n}: ${h.p} point` }), i))), ...vt.kn.map(id));
  boks.replaceChildren(top('Vært'), el('p', { className: 'besked', textContent: 'Venter på tabletten …' }));
}
function tik() {
  const t = document.getElementById('vtid'); if (!t || !tidRef) return;
  const q = tidRef.sendt.q; t.textContent = Math.max(0, Math.round(q.tid - (q.gaar ? (performance.now() - tidRef.t0) / 1000 : 0))) + ' sek.';
}
setInterval(tik, 250);
