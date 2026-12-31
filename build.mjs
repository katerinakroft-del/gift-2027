// node build.mjs
//   Открытка.html — для просмотра с диска, страницы внутри открыты (в git не попадает)
//   docs/         — для GitHub Pages: страницы и PDF зашифрованы, ключ живёт только в ссылке (#k=…)
import { build } from 'esbuild';
import { readFileSync as rd, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { webcrypto as wc, randomBytes, createHash } from 'node:crypto';
const b64 = b => Buffer.from(b).toString('base64'), txt = f => rd(f, 'utf8'), N = 13, PART = 4 << 20;
const js = (await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: ['es2020', 'safari14'], write: false, legalComments: 'eof' })).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const font = s => b64(rd(`assets/fonts/oswald-300-${s}.woff2`)), css = txt('src/style.css').replace('__CYR__', font('cyrillic')).replace('__LAT__', font('latin'));
const pdf = rd('private/calendar.pdf'), pages = Array.from({ length: N }, (_, i) => rd(`private/p${String(i).padStart(2, '0')}.webp`)), logo = txt('assets/logo.svg');
const html = data => txt('src/index.html').replace('/*CSS*/', () => css).replace('/*ICON*/', () => b64(logo)).replace('/*LOGO*/', () => logo).replace('/*MB*/', Math.round(pdf.length / 1e6)).replace('/*DATA*/', () => JSON.stringify(data)).replace('/*BRUSH*/', () => JSON.stringify('data:image/webp;base64,' + b64(rd('assets/brush.webp')))).replace('/*JS*/', () => js);

const kf = 'private/key.txt'; if (!existsSync(kf)) writeFileSync(kf, randomBytes(16).toString('base64url')); const raw = Buffer.from(txt(kf).trim(), 'base64url');
const key = await wc.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']); mkdirSync('docs/data', { recursive: true }); writeFileSync('docs/.nojekyll', ''); const keep = new Set(), sum = createHash('sha256');
// вектор выводится из ключа и содержимого: одинаковые данные дают тот же файл, и git не копит копии
async function seal(name, data) { const iv = createHash('sha256').update(raw).update(name).update(data).digest().subarray(0, 12), out = Buffer.concat([iv, Buffer.from(await wc.subtle.encrypt({ name: 'AES-GCM', iv }, key, data))]), f = `docs/data/${name}.bin`; keep.add(name + '.bin'); sum.update(out); if (!existsSync(f) || !rd(f).equals(out)) writeFileSync(f, out); }
for (let i = 0; i < N; i++) await seal('p' + String(i).padStart(2, '0'), pages[i]); const parts = Math.ceil(pdf.length / PART); for (let i = 0; i < parts; i++) await seal('c' + String(i).padStart(2, '0'), pdf.subarray(i * PART, (i + 1) * PART));
for (const f of readdirSync('docs/data')) if (!keep.has(f)) rmSync('docs/data/' + f);
const pub = html({ v: sum.digest('hex').slice(0, 8), parts, size: pdf.length }), loc = html({ size: pdf.length, local: { pages: pages.map(b => 'data:image/webp;base64,' + b64(b)), pdf: 'private/calendar.pdf' } });
writeFileSync('docs/index.html', pub); writeFileSync('Открытка.html', loc); console.log('js', js.length >> 10, 'КБ; docs/index.html', Buffer.byteLength(pub) >> 10, 'КБ; частей PDF', parts, '; Открытка.html', Buffer.byteLength(loc) >> 10, 'КБ');
