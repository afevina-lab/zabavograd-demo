const queryOne=(s,r=document)=>r.querySelector(s), queryAll=(s,r=document)=>[...r.querySelectorAll(s)];
const root=document.documentElement, feedback=queryOne('#feedback'), themeTiles=queryAll('.theme-tile'),themeTrigger=queryOne('#theme-trigger'),themeOptions=queryOne('#theme-options'),taskTrigger=queryOne('#task-trigger'),taskOptions=queryOne('#task-options');
const saved=(()=>{try{return JSON.parse(localStorage.getItem('zg-gui-demo')||'{}')}catch{return {}}})();
function chooseTheme(id,announce=true){const selected=themeTiles.find(t=>t.dataset.choice===id)||themeTiles[0];root.dataset.theme=selected.dataset.choice;const image=queryOne('img',selected);queryOne('img',themeTrigger).src=image.getAttribute('src');queryOne('.theme-name',themeTrigger).textContent=selected.getAttribute('aria-label');for(const t of themeTiles)t.setAttribute('aria-pressed',String(t===selected));if(announce){feedback.textContent='Оформление: '+selected.getAttribute('aria-label');closeAll();document.dispatchEvent(new CustomEvent('workshop-theme-change',{detail:root.dataset.theme}))}}
chooseTheme(saved.theme,false);for(const t of themeTiles)t.onclick=()=>{chooseTheme(t.dataset.choice);themeTrigger.focus({preventScroll:true})};
function closePicker(trigger,panel){panel.hidden=true;trigger.setAttribute('aria-expanded','false');dismissPanelWindow(panel)}
function togglePicker(trigger,panel){const open=panel.hidden;closeAll();if(open){panel.hidden=false;trigger.setAttribute('aria-expanded','true');presentPanelWindow(panel,()=>closePicker(trigger,panel),trigger.getAttribute('aria-label')||'Выбор оформления')}}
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
function closeLimit(){openedLimit=null;limitPop.hidden=true;dismissPanelWindow(limitPop);renderLimits()}
function openLimit(id){closeFaces();closePicker(themeTrigger,themeOptions);closePicker(taskTrigger,taskOptions);if(openedLimit===id){closeLimit();return}openedLimit=id;limitPop.hidden=false;queryOne('#limit-label').textContent=id==='timer'?'Время на раунд':'Количество жизней';limitInput.max=limitStops[id].length-1;limitInput.value=limitStops[id].indexOf(values[id]);updateLimitOutput();renderLimits();presentPanelWindow(limitPop,closeLimit,id==='timer'?'Таймер':'Жизни')}
function updateLimitOutput(){if(!openedLimit)return;const v=values[openedLimit];queryOne('#limit-output').textContent=v?(openedLimit==='timer'?v+' мин.':v):'Выкл.';rangeFill(limitInput)}
for(const id of ['timer','lives'])queryOne('#'+id).onclick=()=>openLimit(id);
limitInput.oninput=()=>{if(!openedLimit)return;values[openedLimit]=limitStops[openedLimit][Number(limitInput.value)];updateLimitOutput();renderLimits()};renderLimits();
let activeFace=null,closeDelay,raiseDelay;const returns=new WeakMap(),faceValues={pair:'image',center:'image',back:'numbers'};const words=queryAll('.sample-word'),caption=queryOne('.caption-toggle');
function clearDelay(){clearTimeout(closeDelay);clearTimeout(raiseDelay)}
function closeFace(item){if(!item)return;const pop=queryOne('.face-pop',item);pop.hidden=true;dismissPanelWindow(pop);item.classList.remove('raised');item.classList.add('returning');clearTimeout(returns.get(item));returns.set(item,setTimeout(()=>item.classList.remove('returning'),240));if(activeFace===item)activeFace=null}
function closeFaces(){clearDelay();closeFace(activeFace)}
function openFace(item){clearDelay();closeLimit();closePicker(themeTrigger,themeOptions);closePicker(taskTrigger,taskOptions);if(activeFace&&activeFace!==item)closeFace(activeFace);clearTimeout(returns.get(item));item.classList.remove('returning');activeFace=item;item.classList.add('raised');queryOne('.face-pop',item).hidden=false;presentPanelWindow(queryOne('.face-pop',item),()=>closeFace(item),'Вид карточки');for(const b of queryAll('[data-value]',item))b.setAttribute('aria-pressed',String(b.dataset.value===faceValues[item.dataset.face]))}
function closeAll(){closeLimit();closeFaces();closePicker(themeTrigger,themeOptions);closePicker(taskTrigger,taskOptions);closePicker(gameTrigger,gameOptions)}
for(const item of queryAll('.fan-item')){const face=queryOne('.face',item);item.addEventListener('pointerenter',e=>{if(e.pointerType==='touch'||narrowTaskWindow())return;clearDelay();raiseDelay=setTimeout(()=>openFace(item),160)});item.addEventListener('pointerleave',e=>{if(e.pointerType==='touch'||narrowTaskWindow())return;clearDelay();closeDelay=setTimeout(()=>{if(activeFace===item)closeFace(item)},160)});face.onclick=()=>{if(activeFace===item&&matchMedia('(hover:none)').matches)closeFace(item);else openFace(item)};for(const b of queryAll('[data-value]',item))b.onclick=()=>{faceValues[item.dataset.face]=b.dataset.value;updateFaces();closeFace(item)}}
const captionOption=queryOne('.caption-option');
function updateFaces(){for(const name of ['pair','center']){const item=queryOne('[data-face='+name+']'),v=setupActive&&!sharedFan.dataset[name==='pair'?'pairImage':'image']?'word':faceValues[name],img=queryOne('img',item),word=queryOne('.sample-word',item);item.dataset.renderKind=v==='image'?'picture':v;img.hidden=v==='word';word.hidden=v!=='word';img.classList.toggle('silhouette',v==='silhouette');img.src=v==='outline'?'outline.webp':'../../assets/words/'+(sharedFan.dataset[name==='pair'?'pairImage':'image']||sharedFan.dataset.image||'lisa-20261127.webp')}const mark=queryOne('.back-mark'),v=faceValues.back;queryOne('.back').dataset.renderKind=({numbers:'number',colors:'color',shapes:'shape'})[v];mark.className='back-mark'+(v==='colors'?' color':v==='shapes'?' shape':'');mark.textContent=v==='numbers'?'1':'';updateText()}
function updateText(){const fan=queryOne('.fan'),text=queryOne('#syllables').checked?(fan.dataset.syllables||'ли-са'):(fan.dataset.word||'лиса');for(const w of words)w.textContent=w.closest('[data-face=pair]')&&setupActive?(queryOne('#syllables').checked?(fan.dataset.pairSyllables??text):(fan.dataset.pairWord??text)):text;const on=caption.getAttribute('aria-pressed')==='true';caption.textContent=on?(fan.dataset.word||'лиса'):'+ подпись';caption.setAttribute('aria-label',on?'Убрать подпись':'Добавить подпись');caption.hidden=faceValues.center!=='image'||(setupActive&&!sharedFan.dataset.image);captionOption.hidden=caption.hidden;captionOption.setAttribute('aria-pressed',String(on));queryOne('#syllable-setting').hidden=(typeof setupActive!=='undefined'&&setupActive&&!!taskPath.at(-1)?.math)||!(faceValues.pair==='word'||faceValues.center==='word');document.dispatchEvent(new Event('workshop-face-change'))}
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
 if(standalone){const barRect=queryOne('.studio>.bar').getBoundingClientRect(),title=queryOne('.setup-header-title');title.style.setProperty('--zg-title-x',(a.left+a.width/2-barRect.left)+'px');title.style.setProperty('--zg-title-y',(a.top+1+(rim-1)/2-barRect.top)+'px')}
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
 const token=++catalogRequest;clearTimeout(materialTimer);clearTimeout(materialResponseTimer);catalogPending=game;catalogLoadedFor='';setupTree=[];taskPath=[];drawerPath=[];selectedCatalogTasks.clear();resetMaterial();selectedWords=[];realPool=[];materialKey='';materialRequest++;materialPending=false;setPreview({word:'…',syllables:'…'});drawerList.replaceChildren();
 queryOne('#setup-task-name').textContent='Учебная задача';queryOne('#setup-task-path').textContent='Загрузка каталога…';queryOne('#setup-word-chips').replaceChildren();queryOne('#setup-play').disabled=true;setMaterialStatus('catalog');renderDrawer();
 try{
  // Sudoku uses the common canonical vocabulary/reading tree, not maze exercises.
  const source=game==='sudoku'?'maze':game;
  let data=catalogCache.get(source);
  if(!data){data=await packedJson('../../task-catalogs/'+source+'.json');if(!data.tree)throw Error('invalid catalog');catalogCache.set(source,data)}
  if(token!==catalogRequest)return;
  setupTree=mapCatalogNode(data.tree,game).children||[];catalogPresets=data.presets||[];catalogLoadedFor=game;drawerList.replaceChildren();
  const walk=(nodes,trail=[])=>{for(const n of nodes||[]){const next=[...trail,n];if(n.preset&&!n.unavailableReason&&!n.children?.length)return next;const child=walk(n.children,next);if(child)return child}return null};
  const generic=(nodes,trail=[])=>{for(const n of nodes||[]){const next=[...trail,n];if(n.preset?.id==='setup:lexical'&&!n.unavailableReason&&!n.children?.length)return next;const child=generic(n.children,next);if(child)return child}return null};taskPath=generic(setupTree)||walk(setupTree)||[];drawerPath=[];renderDrawer();if(taskPath.length){resetMaterial();applyTaskPresentation();refreshMaterial(true)}else {queryOne('#setup-task-path').textContent='Нет доступных задач';setMaterialStatus('empty','Для этой игры нет доступных задач.');}
 }catch(e){if(token!==catalogRequest)return;queryOne('#setup-task-path').textContent='Каталог задач недоступен';setMaterialStatus('error','Каталог учебных задач не загрузился.');drawerList.replaceChildren();const retry=document.createElement('button');retry.className='button';retry.textContent='Повторить загрузку';retry.onclick=()=>loadTaskCatalog(game);drawerList.append(retry)}
 finally{if(token===catalogRequest)catalogPending=''}
}
let taskPath=[],drawerPath=[],selectedCatalogTasks=new Map(),manual=null,selectedWords=[],excluded=new Set(),shuffled=false,previewWord={word:'…',syllables:'…'},setupActive=false;
const drawer=queryOne('#setup-drawer'),drawerList=queryOne('#setup-drawer-list'),drawerTrigger=queryOne('#setup-task-trigger'),taskSearch=queryOne('#setup-task-search');
let realPool=[],materialWorker=null,materialRequest=0,materialKey='',materialPending=false,materialError='',materialTimer=0,materialResponseTimer=0;
const taskPool=()=>realPool;
function activePresets(){const p=taskPath.at(-1)?.preset;if(!p)return [];const all=[...selectedCatalogTasks.values()].map(x=>x.node.preset).filter(Boolean);if(!all.length)return [p];if(all.length===1)return all;const compatible=all.every(x=>x.kind==='topic'&&x.learning.mode===all[0].learning.mode&&JSON.stringify(x.learning.contentKinds)===JSON.stringify(all[0].learning.contentKinds)&&!!x.learning.categoryPathsExact===!!all[0].learning.categoryPathsExact);return compatible?all:[p]}
function requestMaterial(){
 if(!setupActive||!taskPath.length)return;
 const presets=activePresets(),p=presets[0];if(!p)return;
 const [min,max]=readDual('setup-length'),[syllMin,syllMax]=readDual('setup-syll'),[from,to]=readDual('setup-math'),level=+queryOne('#setup-material-level').value,pos=+queryOne('#setup-pos').value;
 const state=getState(gameModes[previewGame]),advanced=state.advanced||{additional:[],exclusions:[]};if(gameModes[previewGame]==='sorting')presetGroups(state);const groupOptions=gameModes[previewGame]==='sorting'?new Map(sortingOptions().map(o=>[o.id,o])):new Map();const groupRules=gameModes[previewGame]==='sorting'?state.groups.slice(0,state.count).map(g=>groupOptions.get(g.meaning)).filter(Boolean).map(g=>({learning:g.learning,filters:g.filters})):[];const singleGroup=gameModes[previewGame]==='sorting'&&state.count===1;const options={presets,level,min,max,syllMin,syllMax,from,to,pos,sounds:queryOne('#workshop-sound')?.value||'',presentation:p.presentation,additional:advanced.additional.map(resolveAdvancedRule).filter(Boolean),exclusions:advanced.exclusions.map(resolveAdvancedRule).filter(Boolean),groupRules,singleGroup};
 const key=JSON.stringify(options);if(key===materialKey)return;
 materialKey=key;materialPending=true;materialError='';realPool=[];selectedWords=[];manual=null;excluded.clear();
 const id=++materialRequest;clearTimeout(materialTimer);clearTimeout(materialResponseTimer);queryOne('#setup-play').disabled=true;
 materialTimer=setTimeout(()=>{
  try{
   if(!materialWorker){
    materialWorker=new Worker(new URL('./material-worker.js?v=sorting-binary-20261214',location.href),{type:'module'});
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
function selectedTaskEntries(){return selectedCatalogTasks.size?[...selectedCatalogTasks.values()]:taskPath.length?[{node:taskPath.at(-1),path:taskPath}]:[]}
function selectedState(node,path){const leaves=selectableLeaves(node,path),keys=new Set(selectedTaskEntries().map(x=>catalogKey(x.path))),count=leaves.filter(x=>keys.has(catalogKey(x.path))).length;return count===0?'false':count===leaves.length?'true':'mixed'}
function commitTaskSelection(){
 const chosen=[...selectedCatalogTasks.values()];taskPath=chosen.length?chosen[0].path:[];
 resetMaterial();materialKey='';
 if(taskPath.length){applyTaskPresentation();refreshMaterial(true)}
 else{materialRequest++;clearTimeout(materialTimer);clearTimeout(materialResponseTimer);materialPending=false;materialError='';realPool=[];selectedWords=[];queryOne('#setup-word-chips').replaceChildren();queryOne('#setup-task-name').textContent='Выберите учебную задачу';queryOne('#setup-task-path').textContent='';queryOne('#setup-play').disabled=true;setMaterialStatus('task');setPreview({word:'…',syllables:'…'});queryOne('#zg-advanced-material').hidden=true;if(gameModes[previewGame]!=='memory')renderScene(gameModes[previewGame])}
 renderDrawer()
}
function removeSelectedTask(key){if(!selectedCatalogTasks.size)taskPath=[];else selectedCatalogTasks.delete(key);commitTaskSelection()}
function toggleTask(node,path,force=false){const leaves=selectableLeaves(node,path),all=leaves.length&&leaves.every(x=>selectedTaskEntries().some(t=>catalogKey(t.path)===catalogKey(x.path)));if(force&&all)return;for(const leaf of leaves){const k=catalogKey(leaf.path);if(all)selectedCatalogTasks.delete(k);else selectedCatalogTasks.set(k,leaf)}commitTaskSelection()}
function renderSelectedTaskSummary(){
 let summary=queryOne('#setup-selected-tasks');if(!summary){summary=document.createElement('div');summary.id='setup-selected-tasks';summary.className='selected-task-summary';queryOne('#setup-drawer-crumb').after(summary)}
 const main=queryOne('#zg-main-task-chips'),entries=selectedTaskEntries();
 summary.replaceChildren();main.replaceChildren();main.hidden=!entries.length;
 if(!entries.length){summary.textContent='Выберите одну или несколько категорий';return}
 const count=el('span','selected-task-count','Выбрано: '+entries.length);summary.append(count);
 for(const item of entries){
  const key=catalogKey(item.path),label=item.path.at(-1).name;
  const chip=el('span','setup-word-wrap zg-selected-task-chip'),chipLabel=el('span','chip setup-word',label),remove=button('','', 'cancel-dot setup-word-remove');remove.setAttribute('aria-label','Убрать '+label);const mark=el('span','repo-icon');mark.style.setProperty('--icon',"url('../../assets/icons-new/cross.svg')");remove.append(mark);remove.onclick=()=>removeSelectedTask(key);chip.append(chipLabel,remove);summary.append(chip);
  const wrap=el('span','setup-word-wrap zg-main-task-chip'),text=el('span','chip setup-word',label);text.title=item.path.map(n=>n.name).join(' › ');
  const cross=button('','', 'cancel-dot setup-word-remove');cross.setAttribute('aria-label','Убрать учебную задачу '+label);const icon=el('span','repo-icon');icon.style.setProperty('--icon',"url('../../assets/icons-new/cross.svg')");cross.append(icon);cross.onclick=e=>{e.stopPropagation();removeSelectedTask(key)};wrap.append(text,cross);main.append(wrap)
 }
}
let taskAnchorRect=null,drawerHoverPoint=null,drawerHoverLock=0;
function taskCrumbs(){
 const crumb=queryOne('#setup-drawer-crumb');crumb.replaceChildren();
 const parts=['Все категории',...drawerPath.map(x=>x.name)];
 parts.forEach((label,i)=>{if(i)crumb.append(el('span','zg-crumb-sep','›'));const b=button(label,()=>{clearTimeout(drawerHover);drawerPath=drawerPath.slice(0,i);taskSearch.value='';taskAnchorRect=null;renderDrawer()},'zg-crumb-button');b.disabled=i===parts.length-1;crumb.append(b)})
}
function layoutTaskLayers(groups,layered){
 const rows=[...drawerList.children],last=rows.length-1;
 for(let i=0;i<rows.length;i++){
  const row=rows[i],current=i===last,parent=i===last-1;row.classList.toggle('zg-level-current',current);row.classList.toggle('zg-level-parent',parent);row.classList.toggle('zg-level-older',layered&&!current&&!parent);
  row.style.zIndex=String(i+1);const grid=row.querySelector('.drawer-level-grid'),tab=row.querySelector('.zg-level-tab');
  if(grid){grid.inert=layered&&!current&&!parent;grid.setAttribute('aria-hidden',String(layered&&!current&&!parent))}
  if(tab){tab.textContent=groups[i]?.prefix.at(-1)?.name||'Все категории';tab.disabled=current}
 }
 if(!layered||!taskDialog.open||!rows.length)return;
 const W=drawerList.clientWidth,H=drawerList.clientHeight;if(!W||!H)return;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const rect=(x,y,w,h)=>({x,y,w,h});
 const normalize=r=>rect(clamp(r.x,4,Math.max(4,W-r.w-4)),clamp(r.y,4,Math.max(4,H-r.h-4)),Math.min(r.w,W-8),Math.min(r.h,H-8));
 function dimensions(i){
  const count=Math.max(1,groups[i].nodes.length),root=i===0;
  // Use the available menu area first; small branches need only a few large cards.
  const available=root?W-8:Math.max(300,W-100);
  const targetWidth=Math.max(150,Math.min(235,Math.floor((W-32)/4)));
  const dense=count>=9;
  const cols=Math.min(dense?7:5,count,Math.max(1,Math.floor((available-24+10)/((dense?130:targetWidth)+10))));
  const rootCols=Math.min(count,Math.max(2,Math.min(count===8?4:5,Math.floor((W-24)/138),Math.ceil(Math.sqrt(count*W/Math.max(H,1))))));
  const n=root?rootCols:cols,rowsNeeded=Math.ceil(count/n);
  const w=root?W-8:Math.min(available,Math.max(300,n*((dense?140:targetWidth)+10)+24));
  const cardH=root?Math.max(112,Math.min(210,Math.floor((H-48-10*(rowsNeeded-1))/rowsNeeded))):Math.max(dense?88:112,Math.min(dense?125:175,Math.floor((H-70-10*(rowsNeeded-1))/rowsNeeded)));
  const h=root?H-8:Math.min(H-50,Math.max(154,rowsNeeded*cardH+10*(rowsNeeded-1)+44));
  return {w,h,cols:n,cardH,dense}
 }
 function place(row,r){
 r=normalize(r);row._zgPlacement=r;const i=rows.indexOf(row),d=dimensions(i);
 row.style.setProperty('--zg-layer-cols',d.cols);row.classList.toggle('zg-root-layer',i===0);row.classList.toggle('zg-dense-layer',d.dense);
 for(const [key,val] of Object.entries({left:r.x,top:r.y,width:r.w,height:r.h}))row.style.setProperty(key,val+'px');
 const grid=row.querySelector('.drawer-level-grid'),style=getComputedStyle(grid),n=Math.max(1,Math.ceil(groups[i].nodes.length/d.cols));
 const pad=parseFloat(style.paddingTop)+parseFloat(style.paddingBottom),gap=parseFloat(style.rowGap)||0;
 const fit=Math.floor((grid.clientHeight-pad-gap*(n-1)-5)/n);
 const minimum=d.dense?88:98,maximum=i===0?210:d.dense?125:175;
 row.style.setProperty('--zg-layer-card-h',Math.max(minimum,Math.min(maximum,fit))+'px');
 row.classList.toggle('zg-grid-fits',fit>=minimum);
 return r
 }
 if(last===0){const d=dimensions(0);place(rows[0],rect(4,4,d.w,d.h));taskAnchorRect=null;return}
 const parent=rows[last-1],pd=dimensions(last-1),hadParent=!!parent._zgPlacement;let p=parent._zgPlacement||rect(4,4,pd.w,pd.h);p=place(parent,p);
 const active=parent.querySelector('.drawer-choice[aria-pressed=true]'),lr=drawerList.getBoundingClientRect();if(active&&!hadParent){const grid=active.closest('.drawer-level-grid'),g=grid.getBoundingClientRect(),a=active.getBoundingClientRect();if(a.bottom>g.bottom)grid.scrollTop+=a.bottom-g.bottom+6;else if(a.top<g.top)grid.scrollTop-=g.top-a.top+6}
 const ar=taskAnchorRect||(active?(()=>{const b=active.getBoundingClientRect();return rect(b.left-lr.left,b.top-lr.top,b.width,b.height)})():rect(p.x+12,p.y+28,110,80));
 const current=rows[last],d=dimensions(last);
 // Retain a visible strip of real parent cards even when the child is large.
 const w=Math.min(d.w,Math.max(290,W-100)),h=Math.min(d.h,Math.max(145,H-50));
 const prev=current._zgPlacement;
 if(prev&&!taskAnchorRect){place(current,prev);return}
 const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
 const options=[
  rect(ar.x+ar.w-8,ar.y-18,w,h),rect(ar.x-w+8,ar.y-18,w,h),
  rect(ar.x-12,ar.y+ar.h-8,w,h),rect(ar.x-12,ar.y-h+8,w,h),
  rect(p.x+p.w*.32,p.y+46,w,h),rect(p.x+18,p.y+p.h*.30,w,h)
 ].map(normalize);
 const score=r=>{const covered=overlap(p,r),fraction=covered/(p.w*p.h),anchor=overlap(ar,r)/(Math.max(1,ar.w*ar.h));return anchor*9+Math.abs(fraction-.48)*2+(fraction<.08?3:0)+(fraction>.84?4:0)+Math.hypot(r.x-ar.x,r.y-ar.y)/W*.16};
 options.sort((a,b)=>score(a)-score(b));place(current,options[0]);taskAnchorRect=null;
}
function renderDrawer(){
 const q=taskSearch.value.trim().toLocaleLowerCase('ru');
 queryOne('#setup-drawer-title').textContent='Учебная задача';
 queryOne('#setup-drawer-back').disabled=!drawerPath.length;
 taskCrumbs();
 const flat=(arr,path=[])=>arr.flatMap(n=>[...(n.preset?[{node:n,path:[...path,n]}]:[]),...flat(n.children||[],[...path,n])]);
 const layered=!narrowTaskWindow()&&!q;drawerList.classList.toggle('zg-cascade',layered);drawerList.classList.toggle('zg-cascade-expanded',layered&&drawerPath.length>0);
 const groups=q?[{nodes:flat(setupTree).filter(x=>x.path.some(n=>n.name.toLocaleLowerCase('ru').includes(q))).slice(0,80),prefix:[],search:q}]:Array.from({length:narrowTaskWindow()?1:drawerPath.length+1},(_,i)=>{const prefix=narrowTaskWindow()?drawerPath:drawerPath.slice(0,i);return {prefix,search:'',nodes:(prefix.at(-1)?.children||setupTree).map(node=>({node,path:[...prefix,node]}))}});
 const existing=[...drawerList.children];
 for(let depth=0;depth<groups.length;depth++){
  const group=groups[depth],key=JSON.stringify([catalogRequest,catalogLoadedFor,layered,group.search,group.prefix.map(n=>n.id),group.nodes.map(x=>x.node.id)]);
  let row=existing[depth];
  if(!row||row.dataset.key!==key){
   row=document.createElement('section');row.className='drawer-level';row.dataset.key=key;
   const grid=document.createElement('div');grid.className='drawer-level-grid';grid.style.setProperty('--choices',String(Math.max(1,Math.min(5,group.nodes.length))));
   if(layered||group.prefix.length&&!q){const label=document.createElement('button');label.type='button';label.className='drawer-level-title zg-level-tab';label.textContent=group.prefix.at(-1)?.name||'Все категории';label.onclick=()=>{drawerPath=[...group.prefix];taskSearch.value='';renderDrawer()};row.append(label)}
   if(!group.nodes.length){const p=document.createElement('p');p.className='hint';p.textContent=catalogPending?'Загружаем учебные задачи…':'Ничего не найдено';grid.append(p)}
   for(const {node,path} of group.nodes){
    const item=document.createElement('div');item.className='drawer-choice-row';
    const check=document.createElement('button');check.type='button';check.className='drawer-select';check.setAttribute('role','checkbox');check.setAttribute('aria-checked',selectedState(node,path));check.setAttribute('aria-label','Выбрать '+path.map(x=>x.name).join(' · '));check.disabled=!selectableLeaves(node,path).length;check.textContent=selectedState(node,path)==='true'?'✓':selectedState(node,path)==='mixed'?'−':'';
    check.onclick=e=>{e.stopPropagation();toggleTask(node,path)};
    const b=document.createElement('button');b.type='button';b.className='drawer-choice';b.dataset.node=node.name;b.dataset.path=catalogKey(path);const art=document.createElement('span');art.className='drawer-art';
    if(node.image){const img=document.createElement('img');img.src='../../assets/words/'+node.image;img.alt='';img.loading='lazy';img.decoding='async';art.append(img)}else{art.textContent=node.symbol||'✦';art.classList.add('drawer-symbol')}
    const title=document.createElement('span');title.className='drawer-label';title.textContent=q?path.map(n=>n.name).join(' · '):node.name;b.append(art,title);
    if(node.children?.length&&!q){const more=document.createElement('span');more.className='drawer-more';more.textContent='›';b.append(more);const expand=()=>{clearTimeout(drawerHover);cancelBranchExit();branchPointer=null;if(catalogKey(drawerPath)===catalogKey(path))return;drawerHoverLock=performance.now()+220;const a=b.getBoundingClientRect(),l=drawerList.getBoundingClientRect();taskAnchorRect={x:a.left-l.left,y:a.top-l.top,w:a.width,h:a.height};drawerPath=[...path];taskSearch.value='';renderDrawer();if(narrowTaskWindow())drawerList.scrollTop=0};b.onclick=expand;
     // Whole-card hover, but require a physical pointer move after opening a layer.
     // A new card appearing under a stationary cursor cannot trigger the next level.
     b.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||narrowTaskWindow()||performance.now()<drawerHoverLock||!row.matches('.zg-level-current,.zg-level-parent'))return;const point=[e.clientX,e.clientY];if(drawerHoverPoint&&Math.hypot(point[0]-drawerHoverPoint[0],point[1]-drawerHoverPoint[1])<3)return;drawerHoverPoint=point;clearTimeout(drawerHover);drawerHover=setTimeout(()=>{if(b.isConnected&&b.matches(':hover'))expand()},360)});
     b.addEventListener('pointerleave',()=>clearTimeout(drawerHover))}

    else {b.disabled=!!node.unavailableReason||!node.preset;b.title=node.unavailableReason||'';b.onclick=()=>{if(node.unavailableReason||!node.preset)return;toggleTask(node,path,true)}}
    item.append(check,b);grid.append(item)
   }
   row.append(grid);if(existing[depth])drawerList.replaceChild(row,existing[depth]);else drawerList.append(row);
  }
  for(const item of row.querySelectorAll('.drawer-choice-row')){const b=item.querySelector('.drawer-choice'),check=item.querySelector('.drawer-select'),match=group.nodes.find(x=>catalogKey(x.path)===b.dataset.path);if(match){const state=selectedState(match.node,match.path);check.setAttribute('aria-checked',state);check.textContent=state==='true'?'✓':state==='mixed'?'−':'';b.setAttribute('aria-pressed',String(match.node.children?.length?drawerPath[group.prefix.length]===match.node:state==='true'))}}
 }
 while(drawerList.children.length>groups.length)drawerList.lastElementChild.remove();
 renderSelectedTaskSummary();
 layoutTaskLayers(groups,layered)
}
function applyTaskPresentation(){const p=taskPath.at(-1)?.preset;if(!p)return;faceValues.center=p.presentation==='words'?'word':'image';faceValues.pair=p.presentation==='words'?'word':'image';updateFaces()}
const narrowTaskWindow=()=>matchMedia('(max-width: 950px), (max-height: 480px)').matches;
let activePanelWindow=null;
function dismissPanelWindow(panel){const dlg=panel?.parentElement;if(!dlg?.classList.contains('zg-pop-dialog'))return;if(activePanelWindow===dlg)activePanelWindow=null;if(dlg.open)dlg.close();dlg.before(panel);dlg.remove()}
function presentPanelWindow(panel,onClose,title){if(!setupActive||!narrowTaskWindow()||!panel||panel.hidden)return;if(panel.parentElement?.classList.contains('zg-pop-dialog'))return;if(activePanelWindow){activePanelWindow._close?.()}const dlg=document.createElement('dialog');dlg.className='zg-pop-dialog';dlg.setAttribute('aria-label',title);dlg._close=onClose;const header=document.createElement('header'),heading=document.createElement('strong'),cross=document.createElement('button');heading.textContent=title;cross.type='button';cross.className='zg-window-close';cross.textContent='×';cross.setAttribute('aria-label','Закрыть');cross.onclick=onClose;header.append(heading,cross);panel.before(dlg);dlg.append(header,panel);dlg.addEventListener('cancel',e=>{e.preventDefault();onClose()});dlg.addEventListener('click',e=>{if(e.target===dlg)onClose()});activePanelWindow=dlg;dlg.showModal()}

const taskDialog=document.createElement('dialog');taskDialog.className='zg-task-dialog';taskDialog.setAttribute('aria-label','Учебная задача');setup.append(taskDialog);const drawerAnchor=document.createComment('task drawer');drawer.before(drawerAnchor);

function syncTaskWindow(){
 if(!setupMain.classList.contains('drawer-open'))return;
 const narrow=narrowTaskWindow(),a=drawerTrigger.getBoundingClientRect();setupMain.classList.add('zg-modal-open');taskDialog.classList.toggle('zg-desktop-task-dialog',!narrow);
 if(!narrow){
 const frame=queryOne('.album').getBoundingClientRect(),leftPanel=queryOne('.setup-left').getBoundingClientRect(),margin=14;
 const left=Math.max(margin,frame.left+margin),right=Math.min(innerWidth-margin,frame.right-margin),top=Math.max(margin,frame.top+margin),bottom=Math.min(innerHeight-margin,frame.bottom-margin);
 const preferredLeft=Math.max(left,leftPanel.right+8),available=right-left;
 const w=Math.min(1080,available,right-preferredLeft>=580?right-preferredLeft:available),h=Math.max(1,bottom-top);
 const x=Math.max(left,right-w),y=top;
 for(const [k,v] of Object.entries({x,y,w,h}))taskDialog.style.setProperty('--zg-dialog-'+k,v+'px')
 }
 if(drawer.parentNode!==taskDialog)taskDialog.append(drawer);if(!taskDialog.open)taskDialog.showModal()
}
function openDrawer(fromSearch=false){if(!setupActive||drawerClosing)return;cancelDrawerExit();cancelBranchExit();branchPointer=null;clearTimeout(drawerHover);closeChoice();closeAll();closeMaterial();if(!setupMain.classList.contains('drawer-open')){drawerPath=taskPath.slice(0,-1);if(!fromSearch&&!taskSearch.value.trim())taskSearch.value='';taskAnchorRect=null;drawerList.replaceChildren();setupMain.classList.add('drawer-open');drawer.inert=false;drawer.setAttribute('aria-hidden','false');drawerTrigger.setAttribute('aria-expanded','true')}syncTaskWindow();drawerList.scrollTop=0;renderDrawer();}
let drawerExitTimer=0,branchExitTimer=0,branchPointer=null,lastDrawerPointer=null;
function cancelDrawerExit(){clearTimeout(drawerExitTimer);drawerExitTimer=0}
function cancelBranchExit(){clearTimeout(branchExitTimer);branchExitTimer=0}
function scheduleDrawerExit(){
 if(drawerExitTimer||!taskDialog.open||narrowTaskWindow())return;
 drawerExitTimer=setTimeout(()=>{drawerExitTimer=0;closeDrawer()},260);
}
function pointerInside(r,x,y){return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom}
function insideActiveBranch(x,y){
 const current=drawerList.querySelector('.zg-level-current'),parent=drawerList.querySelector('.zg-level-parent');
 const anchor=parent&&[...parent.querySelectorAll('.drawer-choice')].find(b=>b.dataset.path===catalogKey(drawerPath));
 return !!(current&&pointerInside(current.getBoundingClientRect(),x,y)||anchor&&pointerInside(anchor.getBoundingClientRect(),x,y));
}
function trackBranchExit(x,y){
 branchPointer={x,y};
 if(!drawerPath.length||!drawerList.classList.contains('zg-cascade')||insideActiveBranch(x,y)){cancelBranchExit();return}
 if(branchExitTimer)return;
 const path=catalogKey(drawerPath);
 branchExitTimer=setTimeout(()=>{
  branchExitTimer=0;
  if(!taskDialog.open||narrowTaskWindow()||catalogKey(drawerPath)!==path||!branchPointer||insideActiveBranch(branchPointer.x,branchPointer.y))return;
  clearTimeout(drawerHover);drawerHoverPoint=null;drawerHoverLock=performance.now()+220;
  drawerPath=drawerPath.slice(0,-1);taskAnchorRect=null;renderDrawer();
  // Collapse one level at a time until the pointer is over a surviving panel or anchor.
  if(branchPointer)trackBranchExit(branchPointer.x,branchPointer.y);
 },440)
}
document.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||!taskDialog.open||narrowTaskWindow())return;
 // A layout update or a stationary pointer must not re-arm branch dismissal.
 if(lastDrawerPointer&&lastDrawerPointer.x===e.clientX&&lastDrawerPointer.y===e.clientY)return;
 lastDrawerPointer={x:e.clientX,y:e.clientY};
 const inside=pointerInside(drawerTrigger.getBoundingClientRect(),e.clientX,e.clientY)||pointerInside(taskDialog.getBoundingClientRect(),e.clientX,e.clientY);
 if(inside){cancelDrawerExit();trackBranchExit(e.clientX,e.clientY)}else{cancelBranchExit();scheduleDrawerExit()}
},true);
document.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&!e.relatedTarget)scheduleDrawerExit()},true);
taskDialog.addEventListener('cancel',e=>{e.preventDefault();closeDrawer()});taskDialog.addEventListener('click',e=>{if(e.target===taskDialog)closeDrawer()});
window.addEventListener('resize',()=>{if(setupMain.classList.contains('drawer-open')){taskAnchorRect=null;drawerList.replaceChildren();syncTaskWindow();renderDrawer()}});

