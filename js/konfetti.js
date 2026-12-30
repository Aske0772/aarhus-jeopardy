// Konfetti af ølkapsler.
const cv = document.getElementById('konfetti'), c = cv.getContext('2d');
let dele = [], koerer = false;
const rolig = matchMedia('(prefers-reduced-motion:reduce)');
function trin() {
  c.clearRect(0, 0, cv.width, cv.height);
  dele = dele.filter(d => d.y < cv.height + 60 && d.liv-- > 0);
  for (const d of dele) {
    d.vy += .32; d.vx *= .992; d.x += d.vx; d.y += d.vy; d.a += d.va; d.f += d.vf;
    c.save(); c.translate(d.x, d.y); c.rotate(d.a); c.scale(1, Math.abs(Math.cos(d.f)) * .85 + .15);
    c.fillStyle = d.farve; c.beginPath();
    for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14, r = d.r * (i % 2 ? .86 : 1); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill();
    c.fillStyle = '#fff6'; c.beginPath(); c.arc(0, 0, d.r * .55, 0, 7); c.fill(); c.restore();
  }
  if (dele.length) requestAnimationFrame(trin); else { koerer = false; c.clearRect(0, 0, cv.width, cv.height); }
}
export function konfetti(farver, antal = 90, x = .5, y = .75) {
  if (rolig.matches) return;
  cv.width = innerWidth; cv.height = innerHeight;
  for (let i = 0; i < antal; i++) {
    const a = -Math.PI / 2 + (Math.random() - .5) * 1.7, s = (9 + Math.random() * 15) * Math.min(1.4, innerHeight / 800);
    dele.push({ x: x * cv.width, y: y * cv.height, vx: Math.cos(a) * s * 1.1, vy: Math.sin(a) * s, a: 0, va: (Math.random() - .5) * .3, f: Math.random() * 6, vf: .06 + Math.random() * .16, r: 9 + Math.random() * 13, farve: farver[i % farver.length], liv: 420 });
  }
  if (!koerer) { koerer = true; requestAnimationFrame(trin); }
}
