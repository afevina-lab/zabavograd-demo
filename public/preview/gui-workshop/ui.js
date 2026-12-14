const queryOne=(s,r=document)=>r.querySelector(s), queryAll=(s,r=document)=>[...r.querySelectorAll(s)];
const root=document.documentElement, feedback=queryOne('#feedback'), themeTiles=queryAll('.theme-tile'),themeTrigger=queryOne('#theme-trigger'),themeOptions=queryOne('#theme-options'),taskTrigger=queryOne('#task-trigger'),taskOptions=queryOne('#task-options');
const saved=(()=>{try{return JSON.parse(localStorage.getItem('zg-gui-demo')||'{}')}catch{return {}}})();
function chooseTheme(id,announce=true){const selected=themeTiles.find(t=>t.dataset.choice===id)||themeTiles[0];root.dataset.theme=selected.dataset.choice;const image=queryOne('img',selected);queryOne('img',themeTrigger).src=image.getAttribute('src');queryOne('.theme-name',themeTrigger).textContent=selected.getAttribute('aria-label');for(const t of themeTiles)t.setAttribute('aria-pressed',String(t===selected));if(announce){feedback.textContent='Оформление: '+selected.getAttribute('aria-label');closeAll();document.dispatchEvent(new CustomEvent('workshop-theme-change',{detail:root.dataset.theme}))}}
chooseTheme(saved.theme,false);for(const t of themeTiles)t.onclick=()=>{chooseTheme(t.dataset.choice);themeTrigger.focus({preventScroll:true})};
function closePicker(trigger,panel){panel.hidden=true;trigger.setAttribute('aria-expanded','false')}
function togglePicker(trigger,panel){const open=panel.hidden;closeAll();if(open){panel.hidden=false;trigger.setAttribute('aria-expanded','true')}}
const gameTrigger=queryOne('#setup-game-trigger'),gameOptions=queryOne('#setup-game-options');
gameTrigger.onclick=()=>togglePicker(gameTrigger,gameOptions);
for(const b of queryAll('[data-game-choice]'))b.onclick=()=>{queryOne('#setup-game-name').textContent=b.textContent;for(const opt of queryAll('[data-game-choice]'))opt.setAttribute('aria-pressed',String(opt===b));closePicker(gameTrigger,gameOptions);gameTrigger.focus({preventScroll:true})};
themeTrigger.onclick=()=>togglePicker(themeTrigger,themeOptions);taskTrigger.onclick=()=>togglePicker(taskTrigger,taskOptions);
for(const b of queryAll('[data-task]'))b.onclick=()=>{queryOne('#task-value').textContent=b.dataset.task;for(const opt of queryAll('[data-task]'))opt.setAttribute('aria-pressed',String(opt===b));closePicker(taskTrigger,taskOptions);taskTrigger.focus({preventScroll:true})};
queryOne('#save-demo').onclick=()=>{try{localStorage.setItem('zg-gui-demo',JSON.stringify({theme:root.dataset.theme}));feedback.textContent='Демонстрационное оформление сохранено'}catch{feedback.textContent='Сохранение недоступно'}};
queryOne('#fullscreen').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{feedback.textContent='Полноэкранный режим недоступен'}};
queryOne('#secondary-demo').onclick=()=>{feedback.textContent='Пример второстепенной кнопки'};
function rangeFill(el){el.style.setProperty('--fill',100*(Number(el.value)-Number(el.min))/(Number(el.max)-Number(el.min))+'%')}
const levels=['Очень простая','Простая','Средняя','Сложная','Очень сложная'];
for(const id of ['material','pairs']){const el=queryOne('#'+id);rangeFill(el);el.oninput=()=>{rangeFill(el);queryOne('#'+id+'-value').textContent=id==='material'?levels[Number(el.value)-1]:el.value}}
for(const b of queryAll('.chip-remove'))b.onclick=()=>{b.closest('.chip-wrap').hidden=true};
queryOne('.chip.add').onclick=()=>{for(const b of queryAll('.chip-wrap'))b.hidden=false};
function sparks(el){for(let i=0;i<7;i++){const node=document.createElement('i'),a=i*2*Math.PI/7;node.className='spark';node.style.setProperty('--dx',Math.round(Math.cos(a)*76)+'px');node.style.setProperty('--dy',Math.round(Math.sin(a)*49)+'px');el.append(node);node.addEventListener('animationend',()=>node.remove(),{once:true})}}
for(const id of ['spark-button','spark-motion'])queryOne('#'+id).onclick=e=>{sparks(e.currentTarget);feedback.textContent='Пример короткой анимации готовности'};
let openedLimit=null,values={timer:0,lives:0};const limitPop=queryOne('#limit-pop'),limitInput=queryOne('#limit-value'),limitStops={timer:[0,1,2,3,4,5,6,7,8,9,10],lives:[0,3,4,5,6,7,8,9,10]};
function renderLimits(){for(const id of ['timer','lives']){const el=queryOne('#'+id),v=values[id];el.classList.toggle('active',!!v);el.setAttribute('aria-expanded',String(openedLimit===id));queryOne('span',el).textContent=v?id==='timer'?v+' мин.':v+' жизней':id==='timer'?'Без таймера':'Без жизней'}queryOne('#heart-count').textContent=values.lives||''}
function closeLimit(){openedLimit=null;limitPop.hidden=true;renderLimits()}
function openLimit(id){closeFaces();closePicker(themeTrigger,themeOptions);closePicker(taskTrigger,taskOptions);if(openedLimit===id){closeLimit();return}openedLimit=id;limitPop.hidden=false;queryOne('#limit-label').textContent=id==='timer'?'Время на раунд':'Количество жизней';limitInput.max=limitStops[id].length-1;limitInput.value=limitStops[id].indexOf(values[id]);updateLimitOutput();renderLimits()}
function updateLimitOutput(){if(!openedLimit)return;const v=values[openedLimit];queryOne('#limit-output').textContent=v?(openedLimit==='timer'?v+' мин.':v):'Выкл.';rangeFill(limitInput)}
for(const id of ['timer','lives'])queryOne('#'+id).onclick=()=>openLimit(id);
limitInput.oninput=()=>{if(!openedLimit)return;values[openedLimit]=limitStops[openedLimit][Number(limitInput.value)];updateLimitOutput();renderLimits()};renderLimits();
let activeFace=null,closeDelay,raiseDelay;const returns=new WeakMap(),faceValues={pair:'image',center:'image',back:'numbers'};const words=queryAll('.sample-word'),caption=queryOne('.caption-toggle');
function clearDelay(){clearTimeout(closeDelay);clearTimeout(raiseDelay)}
function closeFace(item){if(!item)return;queryOne('.face-pop',item).hidden=true;item.classList.remove('raised');item.classList.add('returning');clearTimeout(returns.get(item));returns.set(item,setTimeout(()=>item.classList.remove('returning'),240));if(activeFace===item)activeFace=null}
function closeFaces(){clearDelay();closeFace(activeFace)}
function openFace(item){clearDelay();closeLimit();closePicker(themeTrigger,themeOptions);closePicker(taskTrigger,taskOptions);if(activeFace&&activeFace!==item)closeFace(activeFace);clearTimeout(returns.get(item));item.classList.remove('returning');activeFace=item;item.classList.add('raised');queryOne('.face-pop',item).hidden=false;for(const b of queryAll('[data-value]',item))b.setAttribute('aria-pressed',String(b.dataset.value===faceValues[item.dataset.face]))}
function closeAll(){closeLimit();closeFaces();closePicker(themeTrigger,themeOptions);closePicker(taskTrigger,taskOptions);closePicker(gameTrigger,gameOptions)}
for(const item of queryAll('.fan-item')){const face=queryOne('.face',item);item.addEventListener('pointerenter',e=>{if(e.pointerType==='touch')return;clearDelay();raiseDelay=setTimeout(()=>openFace(item),160)});item.addEventListener('pointerleave',e=>{if(e.pointerType==='touch')return;clearDelay();closeDelay=setTimeout(()=>{if(activeFace===item)closeFace(item)},160)});face.onclick=()=>{if(activeFace===item&&matchMedia('(hover:none)').matches)closeFace(item);else openFace(item)};for(const b of queryAll('[data-value]',item))b.onclick=()=>{faceValues[item.dataset.face]=b.dataset.value;updateFaces();closeFace(item)}}
const captionOption=queryOne('.caption-option');
function updateFaces(){for(const name of ['pair','center']){const item=queryOne('[data-face='+name+']'),v=faceValues[name],img=queryOne('img',item),word=queryOne('.sample-word',item);item.dataset.renderKind=v==='image'?'picture':v;img.hidden=v==='word';word.hidden=v!=='word';img.classList.toggle('silhouette',v==='silhouette');img.src=v==='outline'?'outline.webp':'../../assets/words/'+(sharedFan.dataset.image||'lisa-20261127.webp')}const mark=queryOne('.back-mark'),v=faceValues.back;queryOne('.back').dataset.renderKind=({numbers:'number',colors:'color',shapes:'shape'})[v];mark.className='back-mark'+(v==='colors'?' color':v==='shapes'?' shape':'');mark.textContent=v==='numbers'?'1':'';updateText()}
function updateText(){const fan=queryOne('.fan'),text=queryOne('#syllables').checked?(fan.dataset.syllables||'ли-са'):(fan.dataset.word||'лиса');for(const w of words)w.textContent=text;const on=caption.getAttribute('aria-pressed')==='true';caption.textContent=on?(fan.dataset.word||'лиса'):'+ подпись';caption.setAttribute('aria-label',on?'Убрать подпись':'Добавить подпись');caption.hidden=faceValues.center!=='image';captionOption.hidden=faceValues.center!=='image';captionOption.setAttribute('aria-pressed',String(on));queryOne('#syllable-setting').hidden=(typeof setupActive!=='undefined'&&setupActive&&!!taskPath.at(-1)?.math)||!(faceValues.pair==='word'||faceValues.center==='word');document.dispatchEvent(new Event('workshop-face-change'))}
caption.onclick=()=>{closeAll();caption.setAttribute('aria-pressed',String(caption.getAttribute('aria-pressed')!=='true'));updateText()};
captionOption.onclick=()=>{caption.setAttribute('aria-pressed',String(caption.getAttribute('aria-pressed')!=='true'));updateText();closeFaces()};
queryOne('#syllables').onchange=updateText;
document.addEventListener('pointerdown',e=>{if(e.target.closest('.setup-game-picker'))return;closePicker(gameTrigger,gameOptions);if(e.target.closest('.theme-picker,.task-picker')){closeLimit();closeFaces();if(e.target.closest('.theme-picker'))closePicker(taskTrigger,taskOptions);else closePicker(themeTrigger,themeOptions)}else if(!e.target.closest('.limit-zone,.fan-item'))closeAll();else if(e.target.closest('.limit-zone'))closeFaces();else if(e.target.closest('.fan-item'))closeLimit()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeAll()});
for(const tab of queryAll('.tabs button[data-tab]'))tab.onclick=()=>{closeAll();for(const t of queryAll('.tabs button[data-tab]'))t.setAttribute('aria-selected',String(t===tab));for(const p of queryAll('.page'))p.hidden=p.id!==tab.dataset.tab;const p=queryOne('#'+tab.dataset.tab);p.classList.remove('turn');void p.offsetWidth;p.classList.add('turn');queryOne('#page-title').textContent=({'motion':'Анимации интерфейса','card-gallery':'Карточки и рубашки','components':'Элементы интерфейса','setup':'Мемори'})[tab.dataset.tab];queryOne('#page-description').textContent=({'motion':'Мягкое движение · без пересчёта материала','card-gallery':'Plotcaster · четыре равных уголка · свободный центр','components':'Единая бумажная поверхность · программные компоненты','setup':''})[tab.dataset.tab];document.dispatchEvent(new CustomEvent('workshop-tab',{detail:tab.dataset.tab}))};