let drawerClosing=false;function closeDrawer(){cancelDrawerExit();cancelBranchExit();branchPointer=null;lastDrawerPointer=null;clearTimeout(drawerHover);if(!setupMain.classList.contains('drawer-open')&&!taskDialog.open)return;drawerClosing=true;setupMain.classList.remove('drawer-open','zg-modal-open');if(taskDialog.open)taskDialog.close();if(drawer.parentNode!==drawerAnchor.parentNode)drawerAnchor.after(drawer);drawer.inert=true;drawer.setAttribute('aria-hidden','true');drawerTrigger.setAttribute('aria-expanded','false');queueMicrotask(()=>drawerClosing=false)}
drawerTrigger.onclick=()=>openDrawer();
drawerTrigger.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!narrowTaskWindow()&&!taskDialog.open){clearTimeout(drawerHover);drawerHover=setTimeout(()=>openDrawer(),420)}});drawerTrigger.addEventListener('pointerleave',()=>{if(!taskDialog.open)clearTimeout(drawerHover)});
taskSearch.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();openDrawer(true)}};queryOne('#zg-task-search-submit').onclick=()=>openDrawer(true);taskSearch.oninput=()=>{if(taskDialog.open)renderDrawer()};
queryOne('#setup-drawer-back').onclick=()=>{drawerPath=drawerPath.slice(0,-1);taskAnchorRect=null;taskSearch.value='';renderDrawer();drawerList.scrollTop=0};
queryOne('#setup-drawer-close').onclick=closeDrawer;queryOne('#zg-task-confirm').onclick=closeDrawer;
const materialPop=queryOne('#setup-material-pop'),materialTrigger=queryOne('#setup-choose-material');
function closeMaterial(){materialPop.hidden=true;materialTrigger.setAttribute('aria-expanded','false');dismissPanelWindow(materialPop)}
function setPreview(w){previewWord=w||{word:'',syllables:''};if(setupActive){sharedFan.dataset.word=previewWord.word;sharedFan.dataset.syllables=previewWord.syllables;if(previewWord.image)sharedFan.dataset.image=previewWord.image;else delete sharedFan.dataset.image;const pair=responseWord(previewWord);sharedFan.dataset.pairWord=pair.word;sharedFan.dataset.pairSyllables=pair.syllables||pair.word;if(pair.image)sharedFan.dataset.pairImage=pair.image;else delete sharedFan.dataset.pairImage;updateFaces()}}
function readDual(id){return queryAll('#'+id+' input').map(x=>Number(x.value))}
function setMaterialStatus(kind,detail='',count=0,needed=0){
 const box=queryOne('#zg-material-status'),title=queryOne('#zg-material-title'),sub=queryOne('#zg-material-detail'),retry=queryOne('#zg-material-retry');
 box.dataset.state=kind;box.hidden=kind==='ready';box.parentElement.classList.toggle('zg-has-status',kind!=='ready');retry.hidden=kind!=='error';
 title.textContent=({catalog:'Загружаем учебные задачи',loading:'Подбираем материал',empty:'Нет подходящего материала',short:'Выбрано '+count+' из '+needed,group:'Выберите условие группы',task:'Выберите учебную задачу',error:'Не удалось загрузить материал',incompatible:'Не удалось объединить задания'})[kind]||'';
 sub.textContent=detail||({catalog:'Подключаем актуальный каталог.',loading:'Проверяем условия отбора…',group:'Откройте название группы в предпросмотре и выберите учебную задачу.',task:'Откройте каталог и отметьте нужные темы.',empty:'Измените учебную задачу или расширьте условия отбора.',short:'Увеличьте допустимую длину слова, измените сложность или уменьшите количество элементов.',incompatible:'В мастерской пока можно объединить только совместимые темы одного типа. Выберите одну задачу или измените набор.'})[kind]||'';
 queryOne('#setup-fan-slot').setAttribute('aria-busy',String(kind==='catalog'||kind==='loading'));queryOne('#setup-word-chips').setAttribute('aria-hidden',String(kind!=='ready'));
}
function refreshMaterial(changePreview=false){
 if(!taskPath.length)return;
 renderAdvancedMaterial();
 const leaf=taskPath.at(-1),[lo,hi]=readDual('setup-length'),[sl,sh]=readDual('setup-syll'),pos=Number(queryOne('#setup-pos').value);
 queryOne('#setup-task-name').textContent=taskPath[0].name;queryOne('#setup-task-path').textContent='';renderSelectedTaskSummary();
 const lm=leaf.preset?.learning;const needsSound=['automation','differentiation'].includes(lm?.mode);const soundRow=queryOne('#workshop-sound-row');soundRow.hidden=!needsSound;if(needsSound&&soundRow.dataset.task!==leaf.id){soundRow.dataset.task=leaf.id;const select=queryOne('#workshop-sound');select.replaceChildren(...[...new Set(catalogPresets.filter(p=>p.kind==='phonetic'&&p.learning.mode==='automation').flatMap(p=>p.learning.sounds||[]))].map(s=>new Option(s.toUpperCase(),s)));select.value=lm.sounds?.[0]||select.options[0]?.value||''}queryOne('#setup-position').hidden=!needsSound;queryOne('#setup-word-filters').hidden=!!leaf.math||lm?.contentKinds?.includes('letters')||lm?.mode==='exercise';queryOne('#setup-math-filters').hidden=!leaf.math;requestMaterial();
 const auto=taskPool();
 const available=auto.filter(w=>!excluded.has(w.word));const requested=gameModes[previewGame]==='sudoku'?getState('sudoku').sudokuSize:+queryOne('#setup-pairs').value;const target=Math.min(requested,available.length);
 if(shuffled){for(let i=available.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[available[i],available[j]]=[available[j],available[i]]}shuffled=false;selectedWords=manual===null?available.slice(0,target):taskPool().filter(w=>manual.has(w.word))}
 else if(manual===null){const kept=selectedWords.filter(w=>available.some(v=>v.word===w.word)).slice(0,target);selectedWords=[...kept,...available.filter(w=>!kept.some(v=>v.word===w.word))].slice(0,target)}
 else selectedWords=taskPool().filter(w=>manual.has(w.word));
 queryOne('#setup-auto').hidden=manual===null;queryOne('#setup-material-count').textContent='Демонстрационные примеры: '+selectedWords.length;queryOne('#setup-word-chips').title='Образцы для оформления; итоговая выборка создаётся игровым генератором';
 const chips=queryOne('#setup-word-chips');chips.querySelector('.zg-more-words')?.remove();const retained=new Map([...chips.querySelectorAll('.setup-word-wrap')].filter(n=>n.dataset.exiting!=='true').map(n=>[n.dataset.word,n]));const wanted=new Set(selectedWords.map(w=>w.word));for(const [word,node] of retained)if(!wanted.has(word)){if(materialPending||node.hidden)node.remove();else removeCell(node);retained.delete(word)}
 for(const w of selectedWords){let wrap=retained.get(w.word),remove;if(!wrap){wrap=document.createElement('span');wrap.className='setup-word-wrap';wrap.dataset.word=w.word;const label=document.createElement('span');label.className='chip setup-word';label.textContent=w.word;remove=document.createElement('button');remove.type='button';remove.className='cancel-dot setup-word-remove';remove.setAttribute('aria-label','Заменить '+w.word);const icon=document.createElement('span');icon.className='repo-icon';icon.style.setProperty('--icon',"url('../../assets/icons-new/cross.svg')");remove.append(icon);wrap.append(label,remove);chips.append(wrap);enterCell(wrap)}else remove=queryOne('.setup-word-remove',wrap);if(typeof w.matchesGroup==='boolean')wrap.dataset.matchesGroup=String(w.matchesGroup);else delete wrap.dataset.matchesGroup;remove.onclick=()=>{excluded.add(w.word);if(manual!==null){manual.delete(w.word);const next=available.find(v=>!manual.has(v.word)&&!excluded.has(v.word));if(next)manual.add(next.word)}refreshMaterial()}}
 const modeNow=gameModes[previewGame],needed=modeNow==='sudoku'?getState('sudoku').sudokuSize:modeNow==='sorting'?1:+queryOne('#setup-pairs').value;
 const incompatible=selectedCatalogTasks.size>1&&activePresets().length!==selectedCatalogTasks.size;
 if(materialPending)setMaterialStatus('loading');else if(materialError)setMaterialStatus('error',materialError);else if(incompatible)setMaterialStatus('incompatible');else if(modeNow==='sorting'&&getState('sorting').count===1&&!getState('sorting').groups[0]?.meaning)setMaterialStatus('group');else if(!auto.length)setMaterialStatus('empty');else if(selectedWords.length<needed&&modeNow!=='maze')setMaterialStatus('short','',selectedWords.length,needed);else setMaterialStatus('ready');
 queryOne('#setup-play').disabled=materialPending||!!materialError||incompatible||selectedWords.length<3||['exercise','math'].includes(leaf.preset?.learning.mode)||!!(leaf.relation&&leaf.relation!=='learn');queryOne('#setup-play').title=leaf.relation&&leaf.relation!=='learn'?'Для этого вида задания пока доступен только макет':'';
 if(!materialPending&&(changePreview||!sharedFan.dataset.word||!selectedWords.some(w=>w.word===previewWord.word))){const first=selectedWords[0]||auto[0];setPreview(first||{word:materialPending?'…':'—',syllables:materialPending?'…':'—'})}
 fitMaterialChips();if(!materialPop.hidden)renderWordList();
}
const materialChipObserver=new ResizeObserver(()=>fitMaterialChips());materialChipObserver.observe(queryOne('#setup-word-chips'));
function fitMaterialChips(){const box=queryOne('#setup-word-chips');if(!box||!box.clientWidth)return;box.querySelector('.zg-more-words')?.remove();const items=[...box.querySelectorAll('.setup-word-wrap')].filter(n=>n.dataset.exiting!=='true');for(const item of items)item.hidden=false;if(!items.length||box.closest('.zg-material-content')?.classList.contains('zg-has-status'))return;const more=document.createElement('button');more.type='button';more.className='chip zg-more-words';more.textContent='…';more.onclick=()=>materialTrigger.click();more.setAttribute('aria-label','Показать весь материал');box.append(more);let i=items.length-1;while(i>=0&&more.offsetTop+more.offsetHeight>box.clientHeight+1)items[i--].hidden=true;if(i===items.length-1)more.remove();else more.title='Ещё '+(items.length-i-1)}
function renderWordList(){const list=queryOne('#setup-word-list'),q=queryOne('#setup-word-search').value.trim().toLocaleLowerCase('ru');list.replaceChildren();for(const w of taskPool().filter(w=>w.word.includes(q)).sort((a,b)=>Number(selectedWords.some(v=>v.word===b.word))-Number(selectedWords.some(v=>v.word===a.word)))){const label=document.createElement('label');label.className='check';const check=document.createElement('input');check.type='checkbox';check.checked=selectedWords.some(v=>v.word===w.word);check.onchange=()=>{if(manual===null)manual=new Set(selectedWords.map(x=>x.word));check.checked?manual.add(w.word):manual.delete(w.word);refreshMaterial()};label.append(check,document.createTextNode(w.word));list.append(label)}}
materialTrigger.onclick=()=>{if(!materialPop.hidden){closeMaterial();return}closeDrawer();closeAll();materialPop.hidden=false;materialTrigger.setAttribute('aria-expanded','true');queryOne('#setup-word-search').value='';renderWordList();presentPanelWindow(materialPop,closeMaterial,'Выбор материала')};
queryOne('#setup-material-done').onclick=closeMaterial;queryOne('#setup-word-search').oninput=renderWordList;queryOne('#setup-auto').onclick=()=>{resetMaterial();refreshMaterial()};queryOne('#setup-shuffle').onclick=()=>{resetMaterial();shuffled=true;refreshMaterial();queryOne('#setup-word-chips').animate([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:220})};
for(const [id,out,suffix] of [['setup-length','setup-length-out',' букв'],['setup-syll','setup-syll-out',''],['setup-math','setup-math-out','']]){const el=queryOne('#'+id),[low,high]=queryAll('input',el);const update=(target)=>{if(+low.value>+high.value){if(target===low)low.value=high.value;else high.value=low.value}const pct=v=>(v-low.min)/(low.max-low.min)*100+'%';el.style.setProperty('--lo',pct(+low.value));el.style.setProperty('--hi',pct(+high.value));queryOne('#'+out).textContent=low.value+'–'+high.value+suffix;if(setupActive){resetMaterial();refreshMaterial()}};low.oninput=()=>update(low);high.oninput=()=>update(high);update()}
for(const [id,out,format] of [['setup-game-level','setup-game-level-out',v=>[...levels,'Случайная'][v-1]],['setup-material-level','setup-material-level-out',v=>[...levels,'Любая'][v-1]],['setup-pairs','setup-pairs-out',v=>v],['setup-rounds','setup-rounds-out',v=>v],['setup-pos','setup-pos-out',v=>['Любая','Начало','Середина','Конец'][v]]]){const el=queryOne('#'+id);const update=()=>{rangeFill(el);queryOne('#'+out).textContent=format(+el.value);if((id==='setup-pos'||id==='setup-material-level')&&setupActive&&taskPath.length){resetMaterial();refreshMaterial(true)}if(id==='setup-pairs'){queryOne('#setup-game-level').setAttribute('aria-description','Количество пар '+el.value);if(setupActive&&taskPath.length)refreshMaterial()}};el.oninput=update;update()}
queryOne('#setup-game-level').addEventListener('input',()=>{if(previewGame!==0)return;const p=queryOne('#setup-pairs');const v=+queryOne('#setup-game-level').value;p.value=[3,4,6,8,10][v===6?Math.floor(Math.random()*5):v-1];p.dispatchEvent(new Event('input'))});
document.addEventListener('workshop-tab',e=>{
 const active=e.detail==='setup';if(active){setupActive=true;queryOne('.setup-header-title').hidden=false;bar.append(navSlot);navSlot.hidden=false;navSlot.append(...barLeft.children,...barRight.children);themeSlot.append(themePicker);queryOne('#setup-fan-slot').append(sharedFan);queryOne('#setup-syllable-slot').append(sharedSyll);queryOne('#setup-limits').append(sharedLimits);setupFooter.hidden=false;queryOne('.footer-copy').hidden=true;if(taskPath.length)refreshMaterial(true);setup.dataset.entered='true'}
 else if(setupActive){setupActive=false;queryOne('.setup-header-title').hidden=true;topline.append(navSlot);barLeft.append(queryOne('#save-demo').previousElementSibling,queryOne('#save-demo'));barRight.append(queryOne('#fullscreen'));topline.insertBefore(themePicker,navSlot);navSlot.hidden=true;closeDrawer();closeMaterial();sharedFan.hidden=false;motionSlot.prepend(sharedFan);motionCopy.insertBefore(sharedSyll,queryOne('#spark-motion'));sharedFooter.append(sharedLimits);setupFooter.hidden=true;queryOne('.footer-copy').hidden=false;for(const k of ['word','syllables','image','pairWord','pairSyllables','pairImage'])delete sharedFan.dataset[k];updateText()}
});
document.addEventListener('pointerdown',e=>{if(!setupActive)return;if(!e.target.closest('.setup-task-wrap,.setup-drawer,.zg-task-dialog'))closeDrawer();if(!e.target.closest('.setup-material'))closeMaterial()});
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
const groupMeaning=document.createElement('section');groupMeaning.className='zg-group-meaning';groupMeaning.hidden=true;queryOne('#zg-advanced-material').before(groupMeaning);
const settings={};const getState=mode=>settings[mode]||(settings[mode]={count:mode==='sorting'?2:6,view:'image',groups:[],mazeSize:'7x4',mazeMode:'arrows',navigation:'sequential',direction:'arrows',sudokuSize:4,sudokuLevel:3,speed:3,stop:true,check:'instant',display:'all',transformation:'small',pairView:'word',pairCount:4});
let animation=null,animationEpoch=0,sceneSignature='',lastPreset='';
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const button=(txt,fn,cls='button')=>{const b=el('button',cls,txt);b.type='button';b.onclick=fn;return b};
function range(label,min,max,value,change){const wrap=el('label','zg-range'),head=el('span','zg-range-head',label),out=el('output','',String(value)),input=el('input');input.type='range';input.min=min;input.max=max;input.value=value;input.setAttribute('aria-label',label);head.append(out);wrap.append(head,input);rangeFill(input);input.oninput=()=>{rangeFill(input);out.textContent=input.value;change(+input.value)};return wrap}
let activeChoice=null,queuedSceneMode=null,queuedSceneFrame=0;
function closeChoice(){activeChoice?.()}
function flushSceneRefresh(){
 if(queuedSceneMode===null||queuedSceneFrame)return;
 queuedSceneFrame=requestAnimationFrame(()=>{
  queuedSceneFrame=0;
  if(activeChoice||queuedSceneMode===null)return;
  const mode=queuedSceneMode;queuedSceneMode=null;
  if(setupActive&&gameModes[previewGame]===mode)renderScene(mode);
 });
}
function requestSceneRefresh(mode){
 if(!setupActive||mode==='memory')return;
 queuedSceneMode=mode;flushSceneRefresh();
}
function attachPreviewMenu(w,trigger,pop,title,hover=false){
 let timer;const close=()=>{clearTimeout(timer);pop.hidden=true;dismissPanelWindow(pop);trigger.setAttribute('aria-expanded','false');if(activeChoice===close){activeChoice=null;flushSceneRefresh()}};
 const open=()=>{clearTimeout(timer);if(!pop.hidden)return;closeChoice();activeChoice=close;pop.hidden=false;trigger.setAttribute('aria-expanded','true');presentPanelWindow(pop,close,title)};
 trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-haspopup','dialog');pop.hidden=true;
 trigger.onclick=()=>pop.hidden?open():close();
 if(hover){w.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!narrowTaskWindow())open()});w.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!narrowTaskWindow())timer=setTimeout(close,180)});pop.addEventListener('pointerenter',()=>clearTimeout(timer));pop.addEventListener('pointerleave',()=>{if(!narrowTaskWindow())timer=setTimeout(close,180)})}
 w.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();trigger.focus()}});
 return {close,open}
}
function choice(label,opts,value,change,config={}){
 const w=el('div','zg-choice'),caption=el('span','zg-choice-label',label),s=el('select');s.hidden=true;caption.hidden=!!config.hideLabel;s.setAttribute('aria-label',label);
 for(const [v,t] of opts){const o=el('option','',t);o.value=v;s.append(o)}s.value=String(value);
 const trigger=button('','', 'zg-select-trigger');trigger.setAttribute('aria-label',label);const text=el('span','zg-select-value',config.title?.()||s.selectedOptions[0]?.textContent||'Выберите'),caret=el('span','zg-select-caret','▾');trigger.append(text,caret);
 const pop=el('div','zg-choice-pop zg-face-menu'),list=el('div','zg-choice-list');const api=attachPreviewMenu(w,trigger,pop,label,!!config.hover);
 const draw=filter=>{list.replaceChildren();const matches=opts.filter(([v,t])=>!filter||t.toLocaleLowerCase('ru').includes(filter));const shown=matches.slice(0,60);if(!filter&&s.value&&!shown.some(([v])=>String(v)===s.value)){const current=opts.find(([v])=>String(v)===s.value);if(current)shown.unshift(current)}for(const [v,t] of shown){const b=button(t,()=>{s.value=String(v);s.dispatchEvent(new Event('change'));api.close();trigger.focus()},'zg-face-option');b.setAttribute('aria-pressed',String(s.value===String(v)));list.append(b)}if(matches.length>shown.length)list.append(el('small','zg-choice-hint','Показано '+shown.length+' из '+matches.length+' · уточните поиск'))};
 s.onchange=()=>{change(s.value);text.textContent=config.title?.()||s.selectedOptions[0]?.textContent||'Выберите';draw('')};
 if(opts.length>12){const search=el('input','zg-choice-search');search.type='search';search.placeholder='Найти';search.setAttribute('aria-label','Поиск: '+label);search.oninput=()=>draw(search.value.toLocaleLowerCase('ru').trim());pop.append(search)}
 pop.append(list);draw('');w.append(caption,s,trigger,pop);return w
}
function optionButtons(label,opts,value,change){const section=el('div','zg-option-section'),heading=el('strong','',label),list=el('div','zg-choice-list');for(const [v,t] of opts){const b=button(t,()=>{for(const x of list.children)x.setAttribute('aria-pressed',String(x===b));change(v)},'zg-face-option');b.setAttribute('aria-pressed',String(String(v)===String(value)));list.append(b)}section.append(heading,list);return section}
function previewEditor(content,title,sections){const wrap=el('div','zg-preview-editor'),trigger=el('button','zg-preview-trigger'),pop=el('div','zg-face-menu zg-preview-options');trigger.type='button';trigger.setAttribute('aria-label',title);trigger.append(content);pop.append(...sections);wrap.append(trigger,pop);attachPreviewMenu(wrap,trigger,pop,title,true);return wrap}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.zg-choice,.zg-preview-editor,.zg-pop-dialog,.zg-face-menu'))closeChoice()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeChoice()});
function check(label,value,change){const w=el('label','zg-check'),i=el('input');i.type='checkbox';i.checked=value;i.onchange=()=>change(i.checked);w.append(i,document.createTextNode(label));return w}
function modesForTask(){const l=taskPath.at(-1)?.preset?.learning;if(l?.mode==='math')return [['number','Число'],['example','Пример']];if(l?.contentKinds?.includes('syllables')&&!l.contentKinds.includes('words'))return [['syllable','Слог']];if(l?.contentKinds?.includes('letters')&&!l.contentKinds.includes('words'))return [['letter','Буква']];if(l?.mode==='reading')return [['word','Слово'],['syllables','По слогам'],['caption','Картинка с подписью']];if(l?.mode==='exercise'){const p=l.exercise?.presentation;return p==='word'?[['word','Текст'],['image','Изображение, если есть']]:[['image','Изображение'],['caption','Изображение с подписью'],['word','Текст']]}return [['image','Картинка'],['caption','Картинка с подписью'],['word','Слово'],['syllables','По слогам']]}
function contentOf(card,kind,w){card.replaceChildren();const text=w?.word||'…',pic=w?.image,d=w?.prompt;card._zgRender={kind,word:w};if(d&&kind!=='word'&&kind!=='syllables'){if(d.kind==='quantity'){const group=el('span','zg-quantity-preview');for(let i=0;i<Math.min(20,d.count);i++){const src=d.srcs?.[i%d.srcs.length];if(src){const img=el('img');img.src='../../assets/words/'+src.split('/').pop();img.alt='';group.append(img)}else group.append(el('span','','●'))}card.append(group);return}if(d.kind==='shape'){const shape=el('span','zg-shape-preview');shape.dataset.shape=d.shape;shape.style.setProperty('--shape-color',d.color||'var(--accent)');card.append(shape);return}} if((kind==='image'||kind==='caption')&&pic){const art=el('span','zg-card-art'+(w?.copies?' is-plural':'')+(w?.small?' is-small':''));for(let i=0;i<(w?.copies||1);i++){const img=el('img');img.src='../../assets/words/'+pic;img.alt=text;img.onerror=()=>{img.replaceWith(el('span','zg-card-copy',text))};art.append(img)}card.append(art);if(kind==='caption')card.append(el('small','',text))}else{card.append(el('span','zg-card-copy',kind==='syllables'?(w?.syllables||text):kind==='syllable'?(w?.syllables||text):kind==='letter'?(text[0]||'М').toUpperCase():kind==='number'?(w?.answer||w?.number||text):kind==='example'?text:text))}}
function paintApprovedCards(){for(const face of queryAll('.zg-card')){const p=face._zgRender;if(p&&!face.classList.contains('zg-simple-cell')&&window.zgPaintPreviewCard)window.zgPaintPreviewCard(face,p.kind,p.word)}}
document.addEventListener('zg-card-renderer-ready',paintApprovedCards);document.addEventListener('workshop-theme-change',paintApprovedCards);
function exampleWord(){return previewWord||{word:'…',syllables:'…'}}
function responseWord(w){if(!w)return {word:'…',syllables:'…'};const d=w.response;if(d?.kind==='image')return {word:d.label,syllables:d.label,image:d.src.split('/').pop(),prompt:d};if(d?.kind==='text')return {word:d.text,syllables:d.text,prompt:d};if(d)return {word:w.answer||w.word,syllables:w.answer||w.word,prompt:d};if(w.answer!=null)return {word:String(w.answer),syllables:String(w.answer)};return w}
function exampleCard(state,key='view',word=exampleWord(),portal=null,cellStyle=false){
 const wrap=el('div','zg-edit-card'),face=button('','', 'zg-card');face.onclick=null;face.classList.toggle('zg-simple-cell',cellStyle);const options=modesForTask();if(!options.some(x=>x[0]===state[key]))state[key]=options[0][0];contentOf(face,state[key],word);if(!cellStyle&&window.zgPaintPreviewCard)window.zgPaintPreviewCard(face,state[key],word);face.setAttribute('aria-label','Изменить вид карточки');const pop=el('div','zg-face-menu');pop.hidden=true;face.setAttribute('aria-expanded','false');
 let captionToggle=null;function syncCellCaption(){if(!captionToggle)return;const shown=['image','caption'].includes(state[key]);captionToggle.hidden=!shown;face.classList.toggle('zg-cell-has-caption-control',shown);captionToggle.textContent=state[key]==='caption'?word.word:'+ подпись';captionToggle.setAttribute('aria-pressed',String(state[key]==='caption'));captionToggle.setAttribute('aria-label',state[key]==='caption'?'Убрать подпись':'Добавить подпись');if(shown)face.querySelector(':scope > small')?.remove()}
 let delay;const open=()=>{clearTimeout(delay);for(const p of queryAll('.zg-face-menu',previewScene))if(p!==pop){p.hidden=true;dismissPanelWindow(p);p._face?.setAttribute('aria-expanded','false')}closeChoice();pop.hidden=false;face.setAttribute('aria-expanded','true');presentPanelWindow(pop,close,'Вид карточки')};const close=()=>{clearTimeout(delay);pop.hidden=true;dismissPanelWindow(pop);face.setAttribute('aria-expanded','false')};pop._face=face;face.onclick=()=>pop.hidden?open():close();wrap.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!narrowTaskWindow())open()});wrap.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!narrowTaskWindow())delay=setTimeout(close,portal?350:120)});pop.addEventListener('pointerenter',()=>clearTimeout(delay));pop.addEventListener('pointerleave',()=>{if(!narrowTaskWindow())delay=setTimeout(close,180)});wrap.addEventListener('keydown',e=>{if(e.key==='Escape'){close();face.focus()}});
 function setKind(v){state[key]=v;contentOf(face,v,word);syncCellCaption();if(setup.dataset.previewGame==='sudoku'){const board=queryOne('.zg-sudoku',previewScene),n=getState('sudoku').sudokuSize;if(board)updateBoard(board,n,n,true)}if(!cellStyle&&window.zgPaintPreviewCard)window.zgPaintPreviewCard(face,v,word);for(const k of pop.children)k.setAttribute('aria-pressed',String(k.dataset.kind===v));close()}
 for(const [v,t] of options){const b=button(t,()=>setKind(v),'zg-face-option');b.dataset.kind=v;b.setAttribute('aria-pressed',String(state[key]===v));pop.append(b)}wrap.append(face);if(cellStyle&&word?.image&&options.some(x=>x[0]==='image')&&options.some(x=>x[0]==='caption')){captionToggle=button('+ подпись',()=>setKind(state[key]==='caption'?'image':'caption'),'zg-cell-caption-toggle');wrap.append(captionToggle);syncCellCaption()}if(portal){pop.classList.add('zg-belt-menu');portal.append(pop)}else wrap.append(pop);return wrap
}
function grid(cols,rows,sudoku=false){const board=el('div','zg-grid'+(sudoku?' zg-sudoku':''));board.style.setProperty('--cols',cols);board.setAttribute('aria-label',(sudoku?'Судоку':'Лабиринт')+' '+cols+' на '+rows);for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const cell=el('span','zg-grid-cell');if(sudoku){const boxRows=cols===9?3:cols===3?1:2,boxCols=cols===3?1:cols/boxRows,shift=cols===3?y:(y%boxRows)*boxCols+Math.floor(y/boxRows);const level=getState('sudoku').sudokuLevel||3,targets={3:[1,1,2,2,3],4:[2,3,5,6,8],6:[5,7,9,11,13],9:[8,11,14,18,21]},blanks=targets[cols][level-1],index=y*cols+x; const isBlank=(index*(cols===9?10:cols===6?7:cols===4?5:4))%(cols*cols)<blanks;cell.dataset.blank=String(isBlank);if(!isBlank){if(taskPath.at(-1)?.math)cell.textContent=String((x+shift)%cols+1);else{const entry=realPool[(x+shift)%cols],kind=getState('sudoku').view;if(entry?.image&&['image','caption'].includes(kind)){const img=el('img');img.src='../../assets/words/'+entry.image;img.alt=entry.word;cell.append(img);if(kind==='caption'){cell.classList.add('zg-grid-captioned');cell.append(el('small','zg-grid-caption',entry.word))}}else if(entry){cell.textContent=kind==='syllables'?(entry.syllables||entry.word):entry.word}else{cell.textContent='•';cell.classList.add('is-placeholder')}}}if(cols>3){if(x%boxCols===0&&x>0)cell.classList.add('zg-box-left');if(y%boxRows===0&&y>0)cell.classList.add('zg-box-top')}}else if(y===0&&x===0)cell.classList.add('is-start');else if(y===rows-1&&x===cols-1)cell.classList.add('is-finish');board.append(cell)}return board}
const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function glowPreview(node){if(!node||reduceMotion())return;const cards=node.matches('.zg-card,.face.shared-card-render')?[node]:queryAll('.zg-card,.face.shared-card-render',node);const targets=cards.length?cards:[node];for(const target of targets){target._zgGlow?.cancel();const art=target.querySelector('.zg-approved-art svg,.shared-card-svg');if(art){target._zgGlow=art.animate([{filter:'none'},{filter:'drop-shadow(0 0 5px var(--zg-signal))'},{filter:'none'}],{duration:540,easing:'ease-out'})}else{target._zgGlow=target.animate([{boxShadow:'0 0 0 0 transparent'},{boxShadow:'0 0 0 3px var(--zg-signal)'},{boxShadow:'0 0 0 0 transparent'}],{duration:540,easing:'ease-out'})}}}
function enterCell(node){if(!reduceMotion())node.animate([{opacity:0,transform:'scale(.84)'},{opacity:1,transform:'scale(1)'}],{duration:200,easing:'ease-out'})}
function removeCell(node){if(reduceMotion()){node.remove();return}node.dataset.exiting='true';const anim=node.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.78)'}],{duration:150,easing:'ease-in',fill:'forwards'});anim.onfinish=()=>{node.remove();if(node.classList.contains('setup-word-wrap'))fitMaterialChips()}}
function updateBoard(board,cols,rows,sudoku=false){const fresh=grid(cols,rows,sudoku);const old=[...board.children].filter(c=>c.dataset.exiting!=='true'),next=[...fresh.children];board.style.setProperty('--cols',cols);board.setAttribute('aria-label',fresh.getAttribute('aria-label'));
 for(let i=0;i<next.length;i++){const cell=old[i];if(!cell){board.append(next[i]);enterCell(next[i]);continue}if(sudoku)cell.dataset.blank=next[i].dataset.blank;const changed=cell.innerHTML!==next[i].innerHTML||cell.className!==next[i].className;if(changed){if(!reduceMotion()&&cell.childNodes.length&&!next[i].childNodes.length){const ghost=el('span','zg-cell-ghost');ghost.append(...cell.childNodes);cell.replaceChildren(ghost);ghost.animate([{opacity:1},{opacity:0}],{duration:150,fill:'forwards'}).onfinish=()=>ghost.remove()}else{cell.replaceChildren(...next[i].childNodes);enterCell(cell)}cell.className=next[i].className}}
 for(let i=next.length;i<old.length;i++)removeCell(old[i]);glowPreview(board);return board}
