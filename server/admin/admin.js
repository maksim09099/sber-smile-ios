/* Админ-панель Сбер Улыбки. Все действия идут на сервер; приложение получает результат по потоку или push. */
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '—').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dt = t => t ? new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
let data = null, selected = null, detail = null, busy = false;

async function api(method, path, body) {
  const res = await fetch('/api/admin' + path, { method, headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body) });
  const r = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/login') showLogin();
  if (!res.ok) throw Object.assign(new Error(r.message || 'Ошибка сервера'), { status: res.status });
  return r;
}
let toastTimer;
function toast(text, bad) {
  const el = $('#toast');
  el.textContent = text; el.className = 'on' + (bad ? ' bad' : '');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.className = ''; }, 4500);
}
function showLogin() { $('#app').hidden = true; $('#login').hidden = false; $('#key').focus(); }

/* ---------- Данные ---------- */
function table(el, cols, rows) {
  $(el).innerHTML = `<table><tr>${cols.map(c => `<th>${c[0]}</th>`).join('')}</tr>${rows.length
    ? rows.map(r => `<tr>${cols.map(c => `<td${c[2] ? ' class="wrap"' : ''}>${c[1](r)}</td>`).join('')}</tr>`).join('')
    : `<tr><td colspan="${cols.length}">Пока пусто</td></tr>`}</table>`;
}
const verdict = p => p.refunded ? '<span class="tag none">Возврат</span>' : `<span class="tag ${esc(p.counted)}">${esc(data.ruleNames[p.rule] || p.rule)}</span>`;
const person = r => `${esc(r.name || 'Без имени')} · ${esc(r.phone)}`;
function renderUsers() {
  $('#users').innerHTML = data.users.filter(u => !u.demo).map(u => `<button class="user${u.id === selected ? ' on' : ''}" data-user="${esc(u.id)}"><i class="dot${u.online ? ' live' : ''}" title="${u.online ? 'Приложение открыто' : 'Приложение закрыто'}"></i><span><strong>${esc(u.displayName)}</strong><small>${esc(u.phone)} · оплат ${u.payments}</small></span></button>`).join('') || '<p class="empty">Пока никто не вошёл.</p>';
}
function renderData() {
  const c = data.counts;
  $('#cards').innerHTML = [['Аккаунтов', c.users], ['Активных сессий', c.sessions], ['Оплат (тест)', c.payments], ['Уведомлений', c.notifications], ['Подписок Web Push', c.pushSubscriptions], ['Устройств iOS', c.nativeTokens]].map(([t, n]) => `<div><b>${n}</b><span>${t}</span></div>`).join('');
  table('#t-rank', [['Место', r => r.rank], ['Имя', r => esc(r.name) + (r.demo ? ' <span class="tag test">демо</span>' : '')], ['Улыбок за 7 дней', r => r.smiles], ['Серия', r => r.streak + ' дн.']], data.leaderboard);
  table('#t-pay', [['Время', p => dt(p.ts)], ['Кто', person], ['Точка', p => esc(p.partner)], ['Сумма', p => p.amount + ' ₽'], ['Кэшбэк', p => p.cashback + ' ₽'], ['Антифрод', verdict], ['Источник', p => p.source === 'bank' ? 'банк' : '<span class="tag test">тест</span>'], ['IP', p => esc(p.ip)]], data.payments);
  table('#t-note', [['Время', n => dt(n.created_at)], ['Кому', person], ['Тип', n => esc(n.kind)], ['Текст', n => esc(n.title), true], ['В приложение', n => n.via_stream], ['Системный push', n => n.via_push]], data.notifications);
  table('#t-sess', [['Кто', person], ['IP', s => esc(s.ip)], ['Браузер', s => esc(s.user_agent), true], ['Активность', s => dt(s.last_seen_at)], ['Статус', s => s.revoked_at ? 'завершена' : 'активна']], data.sessions);
  table('#t-audit', [['Время', a => dt(a.ts)], ['Действие', a => esc(a.action)], ['Кто', a => a.phone ? person(a) : '—'], ['IP', a => esc(a.ip)], ['Детали', a => esc(a.details), true]], data.audit);
}

