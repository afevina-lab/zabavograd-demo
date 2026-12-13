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
function updateFaces(){for(const name of ['pair','center']){const item=queryOne('[data-face='+name+']'),v=faceValues[name],img=queryOne('img',item),word=queryOne('.sample-word',item);item.dataset.renderKind=v==='image'?'picture':v;img.hidden=v==='word';word.hidden=v!=='word';img.classList.toggle('silhouette',v==='silhouette');img.src=v==='outline'?'outline.webp':'../../assets/words/lisa-20261127.webp'}const mark=queryOne('.back-mark'),v=faceValues.back;queryOne('.back').dataset.renderKind=({numbers:'number',colors:'color',shapes:'shape'})[v];mark.className='back-mark'+(v==='colors'?' color':v==='shapes'?' shape':'');mark.textContent=v==='numbers'?'1':'';updateText()}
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
 const joinedGame=G&&G[1]<A[1]-rim-3&&G[0]>A[0]+ar&&G[2]<A[2]-ar;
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
 <path d="${inner}" class="menu-paper-grain"/>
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
function mapCatalogNode(node){const image=node.picture?.image?.src?.split('/').pop();return {name:node.title,image,pictureLabel:node.picture?.label,children:node.children?.length?node.children.map(mapCatalogNode):undefined,preset:node.preset,unavailableReason:node.unavailableReason,topic:node.topic};}
let catalogLoadedFor='';
async function loadTaskCatalog(game,initial=false){try{const response=await fetch('../../task-catalogs/'+game+'.json');if(!response.ok)throw new Error('catalog unavailable');const data=await response.json();const rootNode=mapCatalogNode(data.tree);setupTree=rootNode.children||[];if(catalogLoadedFor!==game)selectedCatalogTasks.clear();catalogLoadedFor=game;const path=[];let found=false;const walk=(nodes,trail=[])=>{for(const n of nodes||[]){const next=[...trail,n];if(n.preset&&!n.unavailableReason&&!found){path.push(...next);found=true;return}walk(n.children,next);if(found)return}};walk(setupTree);taskPath=path.length?path:[setupTree[0]].filter(Boolean);drawerPath=[];renderDrawer();if(taskPath.length){const leaf=taskPath.at(-1);if(leaf.image)setPreview({word:leaf.name,syllables:leaf.name,image:leaf.image});refreshMaterial(true)}else queryOne('#setup-task-path').textContent='Выберите задачу из каталога'}catch{setupTree=[];taskPath=[];drawerList.replaceChildren();const message=document.createElement('p');message.className='hint';message.textContent='Каталог задач недоступен';drawerList.append(message)}}
let taskPath=[],drawerPath=[],selectedCatalogTasks=new Map(),manual=null,selectedWords=[],excluded=new Set(),shuffled=false,previewWord=examples[0],setupActive=false;
const drawer=queryOne('#setup-drawer'),drawerList=queryOne('#setup-drawer-list'),drawerTrigger=queryOne('#setup-task-trigger'),taskSearch=queryOne('#setup-task-search');
const mathWords=()=>{const [l,h]=readDual('setup-math');return Array.from({length:h-l+1},(_,i)=>({word:String(l+i),syllables:String(l+i),number:l+i,tag:'math'}))};
const taskPool=()=>taskPath.at(-1).math?mathWords():examples;
const resetMaterial=()=>{manual=null;excluded.clear();shuffled=false};
const navSlot=queryOne('#setup-nav-slot'),bar=queryOne('.bar'),themePicker=queryOne('.theme-picker'),topline=queryOne('.topline'),barLeft=queryOne('.bar-side'),barRight=queryOne('.bar-side.end');
const themeSlot=queryOne('#setup-theme-slot');
// Preserve parent rows while expanding descendants in the same workspace.
let drawerHover;
function catalogKey(path){return path.map(n=>n.name).join(' / ')}
function selectableLeaves(node,path){const next=[...path,node];if(node.unavailableReason)return[];return node.children?.length?node.children.flatMap(child=>selectableLeaves(child,next)):[{node,path:next}]}
function selectedState(node,path){const leaves=selectableLeaves(node,path),count=leaves.filter(x=>selectedCatalogTasks.has(catalogKey(x.path))).length;return count===0?'false':count===leaves.length?'true':'mixed'}
function renderSelectedTaskSummary(){let summary=queryOne('#setup-selected-tasks');if(!summary){summary=document.createElement('div');summary.id='setup-selected-tasks';summary.className='selected-task-summary';queryOne('#setup-drawer-crumb').after(summary)}summary.replaceChildren();if(!selectedCatalogTasks.size){summary.textContent='Выберите одну или несколько категорий';return}const count=document.createElement('span');count.className='selected-task-count';count.textContent='Выбрано: '+selectedCatalogTasks.size;summary.append(count);for(const [key,item] of selectedCatalogTasks){const chip=document.createElement('span');chip.className='selected-task-chip';chip.textContent=item.path.at(-1).name;const remove=document.createElement('button');remove.type='button';remove.setAttribute('aria-label','Убрать '+item.path.at(-1).name);remove.textContent='×';remove.onclick=()=>{selectedCatalogTasks.delete(key);renderDrawer()};chip.append(remove);summary.append(chip)}}
function renderDrawer(){
 const q=taskSearch.value.trim().toLocaleLowerCase('ru');
 queryOne('#setup-drawer-title').textContent='Учебная задача';
 queryOne('#setup-drawer-back').disabled=!drawerPath.length;
 queryOne('#setup-drawer-crumb').textContent=drawerPath.map(x=>x.name).join(' › ')||'Все категории';
 const flat=(arr,path=[])=>arr.flatMap(n=>n.children?.length?flat(n.children,[...path,n]):[{node:n,path:[...path,n]}]);
 const groups=q?[{nodes:flat(setupTree).filter(x=>x.path.some(n=>n.name.toLocaleLowerCase('ru').includes(q))),prefix:[],search:q}]:[{prefix:drawerPath,search:'',nodes:(drawerPath.at(-1)?.children||setupTree).map(node=>({node,path:[...drawerPath,node]}))}];
 const existing=[...drawerList.children];
 for(let depth=0;depth<groups.length;depth++){
  const group=groups[depth],key=JSON.stringify([group.search,group.prefix.map(n=>n.name)]);
  let row=existing[depth];
  if(!row||row.dataset.key!==key){
   row=document.createElement('section');row.className='drawer-level';row.dataset.key=key;
   const grid=document.createElement('div');grid.className='drawer-level-grid';grid.style.setProperty('--choices',String(Math.max(1,Math.min(5,group.nodes.length))));
   if(depth&&!q){const label=document.createElement('div');label.className='drawer-level-title';label.textContent=group.prefix.at(-1).name;row.append(label)}
   if(!group.nodes.length){const p=document.createElement('p');p.className='hint';p.textContent='Ничего не найдено';grid.append(p)}
   for(const {node,path} of group.nodes){
    const item=document.createElement('div');item.className='drawer-choice-row';
    const check=document.createElement('button');check.type='button';check.className='drawer-select';check.setAttribute('role','checkbox');check.setAttribute('aria-checked',selectedState(node,path));check.setAttribute('aria-label','Выбрать '+path.map(x=>x.name).join(' · '));check.disabled=!selectableLeaves(node,path).length;check.textContent=selectedState(node,path)==='true'?'✓':selectedState(node,path)==='mixed'?'−':'';
    check.onclick=e=>{e.stopPropagation();const leaves=selectableLeaves(node,path),all=leaves.length&&leaves.every(x=>selectedCatalogTasks.has(catalogKey(x.path)));for(const leaf of leaves){const k=catalogKey(leaf.path);if(all)selectedCatalogTasks.delete(k);else selectedCatalogTasks.set(k,leaf)}renderDrawer()};
    const b=document.createElement('button');b.type='button';b.className='drawer-choice';b.dataset.node=node.name;b.dataset.path=catalogKey(path);const art=document.createElement('span');art.className='drawer-art';
    if(node.image){const img=document.createElement('img');img.src='../../assets/words/'+node.image;img.alt='';art.append(img)}else{art.textContent=node.symbol||'✦';art.classList.add('drawer-symbol')}
    const title=document.createElement('span');title.className='drawer-label';title.textContent=q?path.map(n=>n.name).join(' · '):node.name;b.append(art,title);
    if(node.children?.length){const more=document.createElement('span');more.className='drawer-more';more.textContent='›';b.append(more);b.onclick=()=>{drawerPath=path;taskSearch.value='';renderDrawer();drawerList.scrollTop=0}}
    else {b.disabled=!!node.unavailableReason;b.title=node.unavailableReason||'';b.onclick=()=>{if(node.unavailableReason)return;taskPath=path;resetMaterial();if(node.preset?.presentation==='words'){faceValues.pair='word';faceValues.center='word';updateFaces()}else if(faceValues.center==='word'){faceValues.center='image';updateFaces()}if(node.image)setPreview({word:node.pictureLabel||node.name,syllables:node.name,image:node.image});refreshMaterial(true)}}
    item.append(check,b);grid.append(item)
   }
   row.append(grid);if(existing[depth])drawerList.replaceChild(row,existing[depth]);else drawerList.append(row);
  }
  for(const item of row.querySelectorAll('.drawer-choice-row')){const b=item.querySelector('.drawer-choice'),check=item.querySelector('.drawer-select'),match=group.nodes.find(x=>catalogKey(x.path)===b.dataset.path);if(match){const state=selectedState(match.node,match.path);check.setAttribute('aria-checked',state);check.textContent=state==='true'?'✓':state==='mixed'?'−':'';b.setAttribute('aria-pressed',String(match.node.children?.length?drawerPath[depth]===match.node:taskPath.includes(match.node)))}}
 }
 while(drawerList.children.length>groups.length)drawerList.lastElementChild.remove();
 renderSelectedTaskSummary()
}
function openDrawer(){if(!setupActive)return;closeAll();closeMaterial();if(!setupMain.classList.contains('drawer-open')){drawerPath=taskPath.slice(0,-1);setupMain.classList.add('drawer-open');drawer.inert=false;drawer.setAttribute('aria-hidden','false');drawerTrigger.setAttribute('aria-expanded','true')}drawerList.scrollTop=0;renderDrawer()}
function closeDrawer(){clearTimeout(drawerHover);setupMain.classList.remove('drawer-open');drawer.inert=true;drawer.setAttribute('aria-hidden','true');drawerTrigger.setAttribute('aria-expanded','false')}
drawerTrigger.onclick=openDrawer;

