// Lykkehjulet. Hvem der bliver trukket, er bestemt på forhånd; hjulet lander bare flot på navnet.
import { sfx } from './lyd.js?v=6';
const FARVER = ['#f4b41a', '#f6f1e3', '#ff86ab', '#ffb48a', '#c3b0ff', '#7fd6a8', '#ffe27a', '#9fc3ff', '#ffa28f', '#d9f0a3'];
const TAU = Math.PI * 2;

export function lavHjul(canvas, viser) {
  const c = canvas.getContext('2d'), R = canvas.width / 2;
  let navne = [], farver = new Map(), v = 0, pinde = 20, nav = 96;
  function tegn() {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, R * 2, R * 2); c.translate(R, R);
    c.fillStyle = '#5a2f12'; c.beginPath(); c.arc(0, 0, R - 4, 0, TAU); c.fill();
    c.fillStyle = '#3a1c09'; c.beginPath(); c.arc(0, 0, R - 34, 0, TAU); c.fill();
    c.rotate(v);
    const n = navne.length, d = TAU / n, r = R - 40; nav = n > 5 ? 66 : 96; pinde = n > 5 ? n * 2 : 20;
    navne.forEach((navn, i) => {
      c.save(); c.rotate(i * d);
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, 0, d); c.closePath(); c.fillStyle = farver.get(navn); c.fill();
      c.lineWidth = 5; c.strokeStyle = '#1c1209'; c.stroke();
      c.rotate(d / 2); c.fillStyle = '#1c1209'; c.textAlign = 'right'; c.textBaseline = 'middle';
      let s = 84; do { c.font = `${s}px Shrikhand`; s -= 3; } while (c.measureText(navn).width > r - 34 - nav - 14 && s > 20);
      c.fillText(navn, r - 34, 4); c.restore();
    });
    for (let i = 0; i < pinde; i++) { const a = i * TAU / pinde; c.fillStyle = '#ffe9b0'; c.beginPath(); c.arc(Math.cos(a) * (R - 20), Math.sin(a) * (R - 20), 9, 0, TAU); c.fill(); }
    // midten er en ølkapsel
    c.fillStyle = '#c9ccd2'; c.beginPath();
    for (let i = 0; i <= 42; i++) { const a = i * TAU / 42, q = i % 2 ? nav * .88 : nav; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill();
    c.fillStyle = '#0d3b2e'; c.beginPath(); c.arc(0, 0, nav * .73, 0, TAU); c.fill();
    c.fillStyle = '#f4b41a'; c.font = `${nav * .88}px Shrikhand`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Å', 0, 6);
  }
  return {
    saet(liste) { liste.forEach((n, i) => { if (!farver.has(n)) farver.set(n, FARVER[farver.size % FARVER.length]); }); navne = [...liste]; tegn(); },
    tegn,
    drej(navn, sek = 4.4) {
      return new Promise(ok => {
        const i = navne.indexOf(navn), d = TAU / navne.length;
        const ned = navne.length === 1 ? Math.random() : .14 + Math.random() * .72;   // hvor i feltet den lander
        const top = -Math.PI / 2;                                                      // viseren sidder øverst
        let maal = top - (i + ned) * d;
        while (maal < v + TAU * (sek > 3.5 ? 5 : 4)) maal += TAU;
        const fra = v, t0 = performance.now(); let sidstePind = Math.floor(v / (TAU / pinde)), sidsteTik = 0, knaek = 0, forrige = t0;
        const trin = nu => {
          const t = Math.min(1, (nu - t0) / (sek * 1000)), e = 1 - Math.pow(1 - t, 3.6);
          v = fra + (maal - fra) * e;
          const pind = Math.floor(v / (TAU / pinde));
          if (pind !== sidstePind) { sidstePind = pind; knaek = 1; if (nu - sidsteTik > 38) { sidsteTik = nu; sfx('tik', { vol: .9, rate: .9 + Math.random() * .25 }); } }
          knaek *= Math.pow(.0015, (nu - forrige) / 1000); forrige = nu;
          viser.style.transform = `rotate(${-26 * knaek}deg)`;
          tegn();
          if (t < 1) requestAnimationFrame(trin); else { v %= TAU; viser.style.transform = ''; ok(); }
        };
        requestAnimationFrame(trin);
      });
    },
  };
}