function navigationText(s){if(s.mazeMode==='rule')return 'По правилу';if(s.direction==='letters')return s.navigation==='sequential'?'П  П  В  Н':s.navigation==='diagonal'?'2П  ↗  2Н':'3П  2В  2Н';return s.navigation==='sequential'?'→  →  ↑  ↓':s.navigation==='diagonal'?'2→  ↗  2↓':'3→  2↑  2↓'}
function stopAnimation(){animationEpoch++;if(animation){animation.cancel();animation=null}}
function animateBelt(track,s){stopAnimation();const epoch=animationEpoch,card=track.firstElementChild,travel=[8000,6500,5000,3500,2400][s.speed-1],start=()=>{if(epoch!==animationEpoch||!track.isConnected)return;const w=track.clientWidth,c=card.offsetWidth;if(!w||!c)return;const left=-c-10,right=w+10,center=(w-c)/2;
 const move=(a,b,t,done)=>{animation=card.animate([{transform:'translateX('+a+'px)'},{transform:'translateX('+b+'px)'}],{duration:t,easing:'linear',fill:'forwards'});animation.onfinish=()=>{if(epoch===animationEpoch)done()}};
 if(!s.stop){move(left,right,travel,start);return}
 move(left,center,travel/2,()=>{const go=button('▶',()=>{go.remove();move(center,right,travel/2,start)},'zg-belt-go');go.setAttribute('aria-label','Продолжить движение');go.title='Продолжить';track.append(go)})
 };track.querySelector('.zg-belt-go')?.remove();requestAnimationFrame(start)
}
function sortingOptions(){const p=taskPath.at(-1)?.preset;const available=(p?.sorting||[]).map((g,i)=>({id:'preset:'+i,name:g.name,count:g.count,learning:g.learning,filters:g.filters}));for(const n of catalogPresets){if(!['lexical','automation','differentiation','structure','reading','math','search'].includes(n.learning.mode))continue;if(n.learning.mode==='lexical'&&!n.learning.categoryPaths?.length)continue;available.push({id:'catalog:'+n.id,name:n.title+(n.learning.mode==='lexical'&&n.learning.categoryPaths?.length?' · '+n.learning.categoryPaths[0].split('/')[0]:''),count:4,learning:n.learning,filters:n.filters})}return available}
function presetGroups(s){const p=taskPath.at(-1)?.preset,id=p?.id||'';if(s.presetId===id)return;s.presetId=id;const g=sortingOptions().filter(x=>x.id.startsWith('preset:'));s.count=Math.min(6,Math.max(2,g.length||2));s.groups=Array.from({length:s.count},(_,i)=>({name:g[i]?.name||'Группа '+(i+1),meaning:g[i]?.id||'',count:g[i]?.count||4,edited:false}))}
function renderSorting(s){
 presetGroups(s);
 const left=el('div','zg-tray-side'),right=el('div','zg-tray-side'),center=exampleCard(s),trays=new Map();
 const reject=el('div','zg-reject-zone');reject.append(el('strong','','Не подходит'),el('span','zg-reject-mark','×'));reject.setAttribute('aria-label','Область для материала, не соответствующего условию');reject.hidden=true;
 const add=button('+ Добавить группу',()=>{if(s.count>=6)return;s.count++;draw(true);glowPreview(previewScene);refreshMaterial(false)},'zg-add-group zg-add-preview-group');
 const options=sortingOptions(),opts=[['','Выберите смысл'],...options.map(o=>[o.id,o.name])];
 function makeTray(g,i){
  const box=el('div','zg-tray'),header=el('div','zg-tray-head');
  const picker=choice('Условие группы '+(i+1),opts,g.meaning,v=>{g.meaning=v;const meaning=options.find(o=>o.id===v);if(meaning&&!g.edited){g.name=meaning.name.split(' · ')[0];name.value=g.name}glowPreview(box);materialKey='';refreshMaterial(false)},{hover:true,hideLabel:true,title:()=>g.name});
  picker.classList.add('zg-tray-picker');picker.querySelector('.zg-select-trigger').title=g.name;
  const name=el('input','zg-tray-name');name.value=g.name;name.hidden=true;name.setAttribute('aria-label','Название группы '+(i+1));
  const rename=button('✎',()=>{closeChoice();name.hidden=false;picker.hidden=true;name.value=g.name;name.focus();name.select()},'zg-rename-group');rename.setAttribute('aria-label','Изменить название группы '+(i+1));
  function finishName(save=true){if(name.hidden)return;if(save&&name.value.trim()){g.name=name.value.trim();g.edited=true;picker.querySelector('.zg-select-value').textContent=g.name;picker.querySelector('.zg-select-trigger').title=g.name}name.hidden=true;picker.hidden=false}
  name.onblur=()=>finishName();name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();finishName();rename.focus()}else if(e.key==='Escape'){e.preventDefault();finishName(false);rename.focus()}};
  const cells=el('div','zg-tray-cells'),fill=()=>{const current=[...cells.children].filter(n=>n.dataset.exiting!=='true');for(let j=current.length;j<g.count;j++){const cell=el('span','zg-tray-cell');cells.append(cell);enterCell(cell)}for(let j=g.count;j<current.length;j++)removeCell(current[j])};
  fill();
  const remove=button('×',()=>{if(s.count<=1)return;closeChoice();s.groups.splice(i,1);s.count--;renderScene('sorting');materialKey='';refreshMaterial(false);glowPreview(previewScene)},'zg-remove-group');remove.setAttribute('aria-label','Удалить группу '+(i+1));
  header.append(picker,name,rename);box.append(header,remove,cells,range('Элементы',2,12,g.count,v=>{g.count=v;fill();glowPreview(box)}));return {box,remove};
 }
 function draw(animate=false){
  const before=new Map([...trays].map(([i,t])=>[i,t.box.getBoundingClientRect()]));
  for(const [i,t] of trays)if(i>=s.count){trays.delete(i);removeCell(t.box)}
  for(let i=0;i<s.count;i++){
   const g=s.groups[i]||(s.groups[i]={name:'Группа '+(i+1),meaning:'',count:4,edited:false});
   let t=trays.get(i),fresh=!t;if(fresh){t=makeTray(g,i);trays.set(i,t)}
   const parent=i<Math.ceil(s.count/2)?left:right;if(t.box.parentNode!==parent)parent.append(t.box);
   t.remove.hidden=s.count<=1;if(animate&&fresh)enterCell(t.box);
  }
  reject.hidden=s.count!==1;add.disabled=s.count>=6;previewScene.classList.toggle('zg-sorting-single',s.count===1);
  if(animate&&!reduceMotion())for(const [i,t] of trays){const old=before.get(i);if(!old)continue;const now=t.box.getBoundingClientRect(),dx=old.left-now.left,dy=old.top-now.top;if(Math.abs(dx)+Math.abs(dy)>1)t.box.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}],{duration:230,easing:'ease-out'})}
 }
 right.append(reject);previewScene.append(left,center,right);previewControls.append(add);draw();extraRules.append(choice('Проверка',[['instant','Сразу после перемещения'],['correct','Проверить и исправить'],['finish','Проверить и окончить']],s.check,v=>s.check=v),choice('Показывать',[['all','Все карточки'],['one','По одной'],['three','По три'],['five','По пять']],s.display,v=>s.display=v))
}
function resolveAdvancedRule(rule){const id=typeof rule==='string'?rule:rule.id;const preset=catalogPresets.find(p=>p.id===id);if(!preset)return null;const p=structuredClone(preset),l=p.learning;if(typeof rule==='object'&&rule.position&&l.sounds?.length){for(const sound of l.sounds)l.rules[sound]={...l.rules[sound],positions:[rule.position]}}return p}
function renderAdvancedMaterial(){const root=queryOne('#zg-advanced-material'),p=taskPath.at(-1)?.preset;root.hidden=!p||['math','exercise'].includes(p.learning.mode);if(root.hidden)return;const s=getState(gameModes[previewGame]);s.advanced??={additional:[],exclusions:[]};const key=JSON.stringify([catalogLoadedFor,p.id,s.advanced]);if(root.dataset.key===key)return;root.dataset.key=key;root.replaceChildren();const title=el('strong','zg-advanced-title','Дополнительные условия');root.append(title);const opts=[['','Выберите условие'],...catalogPresets.filter(x=>!x.sorting&&['lexical','automation','differentiation','structure','reading','search'].includes(x.learning.mode)&&!(x.learning.mode==='lexical'&&!x.learning.categoryPaths?.length)).map(x=>[x.id,x.title+(x.learning.categoryPaths?.length===1?' · '+x.learning.categoryPaths[0].split('/')[0]:'')])];for(const kind of ['additional','exclusions']){const group=el('div','zg-advanced-group');s.advanced[kind].forEach((rule,i)=>{const id=typeof rule==='string'?rule:rule.id;const row=el('div','zg-advanced-row'),fields=el('div','zg-advanced-fields');fields.append(choice(kind==='additional'?'Дополнительное правило':'Исключение',opts,id,v=>{s.advanced[kind][i]={id:v,position:''};materialKey='';refreshMaterial(true)}));const selected=catalogPresets.find(p=>p.id===id);if(selected?.learning.sounds?.length)fields.append(choice('Позиция звука',[['','Любая'],['начало','Начало'],['середина','Середина'],['конец','Конец']],typeof rule==='object'?rule.position||'':'',v=>{s.advanced[kind][i]={id,position:v};materialKey='';refreshMaterial(true)}));row.append(fields);const remove=button('×',()=>{s.advanced[kind].splice(i,1);materialKey='';refreshMaterial(true)},'zg-rule-remove');remove.setAttribute('aria-label',kind==='additional'?'Удалить правило':'Удалить исключение');row.append(remove);group.append(row)});group.append(button(kind==='additional'?'+ Дополнительное правило':'+ Исключение',()=>{s.advanced[kind].push({id:'',position:''});root.dataset.key='';renderAdvancedMaterial()},'zg-add-group'));root.append(group)}}
function renderScene(mode){
 queuedSceneMode=null;if(queuedSceneFrame){cancelAnimationFrame(queuedSceneFrame);queuedSceneFrame=0}closeChoice();stopAnimation();previewScene.replaceChildren();previewControls.replaceChildren();extraRules.replaceChildren();groupMeaning.replaceChildren();groupMeaning.hidden=true;previewScene.className='zg-scene zg-scene-'+mode;gameExtra.hidden=mode==='memory';setup.dataset.previewGame=mode;const s=getState(mode),slot=queryOne('#setup-fan-slot');sharedFan.remove();gameExtra.remove();if(mode==='memory'){slot.append(sharedFan);sharedFan.hidden=false;sharedFan.className='fan';sharedFan.dataset.previewGame='memory'}else{slot.append(gameExtra,sharedFan);sharedFan.hidden=true}if(pairInput.dataset.mode!==mode){if(pairInput.dataset.mode)getState(pairInput.dataset.mode).quantity=+pairInput.value;pairInput.dataset.mode=mode;const limits={memory:[3,10,6],conveyor:[1,24,8],matching:[1,8,4],transformations:[1,20,5]};const [min,max,value]=limits[mode]||[1,12,6];pairInput.min=min;pairInput.max=max;pairInput.value=s.quantity??value;rangeFill(pairInput);queryOne('#setup-pairs-out').textContent=pairInput.value}
 pairRow.hidden=['sorting','maze','sudoku'].includes(mode);roundRow.hidden=mode!=='memory';peekRow.hidden=mode!=='memory';pairLabel.textContent=mode==='memory'?'Количество пар':mode==='matching'?'Количество групп':mode==='conveyor'?'Количество карточек':'Количество заданий';
 if(mode==='sorting')renderSorting(s);
 if(mode==='maze'){const [a,b]=s.mazeSize.split('x').map(Number);let board=grid(a,b);const nav=el('div','zg-navigation',navigationText(s)),boardWrap=el('div','zg-board-wrap'),right=el('div','zg-cell-example'),navWrap=el('div','zg-nav-example');
 boardWrap.append(previewEditor(board,'Размер поля',[optionButtons('Размер поля',['4x3','5x3','7x4','8x5','9x5'].map(x=>[x,x.replace('x',' × ')]),s.mazeSize,v=>{s.mazeSize=v;const [c,r]=v.split('x').map(Number);board=updateBoard(board,c,r)})]));
 if(s.mazeMode==='arrows')navWrap.append(previewEditor(nav,'Показ направления',[optionButtons('Способ показа',[['sequential','Поочерёдно'],['counted','С количеством ходов'],['diagonal','С диагональными ходами']],s.navigation,v=>{s.navigation=v;nav.textContent=navigationText(s);glowPreview(nav)}),optionButtons('Обозначение',[['arrows','Стрелки'],['letters','Буквы']],s.direction,v=>{s.direction=v;nav.textContent=navigationText(s);glowPreview(nav)})]));else navWrap.append(nav);
 right.append(exampleCard(s,'view',exampleWord(),null,true),navWrap);previewScene.append(boardWrap,right);extraRules.append(choice('Режим',[['arrows','По стрелкам'],['rule','По правилу']],s.mazeMode,v=>{s.mazeMode=v;renderScene(mode)}))}
 if(mode==='sudoku'){const right=el('div','zg-cell-example'),boardWrap=el('div','zg-board-wrap');right.append(exampleCard(s,'view',exampleWord(),null,true));let board=grid(s.sudokuSize,s.sudokuSize,true);boardWrap.append(previewEditor(board,'Размер поля',[optionButtons('Размер поля',[3,4,6,9].map(n=>[n,n+' × '+n]),String(s.sudokuSize),v=>{s.sudokuSize=+v;board=updateBoard(board,s.sudokuSize,s.sudokuSize,true);refreshMaterial(false)})]));previewScene.append(boardWrap,right)}
 if(mode==='matching'){previewScene.append(exampleCard(s),el('span','zg-arrow','↔'),exampleCard(s,'pairView',responseWord(exampleWord())));extraRules.append(choice('Проверка',[['instant','Сразу'],['finish','В конце']],s.check,v=>s.check=v))}
 if(mode==='transformations'){const t=taskPath.at(-1)?.preset?.learning?.exercise?.task;if(s.lastTask!==t){s.lastTask=t;if(t==='one-many')s.transformation='many';else if(t==='diminutive')s.transformation='small';else if(taskPath.at(-1)?.preset?.learning?.mode==='reading')s.transformation='reading'}const source=exampleWord(),target=responseWord(source);previewScene.append(exampleCard(s,'view',source),el('span','zg-arrow zg-transform-arrow','→'),exampleCard(s,'pairView',target));extraRules.append(check('Перемешивать карточки',s.random!==false,v=>s.random=v))}
 if(mode==='conveyor'){const track=el('div','zg-belt');previewScene.append(track);track.append(exampleCard(s,'view',exampleWord(),previewScene));extraRules.append(range('Скорость',1,5,s.speed,v=>{s.speed=v;animateBelt(track,s);glowPreview(track)}),check('Остановка по центру',s.stop,v=>{s.stop=v;animateBelt(track,s);glowPreview(track)}));animateBelt(track,s)}
 previewControls.hidden=!previewControls.children.length;queryOne('#setup-limits').hidden=false;queryOne('#setup-play').disabled=mode!=='memory'||selectedWords.length<3||selectedCatalogTasks.size>1&&activePresets().length!==selectedCatalogTasks.size||materialPending||!!materialError||['exercise','math'].includes(taskPath.at(-1)?.preset?.learning.mode);if(mode!=='memory')queryOne('#setup-play').title='Предпросмотр: запуск с этими настройками пока не подключён';
}
const previousRefresh=refreshMaterial;
refreshMaterial=function(...args){if(!taskPath.length)return;previousRefresh(...args);const mode=gameModes[previewGame];if(mode!=='memory'){queryOne('#setup-play').disabled=true;queryOne('#setup-play').title='Предпросмотр компонентов; запуск пока не подключён';if(setupActive&&args[0]&&!materialPending)requestSceneRefresh(mode)}};
for(const b of queryAll('[data-game-choice]'))b.addEventListener('click',()=>{previewGame=+b.dataset.gameChoice;closeDrawer();const mode=gameModes[previewGame];loadTaskCatalog(mode);renderScene(mode)});
queryOne('#setup-game-level').addEventListener('input',()=>{const mode=gameModes[previewGame],s=getState(mode),n=+queryOne('#setup-game-level').value,k=n===6?Math.floor(Math.random()*5):n-1;if(mode==='sudoku'){s.sudokuLevel=k+1;const board=queryOne('.zg-sudoku',previewScene);if(board)updateBoard(board,s.sudokuSize,s.sudokuSize,true);return}
 if(mode==='maze')s.mazeSize=['4x3','5x3','7x4','8x5','9x5'][k];else if(mode==='sorting'){const controls=queryAll('.zg-tray input[type=range]',previewScene);if(controls.length){for(const input of controls){input.value=[2,3,4,6,8][k];input.dispatchEvent(new Event('input'))}return}s.groups.forEach(g=>g.count=[2,3,4,6,8][k])}else if(mode==='conveyor')s.speed=k+1;if(mode!=='memory')renderScene(mode);glowPreview(mode==='memory'?sharedFan:previewScene)});
