// The existing workshop owns the layout and navigation. This tab is lazy-loaded.
const q=s=>document.querySelector(s),host='https://www.plotcaster.com/svg/';
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const lum=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
const rr=(x,y,w,h,r,fill,stroke='none',sw=0,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
const grad=(id,colors,radial=false)=>{const stops=colors.map(([p,c])=>`<stop offset="${p}%" stop-color="${c}"/>`).join('');return radial?`<radialGradient id="${id}" cx="24%" cy="15%" r="100%">${stops}</radialGradient>`:`<linearGradient id="${id}" color-interpolation="sRGB" x1="10%" y1="0%" x2="85%" y2="100%">${stops}</linearGradient>`};
let config,metrics,active='forest',compare=false,state={},selectedMotif='oak',loading;
const kinds=[['picture','Картинка'],['word','Слово'],['outline','Контур'],['silhouette','Силуэт'],['number','Число'],['shape','Фигура'],['color','Цвет'],['light','Светлый цвет']];
// All semantic content uses a fixed inset within the rounded inner contour.
// Decoration never changes these dimensions. Measure text and shrink only if necessary.
const safe={x:32,y:32,w:176,h:176,footerY:198};
const textCanvas=document.createElement('canvas').getContext('2d');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function fittedText(value,cy,maxSize,fill,weight=700,maxWidth=166,extra=''){
 const label=String(value);textCanvas.font=weight+' '+maxSize+'px Akt, sans-serif';
 const size=Math.min(maxSize,Math.floor(maxSize*maxWidth/Math.max(1,textCanvas.measureText(label).width)));
 textCanvas.font=weight+' '+size+'px Akt, sans-serif';const m=textCanvas.measureText(label),y=cy+((m.actualBoundingBoxAscent||size*.72)-(m.actualBoundingBoxDescent||0))/2;
 return `<text class="card-content-text" x="120" y="${y}" font-family="Akt, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="middle" ${extra}>${esc(label)}</text>`;
}
function card(id,kind,p,motif,options={}){
 const [accent,base,themeCant,paper,ink,edge,secondary]=p,col=kind==='color'||kind==='light',front=['picture','word','outline','silhouette','blank'].includes(kind),color=kind==='color'?'#c95140':kind==='light'?'#fff5dc':base;
 const deep=mix(color,edge,.32),bright=mix(color,'#fff1c8',.17),cant=col?(lum(color)<.55?themeCant:mix(color,edge,.48)):themeCant,cantShadow=mix(cant,'#302319',.39),cantLight=mix(cant,'#fff9e5',.25);
 const cornerColor=front?mix(cant,edge,.57):(contrast(cant,color)>=2?cant:mix(cant,edge,.55));
 const fill='url(#'+id+(front?'paper':'fill')+')',rim='url(#'+id+'rim)',symbol=contrast('#fff1c8',color)>=contrast('#33261a',color)?'#fff1c8':'#33261a';
 const blotches=front?'':[[.24,.23,.47,'#ffffff',.12],[.78,.32,.39,deep,.15],[.29,.80,.36,deep,.13],[.72,.74,.43,'#fff0c8',.13],[.53,.51,.28,bright,.08]].map(([x,y,r,t,o],i)=>`<radialGradient id="${id}wash${i}" cx="${x*100}%" cy="${y*100}%" r="${r*100}%"><stop offset="0%" stop-color="${t}" stop-opacity="${o}"/><stop offset="57%" stop-color="${t}" stop-opacity="${o*.45}"/><stop offset="100%" stop-color="${t}" stop-opacity="0"/></radialGradient>`).join('');
 const outlineFilter=kind==='outline'&&options.image?`<filter id="${id}outline" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius=".9" result="outer"/><feMorphology in="SourceAlpha" operator="erode" radius=".5" result="inner"/><feComposite in="outer" in2="inner" operator="out" result="ring"/><feFlood flood-color="${ink}" result="ink"/><feComposite in="ink" in2="ring" operator="in"/></filter>`:'';
 const defs=outlineFilter+blotches+grad(id+'rim',[[0,bright],[17,mix(color,'#fff1c8',.07)],[46,color],[76,color],[100,deep]])+grad(id+'fill',[[0,mix(color,'#fff4d4',.13)],[38,color],[78,color],[100,mix(color,edge,.18)]],true)+grad(id+'paper',[[0,mix(paper,'#fffdf3',.19)],[60,paper],[100,mix(paper,edge,.045)]],true)+grad(id+'bead',[[0,cantLight],[32,cant],[72,cantShadow],[100,cant]])+`<clipPath id="${id}clip">${rr(8,8,224,224,28,'white')}</clipPath><clipPath id="${id}outer">${rr(4,4,232,232,31,'white')}</clipPath><clipPath id="${id}inner">${rr(22,22,196,196,19,'white')}</clipPath><clipPath id="${id}safe">${rr(safe.x,safe.y,safe.w,safe.h,4,'white')}</clipPath><mask id="${id}rimMask">${rr(8,8,224,224,28,'white')}${rr(22,22,196,196,19,'black')}</mask><filter id="${id}tint" x="-10%" y="-10%" width="120%" height="120%"><feFlood flood-color="${cornerColor}" result="t"/><feComposite in="t" in2="SourceAlpha" operator="in"/></filter>`;
 let content=rr(4,8,232,232,31,edge,edge,1)+rr(4,4,232,232,31,edge,edge,1.7)+rr(8,8,224,224,28,col?fill:rim)+rr(11,11,218,218,25,'none',bright,1.2,'opacity=".8"');
 if(!col)content+=rr(18,18,204,204,22,fill,deep,1.5);
 if(!front)content+=`<g class="back-wash" clip-path="url(#${id}inner)">${[0,1,2,3,4].map(i=>rr(22,22,196,196,19,'url(#'+id+'wash'+i+')')).join('')}</g>`;
 content+=`<g clip-path="url(#${id}clip)"><image href="card-pencil.webp" x="8" y="8" width="224" height="224" opacity=".34"/><image href="card-pencil.webp" x="8" y="8" width="224" height="224" opacity=".19" mask="url(#${id}rimMask)"/></g>`;
 content+=rr(19,20,202,202,22,'none',cantShadow,5)+rr(19,19,202,202,22,'none','url(#'+id+'bead)',3.2)+`<path d="M19 97V42Q19 19 42 19H169Q194 19 208 27" fill="none" stroke="${cantLight}" stroke-width="1.1"/><path d="M9 85V36Q9 9 36 9H165" fill="none" stroke="#fff9da" stroke-width="1.8" opacity=".65"/><path d="M231 147V201Q231 231 201 231H65" fill="none" stroke="${deep}" stroke-width="1.6" opacity=".7"/>`;
 if(motif!=='none'){
 const [name,slug,origin]=config.motifs[motif],m=metrics.motifs[motif]||{},size=m.size||48,root=m.root||(origin==='auto'?'tl':origin);
 const bbox=m.bbox||[0,0,100,100],W=m.width||100,H=m.height||100,scale=size/Math.max(bbox[2]-bbox[0],bbox[3]-bbox[1]),w=(bbox[2]-bbox[0])*scale,h=(bbox[3]-bbox[1])*scale;
 // Inner SVG crops transparent margins only; outer clip is the actual card silhouette.
 // Normalise source origin, then mirror the SAME corner to the other three positions.
 const src=host+slug+'.png',sx=root[1]==='r'?-1:1,sy=root[0]==='b'?-1:1;
 const inset=m.inset??24;
 const art=`<svg x="${inset}" y="${inset}" width="${w}" height="${h}" viewBox="${bbox[0]} ${bbox[1]} ${bbox[2]-bbox[0]} ${bbox[3]-bbox[1]}" overflow="hidden"><image href="${src}" width="${W}" height="${H}" filter="url(#${id}tint)"/></svg>`;
 const canonical=`<g transform="translate(${sx<0?2*inset+w:0} ${sy<0?2*inset+h:0}) scale(${sx} ${sy})">${art}</g>`;
 content+=`<g class="card-corner-layer" clip-path="url(#${id}inner)" opacity=".98">${[[0,0,1,1,0],[240,0,-1,1,90],[0,240,1,-1,270],[240,240,-1,-1,180]].map(([x,y,a,b,rot])=>`<g class="pc-corner" data-size="${size}" transform="${motif==='music'?`rotate(${rot} 120 120)`:`translate(${x} ${y}) scale(${a} ${b})`}">${canonical}</g>`).join('')}</g>`;
 }
 // The footer is reserved when a caption or editor control is present.
 const footer=kind==='picture'&&(options.footer===true||options.caption!==false);
 content+=`<g class="card-content" clip-path="url(#${id}safe)">`;
 if(kind==='picture'||kind==='outline'||kind==='silhouette'){
  const path=kind==='outline'&&!options.image?'outline.webp':'../../assets/words/'+(options.image||'lisa-20261127.webp');
  content+=`<image class="card-artwork" data-variant="${kind}" href="${path}" x="${safe.x}" y="${footer?34:safe.y}" width="${safe.w}" height="${footer?140:safe.h}" preserveAspectRatio="xMidYMid meet" ${kind==='silhouette'?'style="filter:brightness(0)"':kind==='outline'&&options.image?'style="filter:url(#'+id+'outline)"':''}/>`;
  if(kind==='picture'&&options.caption!==false)content+=fittedText(options.word||'лиса',192,23,ink);
 }
 if(kind==='word')content+=fittedText(options.word||'ли-са',120,34,ink);
 if(kind==='number')content+=fittedText(options.number||3,120,104,symbol,800,166,`stroke="${deep}" stroke-width=".8" paint-order="stroke"`);
 if(kind==='shape')content+=`<g transform="${''}"><path d="M120 71L170 163Q172 169 166 169H74Q68 169 70 163Z" fill="${symbol}" stroke="${deep}" stroke-width="2"/><path d="M120 78L77 162" fill="none" stroke="#fff9de" stroke-width="1.7" opacity=".7"/></g>`;
 content+='</g>';
 return `<svg class="shared-card-svg" data-cant="${cant}" data-corner-color="${cornerColor}" viewBox="0 0 240 244" role="img" aria-label="${kind}" data-motif="${motif}" data-measured="${metrics.motifs[motif]?.coverage??''}"><defs>${defs}</defs>${content}</svg>`;
}
function renderFan(){
 if(!config)return;
 const setupVisible=!q('#setup').hidden;const themeId=document.documentElement.dataset.theme;const setupTheme=getTheme(themeId==='children-room'?'room':themeId)||getTheme('forest');const pal=setupVisible?setupTheme[2]:state[active];const motif=setupVisible?config.defaultMotif:selectedMotif;
 const trigger=q('#setup-game-trigger');
 if(trigger){trigger.querySelectorAll('.setup-title-corner').forEach(el=>el.remove());if(setupVisible&&motif!=='none'&&config.motifs[motif]){const [,slug]=config.motifs[motif];for(const side of ['start','end']){const img=document.createElement('img');img.className='setup-title-corner '+side;img.alt='';img.src=host+slug+'.png';trigger.append(img)}}}
 for(const item of document.querySelectorAll('.fan-item')){
  const face=item.querySelector('.face'),name=item.dataset.face,kind=item.dataset.renderKind||(name==='back'?'number':'picture');
  const old=face.querySelector('.fan-card-art');if(old)old.remove();
  const layer=document.createElement('span');layer.className='fan-card-art';layer.setAttribute('aria-hidden','true');
  layer.innerHTML=card('fan-'+name,kind,pal,motif,{caption:false,footer:name==='center'&&kind==='picture'&&!q('.caption-toggle').hidden,word:document.querySelector('#syllables').checked?(item.closest('.fan').dataset[name==='pair'?'pairSyllables':'syllables']??item.closest('.fan').dataset.syllables??'ли-са'):(item.closest('.fan').dataset[name==='pair'?'pairWord':'word']??item.closest('.fan').dataset.word??'лиса'),image:name==='pair'?item.closest('.fan').dataset.pairImage??item.closest('.fan').dataset.image:item.closest('.fan').dataset.image,number:1});
  face.prepend(layer);face.classList.add('shared-card-render');
 }
}
function getTheme(id){return config.themes.find(t=>t[0]===id)}
function render(){
 const pal=state[active],available=Object.keys(config.motifs).filter(k=>metrics.motifs[k]?.coverage!=null),m=metrics.motifs[selectedMotif]||{};
 if(selectedMotif!=='none'&&!available.includes(selectedMotif))selectedMotif=available[0]||'none';
 q('#card-theme-list').innerHTML=config.themes.map(([id,n])=>`<button class="card-theme-chip" data-card-theme="${id}" aria-pressed="${id===active}">${n}</button>`).join('');
 q('#card-palettes').innerHTML=config.roles.map(([key,n],i)=>`<label class="card-role" title="${pal[i]}"><input type="color" data-role-index="${i}" aria-label="${n}" value="${pal[i]}"><span>${n}</span></label>`).join('')+`<button type="button" id="reset-palette" class="card-theme-chip" title="Вернуть исходные цвета">Сброс</button>`;
 q('#card-motif').innerHTML=['none',...available].map(k=>`<option value="${k}" ${k===selectedMotif?'selected':''}>${k==='none'?'Без уголков':config.motifs[k][0]}</option>`).join('');
 q('#card-source').href=selectedMotif==='none'?host:host+config.motifs[selectedMotif][1]+'/';
 q('#card-compare').setAttribute('aria-pressed',String(compare));
 q('#card-compare').textContent=compare?'Виды карточек':'Все уголки';
 q('#card-metrics-status').textContent=selectedMotif==='none'?'Без орнамента · размеры содержимого неизменны':m.coverage!=null?`4 уголка · ${m.coverage.toFixed(2)}% площади · ${available.length} оригиналов Plotcaster`:'Источник недоступен';
 q('#card-samples').classList.toggle('compare-cards',compare);
 renderFan();
 q('#card-samples').innerHTML=compare?['none',...available].map((k,i)=>`<button type="button" class="workshop-card motif-choice" data-motif-choice="${k}" aria-pressed="${k===selectedMotif}">${card('cmp'+i,'picture',pal,k)}<span class="motif-caption">${k==='none'?'Без уголков':config.motifs[k][0]}</span></button>`).join(''):kinds.map(([kind,n],i)=>`<figure class="workshop-card">${card('demo'+i,kind,pal,selectedMotif)}<figcaption>${n}</figcaption></figure>`).join('');
}
async function start(){
 if(config){render();return}
 if(loading)return loading;
 loading=(async()=>{try{[config,metrics]=await Promise.all(['card-themes.json','card-metrics.json'].map(p=>fetch(p+'?v='+encodeURIComponent(new URL(import.meta.url).searchParams.get('v')||'1')).then(r=>{if(!r.ok)throw Error(p);return r.json()})));state=Object.fromEntries(config.themes.map(t=>[t[0],t[2].slice()]));const id=document.documentElement.dataset.theme;active=id==='children-room'?'room':state[id]?id:'forest';selectedMotif=config.defaultMotif;render()}catch(e){q('#card-metrics-status').textContent='Не удалось загрузить параметры карточек: '+e.message;config=null}finally{loading=null}})();return loading
}
document.addEventListener('workshop-tab',e=>{if(e.detail==='card-gallery'||e.detail==='motion'||e.detail==='setup')start()});
q('#card-theme-list').addEventListener('click',e=>{const b=e.target.closest('[data-card-theme]');if(b){active=b.dataset.cardTheme;render()}});
q('#card-palettes').addEventListener('change',e=>{if(e.target.matches('[data-role-index]')){state[active][Number(e.target.dataset.roleIndex)]=e.target.value;render()}});
q('#card-palettes').addEventListener('click',e=>{if(e.target.id==='reset-palette'){state[active]=getTheme(active)[2].slice();render()}});
q('#card-samples').addEventListener('click',e=>{const b=e.target.closest('[data-motif-choice]');if(b){selectedMotif=b.dataset.motifChoice;compare=false;render()}});
q('#card-motif').onchange=e=>{selectedMotif=e.target.value;render()};
q('#card-compare').onclick=()=>{if(config){compare=!compare;render()}};

document.addEventListener('workshop-face-change',renderFan);
document.addEventListener('workshop-theme-change',e=>{if(!config)return;const id=e.detail==='children-room'?'room':e.detail;if(state[id]){active=id;render()}});

// The start button runs a small local demonstration, never the production game.
const round=q('#setup-round'),board=q('#setup-round-cards'),status=q('#setup-round-status');let roundTimer=0,roundIndex=1;
function clearRound(){clearTimeout(roundTimer);roundTimer=0;board.replaceChildren()}
q('#setup-round-close').onclick=()=>round.close();round.addEventListener('close',clearRound);
document.addEventListener('workshop-demo-round',async e=>{
 await start();if(!config)return;clearRound();roundIndex=e.detail.roundIndex||1;const {words,requested,peek,syllables,pair,center,back,caption,rounds=1,math=false}=e.detail;if(words.length<3)return;
 let items=words.flatMap((word,i)=>[{word,i,kind:math?'word':center==='word'?'word':'picture'},{word,i,kind:math?'word':pair==='image'?'picture':pair}]);for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]]}
 let first=null,locked=false,matched=0,turn=0;const pal=state[active],backKind=({numbers:'number',colors:'color',shapes:'shape'})[back]||'number';
 const draw=(b,item,i,up)=>{b.innerHTML=up?card('round'+i,item.kind,pal,selectedMotif,{image:item.word.image,word:syllables?item.word.syllables:item.word.word,caption:caption&&item.kind==='picture'}):card('round'+i,backKind,pal,selectedMotif,{number:i+1,caption:false});b.classList.toggle('up',up);b.setAttribute('aria-label',up?item.word.word:'Карточка '+(i+1))};
 const buttons=items.map((item,i)=>{const b=document.createElement('button');b.type='button';b.className='round-card';draw(b,item,i,peek>0);b.onclick=()=>{if(locked||b.disabled||b.classList.contains('up'))return;draw(b,item,i,true);if(first===null){first=i;return}turn++;const previous=first;first=null;if(items[previous].i===item.i){matched++;b.disabled=true;buttons[previous].disabled=true;b.classList.add('matched');buttons[previous].classList.add('matched');status.textContent=matched===words.length?'Все пары найдены!':'Найдено '+matched+' из '+words.length;if(matched===words.length&&roundIndex<rounds){const next=document.createElement('button');next.type='button';next.className='button primary round-next';next.textContent='Следующий раунд';next.onclick=()=>{next.remove();document.dispatchEvent(new CustomEvent('workshop-demo-round',{detail:{...e.detail,roundIndex:roundIndex+1}}))};status.append(' ',next)}}else{locked=true;roundTimer=setTimeout(()=>{draw(buttons[previous],items[previous],previous,false);draw(b,item,i,false);locked=false},750)}};board.append(b);return b});
 status.textContent='Раунд '+roundIndex+' из '+rounds+' · '+words.length+' пар'+(requested>words.length?' (доступные слова)':'')+(peek?' · запомните карточки':'');if(!round.open)round.showModal();
 if(peek){locked=true;roundTimer=setTimeout(()=>{buttons.forEach((b,i)=>draw(b,items[i],i,false));locked=false;status.textContent='Найдите одинаковые пары'},peek*1000)}
});

