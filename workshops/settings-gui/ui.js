const queryOne=(s,r=document)=>r.querySelector(s), queryAll=(s,r=document)=>[...r.querySelectorAll(s)];
const root=document.documentElement, feedback=queryOne('#feedback'), themeTiles=queryAll('.theme-tile'),themeTrigger=queryOne('#theme-trigger'),themeOptions=queryOne('#theme-options'),taskTrigger=queryOne('#task-trigger'),taskOptions=queryOne('#task-options');
const saved=(()=>{try{return JSON.parse(localStorage.getItem('zg-gui-demo')||'{}')}catch{return {}}})();
function chooseTheme(id,announce=true){const selected=themeTiles.find(t=>t.dataset.choice===id)||themeTiles[0];root.dataset.theme=selected.dataset.choice;const image=queryOne('img',selected);queryOne('img',themeTrigger).src=image.getAttribute('src');queryOne('.theme-name',themeTrigger).textContent=selected.getAttribute('aria-label');for(const t of themeTiles)t.setAttribute('aria-pressed',String(t===selected));if(announce){feedback.textContent='Оформление: '+selected.getAttribute('aria-label');closeAll();document.dispatchEvent(new CustomEvent('workshop-theme-change',{detail:root.dataset.theme}))}}
chooseTheme(saved.theme,false);for(const t of themeTiles)t.onclick=()=>{chooseTheme(t.dataset.choice);themeTrigger.focus({preventScroll:true})};
function closePicker(trigger,panel){panel.hidden=true;trigger.setAttribute('aria-expanded','false')}
function togglePicker(trigger,panel){const open=panel.hidden;closeAll();if(open){panel.hidden=false;trigger.setAttribute('aria-expanded','true')}}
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
function closeAll(){closeLimit();closeFaces();closePicker(themeTrigger,themeOptions);closePicker(taskTrigger,taskOptions)}
for(const item of queryAll('.fan-item')){const face=queryOne('.face',item);item.addEventListener('pointerenter',e=>{if(e.pointerType==='touch')return;clearDelay();raiseDelay=setTimeout(()=>openFace(item),160)});item.addEventListener('pointerleave',e=>{if(e.pointerType==='touch')return;clearDelay();closeDelay=setTimeout(()=>{if(activeFace===item)closeFace(item)},160)});face.onclick=()=>{if(activeFace===item&&matchMedia('(hover:none)').matches)closeFace(item);else openFace(item)};for(const b of queryAll('[data-value]',item))b.onclick=()=>{faceValues[item.dataset.face]=b.dataset.value;updateFaces();closeFace(item)}}
const captionOption=queryOne('.caption-option');
function updateFaces(){for(const name of ['pair','center']){const item=queryOne('[data-face='+name+']'),v=faceValues[name],img=queryOne('img',item),word=queryOne('.sample-word',item);item.dataset.renderKind=v==='image'?'picture':v;img.hidden=v==='word';word.hidden=v!=='word';img.classList.toggle('silhouette',v==='silhouette');img.src=v==='outline'?'outline.webp':'../../assets/words/lisa-20261127.webp'}const mark=queryOne('.back-mark'),v=faceValues.back;queryOne('.back').dataset.renderKind=({numbers:'number',colors:'color',shapes:'shape'})[v];mark.className='back-mark'+(v==='colors'?' color':v==='shapes'?' shape':'');mark.textContent=v==='numbers'?'1':'';updateText()}
function updateText(){const fan=queryOne('.fan'),text=queryOne('#syllables').checked?(fan.dataset.syllables||'ли-са'):(fan.dataset.word||'лиса');for(const w of words)w.textContent=text;caption.textContent=text;const on=caption.getAttribute('aria-pressed')==='true';caption.hidden=!on||faceValues.center!=='image';captionOption.hidden=faceValues.center!=='image';captionOption.setAttribute('aria-pressed',String(on));queryOne('#syllable-setting').hidden=!(faceValues.pair==='word'||faceValues.center==='word'||on&&faceValues.center==='image');document.dispatchEvent(new Event('workshop-face-change'))}
caption.onclick=()=>{closeAll();caption.setAttribute('aria-pressed','false');updateText()};
captionOption.onclick=()=>{caption.setAttribute('aria-pressed',String(caption.getAttribute('aria-pressed')!=='true'));updateText();closeFaces()};
queryOne('#syllables').onchange=updateText;
document.addEventListener('pointerdown',e=>{if(e.target.closest('.theme-picker,.task-picker')){closeLimit();closeFaces();if(e.target.closest('.theme-picker'))closePicker(taskTrigger,taskOptions);else closePicker(themeTrigger,themeOptions)}else if(!e.target.closest('.limit-zone,.fan-item'))closeAll();else if(e.target.closest('.limit-zone'))closeFaces();else if(e.target.closest('.fan-item'))closeLimit()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeAll()});
for(const tab of queryAll('.tabs button[data-tab]'))tab.onclick=()=>{closeAll();for(const t of queryAll('.tabs button[data-tab]'))t.setAttribute('aria-selected',String(t===tab));for(const p of queryAll('.page'))p.hidden=p.id!==tab.dataset.tab;const p=queryOne('#'+tab.dataset.tab);p.classList.remove('turn');void p.offsetWidth;p.classList.add('turn');queryOne('#page-title').textContent=({'motion':'Анимации интерфейса','card-gallery':'Карточки и рубашки','components':'Элементы интерфейса','setup':'Настройка игры'})[tab.dataset.tab];queryOne('#page-description').textContent=({'motion':'Мягкое движение · без пересчёта материала','card-gallery':'Plotcaster · четыре равных уголка · свободный центр','components':'Единая бумажная поверхность · программные компоненты','setup':'Мемори · демонстрационный материал'})[tab.dataset.tab];document.dispatchEvent(new CustomEvent('workshop-tab',{detail:tab.dataset.tab}))};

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
function updateConnectedFrame(){
 const active=queryOne('.tabs button[aria-selected=true]');if(!active)return;
 const s=studio.getBoundingClientRect(),a=album.getBoundingClientRect(),t=active.getBoundingClientRect(),style=getComputedStyle(album),rim=parseFloat(style.getPropertyValue('--rim-size'))+2;
 if(!a.width||!t.width)return;
 const A=[a.left-s.left+1,a.top-s.top+1,a.right-s.left-1,a.bottom-s.top-1],T=[t.left-s.left+1,t.top-s.top+1,t.right-s.left-1],ar=parseFloat(style.borderTopLeftRadius),tr=parseFloat(getComputedStyle(active).borderTopLeftRadius);
 const innerA=[A[0]+rim-1,A[1]+rim-1,A[2]-rim+1,A[3]-rim+1],innerT=[T[0]+rim-1,T[1]+rim-1,T[2]-rim+1];
 const tabRadius=Math.min(tr,(A[1]-T[1])/2),innerRadius=Math.max(4,tabRadius-rim+1);
 const shell=joinedOutline(A,T,ar,tabRadius),inner=joinedOutline(innerA,innerT,Math.max(5,ar-rim),innerRadius);
 const inactive=queryAll('.tabs button').filter(b=>b!==active).map(b=>{const r=b.getBoundingClientRect(),l=r.left-s.left+1,y=r.top-s.top+1,rr=r.right-s.left-1,bt=A[1]+1;const d=openTabPath(l,y,rr,bt,tabRadius),inside=openTabPath(l+rim-1,y+rim-1,rr-rim+1,bt,innerRadius);return `<g class="inactive-tab" data-bookmark="${b.dataset.tab}" data-radius="${tabRadius}"><path d="${d}" class="tab-shell"/><path d="${d}" class="tab-wood"/><path d="${inside}" class="tab-paper"/><path d="${inside}" class="tab-paper-grain"/></g>`}).join('');
 const hi=joinedOutline([A[0]+2,A[1]+2,A[2]-2,A[3]-2],[T[0]+2,T[1]+2,T[2]-2],ar-2,tr-2);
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
const setupTree=[
 {name:'Лексические темы',children:[{name:'Животные',children:[{name:'Дикие животные',tag:'wild'},{name:'Домашние животные',tag:'home'},{name:'Птицы',tag:'bird'}]}]},
 {name:'Автоматизация звуков',children:[{name:'Р',sound:'р'},{name:'Л',sound:'л'},{name:'С',sound:'с'},{name:'Ш',sound:'ш'}]},
 {name:'Чтение',children:[{name:'Слова',reading:true,children:[{name:'Короткие слова',reading:true,short:true},{name:'Все слова',reading:true}]}]}
];
let taskPath=[setupTree[0],setupTree[0].children[0],setupTree[0].children[0].children[0]],drawerPath=[],manual=null,selectedWords=[],previewWord=examples[0],setupActive=false;
const drawer=queryOne('#setup-drawer'),drawerList=queryOne('#setup-drawer-list'),drawerTrigger=queryOne('#setup-task-trigger'),taskSearch=queryOne('#setup-task-search');
function renderDrawer(){
 const current=drawerPath.at(-1),nodes=current?.children||setupTree;
 queryOne('#setup-drawer-title').textContent=current?.name||'Учебная задача';
 queryOne('#setup-drawer-back').disabled=!drawerPath.length;
 const q=taskSearch.value.trim().toLocaleLowerCase('ru');
 const flat=(arr,path=[])=>arr.flatMap(n=>n.children?flat(n.children,[...path,n]):[{node:n,path:[...path,n]}]);
 const rows=q?flat(setupTree).filter(x=>x.path.some(n=>n.name.toLocaleLowerCase('ru').includes(q))):nodes.map(n=>({node:n,path:[...drawerPath,n]}));
 drawerList.replaceChildren();
 if(!rows.length){const p=document.createElement('p');p.className='hint';p.textContent='Нет примеров';drawerList.append(p)}
 for(const {node,path} of rows){const b=document.createElement('button');b.type='button';b.className='drawer-choice';b.textContent=(q?path.map(n=>n.name).join(' · '):node.name)+(node.children?'  ›':'');b.setAttribute('aria-pressed',String(taskPath.includes(node)));b.onclick=()=>{if(node.children){drawerPath=path;renderDrawer()}else{taskPath=path;manual=null;taskSearch.value='';closeDrawer();if(node.reading){faceValues.pair='word';updateFaces()}refreshMaterial();}};drawerList.append(b)}
 drawerList.animate([{opacity:.5,transform:'translateX(-7px)'},{opacity:1,transform:'translateX(0)'}],{duration:180,easing:'ease-out'});
}
function openDrawer(){if(!setupActive)return;closeAll();closeMaterial();if(!setupMain.classList.contains('drawer-open')){drawerPath=[];setupMain.classList.add('drawer-open');drawer.inert=false;drawer.setAttribute('aria-hidden','false');drawerTrigger.setAttribute('aria-expanded','true')}renderDrawer()}
function closeDrawer(){setupMain.classList.remove('drawer-open');drawer.inert=true;drawer.setAttribute('aria-hidden','true');drawerTrigger.setAttribute('aria-expanded','false')}
drawerTrigger.onclick=openDrawer;
drawerTrigger.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')openDrawer()});
taskSearch.onfocus=openDrawer;taskSearch.oninput=()=>{openDrawer();renderDrawer()};
queryOne('#setup-drawer-back').onclick=()=>{drawerPath.pop();taskSearch.value='';renderDrawer()};
queryOne('#setup-drawer-close').onclick=closeDrawer;
const materialPop=queryOne('#setup-material-pop'),materialTrigger=queryOne('#setup-choose-material');
function closeMaterial(){materialPop.hidden=true;materialTrigger.setAttribute('aria-expanded','false')}
function setPreview(w){previewWord=w||examples[0];if(setupActive){sharedFan.dataset.word=previewWord.word;sharedFan.dataset.syllables=previewWord.syllables;sharedFan.dataset.image=previewWord.image;updateText()}}
function readDual(id){return queryAll('#'+id+' input').map(x=>Number(x.value))}
function refreshMaterial(){
 const leaf=taskPath.at(-1),[lo,hi]=readDual('setup-length'),[sl,sh]=readDual('setup-syll'),pos=Number(queryOne('#setup-pos').value);
 queryOne('#setup-task-name').textContent=taskPath[0].name;queryOne('#setup-task-path').textContent=taskPath.slice(1).map(n=>n.name).join(' · ');
 queryOne('#setup-position').hidden=!leaf.sound;
 const auto=examples.filter(w=>{const n=w.word.length,s=w.syllables.split('-').length;if(n<lo||n>hi||s<sl||s>sh)return false;if(leaf.tag&&w.tag!==leaf.tag)return false;if(leaf.short&&s>2)return false;if(leaf.sound){const p=w.word.indexOf(leaf.sound);if(p<0)return false;if(pos===1&&!w.word.startsWith(leaf.sound)||pos===2&&!(w.word.slice(1,-1).includes(leaf.sound))||pos===3&&!w.word.endsWith(leaf.sound))return false}return true});
 selectedWords=manual===null?auto.slice(0,5):examples.filter(w=>manual.has(w.word));
 queryOne('#setup-auto').hidden=manual===null;queryOne('#setup-material-count').textContent=selectedWords.length+' слов · пример';
 const chips=queryOne('#setup-word-chips');chips.replaceChildren();for(const w of selectedWords){const b=document.createElement('button');b.type='button';b.className='chip setup-word';b.textContent=w.word;b.setAttribute('aria-pressed',String(w===previewWord));b.onclick=()=>{setPreview(w);for(const el of chips.children)el.setAttribute('aria-pressed',String(el===b))};chips.append(b)}
 if(!selectedWords.length){const msg=document.createElement('span');msg.className='hint';msg.textContent='Нет подходящих примеров';chips.append(msg)}
 queryOne('#setup-play').disabled=selectedWords.length<3;
 if(!selectedWords.includes(previewWord))setPreview(selectedWords[0]);else setPreview(previewWord);
 if(!materialPop.hidden)renderWordList();
}
function renderWordList(){const list=queryOne('#setup-word-list'),q=queryOne('#setup-word-search').value.trim().toLocaleLowerCase('ru');list.replaceChildren();for(const w of examples.filter(w=>w.word.includes(q)).sort((a,b)=>Number(selectedWords.includes(b))-Number(selectedWords.includes(a)))){const label=document.createElement('label');label.className='check';const check=document.createElement('input');check.type='checkbox';check.checked=selectedWords.includes(w);check.onchange=()=>{if(manual===null)manual=new Set(selectedWords.map(x=>x.word));check.checked?manual.add(w.word):manual.delete(w.word);refreshMaterial()};label.append(check,document.createTextNode(w.word));list.append(label)}}
materialTrigger.onclick=()=>{if(!materialPop.hidden){closeMaterial();return}closeDrawer();closeAll();materialPop.hidden=false;materialTrigger.setAttribute('aria-expanded','true');queryOne('#setup-word-search').value='';renderWordList()};
queryOne('#setup-material-done').onclick=closeMaterial;queryOne('#setup-word-search').oninput=renderWordList;queryOne('#setup-auto').onclick=()=>{manual=null;refreshMaterial()};
for(const [id,out,suffix] of [['setup-length','setup-length-out',' букв'],['setup-syll','setup-syll-out','']]){const el=queryOne('#'+id),[low,high]=queryAll('input',el);const update=(target)=>{if(+low.value>+high.value){if(target===low)low.value=high.value;else high.value=low.value}const pct=v=>(v-low.min)/(low.max-low.min)*100+'%';el.style.setProperty('--lo',pct(+low.value));el.style.setProperty('--hi',pct(+high.value));queryOne('#'+out).textContent=low.value+'–'+high.value+suffix;if(setupActive){manual=null;refreshMaterial()}};low.oninput=()=>update(low);high.oninput=()=>update(high);update()}
for(const [id,out,format] of [['setup-game-level','setup-game-level-out',v=>levels[v-1]],['setup-material-level','setup-material-level-out',v=>['Очень простая','Простая','Средняя','Сложная','Без ограничений'][v-1]],['setup-pairs','setup-pairs-out',v=>v],['setup-peek','setup-peek-out',v=>v?v+' сек.':'Без показа'],['setup-pos','setup-pos-out',v=>['Любая','Начало','Середина','Конец'][v]]]){const el=queryOne('#'+id);const update=()=>{rangeFill(el);queryOne('#'+out).textContent=format(+el.value);if(id==='setup-pos'&&setupActive){manual=null;refreshMaterial()}if(id==='setup-pairs')queryOne('#setup-game-level').setAttribute('aria-description','Количество пар '+el.value)};el.oninput=update;update()}
queryOne('#setup-game-level').addEventListener('input',()=>{const p=queryOne('#setup-pairs');p.value=[3,4,6,8,10][+queryOne('#setup-game-level').value-1];p.dispatchEvent(new Event('input'))});
document.addEventListener('workshop-tab',e=>{
 const active=e.detail==='setup';if(active){setupActive=true;queryOne('#setup-fan-slot').append(sharedFan);queryOne('#setup-syllable-slot').append(sharedSyll);queryOne('#setup-limits').append(sharedLimits);setupFooter.hidden=false;queryOne('.footer-copy').hidden=true;refreshMaterial()}
 else if(setupActive){setupActive=false;closeDrawer();closeMaterial();motionSlot.prepend(sharedFan);motionCopy.insertBefore(sharedSyll,queryOne('#spark-motion'));sharedFooter.append(sharedLimits);setupFooter.hidden=true;queryOne('.footer-copy').hidden=false;for(const k of ['word','syllables','image'])delete sharedFan.dataset[k];updateText()}
});
document.addEventListener('pointerdown',e=>{if(!setupActive)return;if(!e.target.closest('.setup-task-wrap,.setup-drawer'))closeDrawer();if(!e.target.closest('.setup-material'))closeMaterial()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeDrawer();closeMaterial()}});
queryOne('#setup-play').onclick=()=>{closeDrawer();closeMaterial();closeAll();const count=Math.min(+queryOne('#setup-pairs').value,selectedWords.length,5);document.dispatchEvent(new CustomEvent('workshop-demo-round',{detail:{words:selectedWords.slice(0,count),requested:+queryOne('#setup-pairs').value,peek:+queryOne('#setup-peek').value,syllables:queryOne('#syllables').checked,pair:faceValues.pair,center:faceValues.center,back:faceValues.back,caption:caption.getAttribute('aria-pressed')==='true'}}))};
