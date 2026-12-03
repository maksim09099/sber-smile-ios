/* Вкладка «Метрики» админ-панели: DAU/WAU/MAU, DAU/MAU, оплаты, удержание, когорты, воронка, партнёры.
 * Данные — GET /api/admin/metrics; пока вкладка открыта, обновляются каждые 5 секунд (оплата на стенде видна сразу).
 * Графики — SVG без библиотек (политика безопасности админки не пускает чужие скрипты и inline-стили).
 * Использует $, esc, api, toast из admin.js. */
'use strict';
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  // Цвета рядов — проверенная палитра (различимы при дальтонизме); текст всегда цветом текста, не ряда.
  const S1 = '#257de0', S2 = '#f47230', S3 = '#00b894', CAT = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17'], OTHER = '#b4b4b4';
  const DARK_TEXT_ON = new Set(['#f2a600']);
  const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const nf = new Intl.NumberFormat('ru-RU'), cf = new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 });
  const num = v => v == null ? '—' : nf.format(v);
  const short = v => Math.abs(v) >= 10000 ? cf.format(v) : nf.format(Math.round(v * 100) / 100);
  const pct = (v, d = 0) => v == null ? '—' : (v * 100).toFixed(d).replace('.', ',') + '%';
  const rub = v => nf.format(v || 0) + ' ₽';
  const day = iso => { const [, m, d] = iso.split('-'); return `${+d} ${MONTHS[+m - 1]}`; };
  const plural = (n, a, b, c) => { const k = Math.abs(n) % 100, l = k % 10; return k > 10 && k < 20 ? c : l > 1 && l < 5 ? b : l === 1 ? a : c; };
  const page = () => document.querySelector('[data-page="metrics"]');
  let M = null, days = 30, real = false, timer = null, loading = false, resizeTimer = null;
  const hovered = {};  // график → индекс под курсором: обновление данных не сбрасывает подсказку

  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); parent?.appendChild(e); return e; };
  const text = (parent, x, y, s, cls, anchor = 'start') => { const t = el('text', { x, y, class: cls, 'text-anchor': anchor }, parent); t.textContent = s; return t; };
  function nice(max, int) {
    if (!(max > 0)) return { top: int ? 4 : 1, step: int ? 1 : 0.25 };
    const raw = max / 4, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p;
    let step = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
    if (int) step = Math.max(1, Math.round(step));
    return { top: Math.ceil(max / step - 1e-9) * step, step };
  }
  // Скруглённый «верх» столбца 4px, у основания — прямо.
  const column = (x, y, w, h) => { const r = Math.min(4, w / 2, h); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; };

  function legend(box, items, kind) {
    const lg = document.createElement('div'); lg.className = 'm-legend';
    for (const [color, name] of items) {
      const i = document.createElement('span'), k = el('svg', { width: 14, height: 10, 'aria-hidden': 'true' }, i);
      kind === 'line' ? el('line', { x1: 0, x2: 14, y1: 5, y2: 5, stroke: color, 'stroke-width': 2, 'stroke-linecap': 'round' }, k) : el('rect', { x: 2, y: 0, width: 10, height: 10, rx: 2, fill: color }, k);
      i.append(name); lg.append(i);
    }
    box.append(lg);
  }

  // Подсказка по наведению и с клавиатуры: значения всех рядов в выбранный день.
  function hoverLayer(box, svg, g, { id, n, xAt, tip, mark }) {
    const tipEl = document.createElement('div'); tipEl.className = 'm-tip'; tipEl.hidden = true; box.append(tipEl);
    const hit = el('rect', { x: g.L, y: g.T, width: g.pw, height: g.ph, fill: 'transparent' }, svg);
    let cur = -1;
    const show = i => {
      cur = Math.max(0, Math.min(n - 1, i)); hovered[id] = cur;
      const t = tip(cur);
      tipEl.replaceChildren();
      const head = document.createElement('small'); head.textContent = t.title; tipEl.append(head);
      for (const [color, value, name] of t.rows) {
        const row = document.createElement('div');
        if (color) { const k = el('svg', { width: 12, height: 4, 'aria-hidden': 'true' }, row); el('line', { x1: 0, x2: 12, y1: 2, y2: 2, stroke: color, 'stroke-width': 3, 'stroke-linecap': 'round' }, k); }
        const b = document.createElement('b'); b.textContent = value; row.append(b);
        if (name) { const s = document.createElement('span'); s.textContent = name; row.append(s); }
        tipEl.append(row);
      }
      tipEl.hidden = false;
      mark(cur);
      const scale = box.clientWidth / g.W, px = xAt(cur) * scale;
      tipEl.style.left = (px > box.clientWidth / 2 ? px - tipEl.offsetWidth - 12 : px + 12) + 'px';
    };
    const hide = () => { cur = -1; delete hovered[id]; tipEl.hidden = true; mark(-1); };
    const nearest = e => { const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * g.W / r.width; let best = 0; for (let i = 1; i < n; i++) if (Math.abs(xAt(i) - px) < Math.abs(xAt(best) - px)) best = i; return best; };
    hit.addEventListener('pointermove', e => { box.dataset.hover = '1'; show(nearest(e)); });
    hit.addEventListener('pointerleave', () => { delete box.dataset.hover; if (document.activeElement !== box) hide(); });
    box.tabIndex = 0;
    box.onfocus = () => show(cur < 0 ? n - 1 : cur);
    box.onblur = hide;
    box.onkeydown = e => {
      const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (k) { e.preventDefault(); show(cur + k); } else if (e.key === 'Home') show(0); else if (e.key === 'End') show(n - 1); else if (e.key === 'Escape') box.blur();
    };
    if (hovered[id] != null && (box.dataset.hover || document.activeElement === box)) show(hovered[id]);
  }

  // Линии по дням: несколько рядов — с легендой и подписями на концах; один — с лёгкой заливкой.
  function lineChart(id, { labels, series, fmt, tick = fmt, int = true, summary }) {
    const box = document.getElementById(id); if (!box) return;
    const multi = series.length > 1, W = Math.max(300, box.clientWidth), H = 210;
    const g = { W, H, L: 46, R: multi ? 74 : 18, T: 10, B: 26 }; g.pw = W - g.L - g.R; g.ph = H - g.T - g.B;
    const n = labels.length, max = Math.max(0, ...series.flatMap(s => s.values.filter(v => v != null)));
    const { top, step } = nice(max, int);
    const x = i => g.L + (n === 1 ? g.pw / 2 : i * g.pw / (n - 1)), y = v => g.T + g.ph - (v / top) * g.ph;
    box.replaceChildren();
    if (multi) legend(box, series.map(s => [s.color, s.name]), 'line');
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, role: 'img', 'aria-label': summary }, box);
    for (let v = 0; v <= top + 1e-9; v += step) {
      el('line', { x1: g.L, x2: W - g.R, y1: Math.round(y(v)) + 0.5, y2: Math.round(y(v)) + 0.5, stroke: v ? '#e7e7e7' : '#c2c2c2', 'stroke-width': 1 }, svg);
      text(svg, g.L - 8, y(v) + 4, tick(v), 'm-axis', 'end');
    }
    xTicks(svg, labels, x, H - 8);
    const ends = [];
    for (const s of series) {
      const pts = s.values.map((v, i) => [x(i), y(v || 0)]), d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
      if (!multi) el('path', { d: `${d}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z`, fill: s.color, 'fill-opacity': 0.1 }, svg);
      el('path', { d, fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
      const [ex, ey] = pts[n - 1];
      el('circle', { cx: ex, cy: ey, r: 4, fill: s.color, stroke: '#fff', 'stroke-width': 2 }, svg);
      ends.push({ y: ey, label: `${s.short || s.name} ${fmt(s.values[n - 1])}` });
    }
    // Подписи на концах — только если не налезают друг на друга; иначе остаются легенда и подсказка.
    const sorted = [...ends].sort((a, b) => a.y - b.y);
    if (multi && sorted.every((e, i) => !i || e.y - sorted[i - 1].y >= 15)) for (const e of ends) text(svg, W - g.R + 10, e.y + 4, e.label, 'm-end');
    if (!multi) text(svg, x(n - 1) - 8, Math.max(g.T + 12, ends[0].y - 10), fmt(series[0].values[n - 1]), 'm-end', 'end');
    const cross = el('line', { y1: g.T, y2: g.T + g.ph, stroke: '#8f8f8f', 'stroke-width': 1, visibility: 'hidden' }, svg);
    const dots = series.map(s => el('circle', { r: 4, fill: s.color, stroke: '#fff', 'stroke-width': 2, visibility: 'hidden' }, svg));
    hoverLayer(box, svg, g, { id, n, xAt: x,
      tip: i => ({ title: day(labels[i]), rows: series.map(s => [multi ? s.color : null, fmt(s.values[i]), s.name]) }),
      mark: i => {
        cross.setAttribute('visibility', i < 0 ? 'hidden' : 'visible');
        if (i >= 0) { cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); }
        dots.forEach((dot, k) => { dot.setAttribute('visibility', i < 0 ? 'hidden' : 'visible'); if (i >= 0) { dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(series[k].values[i] || 0)); } });
      } });
  }

  function xTicks(svg, labels, x, ty) {
    const n = labels.length, want = Math.min(n, 5), idx = new Set();
    for (let k = 0; k < want; k++) idx.add(Math.round(k * (n - 1) / Math.max(1, want - 1)));
    for (const i of idx) text(svg, x(i), ty, day(labels[i]), 'm-axis', i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle');
  }

  // Столбцы: по дням или по категориям (удержание). Подпись значения — только у последнего (или у всех, если их мало).
  function barChart(id, { labels, values, fmt, tick = fmt, int = true, color = S1, xLabel, tip, summary, allLabels = false }) {
    const box = document.getElementById(id); if (!box) return;
    const W = Math.max(300, box.clientWidth), H = allLabels ? 250 : 210, n = labels.length;
    const g = { W, H, L: 46, R: 18, T: allLabels ? 22 : 18, B: 26 }; g.pw = W - g.L - g.R; g.ph = H - g.T - g.B;
    const { top, step } = nice(Math.max(0, ...values), int), slot = g.pw / n, bw = Math.max(2, Math.min(24, slot - 2));
    const x = i => g.L + slot * i + slot / 2, y = v => g.T + g.ph - (v / top) * g.ph;
    box.replaceChildren();
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, role: 'img', 'aria-label': summary }, box);
    for (let v = 0; v <= top + 1e-9; v += step) {
      el('line', { x1: g.L, x2: W - g.R, y1: Math.round(y(v)) + 0.5, y2: Math.round(y(v)) + 0.5, stroke: v ? '#e7e7e7' : '#c2c2c2', 'stroke-width': 1 }, svg);
      text(svg, g.L - 8, y(v) + 4, tick(v), 'm-axis', 'end');
    }
    const bars = values.map((v, i) => v > 0 ? el('path', { d: column(x(i) - bw / 2, y(v), bw, g.T + g.ph - y(v)), fill: color }, svg) : null);
    if (xLabel) labels.forEach((l, i) => text(svg, x(i), H - 8, xLabel(l, i), 'm-axis', 'middle'));
    else xTicks(svg, labels, x, H - 8);
    for (const i of allLabels ? values.keys() : [n - 1]) if (values[i] != null) text(svg, x(i), y(values[i] || 0) - 6, fmt(values[i]), 'm-end', 'middle');
    hoverLayer(box, svg, g, { id, n, xAt: x, tip,
      mark: i => bars.forEach((b, k) => b?.setAttribute('fill-opacity', i < 0 || k === i ? 1 : 0.45)) });
  }

  /* ---------- Плитки ---------- */
  function delta(now, prev, label) {
    if (!prev) return `<small>${label}: ${num(prev)}</small>`;
    const d = (now - prev) / prev, up = d >= 0;
    return `<small class="${Math.abs(d) < 0.005 ? '' : up ? 'up' : 'down'}">${Math.abs(d) < 0.005 ? '≈' : up ? '▲' : '▼'} ${pct(Math.abs(d))} · ${label}: ${num(prev)}</small>`;
  }
  function tiles() {
    const s = M.summary;
    $('#m-tiles').innerHTML = [
      ['DAU · сегодня', num(s.dau), `<small>вчера: ${num(s.dauYesterday)} · день ещё идёт</small>`],
      ['WAU · 7 дней', num(s.wau), delta(s.wau, s.wauPrev, 'неделей раньше')],
      ['MAU · 30 дней', num(s.mau), delta(s.mau, s.mauPrev, 'месяцем раньше')],
      ['DAU/MAU', pct(s.stickiness), `<small>средний DAU ${num(s.avgDau)} из MAU</small>`],
      ['Новые за 7 дней', num(s.newWeek), `<small>сегодня: ${num(s.newToday)} · всего ${num(s.users)}</small>`],
      ['Оплаты улыбкой сегодня', num(s.paymentsToday), `<small>на ${rub(s.amountToday)}</small>`],
      ['Средний чек', rub(s.avgCheck), `<small>${num(s.paymentsPerPayer && Math.round(s.paymentsPerPayer * 10) / 10)} ${plural(Math.round(s.paymentsPerPayer || 0), 'оплата', 'оплаты', 'оплат')} на человека за ${days} дн.</small>`],
      ['Кэшбэк за ' + days + ' дн.', rub(s.cashback), `<small>оборот ${rub(s.amount)}</small>`]
    ].map(([label, value, sub]) => `<div><span>${esc(label)}</span><b>${value}</b>${sub}</div>`).join('');
  }

  /* ---------- Удержание, когорты, воронка, партнёры ---------- */
  function cohorts() {
    const maxW = Math.max(...M.cohorts.map(c => c.weeks.length));
    const head = `<tr><th>Неделя прихода</th><th>Людей</th>${Array.from({ length: maxW }, (_, k) => `<th>${k ? k + '-я' : 'Своя'}</th>`).join('')}</tr>`;
    const rows = M.cohorts.map(c => `<tr><td>с ${esc(day(c.week))}</td><td>${num(c.users)}</td>${Array.from({ length: maxW }, (_, k) => {
      const v = c.weeks[k];
      if (k >= c.weeks.length) return '<td></td>';
      if (v == null) return '<td class="h-none">—</td>';
      const step = Math.min(7, Math.floor(v * 8));
      return `<td class="h${step}" title="Неделя с ${esc(day(c.week))}: на ${k ? k + '-й неделе' : 'своей неделе'} активны ${pct(v)} из ${num(c.users)}">${pct(v)}</td>`;
    }).join('')}</tr>`).join('');
    $('#c-coh').innerHTML = `<table class="m-heat">${head}${rows}</table>`;
  }
  function funnel() {
    const f = M.funnel, max = Math.max(1, f[0].users);
    $('#c-funnel').innerHTML = f.map((s, i) => `<div class="m-step">
      <div class="m-step-top"><span>${esc(s.title)}</span><b>${num(s.users)}</b><small>${pct(s.rate)}</small></div>
      <svg viewBox="0 0 100 10" preserveAspectRatio="none" height="10" width="100%" aria-hidden="true"><rect x="0" y="0" width="100" height="10" rx="3" fill="#eef4fc"/>${s.users ? `<rect x="0" y="0" width="${Math.max(1.2, s.users / max * 100).toFixed(2)}" height="10" rx="3" fill="${S1}"/>` : ''}</svg>
      ${i ? `<small class="m-conv">${pct(s.fromPrev)} от предыдущего шага</small>` : ''}</div>`).join('');
  }
  function partners() {
    const cats = M.categories, top = cats.slice(0, 5), rest = cats.slice(5), total = cats.reduce((a, c) => a + c.payments, 0);
    const parts = [...top.map((c, i) => ({ name: c.name, n: c.payments, color: CAT[i] })), ...(rest.length ? [{ name: 'Другое', n: rest.reduce((a, c) => a + c.payments, 0), color: OTHER }] : [])];
    let html = '';
    if (total) {
      let x = 0;
      const blocks = parts.map(p => {
        const w = p.n / total * 100, share = pct(p.n / total), fg = DARK_TEXT_ON.has(p.color) ? '#0b0b0b' : '#fff';
        const b = `<g><title>${esc(p.name)}: ${num(p.n)} ${plural(p.n, 'оплата', 'оплаты', 'оплат')}, ${share}</title><rect x="${x.toFixed(2)}%" y="0" width="${Math.max(0, w - 0.4).toFixed(2)}%" height="28" rx="4" fill="${p.color}"/>${w >= 9 ? `<text x="${(x + 1.2).toFixed(2)}%" y="18" fill="${fg}" class="m-segtxt">${share}</text>` : ''}</g>`;
        x += w; return b;
      }).join('');
      html += `<svg class="m-segbar" width="100%" height="28" role="img" aria-label="Оплаты по категориям: ${esc(parts.map(p => `${p.name} ${pct(p.n / total)}`).join(', '))}">${blocks}</svg>
        <div class="m-legend">${parts.map(p => `<span><svg width="14" height="10" aria-hidden="true"><rect x="2" y="0" width="10" height="10" rx="2" fill="${p.color}"/></svg>${esc(p.name)}</span>`).join('')}</div>`;
    }
    html += `<table class="m-top"><tr><th>Партнёр</th><th>Оплат</th><th>Сумма</th><th>Людей</th></tr>${M.partners.length ? M.partners.map(p => `<tr><td>${esc(p.name)}<small>${esc(p.category)}</small></td><td>${num(p.payments)}</td><td>${rub(p.amount)}</td><td>${num(p.payers)}</td></tr>`).join('') : '<tr><td colspan="4">Оплат за период нет</td></tr>'}</table>`;
    $('#c-partners').innerHTML = html;
  }
  function daysTable() {
    const cols = [['Дата', s => day(s.date)], ['DAU', s => num(s.dau)], ['WAU', s => num(s.wau)], ['MAU', s => num(s.mau)], ['DAU/MAU', s => pct(s.stickiness, 1)], ['Новые', s => num(s.newUsers)],
      ['Оплаты', s => num(s.payments)], ['Платили', s => num(s.payers)], ['Сумма', s => rub(s.amount)], ['Кэшбэк', s => rub(s.cashback)], ['Без награды (антифрод)', s => num(s.rejected)]];
    $('#m-days').innerHTML = `<table><tr>${cols.map(c => `<th>${c[0]}</th>`).join('')}</tr>${[...M.series].reverse().map(s => `<tr>${cols.map(c => `<td>${c[1](s)}</td>`).join('')}</tr>`).join('')}</table>`;
  }

  function render() {
    if (!M || page().hidden) return;
    const d = M.demo, sr = M.series, labels = sr.map(s => s.date);
    $('#m-demo').innerHTML = d.users ? `<span class="tag test">Демо-данные: ${num(d.users)} ${plural(d.users, 'человек', 'человека', 'человек')}${d.on ? ' + настоящие' : ' — скрыты'}</span>` : '<span class="tag">Только настоящие данные</span>';
    $('#m-seed').hidden = !!d.users; $('#m-clear').hidden = !d.users; $('#m-real').parentElement.hidden = !d.users;
    $('#m-live').textContent = `Обновлено в ${new Date(M.generatedAt).toLocaleTimeString('ru-RU')} · каждые 5 секунд`;
    for (const b of document.querySelectorAll('[data-days]')) b.classList.toggle('on', Number(b.dataset.days) === days);
    tiles();
    lineChart('c-active', { labels, int: true, fmt: num, tick: short, summary: `DAU, WAU и MAU за ${days} дней. Сегодня: DAU ${M.summary.dau}, WAU ${M.summary.wau}, MAU ${M.summary.mau}`,
      series: [{ name: 'DAU · за день', short: 'DAU', color: S1, values: sr.map(s => s.dau) }, { name: 'WAU · за 7 дней', short: 'WAU', color: S2, values: sr.map(s => s.wau) }, { name: 'MAU · за 30 дней', short: 'MAU', color: S3, values: sr.map(s => s.mau) }] });
    lineChart('c-stick', { labels, int: false, fmt: v => pct(v, 1), tick: v => pct(v), summary: `DAU/MAU по дням, среднее за 30 дней ${pct(M.summary.stickiness)}`,
      series: [{ name: 'DAU/MAU', color: S1, values: sr.map(s => s.stickiness ?? 0) }] });
    barChart('c-pay', { labels, values: sr.map(s => s.payments), fmt: num, tick: short, summary: `Оплаты улыбкой по дням, всего за период ${M.summary.payments}`,
      tip: i => ({ title: day(sr[i].date), rows: [[null, num(sr[i].payments), plural(sr[i].payments, 'оплата', 'оплаты', 'оплат')], [null, rub(sr[i].amount), 'сумма'], [null, rub(sr[i].cashback), 'кэшбэк'], [null, num(sr[i].payers), 'платили, человек'], [null, num(sr[i].rejected), 'без награды (антифрод)']] }) });
    barChart('c-new', { labels, values: sr.map(s => s.newUsers), fmt: num, tick: short, summary: `Новые пользователи по дням, за 7 дней ${M.summary.newWeek}`,
      tip: i => ({ title: day(sr[i].date), rows: [[null, num(sr[i].newUsers), 'новых'], [null, num(sr[i].dau), 'DAU в этот день']] }) });
    const ret = M.retention;
    barChart('c-ret', { labels: ret.map(r => r.day), values: ret.map(r => r.rate ?? 0), int: false, fmt: v => pct(v), tick: v => pct(v), allLabels: true,
      xLabel: d => `${d} ${plural(d, 'день', 'дня', 'дней')}`, summary: 'Удержание: ' + ret.map(r => `через ${r.day} дн. ${pct(r.rate)}`).join(', '),
      tip: i => ({ title: `Через ${ret[i].day} ${plural(ret[i].day, 'день', 'дня', 'дней')}`, rows: [[null, pct(ret[i].rate, 1), 'вернулись'], [null, `${num(ret[i].retained)} из ${num(ret[i].users)}`, 'новых пользователей']] }) });
    cohorts(); funnel(); partners(); daysTable();
    $('#m-defs').innerHTML = Object.values(M.definitions).map(t => { const [k, ...v] = t.split(' — '); return v.length ? `<dt>${esc(k)}</dt><dd>${esc(v.join(' — '))}</dd>` : `<dd>${esc(t)}</dd>`; }).join('');
    $('#m-grafana').textContent = `${location.origin}/metrics`;
    page().classList.remove('m-loading');
  }

  async function fetchMetrics() {
    if (loading) return;
    loading = true;
    page().classList.add('m-loading');  // прежние графики остаются, пока идут новые данные
    try { M = await api('GET', `/metrics?days=${days}${real ? '&demo=0' : ''}`); render(); }
    catch (err) { toast(err.message, true); }
    finally { loading = false; page().classList.remove('m-loading'); }
  }
  function start() { fetchMetrics(); clearInterval(timer); timer = setInterval(() => { if (!page().hidden && !document.hidden) fetchMetrics(); }, 5000); }
  function stop() { clearInterval(timer); timer = null; }

  async function demo(method, body, done) {
    const b = method === 'POST' ? $('#m-seed') : $('#m-clear');
    b.disabled = true;
    try { const r = await api(method, '/metrics/demo', body); toast(done(r)); real = false; $('#m-real').checked = false; await fetchMetrics(); }
    catch (err) { toast(err.message, true); }
    finally { b.disabled = false; }
  }

  document.addEventListener('click', e => {
    const view = e.target.closest('[data-view]');
    if (view) return void (view.dataset.view === 'metrics' ? start() : stop());
    const d = e.target.closest('[data-days]');
    if (d) { days = Number(d.dataset.days); return void fetchMetrics(); }
    if (e.target.id === 'm-seed') demo('POST', { users: 500 }, r => `Демо-данные: ${num(r.users)} человек, ${num(r.payments)} оплат за 90 дней`);
    if (e.target.id === 'm-clear') demo('DELETE', undefined, () => 'Демо-данные убраны — только настоящие');
  });
  document.addEventListener('change', e => { if (e.target.id === 'm-real') { real = e.target.checked; fetchMetrics(); } });
  addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(render, 150); });
})();
