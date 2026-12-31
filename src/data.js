// Страницы и PDF: в открытой сборке лежат рядом, в опубликованной зашифрованы, ключ — в ссылке после #k=
const D = window.__DATA__, un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const NAME = 'Календарь 2027 — Петроградпроект.pdf', SIZE = D.size, LOCAL = D.local || null;
let key = null;
export async function unlock() {
  if (LOCAL) return; const m = /[#&]k=([\w-]{22})/.exec(location.hash); if (!m || !window.crypto?.subtle) throw new Error('key');
  key = await crypto.subtle.importKey('raw', un64(m[1]), 'AES-GCM', false, ['decrypt']);
}
const wait = ms => new Promise(r => setTimeout(r, ms));
async function load(name, on) {                       // три попытки, с отчётом о полученных байтах
  for (let n = 0; ; n++) try {
    const r = await fetch(`data/${name}.bin?${D.v}`); if (!r.ok) throw new Error('http ' + r.status); if (!r.body || !on) return new Uint8Array(await r.arrayBuffer());
    const rd = r.body.getReader(), parts = []; let got = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; on(got); } const out = new Uint8Array(got); let p = 0; for (const q of parts) { out.set(q, p); p += q.length; } return out;
  } catch (e) { if (n > 1) throw Object.assign(new Error('net'), { cause: e }); await wait(500 * (n + 1)); }
}
async function open(name, on) { const b = await load(name, on); try { return await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12)); } catch { throw new Error('key'); } }
const blobs = new Map();
export function page(i) {                             // картинка страницы; сжатые данные остаются в памяти, их мало
  if (!blobs.has(i)) { const p = LOCAL ? fetch(LOCAL.pages[i]).then(r => r.blob()).catch(() => new Blob([un64(LOCAL.pages[i].split(',')[1])], { type: 'image/webp' })) : open('p' + String(i).padStart(2, '0')).then(b => new Blob([b], { type: 'image/webp' })); blobs.set(i, p); p.catch(() => blobs.delete(i)); }
  return blobs.get(i);
}
export async function pdf(on) {                       // PDF идёт частями, чтобы не держать в памяти весь файл дважды
  const parts = []; let done = 0; for (let i = 0; i < D.parts; i++) { const b = await open('c' + String(i).padStart(2, '0'), g => on(Math.min(0.995, (done + g) / SIZE))); done += b.byteLength; parts.push(new Blob([b])); }
  return new File(parts, NAME, { type: 'application/pdf' });
}
