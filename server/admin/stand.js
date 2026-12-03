/* Стенд для показа: телефон и терминал рядом. Терминал появляется, когда на телефоне ждут оплату,
 * и проводит её через админ-панель (сервер: антифрод, кэшбэк, рейтинг). Само приложение терминала не содержит. */
'use strict';
const $ = s => document.querySelector(s);
const stage = $('#stage'), pos = $('#pos'), phone = $('#phone');
const fmt = n => new Intl.NumberFormat('ru-RU').format(n);
let watched = null, waiting = null, payId = '', observer = null;

const setState = s => { pos.dataset.state = s; };
const state = () => pos.dataset.state;
function showTerminal(on) { stage.classList.toggle('paying', on); pos.inert = !on; }

async function api(method, path, body) {
  const res = await fetch('/api/admin' + path, { method, headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: body ? JSON.stringify(body) : undefined });
  const r = await res.json().catch(() => ({}));
  if (res.status === 401) $('#login').hidden = false;
  if (!res.ok) throw new Error(res.status === 401 ? 'Войдите в админ-панель' : r.message || 'Ошибка сервера');
  return r;
}
// Чей телефон на стенде — аккаунт, который вошёл в приложение.
function userId() {
  try { return JSON.parse(phone.contentWindow.localStorage.getItem('polarx.smile.session')).user.id; } catch { return null; }
}

// Следим за шторкой приложения: ждут оплату → терминал, закрыли → прячем.
function sync() {
  const wait = watched.open ? watched.querySelector('.p-wait.wait') : null, result = watched.open && watched.querySelector('.p-result');
  if (wait && wait !== waiting && state() !== 'scan') {
    waiting = wait;
    payId = 't' + Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('');  // один id на все повторы
    if (wait.dataset.partner) $('#place').value = wait.dataset.partner;
    if (!$('#place').value) $('#place').selectedIndex = 0;
    setState('ready');
  }
  if (!wait) waiting = null;
  showTerminal(!!wait || state() === 'scan' || (state() === 'paid' && !!result));
}
function attach() {
  observer?.disconnect();
  watched = phone.contentDocument?.querySelector('#sheet');
  if (!watched) return;
  observer = new MutationObserver(sync);
  observer.observe(watched, { attributes: true, attributeFilter: ['open', 'class'], childList: true, subtree: true });
  sync();
}
phone.addEventListener('load', attach);

async function pay() {
  const amount = Number($('#sum').value), id = userId();
  if (!Number.isInteger(amount) || amount < 1 || !id || !['ready', 'error'].includes(state())) return;
  document.querySelectorAll('.sum-text').forEach(e => { e.textContent = fmt(amount) + ' ₽'; });
  setState('scan');
  await new Promise(r => setTimeout(r, 1500));
  try {
    await api('POST', `/users/${id}/payments`, { terminalId: $('#place').value, amount, id: payId });
    setState('paid');
  } catch (err) { $('#error').textContent = err.message; setState('error'); }
  sync();
}
$('#pay').addEventListener('submit', e => { e.preventDefault(); pay(); });
$('#retry').addEventListener('click', pay);
document.querySelector('.presets').addEventListener('click', e => { if (e.target.dataset.sum) $('#sum').value = e.target.dataset.sum; });

api('GET', '/overview').then(d => {
  $('#place').innerHTML = '';
  for (const t of d.terminals.filter(x => !x.id.startsWith('gos-'))) $('#place').add(new Option(t.name, t.id));
}).catch(() => {});
if (phone.contentDocument?.readyState === 'complete') attach();
// Пульт сворачивается в строку — телефон и терминал встают по центру. Выбор запоминается в браузере.
const pult = $('#pult'), foldBtn = $('#fold'), FOLD_KEY = 'stand.pult.folded';
function fold(on) {
  pult.classList.toggle('folded', on);
  document.body.classList.toggle('pult-open', !on);
  foldBtn.setAttribute('aria-expanded', String(!on));
  foldBtn.title = on ? 'Развернуть пульт' : 'Свернуть пульт';
  foldBtn.setAttribute('aria-label', foldBtn.title);
  foldBtn.querySelector('span').textContent = on ? 'Развернуть' : 'Свернуть';
}
try { const saved = localStorage.getItem(FOLD_KEY); fold(saved ? saved === '1' : innerWidth <= 1100); } catch { fold(innerWidth <= 1100); }
foldBtn.addEventListener('click', () => { const on = !pult.classList.contains('folded'); fold(on); try { localStorage.setItem(FOLD_KEY, on ? '1' : '0'); } catch {} });

// Пульт для показа: уведомления, быстрый показ, антифрод и время — для аккаунта на телефоне стенда.
const said = r => r.title ? 'Отправлено: ' + r.title
  : r.payment ? `${r.payment.partner}: ${r.payment.reason || 'засчитано'}`
  : r.payments ? `Проведено оплат: ${r.payments}`
  : r.reset ? `Всё с нуля: уровень 1 «${r.name}», оплат нет`
  : r.level ? `Уровень ${r.level} «${r.name}»`
  : r.place ? `Приз за ${r.place}-е место выдан`
  : 'dayOffset' in r ? (r.dayOffset ? `Время сдвинуто на +${r.dayOffset} дн.` : 'Вернули сегодняшний день') : 'Готово';
document.querySelector('.alerts').addEventListener('click', async e => {
  const b = e.target.closest('button'), id = userId(), status = $('#alert-status');
  if (!b || b === foldBtn) return;
  // Телефон — на главную СберБанк Онлайн, как будто закрыли мини-приложение. Ничего не сбрасывается.
  if (b.dataset.phone) { phone.contentWindow.document.querySelector('#sheet')?.close?.(); phone.contentWindow.location.hash = b.dataset.phone; status.textContent = 'Телефон на главной Сбера. Сбер Улыбка — по кнопке улыбки'; return; }
  if (!id) { status.textContent = 'Сначала войдите в приложение на телефоне'; return; }
  if (b.dataset.confirm && !confirm(b.dataset.confirm)) return;
  b.disabled = true;
  try {
    const r = b.dataset.preset ? await api('POST', '/notify', { userId: id, preset: b.dataset.preset, channel: 'auto' })
      : await api('POST', `/users/${id}${b.dataset.path}`, JSON.parse(b.dataset.body || '{}'));
    status.textContent = said(r);
  } catch (err) { status.textContent = err.message; }
  finally { b.disabled = false; }
});
