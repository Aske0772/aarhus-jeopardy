// Finder den officielle 30-sekunders preview af en sang hos iTunes eller Deezer, når spillet åbner.
import { KATEGORIER, SANGPULJE } from './data.js?v=7';

const cache = new Map();
const noegle = s => s.kunstner + '|' + s.titel;
const ren = t => t.toLowerCase().replace(/\(.*?\)|\[.*?\]/g, '').replace(/[^a-z0-9æøåäö]/g, '');

let nr = 0;
function jsonp(url, param = 'callback') {
  return new Promise((ok, nej) => {
    const navn = '__sang' + (++nr), s = document.createElement('script');
    const ryd = () => { clearTimeout(t); delete window[navn]; s.remove(); };
    const t = setTimeout(() => { window[navn] = () => {}; s.remove(); nej(new Error('timeout')); }, 9000);
    window[navn] = d => { ryd(); ok(d); };
    s.onerror = () => { ryd(); nej(new Error('net')); };
    s.src = `${url}&${param}=${navn}`; document.head.append(s);
  });
}
function bedst(liste, sang) {
  const t = ren(sang.titel), k = ren(sang.kunstner);
  const p = x => {
    const xt = ren(x.titel), xk = ren(x.kunstner);
    if (!x.url || !(xk.includes(k) || k.includes(xk)) || !(xt.includes(t) || t.includes(xt)) || !xt || !xk) return -1;
    return (xt === t ? 4 : 0) + (xk === k ? 2 : 0) - (/live|karaoke|mix\b|remix|instrumental|cover|skitse|edit/i.test(x.titel) ? 7 : 0) - (/karaoke|live|tribute/i.test(x.album) ? 2 : 0);
  };
  const s = liste.map(x => [p(x), x]).filter(x => x[0] > -1).sort((a, b) => b[0] - a[0]);
  return s[0]?.[1].url;
}
const itunes = async s => {
  const d = await jsonp(`https://itunes.apple.com/search?term=${encodeURIComponent(s.kunstner + ' ' + s.titel)}&country=dk&media=music&entity=song&limit=25`);
  return bedst(d.results.map(r => ({ titel: r.trackName || '', kunstner: r.artistName || '', album: r.collectionName || '', url: r.previewUrl })), s);
};
const deezer = async s => {
  const d = await jsonp(`https://api.deezer.com/search?q=${encodeURIComponent(s.kunstner + ' ' + s.titel)}&limit=25&output=jsonp`);
  return bedst((d.data || []).map(r => ({ titel: r.title || '', kunstner: r.artist?.name || '', album: r.album?.title || '', url: r.preview })), s);
};
async function hent(sang) {
  for (const kilde of [itunes, deezer]) {
    try {
      const url = await kilde(sang); if (!url) continue;
      const r = await fetch(url); if (!r.ok) continue;
      return { data: await r.arrayBuffer(), kilde: kilde.name || (kilde === itunes ? 'itunes' : 'deezer') };
    } catch { /* prøv næste */ }
  }
  return null;
}
export function findSang(sang) {
  const n = noegle(sang);
  if (!cache.has(n)) cache.set(n, hent(sang).then(r => { if (!r) cache.delete(n); return r; }));
  return cache.get(n);
}
export async function forberedSange(fremdrift) {
  const alle = [...KATEGORIER.flatMap(k => k.spm).map(s => s.sang).filter(Boolean), ...SANGPULJE.titel, ...SANGPULJE.kunstner];
  const status = {}; let n = 0;
  for (const s of alle) { const r = await findSang(s); status[noegle(s)] = r ? r.kilde + ' ' + r.data.byteLength : null; fremdrift?.(++n, alle.length, status); }
  return status;
}