taskSearch.onfocus=openDrawer;taskSearch.oninput=()=>{openDrawer();renderDrawer();drawerList.scrollTop=0};
queryOne('#setup-drawer-back').onclick=()=>{drawerPath.pop();taskSearch.value='';renderDrawer();drawerList.scrollTop=0};
queryOne('#setup-drawer-close').onclick=closeDrawer;
const materialPop=queryOne('#setup-material-pop'),materialTrigger=queryOne('#setup-choose-material');
function closeMaterial(){materialPop.hidden=true;materialTrigger.setAttribute('aria-expanded','false')}
function setPreview(w){previewWord=w||examples[0];if(setupActive){sharedFan.dataset.word=previewWord.word;sharedFan.dataset.syllables=previewWord.syllables;if(previewWord.image)sharedFan.dataset.image=previewWord.image;else delete sharedFan.dataset.image;updateText()}}
function readDual(id){return queryAll('#'+id+' input').map(x=>Number(x.value))}
function refreshMaterial(changePreview=false){
 const leaf=taskPath.at(-1),[lo,hi]=readDual('setup-length'),[sl,sh]=readDual('setup-syll'),pos=Number(queryOne('#setup-pos').value);
 queryOne('#setup-task-name').textContent=taskPath[0].name;queryOne('#setup-task-path').textContent=taskPath.slice(1).map(n=>n.name).join(' · ');
 queryOne('#setup-position').hidden=!leaf.sound;queryOne('#setup-word-filters').hidden=!!leaf.math;queryOne('#setup-math-filters').hidden=!leaf.math;
 const auto=taskPool().filter(w=>{if(leaf.math)return true;const n=w.word.length,s=w.syllables.split('-').length;if(n<lo||n>hi||s<sl||s>sh)return false;if(leaf.tag&&w.tag!==leaf.tag)return false;if(leaf.short&&s>2)return false;if(leaf.sound){if(!w.word.includes(leaf.sound))return false;if(pos===1&&!w.word.startsWith(leaf.sound)||pos===2&&!w.word.slice(1,-1).includes(leaf.sound)||pos===3&&!w.word.endsWith(leaf.sound))return false}return true});
 const available=auto.filter(w=>!excluded.has(w.word));const target=Math.min(+queryOne('#setup-pairs').value,available.length);
 if(shuffled){for(let i=available.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[available[i],available[j]]=[available[j],available[i]]}shuffled=false;selectedWords=manual===null?available.slice(0,target):taskPool().filter(w=>manual.has(w.word))}
 else if(manual===null){const kept=selectedWords.filter(w=>available.some(v=>v.word===w.word)).slice(0,target);selectedWords=[...kept,...available.filter(w=>!kept.some(v=>v.word===w.word))].slice(0,target)}
 else selectedWords=taskPool().filter(w=>manual.has(w.word));
 queryOne('#setup-auto').hidden=manual===null;queryOne('#setup-material-count').textContent=selectedWords.length+' / '+queryOne('#setup-pairs').value;
 const chips=queryOne('#setup-word-chips');chips.replaceChildren();for(const w of selectedWords){const wrap=document.createElement('span');wrap.className='setup-word-wrap';const label=document.createElement('span');label.className='chip setup-word';label.textContent=w.word;const remove=document.createElement('button');remove.type='button';remove.className='cancel-dot setup-word-remove';remove.setAttribute('aria-label','Заменить '+w.word);const icon=document.createElement('span');icon.className='repo-icon';icon.style.setProperty('--icon',"url('../../assets/icons-new/cross.svg')");remove.append(icon);remove.onclick=()=>{excluded.add(w.word);if(manual!==null){manual.delete(w.word);const next=available.find(v=>!manual.has(v.word)&&!excluded.has(v.word));if(next)manual.add(next.word)}refreshMaterial()};wrap.append(label,remove);chips.append(wrap)}
 if(!selectedWords.length){const msg=document.createElement('span');msg.className='hint';msg.textContent='Нет подходящих слов';chips.append(msg)}
 queryOne('#setup-play').disabled=selectedWords.length<3||!!(leaf.relation&&leaf.relation!=='learn');queryOne('#setup-play').title=leaf.relation&&leaf.relation!=='learn'?'Для этого вида задания пока доступен только макет':'';
 if(changePreview||!sharedFan.dataset.word){setPreview(auto[0]||taskPool()[0]||examples[0])}
 if(!materialPop.hidden)renderWordList();
}
function renderWordList(){const list=queryOne('#setup-word-list'),q=queryOne('#setup-word-search').value.trim().toLocaleLowerCase('ru');list.replaceChildren();for(const w of taskPool().filter(w=>w.word.includes(q)).sort((a,b)=>Number(selectedWords.some(v=>v.word===b.word))-Number(selectedWords.some(v=>v.word===a.word)))){const label=document.createElement('label');label.className='check';const check=document.createElement('input');check.type='checkbox';check.checked=selectedWords.some(v=>v.word===w.word);check.onchange=()=>{if(manual===null)manual=new Set(selectedWords.map(x=>x.word));check.checked?manual.add(w.word):manual.delete(w.word);refreshMaterial()};label.append(check,document.createTextNode(w.word));list.append(label)}}
materialTrigger.onclick=()=>{if(!materialPop.hidden){closeMaterial();return}closeDrawer();closeAll();materialPop.hidden=false;materialTrigger.setAttribute('aria-expanded','true');queryOne('#setup-word-search').value='';renderWordList()};
queryOne('#setup-material-done').onclick=closeMaterial;queryOne('#setup-word-search').oninput=renderWordList;queryOne('#setup-auto').onclick=()=>{resetMaterial();refreshMaterial()};queryOne('#setup-shuffle').onclick=()=>{resetMaterial();shuffled=true;refreshMaterial();queryOne('#setup-word-chips').animate([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:220})};
for(const [id,out,suffix] of [['setup-length','setup-length-out',' букв'],['setup-syll','setup-syll-out',''],['setup-math','setup-math-out','']]){const el=queryOne('#'+id),[low,high]=queryAll('input',el);const update=(target)=>{if(+low.value>+high.value){if(target===low)low.value=high.value;else high.value=low.value}const pct=v=>(v-low.min)/(low.max-low.min)*100+'%';el.style.setProperty('--lo',pct(+low.value));el.style.setProperty('--hi',pct(+high.value));queryOne('#'+out).textContent=low.value+'–'+high.value+suffix;if(setupActive){resetMaterial();refreshMaterial()}};low.oninput=()=>update(low);high.oninput=()=>update(high);update()}
for(const [id,out,format] of [['setup-game-level','setup-game-level-out',v=>[...levels,'Случайная'][v-1]],['setup-material-level','setup-material-level-out',v=>[...levels,'Любая'][v-1]],['setup-pairs','setup-pairs-out',v=>v],['setup-rounds','setup-rounds-out',v=>v],['setup-pos','setup-pos-out',v=>['Любая','Начало','Середина','Конец'][v]]]){const el=queryOne('#'+id);const update=()=>{rangeFill(el);queryOne('#'+out).textContent=format(+el.value);if(id==='setup-pos'&&setupActive){resetMaterial();refreshMaterial()}if(id==='setup-pairs'){queryOne('#setup-game-level').setAttribute('aria-description','Количество пар '+el.value);if(setupActive)refreshMaterial()}};el.oninput=update;update()}
queryOne('#setup-game-level').addEventListener('input',()=>{const p=queryOne('#setup-pairs');const v=+queryOne('#setup-game-level').value;p.value=[3,4,6,8,10][v===6?Math.floor(Math.random()*5):v-1];p.dispatchEvent(new Event('input'))});
document.addEventListener('workshop-tab',e=>{
 const active=e.detail==='setup';if(active){setupActive=true;queryOne('.setup-header-title').hidden=false;bar.append(navSlot);navSlot.hidden=false;navSlot.append(...barLeft.children,...barRight.children);themeSlot.append(themePicker);queryOne('#setup-fan-slot').append(sharedFan);queryOne('#setup-syllable-slot').append(sharedSyll);queryOne('#setup-limits').append(sharedLimits);setupFooter.hidden=false;queryOne('.footer-copy').hidden=true;refreshMaterial(true);if(!setup.dataset.entered){setup.dataset.entered='true';openDrawer()}}
 else if(setupActive){setupActive=false;queryOne('.setup-header-title').hidden=true;topline.append(navSlot);barLeft.append(queryOne('#save-demo').previousElementSibling,queryOne('#save-demo'));barRight.append(queryOne('#fullscreen'));topline.insertBefore(themePicker,navSlot);navSlot.hidden=true;closeDrawer();closeMaterial();motionSlot.prepend(sharedFan);motionCopy.insertBefore(sharedSyll,queryOne('#spark-motion'));sharedFooter.append(sharedLimits);setupFooter.hidden=true;queryOne('.footer-copy').hidden=false;for(const k of ['word','syllables','image'])delete sharedFan.dataset[k];updateText()}
});
document.addEventListener('pointerdown',e=>{if(!setupActive)return;if(!e.target.closest('.setup-task-wrap,.setup-drawer'))closeDrawer();if(!e.target.closest('.setup-material'))closeMaterial()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeDrawer();closeMaterial()}});
queryOne('#setup-play').onclick=()=>{closeDrawer();closeMaterial();closeAll();const count=Math.min(+queryOne('#setup-pairs').value,selectedWords.length);document.dispatchEvent(new CustomEvent('workshop-demo-round',{detail:{words:selectedWords.slice(0,count),requested:+queryOne('#setup-pairs').value,peek:queryOne('#setup-peek').checked?3:0,rounds:+queryOne('#setup-rounds').value,math:!!taskPath.at(-1).math,syllables:queryOne('#syllables').checked,pair:faceValues.pair,center:faceValues.center,back:faceValues.back,caption:caption.getAttribute('aria-pressed')==='true'}}))};