let previewId=0;
window.zgPaintPreviewCard=(face,kind,w)=>{
 if(!config||!metrics)return;
 const t=document.documentElement.dataset.theme,theme=getTheme(t==='children-room'?'room':t)||getTheme('forest'),pal=theme[2],motif=config.defaultMotif;
 const text=w?.word||'…',d=w?.prompt,custom=d&&['quantity','shape'].includes(d.kind)&&!['word','syllables'].includes(kind);
 const image=!!w?.image&&['image','caption'].includes(kind)&&!custom;
 const options={word:kind==='syllables'||kind==='syllable'?w?.syllables||text:kind==='letter'?text[0]?.toUpperCase():kind==='number'?String(w?.answer??w?.number??text):text,image:w?.image,caption:kind==='caption'};
 face.querySelector('.zg-approved-art')?.remove();
 const layer=document.createElement('span');layer.className='zg-approved-art';layer.setAttribute('aria-hidden','true');layer.innerHTML=card('zgshared'+(++previewId),custom?'blank':image?'picture':'word',pal,motif,options);face.prepend(layer);face.classList.toggle('zg-approved-custom',!!custom);face.classList.add('zg-approved-card');
};
document.addEventListener('workshop-tab',e=>{if(e.detail==='setup')Promise.resolve(start()).then(()=>document.dispatchEvent(new Event('zg-card-renderer-ready')))});
if(!q('#setup').hidden)Promise.resolve(start()).then(()=>document.dispatchEvent(new Event('zg-card-renderer-ready')));