/* ---------- Панель пользователя ---------- */
const opt = (id, label, on) => `<option value="${esc(id)}"${on ? ' selected' : ''}>${esc(label)}</option>`;
function renderPanel() {
  const d = detail, p = d.progress, u = d.user;
  $('#panel').innerHTML = `
    <div class="who"><h1>${esc(u.displayName)}</h1><small>${esc(u.phone)}</small>
      <span class="tag${d.online ? '' : ' test'}">${d.online ? 'Приложение открыто' : 'Приложение закрыто'}</span>
      <span class="tag${u.biometricsMethod === 'test' ? ' test' : ''}">${u.biometricsAt ? (u.biometricsMethod === 'test' ? 'Тестовая биометрия' : 'Биометрия пройдена') : 'Биометрии нет'}</span>
      ${u.dayOffset ? `<span class="tag test">Сдвиг времени +${u.dayOffset} дн.</span>` : ''}</div>
    <div class="stats" id="stats"></div>
    <div class="tools">
      <div class="tool"><h3>Тестовый терминал</h3><form data-form="payments">
        <div><label for="f-term">Где</label><select id="f-term" name="terminalId">${data.terminals.map(t => opt(t.id, `${t.name} · ${t.category}${t.smile ? ' · терминал улыбки' : ''}`)).join('')}</select></div>
        <div class="two"><div><label for="f-sum">Сумма, ₽</label><input id="f-sum" name="amount" type="number" min="1" max="1000000" value="320" required></div>
        <div><label for="f-ago">Минут назад</label><input id="f-ago" name="minutesAgo" type="number" min="0" max="57600" value="0" required></div></div>
        <button>Провести оплату</button></form>
        <p class="hint">Приложение покажет результат так же, как после настоящей кассы.</p></div>

      <div class="tool"><h3>Сценарии антифрода</h3><div class="btns">
        <button class="ghost" data-do="scenario" data-v="small">Покупка 50 ₽</button><button class="ghost" data-do="scenario" data-v="split">Дробление чека</button>
        <button class="ghost" data-do="scenario" data-v="teleport">«Телепорт» в Москву</button><button class="ghost" data-do="scenario" data-v="week">Неделя оплат</button></div>
        <p class="hint">Правила: от ${data.rules.minAmount} ₽, ${data.rules.splitWindowMin} минут в одной точке, ${data.rules.dailyCap} зачётных в день, до ${data.rules.maxSpeedKmh} км/ч.</p></div>

      <div class="tool"><h3>Начисления</h3><form data-form="grants">
        <div class="two"><div><label for="f-kind">Что</label><select id="f-kind" name="kind">${opt('xp', 'Опыт, XP')}${opt('cashback', 'Кэшбэк, ₽')}${opt('freeze', 'Заморозки')}</select></div>
        <div><label for="f-am">Сколько</label><input id="f-am" name="amount" type="number" value="100" required></div></div>
        <div><label for="f-why">За что</label><input id="f-why" name="title" maxlength="60" placeholder="Например, акция партнёра"></div>
        <button>Начислить</button></form></div>

      <div class="tool"><h3>Задания</h3><form data-form="tasks"><div><label for="f-task">Задание</label><select id="f-task" name="task">${data.tasks.map(t => opt(t.id, `${t.title} · +${t.xp} XP`)).join('')}</select></div><button>Засчитать</button></form>
        <p class="hint">Одно задание — раз в день.</p></div>

      <div class="tool"><h3>Рейтинг</h3><div class="btns">${[-5, -1, 1, 5].map(n => `<button class="ghost" data-do="rating" data-v="${n}">${n > 0 ? '+' : '−'}${Math.abs(n)}</button>`).join('')}</div>
        <p class="hint">Поправка числа улыбок за неделю. Обойдённые получат уведомление только при настоящей оплате.</p></div>

      <div class="tool"><h3>Быстрый показ</h3>
        <div class="btns"><button class="ghost" data-do="scenario" data-v="week">Неделя оплат подряд</button></div>
        <p class="hint">7 дней оплат в разных категориях: серия, бейджи, кэшбэк и история.</p>
        <div class="btns"><button class="ghost" data-do="reset">1 · ${esc(data.levels[0].name)} (с нуля)</button>${data.levels.slice(1).map((l, i) => `<button class="ghost" data-do="level" data-v="${i + 2}">${i + 2} · ${esc(l.name)}</button>`).join('')}</div>
        <p class="hint">Уровень сразу: опыт добирается до порога, в приложении открываются привилегии и приходит уведомление. Уровень 1 — всё с нуля: оплаты, задания, серия и время.</p>
        <div class="btns">${[1, 2, 3].map(n => `<button class="ghost" data-do="prize" data-v="${n}">Приз · ${n} место</button>`).join('')}</div>
        <p class="hint">Приз недели, как в понедельник: 1 место — кэшбэк ${data.prizes[0].rate}% на неделю и +${data.prizes[0].xp} XP, 2–3 — опыт и заморозка.</p></div>

      <div class="tool"><h3>Уведомление</h3><div class="btns">${[['rank_down', 'Вас обогнали'], ['nearby', 'Рядом терминал'], ['museum', 'Мимо музея'], ['streak', 'Серия сгорит']].map(([v, t]) => `<button class="ghost" data-do="preset" data-v="${v}">${t}</button>`).join('')}</div>
        <p class="hint">Готовые уведомления: те же тексты, что в жизни, с иконкой и переходом в нужный раздел. Или свой текст ниже.</p><form data-form="notify">
        <div><label for="f-ch">Канал</label><select id="f-ch" name="channel">${opt('push', 'Системный push (телефон, браузер)')}${opt('inapp', 'Внутри приложения')}${opt('auto', 'Авто: открыто — внутри, закрыто — push')}</select></div>
        <div><label for="f-t">Заголовок</label><input id="f-t" name="title" maxlength="80" value="Сбер Улыбка" required></div>
        <div><label for="f-b">Текст</label><input id="f-b" name="body" maxlength="240" value="Оплатите кофе улыбкой — кэшбэк выше" required></div>
        <button>Отправить</button></form>
        <p class="hint">Подписки: браузеры ${d.push.web}, iOS ${d.push.native}. ${d.push.apns ? 'APNs настроен.' : 'APNs не настроен (нужен ключ Apple).'}</p></div>

      <div class="tool"><h3>Геолокация</h3><form data-form="geo">
        <div><label for="f-poi">Место</label><select id="f-poi" name="poiId">${data.places.map(x => opt(x.id, (x.kind === 'museum' ? 'Музей · ' : '') + x.name)).join('')}</select></div>
        <div class="two"><div><label for="f-sp">Скорость, км/ч</label><input id="f-sp" name="speedKmh" type="number" min="0" max="200" value="40" required></div>
        <div><label for="f-lim">Лимиты</label><select id="f-lim" name="force">${opt('1', 'Без лимитов')}${opt('0', 'Как у пользователя')}</select></div></div>
        <button>Проехал мимо</button></form></div>

      <div class="tool"><h3>Время и вход</h3><div class="btns">
        <button class="ghost" data-do="time" data-v="1">+1 день</button><button class="ghost" data-do="time" data-v="4">+4 дня</button><button class="ghost" data-do="timereset">Вернуть сегодня</button>
        <button class="ghost" data-do="biometrics">Тестовая биометрия</button></div>
        <p class="hint">Тестовая биометрия пропускает экран камеры у этого пользователя. Настоящую заменить нельзя.</p>
        <div class="btns"><button class="danger" data-do="reset">Всё с нуля</button></div>
        <p class="hint">Удаляет оплаты, начисления, задания, серию и уведомления, возвращает сегодняшний день. Вход, имя и биометрия остаются.</p></div>
    </div>
    <h2>Последние оплаты</h2><div class="tbl" id="u-pay"></div>
    <h2>Начисления</h2><div class="tbl" id="u-grants"></div>`;
  renderLive();
}
// Обновляемая часть: цифры и таблицы — формы при этом не перерисовываются.
function renderLive() {
  const d = detail, p = d.progress;
  if (!$('#stats')) return;
  $('#stats').innerHTML = [[p.xp, 'XP'], [`${p.level} · ${esc(p.levelName)}`, 'уровень'], [p.streak, 'дней серии'], [p.freezes, 'заморозок'], [`${p.cashback} ₽`, 'кэшбэк за 30 дней'], [d.rank ? `#${d.rank}` : '—', 'в рейтинге']].map(([b, s]) => `<div><b>${b}</b><small>${s}</small></div>`).join('');
  table('#u-pay', [['Время', x => dt(x.ts)], ['Точка', x => esc(x.partner)], ['Сумма', x => x.amount + ' ₽'], ['Кэшбэк', x => `${x.cashback} ₽ · ${String(x.cashbackRate).replace('.', ',')}%`], ['Антифрод', verdict], ['', x => x.refunded ? '' : `<button class="ghost" data-do="refund" data-v="${esc(x.id)}">Возврат</button>`]], d.payments);
  table('#u-grants', [['Время', g => dt(g.createdAt)], ['Что', g => ({ xp: 'Опыт', cashback: 'Кэшбэк', freeze: 'Заморозка', boost: 'Кэшбэк недели, %', task: 'Задание', rating: 'Рейтинг' })[g.kind]], ['Сколько', g => g.amount], ['За что', g => esc(g.title), true], ['', g => `<button class="ghost" data-do="ungrant" data-v="${g.id}">Отменить</button>`]], d.grants);
}