// A single outline for the active tab and album; no horizontal segment
// exists across the open mouth. Preserve normal DOM layout and focus.
const studio=queryOne('.studio'), album=queryOne('.album'), tabs=queryOne('.tabs');
const skin=document.createElementNS('http://www.w3.org/2000/svg','svg');
skin.id='connected-frame';skin.setAttribute('aria-hidden','true');
studio.prepend(skin);
function joinedOutline(a,t,ar,tr){
 const [l,y,r,b]=a,[tl,ty,rr]=t;
 ar=Math.max(2,Math.min(ar,tl-l,r-rr,(b-y)/2));
 tr=Math.max(2,Math.min(tr,(rr-tl)/2,(y-ty)/2));
 return `M ${l+ar} ${y} H ${tl} V ${ty+tr} Q ${tl} ${ty} ${tl+tr} ${ty} H ${rr-tr} Q ${rr} ${ty} ${rr} ${ty+tr} V ${y} H ${r-ar} Q ${r} ${y} ${r} ${y+ar} V ${b-ar} Q ${r} ${b} ${r-ar} ${b} H ${l+ar} Q ${l} ${b} ${l} ${b-ar} V ${y+ar} Q ${l} ${y} ${l+ar} ${y} Z`;
}
function openTabPath(l,y,r,b,rad){return `M ${l} ${b} V ${y+rad} Q ${l} ${y} ${l+rad} ${y} H ${r-rad} Q ${r} ${y} ${r} ${y+rad} V ${b}`}
function roundedOutline(a,r){const [l,t,rr,b]=a;r=Math.max(0,Math.min(r,(rr-l)/2,(b-t)/2));return `M ${l+r} ${t} H ${rr-r} Q ${rr} ${t} ${rr} ${t+r} V ${b-r} Q ${rr} ${b} ${rr-r} ${b} H ${l+r} Q ${l} ${b} ${l} ${b-r} V ${t+r} Q ${l} ${t} ${l+r} ${t} Z`}
function updateConnectedFrame(){
 const active=queryOne('.tabs button[aria-selected=true]');if(!active)return;
 const s=studio.getBoundingClientRect(),a=album.getBoundingClientRect(),t=active.getBoundingClientRect(),style=getComputedStyle(album),rim=parseFloat(style.getPropertyValue('--rim-size'))+2;
 const standalone=active.dataset.tab==='setup';if(!a.width||(!standalone&&!t.width))return;
 const A=[a.left-s.left+1,a.top-s.top+1,a.right-s.left-1,a.bottom-s.top-1],T=[t.left-s.left+1,t.top-s.top+1,t.right-s.left-1],ar=parseFloat(style.borderTopLeftRadius),tr=parseFloat(getComputedStyle(active).borderTopLeftRadius);
 const innerA=[A[0]+rim-1,A[1]+rim-1,A[2]-rim+1,A[3]-rim+1],innerT=[T[0]+rim-1,T[1]+rim-1,T[2]-rim+1];
 const tabRadius=standalone?0:Math.min(tr,(A[1]-T[1])/2),innerRadius=Math.max(4,tabRadius-rim+1);
 const gameRect=standalone?queryOne('#setup-game-trigger').getBoundingClientRect():null;
 const G=gameRect?[gameRect.left-s.left+1,gameRect.top-s.top+1,gameRect.right-s.left-1]:null;
 const joinedGame=false; // Approved medallion overlaps a continuous window rim.
 const gr=joinedGame?Math.min(18,(A[1]-G[1])/2):0;
 const shell=standalone?(joinedGame?joinedOutline(A,G,ar,gr):roundedOutline(A,ar)):joinedOutline(A,T,ar,tabRadius),inner=standalone?(joinedGame?joinedOutline(innerA,[G[0]+rim-1,G[1]+rim-1,G[2]-rim+1],Math.max(5,ar-rim),Math.max(4,gr-rim+1)):roundedOutline(innerA,Math.max(5,ar-rim))):joinedOutline(innerA,innerT,Math.max(5,ar-rim),innerRadius);
 const inactive=standalone?'':queryAll('.tabs button').filter(b=>b!==active).map(b=>{const r=b.getBoundingClientRect(),l=r.left-s.left+1,y=r.top-s.top+1,rr=r.right-s.left-1,bt=A[1]+1;const d=openTabPath(l,y,rr,bt,tabRadius),inside=openTabPath(l+rim-1,y+rim-1,rr-rim+1,bt,innerRadius);return `<g class="inactive-tab" data-bookmark="${b.dataset.tab}" data-radius="${tabRadius}"><path d="${d}" class="tab-shell"/><path d="${d}" class="tab-wood"/><path d="${inside}" class="tab-paper"/><path d="${inside}" class="tab-paper-grain"/></g>`}).join('');
 const highlightA=[A[0]+2,A[1]+2,A[2]-2,A[3]-2];const hi=standalone?(joinedGame?joinedOutline(highlightA,[G[0]+2,G[1]+2,G[2]-2],ar-2,Math.max(2,gr-2)):roundedOutline(highlightA,ar-2)):joinedOutline(highlightA,[T[0]+2,T[1]+2,T[2]-2],ar-2,tr-2);
 skin.dataset.activeTab=active.dataset.tab;skin.dataset.tabRadius=String(tabRadius);
 skin.setAttribute('viewBox',`0 0 ${s.width} ${s.height}`);
 skin.innerHTML=`<defs>
 <linearGradient id="workshop-frame-gradient" x1="0%" y1="0%" x2="70%" y2="100%"><stop class="frame-stop-light" offset="0%"/><stop class="frame-stop-mid" offset="38%"/><stop class="frame-stop-light" offset="68%"/><stop class="frame-stop-mid" offset="100%"/></linearGradient>
 <radialGradient id="workshop-paper-light" cx="18%" cy="8%" r="75%"><stop offset="0%" stop-color="#fff" stop-opacity=".27"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>
 <linearGradient id="workshop-paper-shadow" x1="0%" y1="0%" x2="90%" y2="100%"><stop offset="35%" stop-color="#4d3316" stop-opacity="0"/><stop offset="100%" stop-color="#4d3316" stop-opacity=".08"/></linearGradient>
 <clipPath id="workshop-paper-clip"><path d="${inner}"/></clipPath>
 <clipPath id="workshop-shell-clip"><path d="${shell}"/></clipPath>
 <pattern id="window-paper-grain" patternUnits="userSpaceOnUse" width="390" height="390"><image href="paper-relief.webp" width="390" height="390"/></pattern>
 <pattern id="window-wood-grain" patternUnits="userSpaceOnUse" width="640" height="160"><image href="window-wood.webp" width="640" height="160"/></pattern>
 <filter id="workshop-shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="7" stdDeviation="8" flood-color="#292015" flood-opacity=".22"/></filter></defs>
 <path class="depth" d="${shell}" transform="translate(0 4)" filter="url(#workshop-shadow)"/>
 <path class="shell" d="${shell}"/><path class="wood-surface" d="${shell}" clip-path="url(#workshop-shell-clip)"/><path class="rim-highlight" d="${hi}"/>
 <path class="paper-base" d="${inner}"/>
 <g clip-path="url(#workshop-paper-clip)"><path class="paper-light" d="${inner}"/><path class="paper-shadow" d="${inner}"/>
 <image href="paper-relief.webp" x="${innerA[0]}" y="${innerA[1]}" width="${innerA[2]-innerA[0]}" height="${innerA[3]-innerA[1]}" preserveAspectRatio="xMidYMid slice" class="menu-paper-sheet"/>
 </g>${inactive}</svg>`;
 studio.dataset.connectedFrame='';
}
const scheduleSkin=()=>requestAnimationFrame(updateConnectedFrame);
new ResizeObserver(scheduleSkin).observe(studio);
new ResizeObserver(scheduleSkin).observe(album);
new ResizeObserver(scheduleSkin).observe(tabs);
document.addEventListener('workshop-tab',scheduleSkin);
document.fonts.ready.then(scheduleSkin);
scheduleSkin();

