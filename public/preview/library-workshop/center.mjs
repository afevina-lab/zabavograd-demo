const hub=document.querySelector('#hub'), lib=document.querySelector('#libraryPane');
const repo='https://github.com/afevina-lab/zabavograd-demo';
const states={ok:'Набор проверен',menu:'В меню',gap:'Нет набора или пути',fail:'Ошибка',plan:'В резерве',off:'Вне механики'};
const signs={ok:'✓',menu:'○',gap:'!',fail:'×',plan:'◇',off:'–'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const full=s=>new URL('../../'+s,location.href).href;
const get=async path=>{const r=await fetch(full(path),{cache:'no-store'});if(!r.ok)throw Error(path+' · HTTP '+r.status);return r.json()};
const tile=(href,title,hint,num='')=>'<a class="tile" href="'+esc(href)+'">'+(num!==''?'<strong>'+num+'</strong>':'')+'<b>'+esc(title)+' ↗</b><small>'+esc(hint)+'</small></a>';
const legend=()=>'<div class="line">'+Object.keys(states).map(k=>'<span class="tag '+k+'">'+signs[k]+' '+states[k]+'</span>').join('')+'</div>';
const link=(url,title)=>'<a target="_blank" rel="noopener" href="'+esc(url)+'">'+esc(title)+' ↗</a>';
const dialog=document.createElement('dialog');dialog.id='hubDialog';document.body.append(dialog);
let data,release,error,keys=[],issues=[],tools=[],route,selected='',query='',area='',filter='';
function cell(row,key){return row.cells[key]||{state:'off',reason:'Правила реестра или фильтр сцены не предлагают эту комбинацию.'}}
function inspect(row,key){
 const c=cell(row,key);
 dialog.innerHTML='<form method="dialog"><button style="float:right">Закрыть</button></form><small>'+esc(data.names[key])+'</small><h2>'+esc(row.title)+'</h2><b>'+states[c.state]+'</b><p>'+esc(c.reason)+'</p>'+
 (c.n!=null?'<p>'+ (c.unique!=null?'Элементов '+c.n+' · уникальных пар '+c.unique+' · групп '+c.groups:'Тем '+c.n)+'</p>':'')+
 (c.sample?.length?'<p>Примеры<br>'+esc(c.sample.join(' • '))+'</p>':'')+
 (row.requires.length?'<p>Поля библиотеки<br>'+esc(row.requires.join(', '))+'</p>':'')+
 (c.path?'<p>Путь в каталоге<br>'+esc(c.path.split('/').join(' → '))+'</p>':'')+
 '<small>'+esc(row.id)+'</small><p>'+link(full('?game='+key),'Открыть настройки игры')+'</p>';
 dialog.showModal();
}
function overview(){
 const count=k=>data.rows.filter(r=>r.cells[k]?.state==='ok').length;
 const active=data.rows.filter(r=>Object.values(r.cells).some(c=>['ok','menu'].includes(c.state))).length;
 return '<h1>Обзор проекта</h1><p>Забавоград · '+keys.length+' игр · '+(release?link(repo+'/commit/'+release.source_commit,'Версия '+release.source_commit.slice(0,8)):'Нет сведений о выпуске')+'</p>'+
 '<div class="grid">'+tile('#catalog','Словарные записи',data.illustrated+' с иллюстрациями в игровой выгрузке',data.words)+tile('#audit','Задачи в каталогах','Хотя бы в одной игре',active+' / '+data.rows.length)+tile('#quality','Требуют внимания','Пробелы и ошибки проверки',issues.length)+tile('#tools','Мастерские','Все инструменты проекта',tools.length+1)+'</div>'+
 '<section class="panel"><h2>Покрытие по играм</h2><p>Зелёный показывает проверенные наборы, синий — доступные настройки. Шкала охватывает все '+data.rows.length+' задач, включая резерв и несовместимые.</p>'+
 keys.map(k=>{const n=count(k),m=data.rows.filter(r=>r.cells[k]?.state==='menu').length;
 return '<div class="bar"><a href="#audit/'+k+'">'+esc(data.names[k])+'</a><div class="track"><span class="ok" style="width:'+100*n/data.rows.length+'%"></span><span class="menu" style="width:'+100*m/data.rows.length+'%"></span></div><b>'+n+' + '+m+'</b></div>'}).join('')+'</section>'+
 '<div class="grid">'+tile('#review','На проверку','Слова, связи и изображения')+tile('#speech','Генератор речи','Словосочетания и предложения')+tile('#stats','Статистика','Заполнение редакторской библиотеки')+tile(repo+'/blob/main/outputs/IDEAS.md','Планы проекта','Идеи и направления развития')+'</div>';
}
const opts=(entries,v)=>entries.map(([key,title])=>'<option value="'+esc(key)+'" '+(key===v?'selected':'')+'>'+esc(title)+'</option>').join('');
let view='coverage',tag='';
const views={tasks:'Задачи',coverage:'Покрытие',rules:'Механики',library:'Возможности библиотеки'};
function tags(r,d){
 if(r.id.startsWith('setup:differentiation'))return [d.method];
 if(d.method==='Выполнить маршрут'||d.method==='Следовать по стрелкам')return ['Маршрут','Называние'];
 if(r.id==='foreign-naming')return ['Называние'];
 if(r.id==='figure-name'&&d.game==='transformations')return ['Называние'];
 if(d.state==='plan')return [d.method];
 const possible=data.capabilities[d.game]||[];
 const supported=data.operations[r.id]||[];
 if(d.game==='odd')return ['Исключение','Да/нет'];
 const common=possible.filter(t=>supported.includes(t));
 return common.length?common:possible.length?possible:[d.method];
}
const unique=items=>[...new Set(items.filter(Boolean))];
const labels={geometry:'Число углов',phonemes:'Фонемы',images:'Изображения',syllables:'Слоги',stress:'Ударение',gender:'Род',plural:'Множественное число',offspring:'Детёныши',translation:'Переводы',property:'Признаки',riddles:'Загадки',inflections:'Словоформы',government:'Управление',pictured_shape:'Форма предмета'};
const needs=r=>unique([...r.requires.map(k=>labels[k]||k),...r.details.filter(d=>d.state==='plan').map(d=>d.need)]);
function audit(){
 hub.innerHTML='<h1>Педагогический аудит</h1><p>Раскройте «Подзадачи», чтобы сравнить способы выполнения. Ячейка игры показывает стандартный набор. <a href="https://github.com/afevina-lab/zabavograd-demo/blob/main/docs/PEDAGOGY.md">Методика и резерв ↗</a></p><div class="line"><input id="hubFind" aria-label="Поиск задачи" placeholder="Задача, способ, форма"><select id="hubArea" aria-label="Направление">'+opts([['','Все направления'],...[...new Set(data.rows.map(r=>r.area))].map(a=>[a,a])],area)+'</select><select id="hubGame" aria-label="Игра">'+opts([['','Все игры'],...Object.entries(data.names)],selected)+'</select><select id="hubFilter" aria-label="Статус">'+opts([['','Все статусы'],...Object.entries(states)],filter)+'</select><button id="hubReset">Сбросить</button></div>'+legend()+'<div id="matrix"></div><p>Вариант — один способ в одной механике. Статус ячейки относится к базовой настройке. Для будущих механик смотрите раскрытую таблицу без фильтра игры. Отметка «В меню» подтверждает доступ к настройке. Для судоку и трёх игр со сценами учитывается фильтр общего каталога. Темы объединены в одну строку.</p>';
 const tabs=document.createElement('div');tabs.className='line auditViews';
 tabs.innerHTML=Object.entries(views).map(([id,title])=>'<button aria-pressed="'+(view===id)+'" data-view="'+id+'">'+title+'</button>').join('');
 hub.querySelector('h1').after(tabs);
 tabs.onclick=e=>{if(e.target.dataset.view){view=e.target.dataset.view;audit()}};
 const find=hub.querySelector('input');find.value=query;
 const fold=new Set();
 const normalize=s=>s.toLowerCase().replaceAll('ё','е').trim();
 function render(){
  const games=selected?[selected]:keys;
  const needle=normalize(query);
  function details(r){
   const whole=normalize([r.parent,r.title,r.area,r.id].join(' ')).includes(needle);
   return (r.details||[]).filter(d=>(!selected||selected===d.game)&&(!filter||d.state===filter)&&
    (!tag||tag==='Без отдельных требований'&&!needs(r).length||tags(r,d).includes(tag)||needs(r).includes(tag)||r.parent===tag||r.id===tag)&&
    (whole||normalize([...tags(r,d),...needs(r),d.goal,d.method,d.form,d.need,data.gameLabels?.[d.game],...(d.secondary||[])].join(' ')).includes(needle)));
  }
  const rows=data.rows.filter(r=>(!area||area===r.area)&&(filter==='off'?
    games.some(k=>!r.cells[k])&&normalize(r.title).includes(needle):details(r).length));
  rows.sort((a,b)=>a.area.localeCompare(b.area,'ru')||a.parent.localeCompare(b.parent,'ru'));
  const box=hub.querySelector('#matrix');
  const focus=tag?'<button data-clear="1">'+esc(data.rows.find(r=>r.id===tag)?.title||tag)+' ×</button>':'';
  function connect(e){
   const b=e.target.closest('button');
   if(b?.dataset.clear){tag='';render();return true}
   if(b?.dataset.focus){tag=b.dataset.focus;view='coverage';audit();return true}
   return false;
  }
  if(view!=='coverage'){
   const groups=new Map();
   for(const r of rows){
    for(const d of details(r)){
     const topics=view==='tasks'?[r.parent]:view==='rules'?tags(r,d):needs(r).length?needs(r):['Без отдельных требований'];
     for(const name of topics){
      if(!groups.has(name))groups.set(name,[]);
      groups.get(name).push({r,d});
     }
    }
   }
   const chips=values=>unique(values).map(v=>'<span>'+esc(v)+'</span>').join('');
   box.innerHTML=focus+'<p>'+groups.size+' групп · Выберите заголовок, чтобы увидеть покрытие.'+
    (view==='rules'?' Лабиринт проверяет условие только в режиме «По условию». В режиме «По стрелкам» ребёнок следует маршруту.':'')+'</p><div class="auditList">'+[...groups].map(([key,items])=>{
    const row=items[0].r;
    const values=fn=>items.flatMap(({r,d})=>fn(r,d));
    const sub=values((r,d)=>view==='tasks'?d.goal:r.title);
    const games=values((r,d)=>d.state==='ok'||d.state==='menu'?data.gameLabels[d.game]:'');
    const forms=values((r,d)=>d.form);
    return '<article><small>'+esc(view==='tasks'?row.area:views[view])+'</small><button data-focus="'+esc(key)+'">'+esc(view==='tasks'?row.parent:key)+' ↗</button>'+
     '<div>'+chips(sub)+'</div>'+
     (view==='tasks'?'<b>Формы и механики</b><div>'+chips([...forms,...values(tags)])+'</div>':'')+
     (games.some(Boolean)?'<b>Доступно</b><div>'+chips(games)+'</div>':'')+
     '<div>'+chips(values((r,d)=>states[d.state]))+'</div></article>';
   }).join('')+'</div>';
   if(view==='library'&&!selected&&!area&&!filter&&!tag){
    const cards=data.suggestions.filter(v=>normalize([v.word,v.lemma,v.from,v.form,'материал'].join(' ')).includes(needle));
    if(cards.length)box.insertAdjacentHTML('afterbegin','<details class="materialOffers"><summary>Из чего сделано · предложения по изображениям ('+cards.length+')</summary><p>Для проверки педагогом. В заданиях эти признаки пока не используются.</p><div class="auditList">'+cards.map(v=>'<article><img loading="lazy" width="100" height="90" style="object-fit:contain" src="'+esc(full(v.src.slice(1)))+'" alt="'+esc(v.word)+'"><p>'+esc(v.word+' — из '+v.from+' — '+v.form)+'</p><small>'+esc(v.review?'Уточнить материал':'Предложено')+'</small></article>').join('')+'</div></details>');
   }
   box.onclick=connect;
   return;
  }
  function table(r){
   const list=details(r);
   if(!list.length)return '<p>Нет предусмотренного способа для выбранного сочетания.</p>';
   return '<div class="subtasks" role="table" aria-label="Подзадачи">'+
    '<div role="row">'+['Направление','Задача','Способ и правило','Форма предъявления','Механика','Проверка и условия'].map(x=>'<b role="columnheader">'+x+'</b>').join('')+'</div>'+
    list.map(d=>'<div role="row">'+[r.area,r.title,d.goal+' · '+tags(r,d).join(' / '),d.form,data.gameLabels[d.game]].map(v=>'<span role="cell">'+esc(v)+'</span>').join('')+
    '<span role="cell"><span class="tag '+d.state+'">'+states[d.state]+'</span> '+esc(d.n==null?'':d.n)+'<br>'+esc(d.need||'')+
    (d.secondary?.length?'<small>'+esc(d.secondary.map(s=>'+ '+s).join(' · '))+'</small>':'')+'</span></div>').join('')+'</div>';
  }
  box.innerHTML=focus+'<p aria-live="polite">Задач — '+rows.length+' из '+data.rows.length+' · вариантов — '+rows.reduce((n,r)=>n+details(r).length,0)+'</p>'+
   (rows.length?'<div class="viewport"><table><thead><tr><th>Задача</th>'+games.map(k=>'<th>'+esc(data.names[k])+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map((r,i)=>{
     const open=fold.has(r.id);
     const family=i&&rows[i-1].parent===r.parent?'':'<tr class="parentTask"><th colspan="'+(games.length+1)+'">'+esc(r.parent)+'</th></tr>';
     return family+'<tr><th scope="row">'+esc(r.title)+'<br><small>'+esc(r.area)+'</small><button class="expand" data-row="'+i+'" aria-expanded="'+open+'" aria-controls="sub-'+i+'">'+(open?'▾':'▸')+' Подзадачи · '+details(r).length+'</button></th>'+
      games.map(k=>{const c=cell(r,k);return '<td><button class="'+c.state+'" data-i="'+i+'" data-game="'+k+'" aria-label="'+esc([r.title,data.names[k],states[c.state]].join(' · '))+'">'+signs[c.state]+' '+(c.n??'')+'</button></td>'}).join('')+
      '</tr><tr id="sub-'+i+'" '+(open?'':'hidden')+'><td class="subcell" colspan="'+(games.length+1)+'">'+(open?table(r):'')+'</td></tr>';
    }).join('')+'</tbody></table></div>':'Совпадений нет. Измените условия поиска.');
  box.onclick=e=>{
   if(connect(e))return;
   const b=e.target.closest('button');
   if(!b)return;
   if(b.dataset.game)return inspect(rows[b.dataset.i],b.dataset.game);
   const r=rows[b.dataset.row],tr=document.getElementById(b.getAttribute('aria-controls'));
   const open=tr.hidden;
   if(open)fold.add(r.id);else fold.delete(r.id);
   b.setAttribute('aria-expanded',String(open));b.textContent=(open?'▾':'▸')+' Подзадачи · '+details(r).length;
   tr.hidden=!open;tr.firstElementChild.innerHTML=open?table(r):'';
   box.querySelector('.viewport').scrollLeft=0;
  };
 }
 find.oninput=()=>{query=find.value;render()};
 const [a,g,f]=hub.querySelectorAll('select');
 a.onchange=()=>{area=a.value;render()};g.onchange=()=>{selected=g.value;history.replaceState(null,'','#audit'+(selected?'/'+selected:''));render()};f.onchange=()=>{filter=f.value;render()};
 hub.querySelector('#hubReset').onclick=()=>{tag=query=area=filter=selected='';history.replaceState(null,'','#audit');audit()};
 render();
}
function quality(){
 const pairs=data.rows.flatMap(r=>Object.values(r.cells)).filter(c=>c.state==='ok');
 const repeated=pairs.filter(c=>c.unique<c.n);
 hub.innerHTML='<h1>Контроль качества</h1><p>Снимок сборки '+esc(data.revision.slice(0,12))+' · '+link(repo+'/actions/workflows/visual-publish.yml','Проверки GitHub Actions')+'</p><div class="grid">'+tile('#audit','Наборы прошли проверку','По правилам генератора',pairs.length)+tile('#audit','Пробелы и ошибки','Совместимые сочетания',issues.length)+tile('#stats','Без иллюстраций','В игровой выгрузке',data.words-data.illustrated)+tile('#review','Наборы с повторами','Совпадают опора и ответ',repeated.length)+'</div><section class="panel"><h2>Что проверить</h2>'+
 (issues.length?issues.map(([r,k],i)=>'<div class="issue"><b>'+esc(r.title)+'</b> · '+esc(data.names[k])+' · '+esc(r.cells[k].reason)+'<button data-index="'+i+'">Подробнее</button></div>').join(''):'Ошибок и пробелов среди проверяемых сочетаний не найдено.')+'</section><p>Проверяются наличие материала, структура пар, достаточность набора для механики и доступность в каталоге. Повтор пары сам по себе допустим. Смысловую однозначность, все комбинации фильтров и прохождение раунда этот отчёт не подтверждает.</p><button id="hubReload">Обновить отчёт</button>';
 hub.querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>inspect(...issues[b.dataset.index]));hub.querySelector('#hubReload').onclick=load;
}
function show(){
 const [page,key]=location.hash.slice(1).split('/');
 route=page||'overview';
 if(route==='otherReview')route='review';
 const library=['catalog','review','stats','speech'].includes(route);
 lib.hidden=!library;hub.hidden=library;
 document.querySelectorAll('#hubNav a:not(.brand)').forEach(a=>{if(a.hash==='#'+(library&&route!=='speech'?'catalog':route))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(library){lib.querySelector('[data-tab="'+route+'"]').click();return}
 if(route==='tools'){
 const t=tools[Number(key)];
 hub.innerHTML=t?'<div class="line"><a href="#tools">← Все мастерские</a>'+link(full(t.path),'В отдельном окне')+'</div><iframe title="'+esc(t.title)+'" src="'+esc(full(t.path))+'"></iframe>':'<h1>Мастерские</h1><div class="grid">'+tile('#catalog','Библиотека','Каталог, статистика и проверка')+tools.map((t,i)=>tile('#tools/'+i,t.title,'Открыть в центре')).join('')+'</div>';return
 }
 if(!data){hub.innerHTML=error?'<h2>Отчёт недоступен</h2><p>'+esc(error)+'</p><button>Повторить</button>':'Загружаем сводку…';if(error)hub.querySelector('button').onclick=load;return}
 if(route==='audit'){selected=keys.includes(key)?key:'';audit()}
 else if(route==='quality')quality();
 else hub.innerHTML=overview();
}
lib.querySelector('.tabs').addEventListener('click',e=>{if(e.target.dataset.tab)history.replaceState(null,'','#'+e.target.dataset.tab)});
window.addEventListener('hashchange',show);
async function load(){
 error='';data=null;show();
 try{
 const [d,r]=await Promise.all([get('task-catalogs/audit.json'),get('release.json').catch(()=>null)]);
 if(!d.gameLabels||!d.rows?.length||!d.names||!d.revision)throw Error('Некорректный формат отчёта');
 data=d;release=r;keys=Object.keys(d.names);
 tools=[...d.workshops,{path:'workshop/index.html',title:'Мастерская сцен'}].filter((t,i,a)=>a.findIndex(v=>v.path===t.path)===i);
 issues=d.rows.flatMap(row=>keys.filter(k=>['fail','gap'].includes(row.cells[k]?.state)).map(k=>[row,k]));
 }catch(e){error=e.message;data=null}
 show();
}
load();