async function load() {
  data = await api('GET', '/overview');
  $('#login').hidden = true; $('#app').hidden = false;
  renderUsers(); renderData();
  if (selected) { detail = await api('GET', '/users/' + selected); renderLive(); }
}
async function pick(id) { selected = id; detail = await api('GET', '/users/' + id); renderUsers(); renderPanel(); }

const RESULT = {
  payments: r => `${r.payment.partner}: ${data.ruleNames[r.payment.rule]}${r.payment.cashback ? `, кэшбэк ${r.payment.cashback} ₽` : ''}${r.gain ? `, +${r.gain} XP` : ''}`,
  scenario: r => r.payment ? `${data.ruleNames[r.payment.rule]}: ${r.payment.reason}` : `Проведено оплат: ${r.payments}`,
  level: r => `Уровень ${r.level} «${r.name}» · ${r.xp} XP`, prize: r => `Приз за ${r.place}-е место: +${r.xp} XP${r.rate ? `, кэшбэк ${r.rate}% на неделю` : ''}${r.freeze ? ', заморозка' : ''}`,
  grants: () => 'Начислено', tasks: () => 'Задание засчитано', rating: r => r.from === r.to ? `Место не изменилось: ${r.to}` : `Место: ${r.from} → ${r.to}`,
  notify: r => `Внутри приложения: ${r.inApp}, системный push: ${r.push}`,
  geo: r => r.nudge ? `Отправлено: ${r.nudge.title}` : `Не отправлено: ${({ no_consent: 'нет согласия на «рядом»', cooldown: 'про это место уже напоминали сегодня', daily_limit: 'лимит 3 в день', nothing_near: 'рядом ничего нет' })[r.reason]}`,
  time: r => r.dayOffset ? `Сдвиг +${r.dayOffset} дн.` : 'Вернули сегодняшний день', timereset: () => 'Вернули сегодняшний день',
  biometrics: r => r.opened ? 'Вход в приложении подтверждён (тест)' : 'Отмечено. Приложение у пользователя закрыто', refund: () => 'Возврат оформлен', ungrant: () => 'Начисление отменено', reset: () => 'Всё с нуля: уровень 1, оплат нет, сегодняшний день'
};
async function act(name, method, path, body) {
  if (busy) return;
  busy = true;
  try { const r = await api(method, path, body); toast(RESULT[name](r)); await load(); }
  catch (err) { toast(err.message, true); }
  finally { busy = false; }
}