// A fully interactive layout prototype. Reuse the existing DOM fan and limit controls.
const setup=queryOne('#setup'), setupMain=queryOne('#setup-main'), setupFooter=queryOne('#setup-footer'), sharedFan=queryOne('.fan'), sharedSyll=queryOne('#syllable-setting'), sharedLimits=queryOne('.limit-zone'), sharedFooter=queryOne('.album>footer'), motionSlot=queryOne('#motion-fan-slot'), motionCopy=queryOne('.motion-copy');
const examples=[
 ['лиса','ли-са','lisa-20261127.webp','wild'],['волк','волк','волк.webp','wild'],['заяц','за-яц','заяц.webp','wild'],['белка','бел-ка','белка.webp','wild'],['лось','лось','los.webp','wild'],['медведь','мед-ведь','медведь.webp','wild'],['барсук','бар-сук','barsuk-20261115.webp','wild'],['енот','е-нот','enot-20261115.webp','wild'],['кот','кот','kot.webp','home'],['собака','со-ба-ка','sobaka.webp','home'],['рак','рак','rak.webp','other'],['рыба','ры-ба','ryba.webp','other'],['роза','ро-за','roza.webp','other'],['ракета','ра-ке-та','raketa.webp','other'],['дом','дом','dom-20261204.webp','other'],['груша','гру-ша','grusha.webp','other'],['тигр','тигр','tigr.webp','wild'],['ворона','во-ро-на','vorona.webp','bird'],['воробей','во-ро-бей','vorobey.webp','bird']
].map(([word,syllables,image,tag])=>({word,syllables,image,tag}));
const relationNames=[['Ознакомление и закрепление','learn'],['Животное — детёныш','young'],['Животное — место обитания','habitat'],['Животное — питание','food']];
const animalTopic=(name,tag,image)=>({name,image,children:relationNames.map(([name,relation])=>({name,tag,relation,image:relation==='young'&&tag==='home'?'kotenok-pack77.webp':relation==='habitat'?'nora.webp':image}))});
let setupTree=[];
function mapCatalogNode(node,game){const image=node.picture?.image?.src?.split('/').pop(),p=node.preset,l=p?.learning;const allowed=game!=='sudoku'||!p||['any','lexical','reading','automation','differentiation','structure'].includes(l?.mode);const children=(node.children||[]).map(n=>mapCatalogNode(n,game)).filter(n=>game!=='sudoku'||n.preset||n.children?.length);return {id:node.id,name:node.title,image,pictureLabel:node.picture?.label,children:children.length?children:undefined,preset:allowed?p:undefined,unavailableReason:allowed?node.unavailableReason:'Недоступно в судоку',topic:node.topic,math:l?.mode==='math',sound:l?.sounds?.[0]};}
let catalogLoadedFor='',catalogRequest=0,catalogPending='',catalogCache=new Map(),catalogPresets=[];
async function packedJson(path){if(typeof DecompressionStream!=='undefined'){try{const r=await fetch(path+'.gz',{cache:'no-cache'});if(r.ok&&r.body)return await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()}catch{}}const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
async function loadTaskCatalog(game,initial=false){
 if(catalogLoadedFor===game||catalogPending===game)return;
 const token=++catalogRequest;catalogPending=game;catalogLoadedFor='';setupTree=[];taskPath=[];drawerPath=[];selectedCatalogTasks.clear();resetMaterial();selectedWords=[];realPool=[];materialKey='';materialRequest++;drawerList.replaceChildren();
 queryOne('#setup-task-name').textContent='Учебная задача';queryOne('#setup-task-path').textContent='Загрузка каталога…';queryOne('#setup-word-chips').replaceChildren();queryOne('#setup-play').disabled=true;renderDrawer();
 try{
  // Sudoku uses the common canonical vocabulary/reading tree, not maze exercises.
  const source=game==='sudoku'?'maze':game;
  let data=catalogCache.get(source);
  if(!data){data=await packedJson('../../task-catalogs/'+source+'.json');if(!data.tree)throw Error('invalid catalog');catalogCache.set(source,data)}
  if(token!==catalogRequest)return;
  setupTree=mapCatalogNode(data.tree,game).children||[];catalogPresets=data.presets||[];catalogLoadedFor=game;drawerList.replaceChildren();
  const walk=(nodes,trail=[])=>{for(const n of nodes||[]){const next=[...trail,n];if(n.preset&&!n.unavailableReason&&!n.children?.length)return next;const child=walk(n.children,next);if(child)return child}return null};
  const generic=(nodes,trail=[])=>{for(const n of nodes||[]){const next=[...trail,n];if(n.preset?.id==='setup:lexical'&&!n.unavailableReason&&!n.children?.length)return next;const child=generic(n.children,next);if(child)return child}return null};taskPath=generic(setupTree)||walk(setupTree)||[];drawerPath=[];renderDrawer();if(taskPath.length){resetMaterial();applyTaskPresentation();refreshMaterial(true)}else queryOne('#setup-task-path').textContent='Нет доступных задач';
 }catch(e){if(token!==catalogRequest)return;queryOne('#setup-task-path').textContent='Каталог задач недоступен';drawerList.replaceChildren();const retry=document.createElement('button');retry.className='button';retry.textContent='Повторить загрузку';retry.onclick=()=>loadTaskCatalog(game);drawerList.append(retry)}
 finally{if(token===catalogRequest)catalogPending=''}
}
let taskPath=[],drawerPath=[],selectedCatalogTasks=new Map(),manual=null,selectedWords=[],excluded=new Set(),shuffled=false,previewWord=examples[0],setupActive=false;
const drawer=queryOne('#setup-drawer'),drawerList=queryOne('#setup-drawer-list'),drawerTrigger=queryOne('#setup-task-trigger'),taskSearch=queryOne('#setup-task-search');
let realPool=[],materialWorker=null,materialRequest=0,materialKey='',materialPending=false,materialError='',materialTimer=0,materialResponseTimer=0;
const taskPool=()=>realPool;
function activePresets(){const p=taskPath.at(-1)?.preset;if(!p)return [];const all=[...selectedCatalogTasks.values()].map(x=>x.node.preset).filter(Boolean);if(!all.length)return [p];if(all.length===1)return all;const compatible=all.every(x=>x.kind==='topic'&&x.learning.mode===all[0].learning.mode&&JSON.stringify(x.learning.contentKinds)===JSON.stringify(all[0].learning.contentKinds)&&!!x.learning.categoryPathsExact===!!all[0].learning.categoryPathsExact);return compatible?all:[p]}
function requestMaterial(){
 if(!setupActive||!taskPath.length)return;
 const presets=activePresets(),p=presets[0];if(!p)return;
 const [min,max]=readDual('setup-length'),[syllMin,syllMax]=readDual('setup-syll'),[from,to]=readDual('setup-math'),level=+queryOne('#setup-material-level').value,pos=+queryOne('#setup-pos').value;
 const options={presets,level,min,max,syllMin,syllMax,from,to,pos,sounds:queryOne('#workshop-sound')?.value||'',presentation:p.presentation};
 const key=JSON.stringify(options);if(key===materialKey)return;
 materialKey=key;materialPending=true;materialError='';realPool=[];selectedWords=[];manual=null;excluded.clear();
 const id=++materialRequest;clearTimeout(materialTimer);clearTimeout(materialResponseTimer);queryOne('#setup-play').disabled=true;
 materialTimer=setTimeout(()=>{
  try{
   if(!materialWorker){
    materialWorker=new Worker(new URL('./material-worker.js?v=canonical-20261214',location.href),{type:'module'});
    materialWorker.onmessage=e=>{if(e.data.id!==materialRequest)return;clearTimeout(materialResponseTimer);materialPending=false;materialError=e.data.error||'';realPool=e.data.rows||[];selectedWords=[];refreshMaterial(true)};
    materialWorker.onerror=()=>{clearTimeout(materialResponseTimer);materialWorker?.terminate();materialWorker=null;materialPending=false;materialError='Не удалось загрузить игровой генератор. Нажмите повторить.';refreshMaterial(false)};
   }
   materialWorker.postMessage({id,url:new URL('../../library.json',location.href).href,...options});
   materialResponseTimer=setTimeout(()=>{if(id!==materialRequest||!materialPending)return;materialWorker?.terminate();materialWorker=null;materialPending=false;materialError='Генератор не ответил. Нажмите повторить.';refreshMaterial(false)},45000);
  }catch{materialPending=false;materialError='Игровой генератор недоступен. Нажмите повторить.';refreshMaterial(false)}
 },100);
}
const resetMaterial=()=>{manual=null;excluded.clear();shuffled=false};
const navSlot=queryOne('#setup-nav-slot'),bar=queryOne('.bar'),themePicker=queryOne('.theme-picker'),topline=queryOne('.topline'),barLeft=queryOne('.bar-side'),barRight=queryOne('.bar-side.end');
const themeSlot=queryOne('#setup-theme-slot');
// Preserve parent rows while expanding descendants in the same workspace.
let drawerHover;
function catalogKey(path){return path.at(-1)?.id||path.map(n=>n.name).join(' / ')}
function selectableLeaves(node,path){const next=path.at(-1)===node?path:[...path,node];if(node.unavailableReason)return[];return node.preset?[{node,path:next}]:node.children?.length?node.children.flatMap(child=>selectableLeaves(child,next)):[]}
function selectedState(node,path){const leaves=selectableLeaves(node,path),count=leaves.filter(x=>selectedCatalogTasks.has(catalogKey(x.path))).length;return count===0?'false':count===leaves.length?'true':'mixed'}
function renderSelectedTaskSummary(){let summary=queryOne('#setup-selected-tasks');if(!summary){summary=document.createElement('div');summary.id='setup-selected-tasks';summary.className='selected-task-summary';queryOne('#setup-drawer-crumb').after(summary)}summary.replaceChildren();if(!selectedCatalogTasks.size){summary.textContent='Выберите одну или несколько категорий';return}const count=document.createElement('span');count.className='selected-task-count';count.textContent='Выбрано: '+selectedCatalogTasks.size;summary.append(count);for(const [key,item] of selectedCatalogTasks){const chip=document.createElement('span');chip.className='selected-task-chip';chip.textContent=item.path.at(-1).name;const remove=document.createElement('button');remove.type='button';remove.setAttribute('aria-label','Убрать '+item.path.at(-1).name);remove.textContent='×';remove.onclick=()=>{selectedCatalogTasks.delete(key);const chosen=[...selectedCatalogTasks.values()];if(chosen.length){taskPath=chosen[0].path;applyTaskPresentation()}materialKey='';refreshMaterial(true);renderDrawer()};chip.append(remove);summary.append(chip)}}
function renderDrawer(){
 const q=taskSearch.value.trim().toLocaleLowerCase('ru');
 queryOne('#setup-drawer-title').textContent='Учебная задача';
 queryOne('#setup-drawer-back').disabled=!drawerPath.length;
 queryOne('#setup-drawer-crumb').textContent=drawerPath.map(x=>x.name).join(' › ')||'Все категории';
 const flat=(arr,path=[])=>arr.flatMap(n=>[...(n.preset?[{node:n,path:[...path,n]}]:[]),...flat(n.children||[],[...path,n])]);
 const groups=q?[{nodes:flat(setupTree).filter(x=>x.path.some(n=>n.name.toLocaleLowerCase('ru').includes(q))).slice(0,80),prefix:[],search:q}]:Array.from({length:drawerPath.length+1},(_,i)=>{const prefix=drawerPath.slice(0,i);return {prefix,search:'',nodes:(prefix.at(-1)?.children||setupTree).map(node=>({node,path:[...prefix,node]}))}});
 const existing=[...drawerList.children];
 for(let depth=0;depth<groups.length;depth++){
  const group=groups[depth],key=JSON.stringify([catalogRequest,catalogLoadedFor,group.search,group.prefix.map(n=>n.id),group.nodes.map(x=>x.node.id)]);
  let row=existing[depth];
  if(!row||row.dataset.key!==key){
   row=document.createElement('section');row.className='drawer-level';row.dataset.key=key;
   const grid=document.createElement('div');grid.className='drawer-level-grid';grid.style.setProperty('--choices',String(Math.max(1,Math.min(5,group.nodes.length))));
   if(depth&&!q){const label=document.createElement('div');label.className='drawer-level-title';label.textContent=group.prefix.at(-1).name;row.append(label)}
   if(!group.nodes.length){const p=document.createElement('p');p.className='hint';p.textContent=catalogPending?'Загружаем учебные задачи…':'Ничего не найдено';grid.append(p)}
   for(const {node,path} of group.nodes){
    const item=document.createElement('div');item.className='drawer-choice-row';
    const check=document.createElement('button');check.type='button';check.className='drawer-select';check.setAttribute('role','checkbox');check.setAttribute('aria-checked',selectedState(node,path));check.setAttribute('aria-label','Выбрать '+path.map(x=>x.name).join(' · '));check.disabled=!selectableLeaves(node,path).length;check.textContent=selectedState(node,path)==='true'?'✓':selectedState(node,path)==='mixed'?'−':'';
    check.onclick=e=>{e.stopPropagation();const leaves=selectableLeaves(node,path),all=leaves.length&&leaves.every(x=>selectedCatalogTasks.has(catalogKey(x.path)));for(const leaf of leaves){const k=catalogKey(leaf.path);if(all)selectedCatalogTasks.delete(k);else selectedCatalogTasks.set(k,leaf)}const chosen=[...selectedCatalogTasks.values()];if(chosen.length){taskPath=chosen[0].path;applyTaskPresentation()}resetMaterial();materialKey='';refreshMaterial(true);renderDrawer()};
    const b=document.createElement('button');b.type='button';b.className='drawer-choice';b.dataset.node=node.name;b.dataset.path=catalogKey(path);const art=document.createElement('span');art.className='drawer-art';
    if(node.image){const img=document.createElement('img');img.src='../../assets/words/'+node.image;img.alt='';art.append(img)}else{art.textContent=node.symbol||'✦';art.classList.add('drawer-symbol')}
    const title=document.createElement('span');title.className='drawer-label';title.textContent=q?path.map(n=>n.name).join(' · '):node.name;b.append(art,title);
    if(node.children?.length&&!q){const more=document.createElement('span');more.className='drawer-more';more.textContent='›';b.append(more);const expand=()=>{if(catalogKey(drawerPath)===catalogKey(path))return;drawerPath=path;taskSearch.value='';renderDrawer();if(matchMedia('(hover:none)').matches)drawerList.lastElementChild?.scrollIntoView({block:'nearest',behavior:'smooth'})};b.onclick=expand;b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){clearTimeout(drawerHover);drawerHover=setTimeout(expand,180)}});b.addEventListener('pointerleave',()=>clearTimeout(drawerHover))}
    else {b.disabled=!!node.unavailableReason||!node.preset;b.title=node.unavailableReason||'';b.onclick=()=>{if(node.unavailableReason||!node.preset)return;selectedCatalogTasks.clear();taskPath=path;resetMaterial();applyTaskPresentation();materialKey='';refreshMaterial(true);closeDrawer()}}
    item.append(check,b);grid.append(item)
   }
   row.append(grid);if(existing[depth])drawerList.replaceChild(row,existing[depth]);else drawerList.append(row);
  }
  for(const item of row.querySelectorAll('.drawer-choice-row')){const b=item.querySelector('.drawer-choice'),check=item.querySelector('.drawer-select'),match=group.nodes.find(x=>catalogKey(x.path)===b.dataset.path);if(match){const state=selectedState(match.node,match.path);check.setAttribute('aria-checked',state);check.textContent=state==='true'?'✓':state==='mixed'?'−':'';b.setAttribute('aria-pressed',String(match.node.children?.length?drawerPath[depth]===match.node:taskPath.includes(match.node)))}}
 }
 while(drawerList.children.length>groups.length)drawerList.lastElementChild.remove();
 renderSelectedTaskSummary()
}
function applyTaskPresentation(){const p=taskPath.at(-1)?.preset;if(!p)return;faceValues.center=p.presentation==='words'?'word':'image';faceValues.pair=p.presentation==='words'?'word':'image';updateFaces()}
function openDrawer(){if(!setupActive)return;closeAll();closeMaterial();if(!setupMain.classList.contains('drawer-open')){drawerPath=[];setupMain.classList.add('drawer-open');drawer.inert=false;drawer.setAttribute('aria-hidden','false');drawerTrigger.setAttribute('aria-expanded','true')}drawerList.scrollTop=0;renderDrawer()}
function closeDrawer(){clearTimeout(drawerHover);setupMain.classList.remove('drawer-open');drawer.inert=true;drawer.setAttribute('aria-hidden','true');drawerTrigger.setAttribute('aria-expanded','false')}
drawerTrigger.onclick=openDrawer;
drawerTrigger.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')openDrawer()});
taskSearch.onfocus=openDrawer;taskSearch.oninput=()=>{openDrawer();renderDrawer();drawerList.scrollTop=0};
queryOne('#setup-drawer-back').onclick=()=>{drawerPath.pop();taskSearch.value='';renderDrawer();drawerList.scrollTop=0};
queryOne('#setup-drawer-close').onclick=closeDrawer;
const materialPop=queryOne('#setup-material-pop'),materialTrigger=queryOne('#setup-choose-material');
function closeMaterial(){materialPop.hidden=true;materialTrigger.setAttribute('aria-expanded','false')}
function setPreview(w){previewWord=w||{word:'',syllables:''};if(setupActive){sharedFan.dataset.word=previewWord.word;sharedFan.dataset.syllables=previewWord.syllables;if(previewWord.image)sharedFan.dataset.image=previewWord.image;else delete sharedFan.dataset.image;updateFaces()}}
function readDual(id){return queryAll('#'+id+' input').map(x=>Number(x.value))}
function refreshMaterial(changePreview=false){
 if(!taskPath.length)return;
 const leaf=taskPath.at(-1),[lo,hi]=readDual('setup-length'),[sl,sh]=readDual('setup-syll'),pos=Number(queryOne('#setup-pos').value);
 queryOne('#setup-task-name').textContent=taskPath[0].name;queryOne('#setup-task-path').textContent=selectedCatalogTasks.size>1?'Выбрано задач: '+selectedCatalogTasks.size:taskPath.slice(1).map(n=>n.name).join(' · ');
 const lm=leaf.preset?.learning;const needsSound=['automation','differentiation'].includes(lm?.mode);const soundRow=queryOne('#workshop-sound-row');soundRow.hidden=!needsSound;if(needsSound&&soundRow.dataset.task!==leaf.id){soundRow.dataset.task=leaf.id;const select=queryOne('#workshop-sound');select.replaceChildren(...[...new Set(catalogPresets.filter(p=>p.kind==='phonetic'&&p.learning.mode==='automation').flatMap(p=>p.learning.sounds||[]))].map(s=>new Option(s.toUpperCase(),s)));select.value=lm.sounds?.[0]||select.options[0]?.value||''}queryOne('#setup-position').hidden=!needsSound;queryOne('#setup-word-filters').hidden=!!leaf.math||lm?.contentKinds?.includes('letters')||lm?.mode==='exercise';queryOne('#setup-math-filters').hidden=!leaf.math;requestMaterial();
 const auto=taskPool();
 const available=auto.filter(w=>!excluded.has(w.word));const target=Math.min(+queryOne('#setup-pairs').value,available.length);
 if(shuffled){for(let i=available.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[available[i],available[j]]=[available[j],available[i]]}shuffled=false;selectedWords=manual===null?available.slice(0,target):taskPool().filter(w=>manual.has(w.word))}
 else if(manual===null){const kept=selectedWords.filter(w=>available.some(v=>v.word===w.word)).slice(0,target);selectedWords=[...kept,...available.filter(w=>!kept.some(v=>v.word===w.word))].slice(0,target)}
 else selectedWords=taskPool().filter(w=>manual.has(w.word));
 queryOne('#setup-auto').hidden=manual===null;queryOne('#setup-material-count').textContent='Демонстрационные примеры: '+selectedWords.length;queryOne('#setup-word-chips').title='Образцы для оформления; итоговая выборка создаётся игровым генератором';
 const chips=queryOne('#setup-word-chips');chips.replaceChildren();for(const w of selectedWords){const wrap=document.createElement('span');wrap.className='setup-word-wrap';const label=document.createElement('span');label.className='chip setup-word';label.textContent=w.word;const remove=document.createElement('button');remove.type='button';remove.className='cancel-dot setup-word-remove';remove.setAttribute('aria-label','Заменить '+w.word);const icon=document.createElement('span');icon.className='repo-icon';icon.style.setProperty('--icon',"url('../../assets/icons-new/cross.svg')");remove.append(icon);remove.onclick=()=>{excluded.add(w.word);if(manual!==null){manual.delete(w.word);const next=available.find(v=>!manual.has(v.word)&&!excluded.has(v.word));if(next)manual.add(next.word)}refreshMaterial()};wrap.append(label,remove);chips.append(wrap)}
 if(!selectedWords.length){const msg=document.createElement('span');msg.className='hint';msg.textContent=materialPending?'Подбираем материал…':materialError||'Нет подходящего материала';chips.append(msg);if(materialError){const retry=document.createElement('button');retry.type='button';retry.className='button';retry.textContent='Повторить';retry.onclick=()=>{materialKey='';refreshMaterial(true)};chips.append(retry)}}
 queryOne('#setup-play').disabled=materialPending||!!materialError||selectedWords.length<3||leaf.preset?.learning.mode==='exercise'||!!(leaf.relation&&leaf.relation!=='learn');queryOne('#setup-play').title=leaf.relation&&leaf.relation!=='learn'?'Для этого вида задания пока доступен только макет':'';
 if(changePreview||!sharedFan.dataset.word||!selectedWords.some(w=>w.word===previewWord.word)){const first=selectedWords[0]||auto[0];if(!first||!first.image){faceValues.center='word';faceValues.pair='word'}setPreview(first||{word:materialPending?'…':'—',syllables:materialPending?'…':'—'})}
 if(!materialPop.hidden)renderWordList();
}
function renderWordList(){const list=queryOne('#setup-word-list'),q=queryOne('#setup-word-search').value.trim().toLocaleLowerCase('ru');list.replaceChildren();for(const w of taskPool().filter(w=>w.word.includes(q)).sort((a,b)=>Number(selectedWords.some(v=>v.word===b.word))-Number(selectedWords.some(v=>v.word===a.word)))){const label=document.createElement('label');label.className='check';const check=document.createElement('input');check.type='checkbox';check.checked=selectedWords.some(v=>v.word===w.word);check.onchange=()=>{if(manual===null)manual=new Set(selectedWords.map(x=>x.word));check.checked?manual.add(w.word):manual.delete(w.word);refreshMaterial()};label.append(check,document.createTextNode(w.word));list.append(label)}}
materialTrigger.onclick=()=>{if(!materialPop.hidden){closeMaterial();return}closeDrawer();closeAll();materialPop.hidden=false;materialTrigger.setAttribute('aria-expanded','true');queryOne('#setup-word-search').value='';renderWordList()};
queryOne('#setup-material-done').onclick=closeMaterial;queryOne('#setup-word-search').oninput=renderWordList;queryOne('#setup-auto').onclick=()=>{resetMaterial();refreshMaterial()};queryOne('#setup-shuffle').onclick=()=>{resetMaterial();shuffled=true;refreshMaterial();queryOne('#setup-word-chips').animate([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:220})};
for(const [id,out,suffix] of [['setup-length','setup-length-out',' букв'],['setup-syll','setup-syll-out',''],['setup-math','setup-math-out','']]){const el=queryOne('#'+id),[low,high]=queryAll('input',el);const update=(target)=>{if(+low.value>+high.value){if(target===low)low.value=high.value;else high.value=low.value}const pct=v=>(v-low.min)/(low.max-low.min)*100+'%';el.style.setProperty('--lo',pct(+low.value));el.style.setProperty('--hi',pct(+high.value));queryOne('#'+out).textContent=low.value+'–'+high.value+suffix;if(setupActive){resetMaterial();refreshMaterial()}};low.oninput=()=>update(low);high.oninput=()=>update(high);update()}
for(const [id,out,format] of [['setup-game-level','setup-game-level-out',v=>[...levels,'Случайная'][v-1]],['setup-material-level','setup-material-level-out',v=>[...levels,'Любая'][v-1]],['setup-pairs','setup-pairs-out',v=>v],['setup-rounds','setup-rounds-out',v=>v],['setup-pos','setup-pos-out',v=>['Любая','Начало','Середина','Конец'][v]]]){const el=queryOne('#'+id);const update=()=>{rangeFill(el);queryOne('#'+out).textContent=format(+el.value);if((id==='setup-pos'||id==='setup-material-level')&&setupActive&&taskPath.length){resetMaterial();refreshMaterial(true)}if(id==='setup-pairs'){queryOne('#setup-game-level').setAttribute('aria-description','Количество пар '+el.value);if(setupActive&&taskPath.length)refreshMaterial()}};el.oninput=update;update()}
queryOne('#setup-game-level').addEventListener('input',()=>{if(previewGame!==0)return;const p=queryOne('#setup-pairs');const v=+queryOne('#setup-game-level').value;p.value=[3,4,6,8,10][v===6?Math.floor(Math.random()*5):v-1];p.dispatchEvent(new Event('input'))});
document.addEventListener('workshop-tab',e=>{
 const active=e.detail==='setup';if(active){setupActive=true;queryOne('.setup-header-title').hidden=false;bar.append(navSlot);navSlot.hidden=false;navSlot.append(...barLeft.children,...barRight.children);themeSlot.append(themePicker);queryOne('#setup-fan-slot').append(sharedFan);queryOne('#setup-syllable-slot').append(sharedSyll);queryOne('#setup-limits').append(sharedLimits);setupFooter.hidden=false;queryOne('.footer-copy').hidden=true;if(taskPath.length)refreshMaterial(true);setup.dataset.entered='true'}
 else if(setupActive){setupActive=false;queryOne('.setup-header-title').hidden=true;topline.append(navSlot);barLeft.append(queryOne('#save-demo').previousElementSibling,queryOne('#save-demo'));barRight.append(queryOne('#fullscreen'));topline.insertBefore(themePicker,navSlot);navSlot.hidden=true;closeDrawer();closeMaterial();motionSlot.prepend(sharedFan);motionCopy.insertBefore(sharedSyll,queryOne('#spark-motion'));sharedFooter.append(sharedLimits);setupFooter.hidden=true;queryOne('.footer-copy').hidden=false;for(const k of ['word','syllables','image'])delete sharedFan.dataset[k];updateText()}
});
document.addEventListener('pointerdown',e=>{if(!setupActive)return;if(!e.target.closest('.setup-task-wrap,.setup-drawer'))closeDrawer();if(!e.target.closest('.setup-material'))closeMaterial()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeDrawer();closeMaterial()}});
queryOne('#setup-play').onclick=()=>{closeDrawer();closeMaterial();closeAll();const count=Math.min(+queryOne('#setup-pairs').value,selectedWords.length);document.dispatchEvent(new CustomEvent('workshop-demo-round',{detail:{words:selectedWords.slice(0,count),requested:+queryOne('#setup-pairs').value,peek:queryOne('#setup-peek').checked?3:0,rounds:+queryOne('#setup-rounds').value,math:!!taskPath.at(-1).math,syllables:queryOne('#syllables').checked,pair:faceValues.pair,center:faceValues.center,back:faceValues.back,caption:caption.getAttribute('aria-pressed')==='true'}}))};

