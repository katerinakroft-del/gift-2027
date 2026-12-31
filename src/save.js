// Кнопка «Скачать»: обычная загрузка, на iPhone — системное меню, во встроенных браузерах — запасные пути.
import { pdf, NAME, LOCAL } from './data.js';

const $ = s => document.querySelector(s), ua = navigator.userAgent;
const ios = /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const boxed = /Android/.test(ua) && (/; wv\)/.test(ua) || /Telegram|WhatsApp|FBA[NV]|Instagram|VKAndroid/i.test(ua));
let file = null, url = null, busy = false;
const link = () => (url ||= URL.createObjectURL(file));
function down() { const a = document.createElement('a'); a.href = link(); a.download = NAME; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); }
const label = (t, s) => { $('#save span').textContent = t; $('#save small').textContent = s; };
const sheet = $('#sheet'), show = (text, open, act) => { $('#sheet p').textContent = text; $('#go').textContent = open; $('#go').onclick = act; $('#copy').textContent = 'Скопировать ссылку'; sheet.showModal ? sheet.showModal() : sheet.setAttribute('open', ''); };
const hide = () => sheet.close ? sheet.close() : sheet.removeAttribute('open');

async function give() {
  if (!ios) { down(); label('Скачать', 'Файл в загрузках'); return; }
  if (navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  show('Если файл не сохранился, откройте его и нажмите «Поделиться».', 'Открыть PDF', () => { location.href = link(); });
}
async function save() {
  if (LOCAL) { const a = document.createElement('a'); a.href = LOCAL.pdf; a.target = '_blank'; a.download = NAME; a.click(); return; }
  if (busy) return; if (file) return give();
  if (boxed) return show('Встроенный браузер не сохраняет файлы. Откройте открытку в браузере телефона.', 'Открыть в браузере', () => { location.href = `intent://${location.host}${location.pathname}${location.hash}#Intent;scheme=https;action=android.intent.action.VIEW;end`; });
  busy = true; const b = $('#save'); b.setAttribute('aria-busy', 'true');
  try {
    file = await pdf(k => { b.style.setProperty('--k', k); label('Загрузка', Math.round(k * 100) + ' %'); });
    // меню «Поделиться» открывается только сразу после касания, поэтому на iPhone может понадобиться второе
    label(ios ? 'Сохранить' : 'Скачать', 'PDF готов'); if (!ios || navigator.userActivation?.isActive) await give();
  } catch (e) { console.warn(e); label('Повторить', 'Нет связи'); } finally { busy = false; b.removeAttribute('aria-busy'); b.style.removeProperty('--k'); }
}
export function initSave() {
  $('#save').onclick = save; $('#sheet-x').onclick = hide; sheet.addEventListener('click', e => { if (e.target === sheet) hide(); });
  $('#copy').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(location.href); ok = true; } catch { const t = document.createElement('textarea'); t.value = location.href; sheet.append(t); t.select(); try { ok = document.execCommand('copy'); } catch { /* останется ссылка в адресной строке */ } t.remove(); } $('#copy').textContent = ok ? 'Ссылка скопирована' : 'Скопируйте ссылку из адреса'; };
}
