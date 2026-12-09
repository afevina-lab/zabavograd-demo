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
function updateFaces(){for(const name of ['pair','center']){const item=queryOne('[data-face='+name+']'),v=faceValues[name],img=queryOne('img',item),word=queryOne('.sample-word',item);item.dataset.renderKind=v==='image'?'picture':v;img.hidden=v==='word';word.hidden=v!=='word';img.classList.toggle('silhouette',v==='silhouette');img.src=v==='outline'?'outline.webp':'../../assets/words/lisa-20261127.webp';const label=queryOne('small',item);if(label)label.innerHTML=({image:'Картинка',word:'Слово',outline:'Контур',silhouette:'Силуэт'})[v]+' <b>⌄</b>'}caption.hidden=faceValues.center==='word';queryOne('.caption-remove').hidden=caption.hidden||caption.getAttribute('aria-pressed')!=='true';const mark=queryOne('.back-mark'),v=faceValues.back;queryOne('.back').dataset.renderKind=({numbers:'number',colors:'color',shapes:'shape'})[v];mark.className='back-mark'+(v==='colors'?' color':v==='shapes'?' shape':'');mark.textContent=v==='numbers'?'1':'';queryOne('.back small').innerHTML=({numbers:'Числа',colors:'Цвета',shapes:'Фигуры'})[v]+' <b>⌄</b>';updateText()}
function updateText(){const text=queryOne('#syllables').checked?'ли-са':'лиса';for(const w of words)w.textContent=text;caption.textContent=caption.getAttribute('aria-pressed')==='true'?text:'Без подписей';queryOne('.caption-remove').hidden=caption.hidden||caption.getAttribute('aria-pressed')!=='true';document.dispatchEvent(new Event('workshop-face-change'))}
caption.onclick=()=>{closeAll();caption.setAttribute('aria-pressed','true');updateText()};queryOne('.caption-remove').onclick=()=>{closeAll();caption.setAttribute('aria-pressed','false');updateText()};queryOne('#syllables').onchange=updateText;
document.addEventListener('pointerdown',e=>{if(e.target.closest('.theme-picker,.task-picker')){closeLimit();closeFaces();if(e.target.closest('.theme-picker'))closePicker(taskTrigger,taskOptions);else closePicker(themeTrigger,themeOptions)}else if(!e.target.closest('.limit-zone,.fan-item'))closeAll();else if(e.target.closest('.limit-zone'))closeFaces();else if(e.target.closest('.fan-item'))closeLimit()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeAll()});
for(const tab of queryAll('.tabs button[data-tab]'))tab.onclick=()=>{closeAll();for(const t of queryAll('.tabs button[data-tab]'))t.setAttribute('aria-selected',String(t===tab));for(const p of queryAll('.page'))p.hidden=p.id!==tab.dataset.tab;const p=queryOne('#'+tab.dataset.tab);p.classList.remove('turn');void p.offsetWidth;p.classList.add('turn');queryOne('#page-title').textContent=({'motion':'Анимации интерфейса','card-gallery':'Карточки и рубашки','components':'Элементы интерфейса'})[tab.dataset.tab];queryOne('#page-description').textContent=({'motion':'Мягкое движение · без пересчёта материала','card-gallery':'Plotcaster · четыре равных уголка · свободный центр','components':'Единая бумажная поверхность · программные компоненты'})[tab.dataset.tab];document.dispatchEvent(new CustomEvent('workshop-tab',{detail:tab.dataset.tab}))};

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
 const shell=joinedOutline(A,T,ar,tr),inner=joinedOutline(innerA,innerT,Math.max(5,ar-rim),Math.max(4,tr-rim));
 const tabRadius=Math.min(tr,(A[1]-T[1])/2),innerRadius=Math.max(4,tabRadius-rim+1);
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
