/* Вход в Сбер Улыбку по улыбке: настоящая фронтальная камера и MediaPipe на устройстве.
 * Шаги: одно лицо смотрит прямо в камеру → улыбка → вход. Видео и точки лица не сохраняются.
 * Честная граница прототипа: проверяем живое лицо и улыбку, а не личность — сравнение
 * с образцом биометрии в продукте делает банк. */
(function faceLogin() {
  'use strict';

  const median = list => { const s = [...list].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

  /* Чистая логика шагов. frame: {faces, centered, smile: 0..1 | null, ratio: число | null}, t — мс.
   * smile — оценка улыбки MediaPipe (blendshapes); ratio — ширина рта к расстоянию между глазами,
   * запасной признак, когда оценок нет. На iOS (Apple Vision) нет ни того, ни другого —
   * тогда достаточно уверенно удержать лицо в кадре. */
  function smileGate({ holdAlign = 600, holdSmile = 350, smileScore = 0.45, widen = 1.1 } = {}) {
    let phase = 'align', since = null, smileSince = null, last = -Infinity, base = null;
    const samples = [];
    return {
      get phase() { return phase; },
      update(frame, t) {
        if (phase === 'done') return phase;
        if (t - last > 700) { since = null; smileSince = null; }
        last = t;
        if (frame.faces !== 1 || !frame.centered) { since = null; smileSince = null; return phase; }
        if (phase === 'align') {
          if (since === null) { since = t; samples.length = 0; }
          if (frame.ratio != null) samples.push(frame.ratio);
          if (t - since >= holdAlign) { base = samples.length >= 3 ? median(samples) : null; phase = 'smile'; }
          return phase;
        }
        const canCheck = frame.smile != null || (base != null && frame.ratio != null);
        const smiling = !canCheck || (frame.smile != null ? frame.smile >= smileScore : frame.ratio >= base * widen);
        if (!smiling) { smileSince = null; return phase; }
        if (smileSince === null) smileSince = t;
        if (t - smileSince >= holdSmile) phase = 'done';
        return phase;
      }
    };
  }

  function readFrame(engine, result, video) {
    const faces = result.faceLandmarks || [];
    const face = faces.length === 1 ? faces[0] : null;
    const pose = face ? (face.pose || engine.measure(face, video.videoWidth, video.videoHeight)) : null;
    const centered = !!pose && Math.abs(pose.yaw) < 20 && Math.abs(pose.pitch) < 28;
    const shapes = result.faceBlendshapes?.[0]?.categories;
    const score = name => shapes?.find(c => c.categoryName === name)?.score;
    const smile = shapes ? ((score('mouthSmileLeft') || 0) + (score('mouthSmileRight') || 0)) / 2 : null;
    let ratio = null;
    if (face && face[61] && face[291] && face[33] && face[263]) {
      const w = video.videoWidth, h = video.videoHeight;
      const d = (a, b) => Math.hypot((a.x - b.x) * w, (a.y - b.y) * h);
      ratio = d(face[61], face[291]) / d(face[33], face[263]);
    }
    return { faces: faces.length, centered, smile, ratio, face };
  }

  function mountFaceLogin(root, { onSuccess, onRegister, allowSkip = false } = {}) {
    const engine = window.polarPose;
    root.innerHTML = `
      <div class="bx bx-login">
        <span class="bio-mode"><i></i><span>Подключение</span></span>
        <div class="bio-copy" aria-live="polite" aria-atomic="true"><div><h3></h3><p></p></div></div>
        <div class="bio-stage" data-phase="starting">
          <svg class="bx-ring" viewBox="0 0 120 120" aria-hidden="true"><path class="bx-seg" d="M 21.1 94.9 A 52 52 0 0 1 21.1 25.1"/><path class="bx-seg" d="M 25.1 21.1 A 52 52 0 0 1 94.9 21.1"/><path class="bx-seg" d="M 98.9 25.1 A 52 52 0 0 1 98.9 94.9"/><path class="bx-seg" d="M 94.9 98.9 A 52 52 0 0 1 25.1 98.9"/></svg>
          <div class="bx-lens"><video class="bio-video" muted autoplay playsinline aria-label="Зеркальный предпросмотр фронтальной камеры"></video><svg class="bio-trace" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path/><g></g></svg></div>
          <span class="direction-icon bx-arrow" aria-hidden="true">◎</span>
          <div class="bio-seal" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="m10 25 9 9 20-21"/></svg></div>
        </div>
        <div class="bio-dots two" hidden><i>Лицо в кадре</i><i>Улыбка</i></div>
        <p class="bio-camera-note" role="status"></p><div class="bio-actions"></div>
      </div>`;
    const $ = s => root.querySelector(s);
    const stage = $('.bio-stage'), video = $('video'), trace = $('.bio-trace'), note = $('.bio-camera-note');
    const actions = $('.bio-actions'), status = $('.bio-mode span');
    let active = true, request = 0, stream = null, model = null, timer = 0, lastFrame = -1, gate = null, startedSmile = 0;

    const button = (act, label, css = 'secondary') => `<button type="button" class="${css}" data-login="${act}">${label}</button>`;
    const message = (title, detail, symbol = '◎') => { $('.bio-copy h3').textContent = title; $('.bio-copy p').textContent = detail; $('.direction-icon').textContent = symbol; };
    // Кольцо: первые две четверти — «лицо в кадре», вторые две — «улыбка».
    const dots = step => {
      root.querySelectorAll('.bio-dots i').forEach((d, i) => { d.classList.toggle('on', i < step); d.classList.toggle('active', i === step); });
      root.querySelectorAll('.bx-seg').forEach((seg, i) => { const part = i < 2 ? 0 : 1; seg.classList.toggle('on', part < step); seg.classList.toggle('active', part === step); });
    };
    const baseActions = () => { actions.innerHTML = button('code', 'Отмена') + (onRegister ? button('register', 'Пройти биометрию заново', 'textbtn') : ''); };

    function stopCapture() {
      clearTimeout(timer);
      if (stream) { for (const track of stream.getTracks()) { track.onended = null; track.stop(); } stream = null; }
      video.pause(); video.srcObject = null;
      if (model) { model.close(); model = null; }
      stage.classList.remove('live'); trace.style.visibility = 'hidden';
    }
    function fail(title, detail) {
      request++; stopCapture(); stage.dataset.phase = 'error'; status.textContent = 'Камера остановлена';
      dots(-1); message(title, detail, '!'); note.textContent = '';
      actions.innerHTML = button('retry', 'Попробовать снова', 'primary') + button('code', 'Отмена') + (allowSkip ? button('skip', 'Без камеры (режим эксперта)', 'textbtn') : '');
    }
    function drawGuide(face) {
      if (!face || !face[1]) { trace.style.visibility = 'hidden'; return; }
      const w = video.videoWidth, h = video.videoHeight;
      trace.setAttribute('viewBox', `0 0 ${w} ${h}`);
      trace.querySelector('path').setAttribute('d', '');
      trace.querySelector('g').innerHTML = [1, 33, 263, 61, 291].map(i => face[i]).filter(Boolean).map(p => `<circle cx="${(p.x * w).toFixed(1)}" cy="${(p.y * h).toFixed(1)}" r="2.7"/>`).join('');
      trace.style.visibility = 'visible';
    }
    function succeed(viaSkip) {
      request++; stopCapture(); stage.dataset.phase = 'done'; dots(2);
      status.textContent = viaSkip ? 'Пропущено' : 'Готово';
      message(viaSkip ? 'Вход без камеры' : 'Улыбка распознана', viaSkip ? 'Режим эксперта: только для демонстрации.' : 'Входим в Сбер Улыбку…', '✓');
      actions.innerHTML = ''; note.textContent = '';
      setTimeout(() => { if (active) onSuccess?.({ skipped: !!viaSkip }); }, viaSkip ? 400 : 900);
    }
    async function loop(id) {
      if (!active || id !== request || !model) return;
      const now = performance.now();
      try {
        if (video.readyState >= 2 && video.currentTime !== lastFrame) {
          lastFrame = video.currentTime;
          const frame = readFrame(engine, await model.detectForVideo(video, now), video);
          if (!active || id !== request) return;
          drawGuide(frame.face);
          const before = gate.phase, phase = gate.update(frame, now);
          if (phase === 'done') { succeed(false); return; }
          if (phase === 'smile' && before !== 'smile') {
            startedSmile = now; stage.dataset.phase = 'scan'; dots(1);
            message('Улыбнитесь', 'Можно просто улыбнуться, как на кассе.', '☺');
          }
          status.textContent = frame.faces > 1 ? 'В кадре несколько лиц' : frame.faces ? 'Лицо в кадре' : 'Ищу лицо';
          note.textContent = frame.faces > 1 ? 'В кадре должен быть один человек.'
            : !frame.faces ? 'Поместите лицо в рамку. Добавьте света, если темно.'
            : !frame.centered ? 'Посмотрите прямо в камеру.'
            : phase === 'smile' && now - startedSmile > 6000 ? 'Улыбнитесь чуть шире или поверните лицо к свету.'
            : 'Видео обрабатывается на устройстве и не сохраняется.';
        }
      } catch (error) {
        if (active && id === request) fail('Обработка прервалась', 'Попробуйте ещё раз.');
        return;
      }
      timer = setTimeout(() => loop(id), 80);
    }
    async function start() {
      const id = ++request;
      stopCapture(); gate = smileGate(); lastFrame = -1;
      stage.dataset.phase = 'starting'; status.textContent = 'Подключение'; dots(0); note.textContent = '';
      message('Разрешите доступ к камере', 'Войдём по улыбке. Кадры остаются на устройстве.');
      baseActions();
      if (!navigator.mediaDevices?.getUserMedia) { fail('Камера недоступна', 'Откройте ссылку в Chrome, Edge или Safari.'); return; }
      try {
        const media = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'user' }, width: { ideal: 640 }, height: { ideal: 480 } } });
        if (!active || request !== id) { media.getTracks().forEach(t => t.stop()); return; }
        stream = media; video.playsInline = true; video.muted = true; video.srcObject = media;
        stage.classList.add('live');
        media.getVideoTracks()[0].onended = () => { if (active && id === request) fail('Камера отключилась', 'Проверьте камеру и попробуйте снова.'); };
        await video.play();
      } catch (err) {
        if (!active || id !== request) return;
        const denied = err.name === 'NotAllowedError' || err.name === 'SecurityError';
        fail(denied ? 'Нужен доступ к камере' : 'Камера недоступна', denied ? 'Разрешите камеру для этой страницы.' : 'Подключите камеру и попробуйте снова.');
        return;
      }
      status.textContent = 'Камера включена';
      message('Готовим вход', 'Загружается модуль анализа лица — это пару секунд.');
      try {
        const detector = await engine.openDetector({ blendshapes: true });
        if (!active || id !== request) { detector.close(); return; }
        model = detector;
      } catch (error) {
        if (active && id === request) fail('Анализ лица недоступен', 'Не удалось запустить модуль на устройстве. Попробуйте ещё раз.');
        return;
      }
      stage.dataset.phase = 'align';
      message('Посмотрите в камеру', 'Держите телефон на уровне глаз.');
      loop(id);
    }
    function click(event) {
      const b = event.target.closest('[data-login]'); if (!b) return;
      const act = b.dataset.login;
      if (act === 'code') root.closest('dialog')?.close();
      else if (act === 'retry') start();
      else if (act === 'skip') succeed(true);
      else if (act === 'register') { request++; stopCapture(); onRegister?.(); }
    }
    root.addEventListener('click', click);
    start();
    return () => { active = false; request++; stopCapture(); root.removeEventListener('click', click); };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { smileGate };
  else { window.mountFaceLogin = mountFaceLogin; window.polarSmileGate = smileGate; }
})();
