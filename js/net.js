// Forbindelsen mellem værtsskærm og mobiler. Beskeder sendes gennem to åbne MQTT-servere på én gang,
// så spillet kører videre, selv om en af dem er nede. Første besked, der når frem, tæller.
const SERVERE = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const ROD = 'aarhus-jeopardy-v1/';

export const tilfaeldigId = (n = 8) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
export const nyKode = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), b => 'ABCDEFGHJKLMNPRSTUVXYZ'[b % 22]).join('');

export function forbind(kode, rolle, vedBesked, vedStatus) {
  const ind = ROD + kode + (rolle === 'vaert' ? '/p' : '/v'), ud = ROD + kode + (rolle === 'vaert' ? '/v' : '/p');
  const set = new Set(), op = new Set();
  const modtag = tekst => {
    let m; try { m = JSON.parse(tekst); } catch { return; }
    if (!m?._ || set.has(m._)) return;
    set.add(m._); if (set.size > 600) set.delete(set.values().next().value);
    vedBesked(m);
  };
  const klienter = SERVERE.map(url => {
    const c = mqtt.connect(url, { clientId: 'aaj-' + tilfaeldigId(10), keepalive: 20, reconnectPeriod: 2500, connectTimeout: 15000, clean: true, queueQoSZero: false });
    c.on('connect', () => { c.subscribe(ind, { qos: 0 }); op.add(url); vedStatus?.(op.size); });
    c.on('close', () => { op.delete(url); vedStatus?.(op.size); });
    c.on('error', () => {});
    c.on('message', (_, d) => modtag(d.toString()));
    return c;
  });
  // Faner i samme browser taler direkte sammen (praktisk til at prøve spillet på én computer).
  const kanal = 'BroadcastChannel' in window ? new BroadcastChannel(ROD + kode) : null;
  if (kanal) kanal.onmessage = e => { if (e.data.t === ind) modtag(e.data.d); };
  return {
    send(m) {
      const d = JSON.stringify({ ...m, _: tilfaeldigId(10) });
      for (const c of klienter) if (c.connected) c.publish(ud, d, { qos: 0 });
      kanal?.postMessage({ t: ud, d });
    },
    antal: () => op.size,
    luk() { klienter.forEach(c => c.end(true)); kanal?.close(); },
  };
}
