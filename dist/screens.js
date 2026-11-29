window.makeSmileScreens = function makeSmileScreens({getState, today, goalDays, goalDone, goalExpired, duoDone, icon, btn, navHTML, mapPage, bankPage, escapeHTML}) {
  const colors=['lime','orange','pink','aqua','lilac','green'];
  const sticker=(tone='lime',label='')=>`<span class="sticker ${tone}" aria-hidden="true"><i class="sticker-cut"></i>${label?`<b>${label}</b>`:'<svg class="sticker-face" viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="32" cy="46" rx="5.5" ry="8.6"/><ellipse cx="69" cy="46" rx="5.5" ry="8.6"/><path d="M41 58 Q50 66 60 57" fill="none" stroke-width="4.7" stroke-linecap="round"/></svg>'}</span>`;
  const link=(page,inner,cls='')=>`<a href="#${page}" class="${cls}">${inner}</a>`;
  const chip=(text)=>`<span class="black-chip">${text}</span>`;
  const bar=(n,max,label)=>`<div class="meter" role="progressbar" aria-label="${label}" aria-valuenow="${Math.min(n,max)}" aria-valuemin="0" aria-valuemax="${max}"><i style="width:${Math.min(100,n*100/max)}%"></i></div>`;
  const state=getState;
  // В прогресс идут только свои оплаты, прошедшие антифрод (см. features.js).
  const mine=e=>!e.refunded&&(e.member||'me')==='me';
  const fullEvents=()=>state().events.filter(e=>mine(e)&&(e.counted||'full')==='full');
  const streakEvents=()=>state().events.filter(e=>mine(e)&&(e.counted||'full')!=='none');
  const daySet=()=>new Set(streakEvents().map(e=>e.day));
  const days=()=>new Set(fullEvents().map(e=>e.day)).size;
  const levels=['Льдинка','Снежинка','Иней','Айсберг','Алмаз'];
  const levelIndex=()=>Math.min(levels.length-1,Math.floor(days()/3));
  function placesByDay(){
    const visits=new Map();
    for(const event of fullEvents()){
      if(!event.placeKey)continue;
      if(!visits.has(event.day))visits.set(event.day,new Set());
      visits.get(event.day).add(event.placeKey);
    }
    return visits;
  }
  function balance(){
    const count=days();
    if(!count)return 0;
    const diamondDays=Math.max(0,count-11);
    const challengeDays=[...placesByDay().values()].filter(places=>places.size>=3).length;
    const oldKinds=new Set(fullEvents().filter(e=>e.placeKey===undefined).map(e=>e.kind));
    return 300+(count-1)*10+diamondDays*10+challengeDays*50+(oldKinds.size>=3?50:0)+(duoDone()?100:0);
  }
  const fmt=n=>new Intl.NumberFormat('ru-RU').format(n);
  const name=()=>escapeHTML(state().nickname||'Алина');
  const filters={award:'Все',rank:'Друзья',limit:9};
  function streak(best=false){
    const values=[...daySet()].sort((a,b)=>a-b);
    let run=0,record=0,prev=-Infinity;
    for(const d of values){run=d===prev+1?run+1:1;record=Math.max(record,run);prev=d}
    return best?record:prev>=today()-1?run:0;
  }
  function awards(){
    const s=state(), full=fullEvents(), count=full.length, places=s.places.length, series=streak(true);
    const coffeeDays=new Set(full.filter(e=>e.kind==='coffee').map(e=>e.day)).size;
    const civic=s.events.filter(e=>mine(e)&&e.category==='utilities').length;
    const family=window.smileFeatures.familyStreak(s.events,today());
    const records=[
      ['Первая улыбка','Все','1',count,1,'Отметь первую оплату улыбкой.'],
      ['Стрик 7 дней','Серии','7',series,7,'Отмечай оплаты семь дней подряд.'],
      ['10 улыбок','Все','10',count,10,'Собери десять личных отметок.'],
      ['Места в городе','Места','М',places,5,'Сохрани пять мест с терминалом на карте.'],
      ['Кофеман','Места','Кф',coffeeDays,3,'Отметь кофе в три разных дня.'],
      ['Стрик 30 дней','Серии','30',series,30,'Собери серию длиной в месяц.'],
      ['Вместе теплее','Секретные','♥',+duoDone(),1,'Заверши совместную цель с другом.'],
      ['Сотня','Все','100',count,100,'Собери сто личных отметок.'],
      ['Звездочёт','Секретные','✧',s.gamesWon,1,'Собери все пары в мини-игре.'],
      ['Цель недели','Все','✓',+s.earnedGoal,1,'Выполни личную цель за неделю.']
    ];
    for(const n of [2,3,5,10,14,21,45,60,90,100])records.push([`Серия ${n}`,'Серии',String(n),series,n,`Отмечай оплаты ${n} дн. подряд.`]);
    for(const n of [1,2,3,7,10,15,20,25,30,50])records.push([`Свои места · ${n}`,'Места','М',places,n,`Сохрани ${n} мест на своей карте.`]);
    for(const n of [3,5,15,20,25,35,50,75,150,200])records.push([`${n} отметок`,'Все',String(n),count,n,`Отметь покупки улыбкой ${n} раз.`]);
    records.push(['Ответственный житель','Все','ЖКХ',civic,1,'Подтверди улыбкой платёж ЖКХ или налог.']);
    records.push(['Семейный очаг','Секретные','♥',family,3,'Держите семейный стрик три дня подряд.']);
    records.push(['Без телефона','Все','10',count,10,'Десять раз заплати, не доставая телефон и карту.']);
    return records;
  }
  // Спокойное оформление для клиентов 30+: возраст банк знает из профиля, клиент может переключить сам.
  function calm(){
    const s=state();
    return s.theme?s.theme==='calm':['30-44','45-59','60+'].includes(s.ageGroup);
  }
  function calmWelcome(){
    const item=(symbol,title,text)=>`<li><span class="calm-icon">${icon(symbol)}</span><span><strong>${title}</strong><small>${text}</small></span></li>`;
    return `<section class="calm-welcome">
      <div class="calm-hero"><span class="calm-badge">${icon('smile')}</span><h1>Оплата улыбкой</h1><p>Платите на кассе, просто посмотрев в камеру терминала. Карта, телефон и кошелёк не нужны.</p></div>
      <ul class="calm-benefits">${item('clock','Быстрее на кассе','Около 20 секунд экономии на каждой покупке')}${item('shield','Безопасно','Биометрия хранится в защищённой системе банка. Если терминал сомневается, он попросит ПИН-код')}${item('people','Вместе с семьёй','Общая серия оплат и подсказки для близких')}${item('home','ЖКХ и налоги','Подтверждение платежей взглядом вместо СМС-кода')}</ul>
      <div class="arrival-foot">${link('setup','Подключить за 30 секунд','pill green-pill')}${btn('existing','Биометрия уже сдана — проверить','pill calm-outline')}</div>
    </section>`;
  }
  function welcome(){
    if(calm())return calmWelcome();
    return `<section class="arrival">
      <div class="arrival-art" aria-hidden="true"><span class="ice-friend">${sticker('ice')}</span><span class="halo"></span>${sticker()}<span class="float-tag tag-earn">+300 ₽ в игре</span><span class="float-tag tag-streak">Стрик 7 дней</span></div>
      <div class="arrival-title"><div class="cover-credit"><span>HACK the ICE · ТРЕК №1</span><span>СБЕР · Оплата улыбкой</span></div><h1><span class="mobile-copy">СБЕР УЛЫБКА</span><span class="desk-copy">Взломай лёд<br>платежей</span></h1><p>Знакомься, это Ули. Отмечай оплаты улыбкой, собирай достижения и расти вместе с ним от Льдинки до Алмаза.</p></div>
      <div class="arrival-foot">${link('setup','Начать играть <span aria-hidden="true">↗</span>','pill dark-pill')}${btn('existing','У меня уже есть биометрия','pill glass-pill')}</div>
      <nav class="entry-links" aria-label="Изучить приложение">
        ${link('quests',icon('target')+'<span>Квесты<small>Выбрать личную цель</small></span><b>↗</b>')}
        ${link('collection',icon('star')+'<span>Достижения<small>Открыть коллекцию наград</small></span><b>↗</b>')}
        ${link('ranking',icon('people')+'<span>Рейтинг<small>Посмотреть результаты</small></span><b>↗</b>')}
      </nav>
    </section>`;
  }
  function setup(){
    const seen=!!state().facePractice,card=!!state().preferredCard;
    const profile=!!(state().nickname||state().entered||seen||card);
    const step=!profile?1:!seen?2:3;
    const row=(i,title,detail,action,done,current,extra='')=>btn(action,`<i class="step-num ${done?'checked':''}">${done?icon('check'):i}</i><span><strong>${title}</strong><small>${detail}</small></span>${extra}`,'setup-row '+(current?'current':''),current?'aria-current="step"':done?`aria-label="${title}, шаг выполнен"`:'');
    return `<section class="setup-view"><div class="setup-progress">${link('welcome','‹','round-action back-arrow')}<div>${[1,2,3].map(i=>`<i class="${i>step?'pending':''}"></i>`).join('')}</div><small>Шаг ${step} из 3</small></div>
      ${calm()?'<h1>Подключите оплату<br>улыбкой</h1><p class="lead-copy">Три шага — и можно платить без карты и телефона.</p>':'<h1>Подключи улыбку<br>за 30 секунд</h1><p class="lead-copy">Три коротких шага — и можно платить без карты и телефона.</p>'}
      <div class="setup-steps">${row(1,'Сбер ID',profile?(calm()?'Профиль · ':'Игровой профиль · ')+name():calm()?'Как к вам обращаться':'Выбери имя в игре','editname',profile,step===1)}${row(2,calm()?'Сдайте биометрию':'Сдай биометрию','Четыре движения перед камерой','registration',seen,step===2,icon('scan'))}${row(3,calm()?'Выберите карту':'Выбери карту',card?escapeHTML(state().preferredCard):'Сбера или другого банка','choosecard',card,step===3&&!card)}</div>
      ${calm()?`<div class="calm-note">${icon('shield')}<span>Видео обрабатывается на телефоне и не сохраняется. Сама биометрия хранится в защищённой системе банка.</span></div>`:`<div class="welcome-bonus">${sticker('ink')}<span><strong>+300 ₽</strong><small>на игровой счёт за первую отметку</small></span></div>`}
      <div class="setup-foot">${btn(!profile?'editname':!seen?'registration':!card?'choosecard':'finishsetup',!profile?'Создать игровой профиль':!seen?'Открыть камеру':!card?'Выбрать карту':'Готово, начать','pill green-pill')}${btn('privacy','Как это безопасно?','footnote-btn')}</div></section>`;
  }
  function rhythm(){
    const current=today(), first=current-(new Date(current*86400000).getUTCDay()+6)%7, marks=daySet();
    return `<div class="rhythm-head"><strong>${icon('flame')} ${calm()?'Серия оплат':'Стрик'}</strong><span>${streak()} дн. подряд</span></div><div class="rhythm-week">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map((d,i)=>`<span class="${marks.has(first+i)?'marked ':''}${first+i===current?'now':''}">${d}<b>${marks.has(first+i)?'✓':'·'}</b></span>`).join('')}</div>`;
  }
  function questTile(){
    const count=Math.min(3,placesByDay().get(today())?.size||0);
    return btn('questinfo',`${chip('Челлендж дня')}<strong>Улыбнись в 3 разных местах</strong><span class="quest-bottom"><span class="short-meter">${[0,1,2].map(i=>`<i class="${i<count?'done':''}"></i>`).join('')}</span><small>${count} из 3</small><b>${count===3?'✓':'+50 ₽'}</b></span>`,'quest-panel');
  }
  // Главная для 30+: сначала польза (сколько оплат, время, деньги без карты), статус — вторым планом.
  function calmHome(){
    const n=days(),index=levelIndex(),last=index===levels.length-1,progress=last?3:n%3;
    const b=window.smileFeatures.budget(state().events,today());
    const count=Math.min(3,placesByDay().get(today())?.size||0);
    return `<section class="daily calm-home"><div class="greeting"><a href="#profile" class="hello"><span class="calm-avatar">${name().slice(0,1)}</span><span><strong>Здравствуйте, ${name()}</strong><small>Оплата улыбкой подключена</small></span></a>${btn('updates',icon('bell'),'round-action bell','aria-label="Уведомления"')}</div>
      <div class="calm-summary"><small>За 7 дней</small><strong>${b.count} оплат улыбкой</strong><div class="calm-facts"><span><b>${Math.max(0,Math.round(b.secondsSaved/60))} мин</b>сэкономлено у касс</span><span><b>${fmt(b.total)} ₽</b>без карты и телефона</span></div></div>
      <section class="rhythm-panel">${rhythm()}</section>
      ${btn('questinfo',`<span class="calm-tip-head"><span class="calm-icon">${icon('target')}</span><strong>Совет дня</strong><small>${count} из 3</small></span><span class="calm-tip-text">Попробуйте оплатить улыбкой в трёх разных местах — например, в аптеке, магазине и кафе.</span><span class="short-meter">${[0,1,2].map(i=>`<i class="${i<count?'done':''}"></i>`).join('')}</span>`,'calm-tip')}
      ${btn('points',`<span><small>Ваш статус</small><strong>${levels[index]}</strong></span><span class="calm-status-side">${last?'Наивысший статус':`До «${levels[index+1]}» — ${3-progress} дн.`}${bar(progress,3,'Прогресс статуса')}</span>`,'calm-status')}
      ${btn('pay',icon('scan')+'Оплатить улыбкой','pill green-pill pay-action')}</section>`;
  }
  function home(){
    if(calm())return calmHome();
    const n=days(),index=levelIndex(),last=index===levels.length-1,progress=last?3:n%3;
    return `<section class="daily"><div class="greeting"><a href="#profile" class="hello">${sticker('green')}<span><strong>Привет, ${name()}!</strong><small>Готова улыбаться?</small></span></a>${btn('points',fmt(balance())+' ₽','balance','aria-label="Награды на игровом счёте"')}${btn('updates',icon('bell'),'round-action bell','aria-label="Уведомления"')}</div>
      <div class="level-panel"><div class="level-top">${sticker('ink')}<div>${chip('Уровень '+(index+1))}<h2>${levels[index]}</h2><small>${last?'Игровой кэшбэк ×2':`До уровня «${levels[index+1]}» · ${3-progress} дн.`}</small></div></div><div class="level-caption"><span>Прогресс уровня</span><b>${Math.round(progress*100/3)}%</b></div>${bar(progress,3,'Прогресс уровня')}</div>
      <section class="rhythm-panel">${rhythm()}</section>${questTile()}
      ${btn('pay',icon('scan')+'Оплатить улыбкой','pill green-pill pay-action')}</section>`;
  }
  function awardGrid(){
    const all=awards(),earned=all.filter(a=>a[3]>=a[4]).length;
    const matches=all.map((a,i)=>[a,i]).filter(([a])=>filters.award==='Все'||a[1]===filters.award);
    return `<section><h1 class="screen-title">Достижения</h1><div class="award-summary"><div><strong>${earned} / ${all.length}</strong><small>достижений открыто</small>${bar(earned,all.length,'Достижения')}</div>${sticker()}</div>
    <div class="tabs-strip">${['Все','Серии','Места','Секретные'].map(k=>btn('filteraward',k,'chip-btn '+(filters.award===k?'chosen':''),`data-id="${k}" aria-pressed="${filters.award===k}"`)).join('')}</div>
    <div class="award-grid">${matches.slice(0,filters.limit).map(([a,i])=>{const locked=a[3]<a[4]&&(i===5||a[1]==='Секретные'||i>6);
      return btn('awarddetail',sticker(locked?'frost':colors[i%colors.length],locked?icon('lock'):a[2])+`<strong>${a[0]}</strong><small>${Math.min(a[3],a[4])}/${a[4]}</small>`,'award-card '+(a[3]>=a[4]?'won':''),`data-id="${i}"`)}).join('')}</div>
    ${matches.length>filters.limit?btn('moreawards','Ещё достижения','more-awards'):''}</section>`;
  }
  function ranking(){
    const mode=filters.rank;
    const lists={'Друзья':[['Саша',71],['Тимур',58],['Дарья',52],['Миша',44],['Лена',41]],'Города':[['Якутск',12480],['Новосибирск',11902],['Казань',10245],['Иркутск',9870],['Томск',9420]],'Весь Сбер':[['Саша',171],['Артём',158],['Дарья',152],['Лена',141],['Миша',132]]};
    const members=lists[mode].map(([n,s],i)=>({n,s,color:['lime','pink','aqua','orange','green'][i]}));
    if(mode!=='Города')members.push({n:name()+' (ты)',s:fullEvents().length,color:'lilac',me:true});
    members.sort((a,b)=>b.s-a.s||Number(!!b.me)-Number(!!a.me));
    const ranks=members.map((m,i)=>({...m,rank:i+1}));
    return `<section><h1 class="screen-title">Рейтинг</h1><div class="tabs-strip rank-tabs">${Object.keys(lists).map(k=>btn('filterrank',k,'chip-btn '+(k===mode?'chosen':''),`data-id="${k}" aria-pressed="${mode===k}"`)).join('')}</div>
      <div class="battle">${chip('Битва городов · 3 дня')}<div><span>Якутск<strong>12 480</strong></span><span>Новосибирск<strong>11 902</strong></span></div><i></i></div>
      <div class="podium">${[ranks[1],ranks[0],ranks[2]].map(m=>`<div class="pod place-${m.rank}">${sticker(m.color)}<strong>${m.n}</strong><div><b>${m.rank}</b><small>${fmt(m.s)}</small></div></div>`).join('')}</div>
      <div class="rank-list">${ranks.slice(3).map(m=>`<div class="rank-person ${m.me?'mine':''}"><b>${m.rank}</b>${sticker(m.color)}<span><strong>${m.n}</strong><small>${mode==='Города'?'Город':'Лига улыбок'}</small></span><em>${fmt(m.s)} ${mode==='Города'?'':'улыб.'}</em></div>`).join('')}</div>${btn('duo','Пригласить друга · +100 ₽ в игре','secondary block')}${btn('rankinginfo','О рейтинге · примеры соперников','ranking-annotation')}</section>`;
  }
  function menuRow(action,title,text,symbol){
    return btn(action,`<span class="menu-pic">${icon(symbol)}</span><span><strong>${title}</strong><small>${text}</small></span><i>›</i>`,'menu-row');
  }
  function quests(){
    return `<section><h1 class="screen-title">${calm()?'Цели':'Квесты'}</h1>${calm()?'':questTile()}<div class="menu-group">${menuRow('goal','Моя цель','Выбрать привычную покупку','flag')}${menuRow('family','Семейный стрик','День засчитан, если улыбкой платил кто-то из семьи','heart')}${menuRow('duo','Вместе теплее','По 100 ₽ в игре каждому','people')}${menuRow('gameinfo','Северные пары','Собрать карточки с символами','game')}${menuRow('map','Места на карте','Сохранить знакомый терминал','map')}</div></section>`;
  }
  function profile(){
    return `<section><h1 class="screen-title">Профиль</h1><div class="profile-head">${sticker('green')}<div><h2>${name()}</h2><small>Якутск · ${fmt(balance())} ₽ в игре</small></div></div><div class="menu-group">${menuRow('editname','Моё имя','Изменить приветствие','people')}${menuRow('opensetup','Оплата улыбкой','Шаги подключения','scan')}${menuRow('registration','Камера','Пройти четыре движения','camera')}${menuRow('map','Мои места','Карта терминалов','pin')}${menuRow('openbank','Способы оплаты','Быстрый вход рядом с QR','qr')}${menuRow('privacy','Данные и камера','Как работает приложение','lock')}</div>
      <h2 class="group-title">Под себя</h2><div class="menu-group">${menuRow('toggletheme','Оформление',calm()?'Спокойное · для 30+':'Яркое · игровое','star')}${menuRow('togglesimple','Простой режим',state().simpleMode?'Включён · крупный текст, меньше анимаций':'Крупный текст и меньше лишнего','sun')}${menuRow('toggleuli','Талисман Ули',state().uliHidden?'Скрыт · только подсказки текстом':'Показывается на экранах','smile')}${menuRow('agegroup','Возраст',state().ageGroup?{'18-29':'до 30','30-44':'30–44','45-59':'45–59','60+':'60 и старше'}[state().ageGroup]+' · из профиля банка':'Подстроим оформление и подсказки','person')}${menuRow('bonustarget','Куда направлять бонусы',{savings:'На накопительный счёт',charity:'В благотворительный фонд'}[state().bonusTarget]||'Игровой счёт','heart')}${menuRow('family','Семья',(state().family||[]).length?(state().family.length+' участн. · общий стрик'):'Общий стрик для близких','people')}${menuRow('toggleexpert','Режим эксперта',state().expert?'Включён · антифрод и сценарии':'Для жюри: правила антифрода и сценарии','lock')}</div></section>`;
  }
  function view(p){
    const pages={welcome,setup,home,collection:awardGrid,ranking,quests,profile,map:mapPage,bank:bankPage};
    return pages[p]();
  }
  const levelName=()=>levels[levelIndex()];
  return {view,sticker,awards,filters,balance,name,days,streak,levelName,fmt,calm};
};