// Unified, game-specific preview scenes: one stage, one card scale, controls below.
let previewGame=0;
const gameModes=['memory','conveyor','sorting','matching','transformations','maze'];
const gameExtra=document.createElement('div');gameExtra.className='setup-game-extra';gameExtra.hidden=true;
const previewScene=document.createElement('div');previewScene.className='preview-scene';
const previewControls=document.createElement('div');previewControls.className='preview-controls';
gameExtra.append(previewScene,previewControls);queryOne('#setup-fan-slot').append(gameExtra);
const pairRow=queryOne('#setup-pairs').closest('.range-row'),roundRow=queryOne('#setup-rounds').closest('.range-row'),peekRow=queryOne('#setup-peek').closest('label'),pairLabel=pairRow.querySelector('label');
const conveyorControls=document.createElement('div');conveyorControls.className='conveyor-controls';
const speed=document.createElement('input');speed.type='range';speed.min=1;speed.max=5;speed.step=1;speed.value=3;speed.setAttribute('aria-label','Скорость конвейера');
const speedOutput=document.createElement('output');speedOutput.className='speed-output';speedOutput.textContent='Средне';
const speedLabel=document.createElement('label');speedLabel.className='preview-choice speed-choice';speedLabel.append('Скорость конвейера',speed,speedOutput);
const stopLabel=document.createElement('label');stopLabel.className='preview-stop-choice';const stopAtCenter=document.createElement('input');stopAtCenter.type='checkbox';stopAtCenter.checked=true;stopAtCenter.setAttribute('aria-label','Остановка по центру');stopLabel.append(stopAtCenter,document.createTextNode('Остановка по центру'));
const continueButton=document.createElement('button');continueButton.type='button';continueButton.className='button preview-continue';continueButton.textContent='Продолжить';continueButton.hidden=true;conveyorControls.append(speedLabel,stopLabel,continueButton);
let conveyorTimer=0,conveyorIndex=0,conveyorRunning=false;const speedNames=['Очень медленно','Медленно','Средне','Быстро','Очень быстро'],speedTimes=[6500,5000,3900,2900,2100];
function conveyorStep(){if(!conveyorRunning||previewGame!==1)return;sharedFan.classList.remove('belt-enter','belt-exit','belt-hold');sharedFan.style.setProperty('--belt-duration',speedTimes[Number(speed.value)-1]+'ms');sharedFan.classList.add('belt-enter');window.setTimeout(()=>{if(!conveyorRunning)return;sharedFan.classList.remove('belt-enter');sharedFan.classList.add('belt-hold');if(stopAtCenter.checked){continueButton.hidden=false;conveyorTimer=window.setTimeout(()=>resumeConveyor(),2600)}else conveyorTimer=window.setTimeout(()=>resumeConveyor(),250)},speedTimes[Number(speed.value)-1])}
function resumeConveyor(){clearTimeout(conveyorTimer);continueButton.hidden=true;sharedFan.classList.remove('belt-hold');sharedFan.classList.add('belt-exit');conveyorTimer=window.setTimeout(()=>{conveyorIndex=(conveyorIndex+1)%Math.max(1,selectedWords.length);setPreview(selectedWords[conveyorIndex]||previewWord);sharedFan.classList.remove('belt-exit');conveyorStep()},1000)}
speed.oninput=()=>{speedOutput.textContent=speedNames[Number(speed.value)-1];rangeFill(speed)};continueButton.onclick=()=>resumeConveyor();stopAtCenter.onchange=()=>{if(previewGame===1&&sharedFan.classList.contains('belt-hold')&&!stopAtCenter.checked)resumeConveyor()};
function makeChoice(label,choices,attr){const wrap=document.createElement('label');wrap.className='preview-choice';wrap.append(label);const select=document.createElement('select');select.setAttribute('aria-label',label);for(const [value,title] of choices){const option=document.createElement('option');option.value=value;option.textContent=title;select.append(option)}select.onchange=()=>{setup.dataset[attr]=select.value;if(attr==='mazeSize'){const board=queryOne('.maze-board',previewScene),[cols,rows]=select.value.split('x').map(Number);drawMaze(board,cols,rows)}};wrap.append(select);return wrap}
function drawMaze(board,cols,rows){board.style.setProperty('--maze-cols',String(cols));board.setAttribute('aria-label','Лабиринт, поле '+cols+' на '+rows);board.replaceChildren();const route=new Set();for(let x=0;x<cols;x++)route.add(x);for(let y=1;y<rows;y++)route.add(y*cols+cols-1);for(let i=0;i<cols*rows;i++){const cell=document.createElement('i');if(route.has(i))cell.classList.add('path');else if((i*7+Math.floor(i/cols)*3)%5!==0)cell.classList.add('wall');if(i===0)cell.textContent='🚩';if(i===cols*rows-1)cell.textContent='⭐';board.append(cell)}}
function roleBadge(item,symbol,label){const badge=document.createElement('span');badge.className='preview-card-role';badge.dataset.previewRole='true';badge.setAttribute('aria-label',label);badge.title=label;badge.textContent=symbol;item.append(badge)}
function buildPreview(mode){
 const slot=queryOne('#setup-fan-slot');sharedFan.remove();previewScene.replaceChildren();previewControls.replaceChildren();gameExtra.className='setup-game-extra';previewScene.className='preview-scene';previewControls.className='preview-controls';previewScene.classList.add('is-'+mode);
 gameExtra.classList.add('is-'+mode);gameExtra.hidden=mode==='memory';sharedFan.className='fan';sharedFan.dataset.previewGame=mode;setup.dataset.previewGame=mode;
 clearTimeout(conveyorTimer);conveyorRunning=false;continueButton.hidden=true;
 if(mode==='memory'){slot.append(sharedFan)}else{slot.append(gameExtra)}
 if(mode==='conveyor'){previewScene.append(sharedFan);previewControls.append(conveyorControls);speedOutput.textContent=speedNames[Number(speed.value)-1];conveyorRunning=true;conveyorStep()}
 if(mode==='sorting'){
  const tray=document.createElement('div');tray.className='sorting-tray';tray.innerHTML='<span class="tray-label">Животные</span><span class="tray-items">🐺　🐻　🐰</span>';
  const arrow=document.createElement('span');arrow.className='preview-arrow';arrow.textContent='↓';
  previewScene.append(tray,arrow,sharedFan);
  previewControls.append(makeChoice('Показывать',[['all','Все карточки'],['one','По одной'],['three','По три'],['five','По пять']],'sortingView'),makeChoice('Проверка',[['instant','Сразу'],['correct','После верного ответа'],['finish','В конце']],'sortingCheck'));
 }
 if(mode==='matching'){
  previewScene.append(sharedFan);
  const fixed=sharedFan.querySelector('.fan-item.center'),moving=sharedFan.querySelector('.fan-item.pair');
  if(fixed)roleBadge(fixed,'⌖','Оставить карточку');
  if(moving)roleBadge(moving,'⠿','Переносить карточку');
  previewControls.append(makeChoice('Карточки',[['image-image','Картинка — картинка'],['word-word','Слово — слово'],['word-image','Слово — картинка'],['image-word','Картинка — слово']],'matchingMode'),makeChoice('В группе',[['2','2 карточки'],['3','3 карточки']],'matchingSize'));
 }
 if(mode==='transformations'){
  const before=document.createElement('div');before.className='transform-card';before.innerHTML='<span>🐛</span><small>до</small>';
  const arrow=document.createElement('span');arrow.className='preview-arrow';arrow.textContent='→';
  const after=document.createElement('div');after.className='transform-card';after.innerHTML='<span>🦋</span><small>после</small>';
  previewScene.append(before,arrow,after);
  previewControls.append(makeChoice('Задание',[['small','Небольшое'],['many','Много заданий'],['reading','Чтение']],'transformationMode'),makeChoice('Количество',[['1','1'],['5','5'],['10','10'],['20','20']],'transformationCount'));
 }
 if(mode==='maze'){
  const board=document.createElement('div');board.className='maze-board';drawMaze(board,7,4);previewScene.append(board,sharedFan);
  previewControls.append(makeChoice('Размер поля',[['4x3','4 × 3'],['5x3','5 × 3'],['7x4','7 × 4'],['8x5','8 × 5'],['9x5','9 × 5']],'mazeSize'),makeChoice('Режим',[['rule','По правилу'],['arrows','По стрелкам']],'mazeMode'));
 }
 pairRow.hidden=mode==='maze';roundRow.hidden=mode!=='memory';pairLabel.textContent=mode==='memory'?'Количество пар':({conveyor:'Количество карточек',sorting:'Количество групп',matching:'Количество групп',transformations:'Количество заданий',maze:'Размер поля'})[mode];peekRow.hidden=mode!=='memory';
 const limits=queryOne('#setup-limits');limits.hidden=mode==='memory';queryOne('#setup-play').disabled=mode!=='memory';queryOne('#setup-play').title=mode==='memory'?'':'Предпросмотр настроек игры';
 if(mode==='conveyor'){queryOne('#setup-pairs').min=1;queryOne('#setup-pairs').max=24;queryOne('#setup-pairs').value=8}else if(mode==='sorting'){queryOne('#setup-pairs').min=2;queryOne('#setup-pairs').max=6;queryOne('#setup-pairs').value=3}else if(mode==='matching'){queryOne('#setup-pairs').min=1;queryOne('#setup-pairs').max=8;queryOne('#setup-pairs').value=4}else if(mode==='transformations'){queryOne('#setup-pairs').min=1;queryOne('#setup-pairs').max=20;queryOne('#setup-pairs').value=5}else{queryOne('#setup-pairs').min=3;queryOne('#setup-pairs').max=10;queryOne('#setup-pairs').value=6}
 rangeFill(queryOne('#setup-pairs'));queryOne('#setup-pairs-out').textContent=queryOne('#setup-pairs').value;updateFaces()
}
function applyGamePreview(){previewGame=Number(queryOne('.tabs button[aria-selected="true"]')?.dataset.currentGame||previewGame);buildPreview(gameModes[previewGame]||'memory');if(catalogLoadedFor!==gameModes[previewGame])loadTaskCatalog(gameModes[previewGame],!taskPath.length)}
for(const b of queryAll('[data-game-choice]'))b.addEventListener('click',()=>{previewGame=Number(b.dataset.gameChoice);closeDrawer();buildPreview(gameModes[previewGame]);loadTaskCatalog(gameModes[previewGame],false)});
document.addEventListener('workshop-tab',e=>{if(e.detail==='setup'){applyGamePreview();loadTaskCatalog(gameModes[previewGame],!taskPath.length)}else{clearTimeout(conveyorTimer);conveyorRunning=false;gameExtra.hidden=true}});
const originalRefresh=refreshMaterial;
refreshMaterial=function(...args){originalRefresh(...args);if(previewGame!==0){queryOne('#setup-play').disabled=true;queryOne('#setup-play').title='Предпросмотр компонентов; запуск этой игры пока не подключён'}};
// Direct link to the actual interactive game preview, without changing the other workshop tabs.
loadTaskCatalog('memory',true);if(new URLSearchParams(location.search).get('tab')==='setup')queryOne('.tabs button[data-tab=setup]').click();
