const el=id=>document.getElementById(id);
const mk=(tag,text,parent)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(parent)parent.append(n);return n};
const letters=[...'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'];
const roleLabels={agent:'кто / что действует',verb:'действие',patient:'объект действия',instrument:'инструмент',recipient:'получатель',location:'место',destination:'куда',source:'откуда',companion:'с кем',food:'пища',theme:'объект',material:'материал',attribute:'признак',noun:'предмет',part:'часть',whole:'целое',preposition:'предлог'};
const modelLabels={frame:'грамматическая рамка',attribute:'признак + предмет','part-whole':'часть + целое',voice:'голос животного',food:'питание животного',material:'материал предмета',classification:'род — вид',description:'описание'};
const clean=s=>String(s??'').toLocaleLowerCase('ru').replace(/\u0301/g,'');
export function initSpeechWorkshop({openEntry}){
 let catalog=null,info=null,worker=null,serial=0,active=false,busy=false,items=[],lastOptions=null,lastMode=null,lastSeed=0,readyPromise=null,request=null;
 const groups={speechSounds:new Set(),speechExcludeSounds:new Set(),speechLetters:new Set(),speechExcludeLetters:new Set()};
 function chips(id,values){const parent=el(id),set=groups[id];parent.replaceChildren();for(const value of values){const b=mk('button',value,parent);b.type='button';b.setAttribute('aria-pressed',String(set.has(value)));b.onclick=()=>{set.has(value)?set.delete(value):set.add(value);b.setAttribute('aria-pressed',String(set.has(value)));changed()};}}
 function choices(id,rows,first){const select=el(id),old=select.value;select.replaceChildren();const initial=mk('option',first,select);initial.value='';for(const [v,label]of rows){const o=mk('option',label,select);o.value=v;}if([...select.options].some(o=>o.value===old))select.value=old;}
 function controls(){el('speechGenerate').disabled=busy||!info;el('speechReset').disabled=busy;el('speechReload').disabled=busy;el('speechMore').disabled=busy||!lastOptions||!items.length;el('speechCopy').disabled=!items.length;el('speechDownload').disabled=!items.length;}
 function changed(){lastOptions=null;controls();}
 function ranges(changedId){let min=+el('speechMin').value,max=+el('speechMax').value;if(min>max){if(changedId==='speechMin')el('speechMax').value=String(max=min);else el('speechMin').value=String(min=max);}el('speechMinOut').value=String(min);el('speechMaxOut').value=String(max);changed();}
 function source(){if(!info)return;const mode=el('speechMode').value,c=info.candidate;
  const note=mode==='candidate'&&c?'Редакторский кандидат: '+c.frameCount+' рамок, '+c.relationCount+' связей. Новые факты не перенесены в основную библиотеку.':'Опубликованные данные: '+info.summary.verified+' рамок, '+info.summary.relations+' связей.';
  const mismatch=catalog&&catalog.source_sha256!==info.source?' ⚠ Каталог и генератор из разных снимков; открытие карточек отключено до обновления.':'';
  el('speechSource').textContent=note+' '+info.words+' словарных записей · '+info.source.slice(0,10)+'. '+info.summary.drafts+' черновых рамок исключены из генерации.'+mismatch+(info.candidateError?' Кандидат недоступен: '+info.candidateError:'');
  el('speechSource').classList.toggle('candidate',mode==='candidate');
 }
 function frames(){if(!info)return;const list=info.frames[el('speechMode').value]||[],kind=el('speechKind').value;
  for(const opt of el('speechModel').options)opt.disabled=kind==='sentence'?['attribute','part-whole','material'].includes(opt.value):kind==='phrase'?['classification','description','voice','food'].includes(opt.value):false;if(el('speechModel').selectedOptions[0]?.disabled)el('speechModel').value='';
  choices('speechFrame',list.filter(f=>kind==='sentence'?f.hasAgent:kind==='phrase'?f.roles.some(r=>r!=='agent'):true).map(f=>[f.id,f.label]),'Все модели');}
 function words(){const input=clean(el('speechWordSearch').value.trim()),rows=catalog?.rows||[];
  const previous=el('speechWord').value;
  const filtered=input?rows.filter(r=>!r.alias&&[r.lemma,r.meaning,r.id].some(x=>clean(x).includes(input))).sort((a,b)=>a.lemma.localeCompare(b.lemma,'ru')).slice(0,150):rows.filter(r=>r.id===previous);
  choices('speechWord',filtered.map(r=>[r.id,r.lemma+(r.meaning?' — '+r.meaning:'')]),'Любое слово');
 }
 function audit(){if(!info)return;const q=clean(el('speechAuditQuery').value.trim()),status=el('speechAuditStatus').value,labels=new Map((catalog?.rows||[]).map(r=>[r.id,r.lemma]));const area=el('speechAuditRows');area.replaceChildren();const table=mk('table',undefined,area),head=mk('thead',undefined,table),hr=mk('tr',undefined,head);for(const h of ['Глагол / рамка','Статус','Роль','Есть в графе','Нет прямой связи','Дополнительные'])mk('th',h,hr);
  const body=mk('tbody',undefined,table);let count=0;for(const f of info.review){const name=labels.get(f.verb_id)||f.verb_id;for(const r of f.roles){if(status&&f.status!==status||q&&![name,f.id,r.role,roleLabels[r.role]].some(x=>clean(x).includes(q)))continue;const tr=mk('tr',undefined,body);const td=mk('td',undefined,tr),a=mk('button',name,td);a.className='word';a.disabled=!catalog||catalog.source_sha256!==info.source;a.onclick=()=>openEntry(f.verb_id);mk('small',' '+f.id,td);for(const v of [f.status==='verified'?'Утверждена':'Черновик',roleLabels[r.role]||r.role,r.existing,r.missing,r.extra])mk('td',String(v),tr);count++;}}
  el('speechAuditSummary').textContent=info.summary.verified+' утверждённых и '+info.summary.drafts+' черновых рамок · '+info.summary.relations+' опубликованных связей · '+count+' отображаемых ролей. «Нет прямой связи» — не доказательство недопустимости.';
 }
 function setCatalog(next){catalog=next;words();source();if(info)audit();}
 function render(){const root=el('speechResults');root.replaceChildren();const same=catalog&&info&&catalog.source_sha256===info.source;
  items.forEach((item,i)=>{const d=mk('details',undefined,root);d.className='speechRow';const s=mk('summary',undefined,d);mk('span',String(i+1),s).className='num';mk('span',item.display?.text??item.text,s).className='utterance';mk('span',item.tokens.reduce((n,t)=>n+t.label.trim().split(/\s+/).length,0)+' сл. · '+((item.display?.unit??item.kind)==='phrase'?'словосочетание':'предложение'),s).className='meta';if(item.coverage){const c=item.coverage;mk('span',[c.sounds!==undefined?'Звуки '+c.sounds+'/'+c.words+' ('+Math.round(100*c.sounds/c.words)+'%)':'',c.letters!==undefined?'Буквы '+c.letters+'/'+c.words+' ('+Math.round(100*c.letters/c.words)+'%)':''].filter(Boolean).join(' · ')+' · без предлогов',s).className='badge';if((c.prepositionSounds??0)+(c.prepositionLetters??0)>0)mk('span','+ цель в предлоге',s).className='badge';}
   d.addEventListener('toggle',()=>{if(!d.open||d.querySelector('.speechWords'))return;const w=mk('div',undefined,d);w.className='speechWords';for(const t of item.tokens){const b=mk('button',undefined,w);b.type='button';b.dataset.role=t.role;b.disabled=!same||!t.entryId;b.onclick=()=>openEntry(t.entryId);if(t.image&&t.image.startsWith('/assets/')&&!t.image.includes('..')){const im=mk('img',undefined,b);im.src=new URL('../../'+t.image.slice(1),location.href).href;im.alt='';im.loading='lazy';}mk('b',t.label,b);mk('small',roleLabels[t.role]||t.role,b);if(t.lemma&&t.lemma!==t.label)mk('small',t.lemma,b);mk('small',t.phonemes?.length?'['+t.phonemes.join(' ')+']':'фонетика не размечена',b);}
   if(item.evidence?.length){const list=mk('ul',undefined,d);for(const e of item.evidence)mk('li',e.subject+' → '+e.type+' → '+e.object+(e.inherit?' (наследуемая связь)':''),list);}
   const p=mk('p',undefined,d);p.className='speechHint';p.textContent=(modelLabels[item.model]||'Модель')+(item.frameId?' · '+item.frameId:'')+(item.relationIds?.length?' · связи '+item.relationIds.join(', '):'')+' · '+(item.mode==='candidate'?'редакторский кандидат':'опубликованные данные');
   });
  });controls();
 }
 function handle(m){if(!request||m.id!==request.id)return;const req=request;request=null;busy=false;
  if(m.error){el('speechStatus').textContent=m.error;controls();req.reject?.(Error(m.error));return;}
  if(req.type==='init'){
   info=m;
   el('speechMode').options[0].disabled=!m.candidate;if(!m.candidate)el('speechMode').value='canonical';
   chips('speechSounds',m.sounds);chips('speechExcludeSounds',m.sounds);chips('speechLetters',letters);chips('speechExcludeLetters',letters);
   choices('speechCategory',m.categories.map(c=>[c,c.replaceAll('/',' › ')]),'Все темы');frames();words();source();audit();el('speechStatus').textContent='Готово. Выберите условия и нажмите «Сгенерировать».';
   controls();req.resolve?.();return;
  }
  req.resolve?.(m);
 }
 function send(msg){return new Promise((resolve,reject)=>{const id=++serial;request={id,type:msg.type,resolve,reject};busy=true;controls();worker.postMessage({...msg,id,base:location.href});});}
 function start(reload=false){
  if(readyPromise&&!reload)return readyPromise;
  if(reload&&request){request.reject?.(Error('Генератор обновлён'));request=null;}
  if(worker)worker.terminate();worker=new Worker(new URL('speech-worker.js',location.href),{type:'module'});
  worker.onmessage=e=>handle(e.data);worker.onerror=e=>{const message=e.message||'Не удалось запустить генератор';el('speechStatus').textContent=message;busy=false;request?.reject?.(Error(message));request=null;info=null;controls();};
  info=null;lastOptions=null;el('speechSource').textContent='Загрузка библиотеки и семантического графа…';el('speechStatus').textContent='';controls();
  readyPromise=send({type:'init',mode:'canonical',reload}).catch(e=>{readyPromise=null;el('speechStatus').textContent=e.message;});
  return readyPromise;
 }
 function options(){return {kind:el('speechKind').value,minWords:+el('speechMin').value,maxWords:+el('speechMax').value,limit:+el('speechLimit').value,maxAttempts:20000,anchorIds:el('speechWord').value?[el('speechWord').value]:[],targetSounds:[...groups.speechSounds],excludeSounds:[...groups.speechExcludeSounds],targetLetters:el('speechLetterMode').value==='contains'?[...groups.speechLetters]:[],allowedLetters:el('speechLetterMode').value==='alphabet'?[...groups.speechLetters]:[],diverse:true,excludeLetters:[...groups.speechExcludeLetters],soundPosition:el('speechPosition').value||undefined,allTargets:el('speechAllTargets').checked,maxAge:el('speechAge').value?+el('speechAge').value:undefined,category:el('speechCategory').value||undefined,categoryScope:el('speechScope').value,frameIds:el('speechFrame').value?[el('speechFrame').value]:[],modelIds:el('speechModel').value?[el('speechModel').value]:[],expandAttributes:el('speechExpand').checked,includeGraphModels:true};}
 async function generate(more=false){
  if(busy||!info)return;
  const opt=more?lastOptions:options(),mode=more?lastMode:el('speechMode').value;if(!opt||!mode)return;
  if(el('speechLetterMode').value==='alphabet'&&!groups.speechLetters.size){el('speechStatus').textContent='Выберите разрешённые буквы.';return;}
  if(!more){items=[];lastSeed=(Date.now()|0);render();}else lastSeed=(lastSeed+7919)|0;
  lastOptions=opt;lastMode=mode;busy=true;controls();el('speechStatus').textContent='Подбираем материал…';
  let attempts=0,shortfall=0,added=0;const kinds=opt.kind==='both'?['sentence','phrase']:[opt.kind],seen=new Set(items.map(x=>clean(x.text)));
  try{for(const kind of kinds){const r=await send({type:'generate',mode,expectedSource:info.source,options:{...opt,kind,seed:lastSeed,limit:kinds.length===2?Math.ceil(opt.limit/2):opt.limit}});
    attempts+=r.attempts;shortfall+=r.shortfall;for(const item of r.items){const key=clean(item.text);if(seen.has(key))continue;seen.add(key);items.push({...item,mode});added++;}
   }
   const density=x=>x.coverage?Math.min(x.coverage.sounds===undefined?1:x.coverage.sounds/x.coverage.words,x.coverage.letters===undefined?1:x.coverage.letters/x.coverage.words):0;const bonus=x=>(x.coverage?.prepositionSounds??0)+(x.coverage?.prepositionLetters??0);items.sort((a,b)=>density(b)-density(a)||bonus(b)-bonus(a));
   render();el('speechStatus').textContent='Найдено: '+items.length+' · новых '+added+' · проверено вариантов '+attempts+'. '+(shortfall?'Не удалось набрать весь запрошенный объём при этих условиях. Минимум 70% не снижается. ':'')+(!added?'Попробуйте расширить диапазон длины, снять часть ограничений или выбрать другую модель. ':'')+'Неизвестные словоформы и неподтверждённые сочетания не подставляются.';
  }catch(e){el('speechStatus').textContent=e.message;}finally{busy=false;controls();}
 }
 for(const id of ['speechMin','speechMax'])el(id).oninput=()=>ranges(id);
 for(const id of ['speechKind','speechMode'])el(id).onchange=()=>{frames();source();changed();};
 for(const id of ['speechCategory','speechScope','speechWord','speechFrame','speechModel','speechAge','speechPosition','speechAllTargets','speechExpand','speechLimit','speechLetterMode'])el(id).onchange=changed;
 el('speechModel').onchange=()=>{if(el('speechModel').value&&el('speechModel').value!=='frame')el('speechFrame').value='';changed();};el('speechFrame').onchange=()=>{if(el('speechFrame').value)el('speechModel').value='frame';changed();};el('speechWordSearch').oninput=()=>{words();changed();};el('speechAuditQuery').oninput=audit;el('speechAuditStatus').onchange=audit;
 el('speechReload').onclick=()=>{if(!busy){items=[];render();start(true);}};el('speechGenerate').onclick=()=>generate();el('speechMore').onclick=()=>generate(true);
 el('speechReset').onclick=()=>{for(const set of Object.values(groups))set.clear();if(info){chips('speechSounds',info.sounds);chips('speechExcludeSounds',info.sounds);chips('speechLetters',letters);chips('speechExcludeLetters',letters);}
  for(const id of ['speechCategory','speechWord','speechWordSearch','speechAge','speechPosition','speechFrame','speechModel'])el(id).value='';el('speechKind').value='sentence';el('speechScope').value='any';el('speechLetterMode').value='contains';el('speechAllTargets').checked=false;el('speechExpand').checked=true;el('speechMin').value='2';el('speechMax').value='8';ranges('speechMin');frames();words();items=[];render();el('speechStatus').textContent='Условия сброшены.';};
 el('speechCopy').onclick=async()=>{try{await navigator.clipboard.writeText(items.map(x=>x.text).join('\n'));el('speechStatus').textContent='Текст скопирован.';}catch{el('speechStatus').textContent='Копирование недоступно; используйте скачивание JSON.';}};
 el('speechDownload').onclick=()=>{const a=mk('a',undefined,document.body),url=URL.createObjectURL(new Blob([JSON.stringify({source_sha256:info.source,mode:lastMode,options:lastOptions,items},null,2)],{type:'application/json'}));a.href=url;a.download='zabavograd-speech.json';a.click();setTimeout(()=>{URL.revokeObjectURL(url);a.remove()},1000);};
 return {activate(){if(!active){active=true;start();}else if(!info&&!busy)start();},setCatalog};
}