// Separate game-specific scenes. No memory fan outside memory.
let previewGame=0;
const gameModes=['memory','conveyor','sorting','matching','transformations','maze','sudoku'];
const gameExtra=document.createElement('div');gameExtra.className='setup-game-extra zg-scenes';
const previewScene=document.createElement('div');previewScene.className='zg-scene';
const previewControls=document.createElement('div');previewControls.className='zg-scene-controls';
gameExtra.append(previewScene,previewControls);
const pairInput=queryOne('#setup-pairs'),pairRow=pairInput.closest('.range-row'),roundRow=queryOne('#setup-rounds').closest('.range-row'),peekRow=queryOne('#setup-peek').closest('label'),pairLabel=pairRow.querySelector('label');
const rules=queryOne('.setup-rules-panel'),extraRules=document.createElement('div');extraRules.className='zg-extra-rules';rules.insertBefore(extraRules,queryOne('#setup-limits'));
const groupMeaning=document.createElement('div');groupMeaning.className='zg-group-meaning';queryOne('.setup-left').append(groupMeaning);
const settings={};const getState=mode=>settings[mode]||(settings[mode]={count:mode==='sorting'?2:6,view:'image',groups:[],mazeSize:'7x4',mazeMode:'arrows',navigation:'sequential',direction:'arrows',sudokuSize:4,speed:3,stop:true,check:'instant',display:'all',transformation:'small',pairView:'word',pairCount:4});
let animation=null,animationEpoch=0,sceneSignature='',lastPreset='';
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const button=(txt,fn,cls='button')=>{const b=el('button',cls,txt);b.type='button';b.onclick=fn;return b};
function range(label,min,max,value,change){const wrap=el('label','zg-range'),head=el('span','zg-range-head',label),out=el('output','',String(value)),input=el('input');input.type='range';input.min=min;input.max=max;input.value=value;input.setAttribute('aria-label',label);head.append(out);wrap.append(head,input);rangeFill(input);input.oninput=()=>{rangeFill(input);out.textContent=input.value;change(+input.value)};return wrap}
function choice(label,opts,value,change){const w=el('label','zg-choice',label),s=el('select');s.setAttribute('aria-label',label);for(const [v,t] of opts){const o=el('option','',t);o.value=v;s.append(o)}s.value=value;s.onchange=()=>change(s.value);w.append(s);return w}
function check(label,value,change){const w=el('label','zg-check'),i=el('input');i.type='checkbox';i.checked=value;i.onchange=()=>change(i.checked);w.append(i,document.createTextNode(label));return w}
function modesForTask(){const l=taskPath.at(-1)?.preset?.learning;if(l?.mode==='math')return [['number','Число'],['example','Пример']];if(l?.contentKinds?.includes('syllables')&&!l.contentKinds.includes('words'))return [['syllable','Слог']];if(l?.contentKinds?.includes('letters')&&!l.contentKinds.includes('words'))return [['letter','Буква']];if(l?.mode==='reading')return [['word','Слово'],['syllables','По слогам'],['caption','Картинка с подписью']];if(l?.mode==='exercise'){const p=l.exercise?.presentation;return p==='word'?[['word','Текст']]:[['image','Картинка'],['caption','Картинка с подписью'],['word','Текст']]}return [['image','Картинка'],['caption','Картинка с подписью'],['word','Слово'],['syllables','По слогам']]}
function contentOf(card,kind,w){card.replaceChildren();const text=w?.word||'лиса',pic=w?.image; if((kind==='image'||kind==='caption')&&pic){const art=el('span','zg-card-art'+(w?.copies?' is-plural':'')+(w?.small?' is-small':''));for(let i=0;i<(w?.copies||1);i++){const img=el('img');img.src='../../assets/words/'+pic;img.alt=text;img.onerror=()=>{img.replaceWith(el('span','zg-card-copy',text))};art.append(img)}card.append(art);if(kind==='caption')card.append(el('small','',text))}else{card.append(el('span','zg-card-copy',kind==='syllables'?(w?.syllables||text):kind==='syllable'?(w?.syllables||text):kind==='letter'?(text[0]||'М').toUpperCase():kind==='number'?(w?.answer||w?.number||text):kind==='example'?text:text))}}
function exampleWord(){return previewWord||examples[0]}
function exampleCard(state,key='view',word=exampleWord(),portal=null){
 const wrap=el('div','zg-edit-card'),face=button('','', 'zg-card');face.onclick=null;const options=modesForTask();if(!options.some(x=>x[0]===state[key]))state[key]=options[0][0];contentOf(face,state[key],word);face.setAttribute('aria-label','Изменить вид карточки');const pop=el('div','zg-face-menu');pop.hidden=true;face.setAttribute('aria-expanded','false');
 let delay;const open=()=>{clearTimeout(delay);for(const p of queryAll('.zg-face-menu',previewScene))if(p!==pop){p.hidden=true;p._face?.setAttribute('aria-expanded','false')}pop.hidden=false;face.setAttribute('aria-expanded','true')};const close=()=>{clearTimeout(delay);pop.hidden=true;face.setAttribute('aria-expanded','false')};pop._face=face;face.onclick=()=>pop.hidden?open():close();wrap.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')open()});wrap.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')delay=setTimeout(close,portal?350:120)});pop.addEventListener('pointerenter',()=>clearTimeout(delay));pop.addEventListener('pointerleave',()=>{delay=setTimeout(close,180)});wrap.addEventListener('keydown',e=>{if(e.key==='Escape'){close();face.focus()}});
 for(const [v,t] of options){const b=button(t,()=>{state[key]=v;contentOf(face,v,word);for(const k of pop.children)k.setAttribute('aria-pressed',String(k===b));close()},'zg-face-option');b.setAttribute('aria-pressed',String(state[key]===v));pop.append(b)}wrap.append(face);if(portal){pop.classList.add('zg-belt-menu');portal.append(pop)}else wrap.append(pop);return wrap
}
function grid(cols,rows,sudoku=false){const board=el('div','zg-grid'+(sudoku?' zg-sudoku':''));board.style.setProperty('--cols',cols);board.setAttribute('aria-label',(sudoku?'Судоку':'Лабиринт')+' '+cols+' на '+rows);for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const cell=el('span','zg-grid-cell');if(sudoku){const boxRows=cols===9?3:cols===3?1:2,boxCols=cols===3?1:cols/boxRows,shift=cols===3?y:(y%boxRows)*boxCols+Math.floor(y/boxRows);if((x+y*2)%3!==0){if(taskPath.at(-1)?.math)cell.textContent=String((x+shift)%cols+1);else{cell.textContent='•';cell.classList.add('is-placeholder')}}}else if(y===0&&x===0)cell.classList.add('is-start');else if(y===rows-1&&x===cols-1)cell.classList.add('is-finish');board.append(cell)}return board}
function updateBoard(board,cols,rows,sudoku=false){const fresh=grid(cols,rows,sudoku);board.replaceWith(fresh);return fresh}
function navigationText(s){if(s.mazeMode==='rule')return 'По правилу';if(s.direction==='letters')return s.navigation==='sequential'?'П  П  В  Н':s.navigation==='diagonal'?'2П  ↗  2Н':'3П  2В  2Н';return s.navigation==='sequential'?'→  →  ↑  ↓':s.navigation==='diagonal'?'2→  ↗  2↓':'3→  2↑  2↓'}
function stopAnimation(){animationEpoch++;if(animation){animation.cancel();animation=null}}
function animateBelt(track,s){stopAnimation();const epoch=animationEpoch,card=track.firstElementChild,travel=[8000,6500,5000,3500,2400][s.speed-1],start=()=>{if(epoch!==animationEpoch||!track.isConnected)return;const w=track.clientWidth,c=card.offsetWidth;if(!w||!c)return;const left=-c-10,right=w+10,center=(w-c)/2;
 const move=(a,b,t,done)=>{animation=card.animate([{transform:'translateX('+a+'px)'},{transform:'translateX('+b+'px)'}],{duration:t,easing:'linear',fill:'forwards'});animation.onfinish=()=>{if(epoch===animationEpoch)done()}};
 if(!s.stop){move(left,right,travel,start);return}
 move(left,center,travel/2,()=>{const go=button('Продолжить',()=>{go.remove();move(center,right,travel/2,start)},'button zg-belt-go');track.append(go)})
 };track.querySelector('.zg-belt-go')?.remove();requestAnimationFrame(start)
}
function sortingOptions(){const p=taskPath.at(-1)?.preset;const available=(p?.sorting||[]).map((g,i)=>({id:'preset:'+i,name:g.name,count:g.count}));for(const [id,item] of selectedCatalogTasks){const n=item.node;if(n.preset&&!available.some(g=>g.name===n.name))available.push({id:'catalog:'+id,name:n.name,count:4})}return available}
function presetGroups(s){const p=taskPath.at(-1)?.preset,id=p?.id||'';if(s.presetId===id)return;s.presetId=id;const g=sortingOptions();s.count=Math.min(6,Math.max(2,g.length||2));s.groups=Array.from({length:s.count},(_,i)=>({name:g[i]?.name||'Группа '+(i+1),meaning:g[i]?.id||'',count:g[i]?.count||4,edited:false}))}
function renderSorting(s){presetGroups(s);const left=el('div','zg-tray-side'),right=el('div','zg-tray-side'),center=exampleCard(s),meaningTitle=el('strong','','Смысл групп');const draw=()=>{left.replaceChildren();right.replaceChildren();groupMeaning.replaceChildren(meaningTitle);const options=sortingOptions();for(let i=0;i<s.count;i++){const g=s.groups[i]||(s.groups[i]={name:'Группа '+(i+1),meaning:'',count:4,edited:false});const box=el('div','zg-tray'),name=el('input','zg-tray-name');name.value=g.name;name.setAttribute('aria-label','Название группы '+(i+1));name.oninput=()=>{g.name=name.value;g.edited=true};const cells=el('div','zg-tray-cells'),fill=()=>{cells.replaceChildren(...Array.from({length:g.count},()=>el('span','zg-tray-cell')))};fill();box.append(name,cells,range('Элементы',2,12,g.count,v=>{g.count=v;fill()}));(i<Math.ceil(s.count/2)?left:right).append(box);const opts=[['','Выберите смысл'],...options.map(o=>[o.id,o.name])];groupMeaning.append(choice('Группа '+(i+1),opts,g.meaning,v=>{g.meaning=v;const meaning=options.find(o=>o.id===v);if(meaning&&!g.edited){g.name=meaning.name;name.value=g.name}}))}};draw();previewScene.append(left,center,right);previewControls.append(range('Количество групп',2,6,s.count,v=>{s.count=v;draw()}));extraRules.append(choice('Проверка',[['instant','Сразу после перемещения'],['correct','Проверить и исправить'],['finish','Проверить и окончить']],s.check,v=>s.check=v),choice('Показывать',[['all','Все карточки'],['one','По одной'],['three','По три'],['five','По пять']],s.display,v=>s.display=v))}
function renderScene(mode){
 stopAnimation();previewScene.replaceChildren();previewControls.replaceChildren();extraRules.replaceChildren();groupMeaning.replaceChildren();previewScene.className='zg-scene zg-scene-'+mode;gameExtra.hidden=mode==='memory';setup.dataset.previewGame=mode;const s=getState(mode),slot=queryOne('#setup-fan-slot');sharedFan.remove();gameExtra.remove();if(mode==='memory'){slot.append(sharedFan);sharedFan.className='fan';sharedFan.dataset.previewGame='memory'}else slot.append(gameExtra);if(pairInput.dataset.mode!==mode){if(pairInput.dataset.mode)getState(pairInput.dataset.mode).quantity=+pairInput.value;pairInput.dataset.mode=mode;const limits={memory:[3,10,6],conveyor:[1,24,8],matching:[1,8,4],transformations:[1,20,5]};const [min,max,value]=limits[mode]||[1,12,6];pairInput.min=min;pairInput.max=max;pairInput.value=s.quantity??value;rangeFill(pairInput);queryOne('#setup-pairs-out').textContent=pairInput.value}
 pairRow.hidden=['sorting','maze','sudoku'].includes(mode);roundRow.hidden=mode!=='memory';peekRow.hidden=mode!=='memory';pairLabel.textContent=mode==='memory'?'Количество пар':mode==='matching'?'Количество групп':mode==='conveyor'?'Количество карточек':'Количество заданий';
 if(mode==='sorting')renderSorting(s);
 if(mode==='maze'){const [a,b]=s.mazeSize.split('x').map(Number);let board=grid(a,b);const nav=el('div','zg-navigation',navigationText(s));const right=el('div','zg-cell-example');right.append(exampleCard(s),nav);previewScene.append(board,right);previewControls.append(choice('Размер поля',['4x3','5x3','7x4','8x5','9x5'].map(x=>[x,x.replace('x',' × ')]),s.mazeSize,v=>{s.mazeSize=v;const [c,r]=v.split('x').map(Number);board=updateBoard(board,c,r)}));extraRules.append(choice('Режим',[['arrows','По стрелкам'],['rule','По правилу']],s.mazeMode,v=>{s.mazeMode=v;renderScene(mode)}));if(s.mazeMode==='arrows')extraRules.append(choice('Показ направления',[['sequential','Поочерёдно'],['counted','С количеством ходов'],['diagonal','С диагональными ходами']],s.navigation,v=>{s.navigation=v;nav.textContent=navigationText(s)}),choice('Обозначение',[['arrows','Стрелки'],['letters','Буквы']],s.direction,v=>{s.direction=v;nav.textContent=navigationText(s)}))}
 if(mode==='sudoku'){const right=el('div','zg-cell-example');right.append(exampleCard(s));previewScene.append(grid(s.sudokuSize,s.sudokuSize,true),right);previewControls.append(choice('Размер поля',[3,4,6,9].map(n=>[n,n+' × '+n]),String(s.sudokuSize),v=>{s.sudokuSize=+v;renderScene(mode)}))}
 if(mode==='matching'){previewScene.append(exampleCard(s),el('span','zg-arrow','↔'),exampleCard(s,'pairView'));extraRules.append(choice('Проверка',[['instant','Сразу'],['finish','В конце']],s.check,v=>s.check=v))}
 if(mode==='transformations'){const t=taskPath.at(-1)?.preset?.learning?.exercise?.task;if(s.lastTask!==t){s.lastTask=t;if(t==='one-many')s.transformation='many';else if(t==='diminutive')s.transformation='small';else if(taskPath.at(-1)?.preset?.learning?.mode==='reading')s.transformation='reading'}const source=s.transformation==='reading'?exampleWord():examples[0],target=s.transformation==='many'?{word:'лисы',syllables:'ли-сы',image:source.image,copies:3}:s.transformation==='small'?{word:'лисичка',syllables:'ли-сич-ка',image:source.image,small:true}:source;previewScene.append(exampleCard(s,'view',source),el('span','zg-arrow zg-transform-arrow','→'),exampleCard(s,'pairView',target));extraRules.append(choice('Задание',[['small','Назови ласково'],['many','Один — много'],['reading','Слово — картинка']],s.transformation,v=>{s.transformation=v;renderScene(mode)}))}
 if(mode==='conveyor'){const track=el('div','zg-belt');previewScene.append(track);track.append(exampleCard(s,'view',exampleWord(),previewScene));previewControls.append(range('Скорость',1,5,s.speed,v=>{s.speed=v;animateBelt(track,s)}));extraRules.append(check('Остановка по центру',s.stop,v=>{s.stop=v;animateBelt(track,s)}));animateBelt(track,s)}
 queryOne('#setup-limits').hidden=false;queryOne('#setup-play').disabled=mode!=='memory'||selectedWords.length<3;if(mode!=='memory')queryOne('#setup-play').title='Предпросмотр: запуск с этими настройками пока не подключён';
}
const previousRefresh=refreshMaterial;
refreshMaterial=function(...args){if(!taskPath.length)return;previousRefresh(...args);const mode=gameModes[previewGame];if(mode!=='memory'){queryOne('#setup-play').disabled=true;queryOne('#setup-play').title='Предпросмотр компонентов; запуск пока не подключён';if(setupActive&&args[0])renderScene(mode)}};
for(const b of queryAll('[data-game-choice]'))b.addEventListener('click',()=>{previewGame=+b.dataset.gameChoice;closeDrawer();const mode=gameModes[previewGame];renderScene(mode);loadTaskCatalog(mode)});
queryOne('#setup-game-level').addEventListener('input',()=>{const mode=gameModes[previewGame],s=getState(mode),n=+queryOne('#setup-game-level').value,k=n===6?Math.floor(Math.random()*5):n-1;if(mode==='maze')s.mazeSize=['4x3','5x3','7x4','8x5','9x5'][k];else if(mode==='sudoku')s.sudokuSize=[3,4,6,6,9][k];else if(mode==='sorting'){s.groups.forEach(g=>g.count=[2,3,4,6,8][k])}else if(mode==='conveyor')s.speed=k+1;if(mode!=='memory')renderScene(mode)});
document.addEventListener('workshop-tab',e=>{if(e.detail==='setup'){renderScene(gameModes[previewGame]);loadTaskCatalog(gameModes[previewGame])}else{stopAnimation();gameExtra.hidden=true}});
document.addEventListener('workshop-face-change',()=>{if(setupActive&&previewGame!==0&&sceneSignature!==String(previewWord?.word)){sceneSignature=String(previewWord?.word);requestAnimationFrame(()=>{if(setupActive&&previewGame!==0)renderScene(gameModes[previewGame])})}});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.zg-edit-card,.zg-face-menu'))for(const p of queryAll('.zg-face-menu')){p.hidden=true;p._face?.setAttribute('aria-expanded','false')}});
queryOne('#workshop-sound').onchange=()=>{materialKey='';refreshMaterial(true)};
if(new URLSearchParams(location.search).get('tab')==='setup')queryOne('.tabs button[data-tab=setup]').click();
