window.mountRegistration = function mountRegistration(root,officialUrl,onComplete,options){
  'use strict';
  options=options||{};
  const engine=window.polarPose;
  // Новый экран биометрии: камера в круглой «линзе», вокруг — кольцо из четырёх сегментов (по одному на поворот головы).
  root.innerHTML=`
    <div class="bx">
      <span class="bio-mode"><i></i><span>Подключение</span></span>
      <div class="bio-copy" aria-live="polite" aria-atomic="true"><div><h3></h3><p></p></div></div>
      <div class="bio-stage" data-phase="starting">
        <svg class="bx-ring" viewBox="0 0 120 120" aria-hidden="true"><path class="bx-seg" d="M 21.1 94.9 A 52 52 0 0 1 21.1 25.1"/><path class="bx-seg" d="M 98.9 25.1 A 52 52 0 0 1 98.9 94.9"/><path class="bx-seg" d="M 94.9 98.9 A 52 52 0 0 1 25.1 98.9"/><path class="bx-seg" d="M 25.1 21.1 A 52 52 0 0 1 94.9 21.1"/></svg>
        <div class="bx-lens"><video class="bio-video" muted autoplay playsinline aria-label="Зеркальный предпросмотр фронтальной камеры"></video><svg class="bio-trace" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path/><g></g></svg></div>
        <span class="direction-icon bx-arrow" aria-hidden="true">◎</span>
        <div class="bio-seal" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="m10 25 9 9 20-21"/></svg></div>
      </div>
      <div class="bio-dots" hidden>${engine.actions.map((_,i)=>`<i>${i+1}</i>`).join('')}</div>
      <p class="bio-camera-note" role="status"></p><div class="bio-actions"></div>
    </div>`;
  const find=s=>root.querySelector(s);
  const stage=find('.bio-stage'),video=find('video'),trace=find('.bio-trace');
  const actions=find('.bio-actions'),status=find('.bio-mode span'),note=find('.bio-camera-note');
  const audio=new Audio();
  let active=true,stream=null,model=null,timer=0,request=0,voice=true,lastCue='',currentStep=-2;
  let tracker,missingSince=null,lastFrame=-1;
  function button(action,label,css='secondary'){return `<button type="button" class="${css}" data-bio="${action}">${label}</button>`}
  function message(title,detail){find('.bio-copy h3').textContent=title;find('.bio-copy p').textContent=detail}
  function progress(step,symbol){
    const badge=find('.direction-icon');
    badge.textContent=symbol;
    root.dataset.motion=engine.actions[step]?.id||'center';
    root.querySelectorAll('.bx-seg').forEach((seg,i)=>{seg.classList.toggle('on',i<step||step===4);seg.classList.toggle('active',i===step)});
    root.querySelectorAll('.bio-dots i').forEach((dot,i)=>{
      dot.classList.toggle('on',i<step);
      dot.classList.toggle('active',i===step);
      dot.textContent=i<step?'✓':String(i+1);
    });
  }
  function say(cue){
    lastCue=cue;
    if(!voice)return;
    audio.pause();
    audio.src=engine.asset(`pose/voice/${cue}.wav`);
    const playing=audio.play();
    playing?.catch(()=>{if(active&&lastCue===cue&&voice)note.textContent='Если голос не слышен, нажми «Повторить подсказку».'});
  }
  function stopCapture(){
    clearTimeout(timer);
    if(stream){
      for(const track of stream.getTracks()){track.onended=null;track.stop()}
      stream=null;
    }
    video.pause();video.srcObject=null;
    if(model){model.close();model=null}
    stage.classList.remove('live');trace.style.visibility='hidden';
  }
  function fail(title,detail,operation,error){
    if(operation){
      const message=error instanceof Error ? error.name+': '+error.message : String(error);
      stage.dataset.error=operation+': '+message;
      console.error('[Smile camera]',operation,message);
    }
    request++;stopCapture();audio.pause();stage.dataset.phase='error';
    progress(-1,'!');
    status.textContent='Камера остановлена';
    message(title,detail);
    note.textContent='';
    actions.innerHTML=button('retry','Попробовать снова','primary')+button('exit','Закрыть')+(options.allowSkip?button('skip','Без камеры (режим эксперта)','textbtn'):'');
  }
  function voiceControls(){
    actions.innerHTML=button('repeat','Повторить подсказку')+`<button type="button" class="textbtn" data-bio="voice" aria-pressed="${voice}">${voice?'Выключить звук':'Включить звук'}</button>`;
  }
  function displayStep(step){
    if(step===currentStep)return;
    currentStep=step;
    progress(step,step===4?'✓':(['←','→','↓','↑'][step]||'◎'));
    if(step===4){
      stopCapture();stage.dataset.phase='done';status.textContent='Завершено';
      message('Биометрия готова','Все четыре движения выполнены, камера выключена. Теперь входить и платить можно улыбкой.');
      note.textContent='';
      actions.innerHTML=button('exit','Продолжить','primary')+`<a class="textbtn" href="${officialUrl}" target="_blank" rel="noopener">Как сдать биометрию в Сбере</a>`;
      say('done');onComplete?.();return;
    }
    if(step===-1){
      stage.dataset.phase='align';message('Посмотри прямо в камеру','Держи телефон на уровне глаз и на секунду замри.');say('center');
    }else{
      const move=engine.actions[step];
      stage.dataset.phase='scan';
      message(move.text,`Шаг ${step+1} из 4. ${move.hint} Ненадолго задержись.`);say(move.id);
    }
    voiceControls();
  }
  const outline=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
  function drawGuide(face){
    if(!face){trace.style.visibility='hidden';return}
    const w=video.videoWidth,h=video.videoHeight;
    trace.setAttribute('viewBox',`0 0 ${w} ${h}`);
    const point=p=>`${(p.x*w).toFixed(1)},${(p.y*h).toFixed(1)}`;
    trace.querySelector('path').setAttribute('d','M'+(face.contour||outline.map(i=>face[i])).map(point).join(' L')+' Z');
    trace.querySelector('g').innerHTML=(face.features||[1,33,263,61,291].map(i=>face[i])).map(p=>`<circle cx="${(p.x*w).toFixed(1)}" cy="${(p.y*h).toFixed(1)}" r="2.7"/>`).join('');
    trace.style.visibility='visible';
  }
  async function inspect(id){
    if(!active||id!==request||!model)return;
    const now=performance.now();
    try{
      if(video.readyState>=2 && video.currentTime!==lastFrame){
        lastFrame=video.currentTime;
        const resultFrame=await model.detectForVideo(video,now);
        if(!active||id!==request)return;
        const faces=resultFrame.faceLandmarks;
        const face=faces.length===1?faces[0]:null;
        const pose=face?(face.pose||engine.measure(face,video.videoWidth,video.videoHeight)):null;
        drawGuide(face);
        status.textContent=faces.length>1?'В кадре несколько лиц':pose?'Лицо в кадре':'Ищу лицо';
        if(!pose){
          if(missingSince===null)missingSince=now;
          if(now-missingSince>1800&&currentStep>=0){tracker=engine.sequence();displayStep(-1)}
          note.textContent=faces.length>1?'В кадре должен быть один человек.':'Помести лицо в центр кадра. Добавь света, если нужно.';
        }else{missingSince=null;note.textContent='Видео обрабатывается на устройстве.'}
        const result=tracker.update(pose,now);
        displayStep(result.step);
        if(result.step===4)return;
      }
    }catch(error){if(active&&id===request)fail('Обработка прервалась','Повтори попытку или открой приложение в отдельной вкладке браузера.','detect frame',error);return}
    timer=setTimeout(()=>inspect(id),95);
  }
  async function start(){
    const id=++request;
    stopCapture();audio.pause();currentStep=-2;tracker=engine.sequence();missingSince=null;lastFrame=-1;
    stage.dataset.phase='starting';status.textContent='Подключение';note.textContent='';
    progress(-1,'◎');
    message('Разреши доступ к камере','Проверим четыре поворота головы. Кадры остаются на устройстве.');
    actions.innerHTML=button('exit','Отмена');
    if(!navigator.mediaDevices?.getUserMedia){fail('Камера недоступна','Открой ссылку в Chrome, Edge или Safari и разреши доступ к фронтальной камере.');return}
    delete stage.dataset.error;
    say('start');
    let operation='getUserMedia';
    try{
      const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480}}});
      if(!active||request!==id){media.getTracks().forEach(t=>t.stop());return}
      stream=media;operation='video.play';
      video.playsInline=true;video.muted=true;video.defaultMuted=true;
      stage.classList.add('live');video.srcObject=media;
      media.getVideoTracks()[0].onended=()=>{if(active&&id===request)fail('Камера отключилась','Проверь камеру и повтори попытку.')};
      await video.play();
    }catch(err){
      if(!active||id!==request)return;
      const denied=err.name==='NotAllowedError'||err.name==='SecurityError';
      fail(denied?'Нужен доступ к камере':'Камера недоступна',denied?'Разреши камеру в настройках этой страницы. Во встроенном просмотрщике открой ссылку в отдельном браузере.':'Проверь, что камера подключена и свободна.',operation,err);return;
    }
    if(!active||request!==id)return;
    stage.classList.add('live');status.textContent='Камера включена';
    message('Готовим подсказки','Останься в кадре. Загружается модуль анализа лица.');
    try{
      const detector=await engine.openDetector();
      if(!active||id!==request){detector.close();return}
      model=detector;
    }catch(error){
      if(active&&id===request)fail('Анализ лица недоступен','Не удалось запустить локальный модуль. Попробуй ещё раз.','open detector',error);
      return;
    }
    displayStep(-1);inspect(id);
  }
  function click(event){
    const b=event.target.closest('[data-bio]');if(!b)return;
    if(b.dataset.bio==='exit'){root.closest('dialog')?.close();return}
    if(b.dataset.bio==='retry'){start();return}
    if(b.dataset.bio==='skip'){request++;stopCapture();stage.dataset.phase='done';status.textContent='Пропущено';progress(4,'✓');message('Проверка пропущена','Режим эксперта: вход без камеры, только для демонстрации.');note.textContent='';actions.innerHTML=button('exit','Готово','primary');onComplete?.({skipped:true});return}
    if(b.dataset.bio==='voice'){voice=!voice;if(!voice)audio.pause();voiceControls();if(voice)say(lastCue);return}
    if(b.dataset.bio==='repeat'){voice=true;voiceControls();say(lastCue)}
  }
  root.addEventListener('click',click);
  start();
  return ()=>{active=false;request++;stopCapture();audio.pause();audio.removeAttribute('src');audio.load();root.removeEventListener('click',click)};
};