document.addEventListener('workshop-tab',e=>{if(e.detail==='setup'){renderScene(gameModes[previewGame]);loadTaskCatalog(gameModes[previewGame])}else{stopAnimation();gameExtra.hidden=true}});
document.addEventListener('workshop-face-change',()=>{if(setupActive&&previewGame!==0&&sceneSignature!==String(previewWord?.word)){sceneSignature=String(previewWord?.word);requestSceneRefresh(gameModes[previewGame])}});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.zg-edit-card,.zg-face-menu,.zg-pop-dialog,.zg-preview-editor,.zg-choice'))for(const p of queryAll('.zg-edit-card .zg-face-menu,.zg-belt-menu')){p.hidden=true;dismissPanelWindow(p);p._face?.setAttribute('aria-expanded','false')}});
queryOne('#workshop-sound').onchange=()=>{materialKey='';refreshMaterial(true)};queryOne('#zg-material-retry').onclick=()=>{if(!taskPath.length){loadTaskCatalog(gameModes[previewGame]);return}materialKey='';refreshMaterial(true)};
queryOne('#setup-pairs').addEventListener('input',()=>{glowPreview(previewGame===0?sharedFan:previewScene)});
queryOne('#setup-material-level').addEventListener('input',()=>{glowPreview(previewGame===0?sharedFan:previewScene)});
if(new URLSearchParams(location.search).get('tab')==='setup')queryOne('.tabs button[data-tab=setup]').click();