document.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id === 'login-form') {
    try { await api('POST', '/login', { key: $('#key').value }); $('#key').value = ''; $('#login-err').textContent = ''; await load(); }
    catch (err) { $('#login-err').textContent = err.message; }
    return;
  }
  const name = e.target.dataset.form; if (!name) return;
  const f = Object.fromEntries(new FormData(e.target)), base = '/users/' + selected;
  for (const k of ['amount', 'minutesAgo', 'speedKmh']) if (f[k] !== undefined) f[k] = Number(f[k]);
  if (name === 'geo') f.force = f.force === '1';
  if (name === 'notify') return act('notify', 'POST', '/notify', { ...f, userId: selected });
  act(name, 'POST', `${base}/${name}`, f);
});
document.addEventListener('click', e => {
  const view = e.target.closest('[data-view]');
  if (view) {
    document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b === view));
    document.querySelectorAll('[data-page]').forEach(s => { s.hidden = s.dataset.page !== view.dataset.view; });
    return;
  }
  const user = e.target.closest('[data-user]');
  if (user) return void pick(user.dataset.user).catch(err => toast(err.message, true));
  if (e.target.id === 'logout') return void api('POST', '/logout', {}).catch(() => {}).finally(() => { selected = null; showLogin(); });
  const b = e.target.closest('[data-do]'); if (!b) return;
  const name = b.dataset.do, v = b.dataset.v, base = '/users/' + selected;
  if (name === 'scenario') act(name, 'POST', base + '/scenario', { name: v });
  if (name === 'rating') act(name, 'POST', base + '/rating', { delta: Number(v) });
  if (name === 'time') act(name, 'POST', base + '/time', { days: Number(v) });
  if (name === 'timereset') act(name, 'POST', base + '/time', { reset: true });
  if (name === 'biometrics') act(name, 'POST', base + '/biometrics', {});
  if (name === 'level') act(name, 'POST', base + '/level', { level: Number(v) });
  if (name === 'prize') act(name, 'POST', base + '/prize', { place: Number(v) });
  if (name === 'preset') act('notify', 'POST', '/notify', { userId: selected, preset: v, channel: $('#f-ch')?.value || 'auto' });
  if (name === 'refund') act(name, 'POST', `${base}/payments/${v}/refund`, {});
  if (name === 'ungrant') act(name, 'DELETE', `${base}/grants/${v}`);
  if (name === 'reset' && confirm('Начать с нуля: удалить оплаты, задания и прогресс этого пользователя? Отменить нельзя.')) act(name, 'POST', base + '/reset', {});
});
load().catch(err => { if (err.status === 401) showLogin(); else toast(err.message, true); });
setInterval(() => { if (!$('#app').hidden && !busy && !document.hidden) load().catch(() => {}); }, 4000);
