// The existing workshop owns the layout and navigation. This tab is lazy-loaded.
const q=s=>document.querySelector(s),host='https://www.plotcaster.com/svg/';
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const lum=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
const rr=(x,y,w,h,r,fill,stroke='none',sw=0,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
const grad=(id,colors,radial=false)=>{const stops=colors.map(([p,c])=>`<stop offset="${p}%" stop-color="${c}"/>`).join('');return radial?`<radialGradient id="${id}" cx="24%" cy="15%" r="100%">${stops}</radialGradient>`:`<linearGradient id="${id}" x1="10%" y1="0%" x2="85%" y2="100%">${stops}</linearGradient>`};
let config,metrics,active='forest',compare=false,state={},loading;
const kinds=[['picture','Картинка'],['word','Слово'],['outline','Контур'],['silhouette','Силуэт'],['number','Число'],['shape','Фигура'],['color','Цвет'],['light','Светлый цвет']];
function card(id,kind,p,motif){
 const [label,base,edge,paper]=p,col=kind==='color'||kind==='light',front=['picture','word','outline','silhouette'].includes(kind),color=kind==='color'?'#c95140':kind==='light'?'#fff5dc':base;
 const deep=mix(color,'#29271a',.52),bright=mix(color,'#fff1c8',.52),cant=lum(color)<.55?'#fff1c8':mix(color,'#443627',.46),cantShadow=mix(cant,'#302319',.39),cantLight=mix(cant,'#fff9e5',.25);
 const fill='url(#'+id+(front?'paper':'fill')+')',rim='url(#'+id+'rim)',symbol=contrast('#fff1c8',color)>=contrast('#33261a',color)?'#fff1c8':'#33261a';
 const defs=grad(id+'rim',[[0,bright],[17,mix(color,'#fff1c8',.19)],[46,color],[76,mix(color,'#352c1e',.27)],[100,deep]])+grad(id+'fill',[[0,mix(color,'#fff4d4',.31)],[38,color],[78,mix(color,'#242419',.13)],[100,mix(color,'#29251d',.24)]],true)+grad(id+'paper',[[0,'#fffdf3'],[60,paper],[100,mix(paper,'#b99b62',.17)]],true)+grad(id+'bead',[[0,cantLight],[32,cant],[72,cantShadow],[100,cant]])+`<clipPath id="${id}clip">${rr(8,8,224,224,28,'white')}</clipPath><clipPath id="${id}outer">${rr(4,4,232,232,31,'white')}</clipPath><filter id="${id}tint" x="-10%" y="-10%" width="120%" height="120%"><feFlood flood-color="${front?mix(base,'#463821',.22):cant}" result="t"/><feComposite in="t" in2="SourceAlpha" operator="in"/></filter>`;
 let content=rr(4,8,232,232,31,edge,edge,1)+rr(4,4,232,232,31,edge,edge,1.7)+rr(8,8,224,224,28,col?fill:rim)+rr(11,11,218,218,25,'none',bright,1.2,'opacity=".8"');
 if(!col)content+=rr(18,18,204,204,22,fill,deep,1.5);
 content+=`<g clip-path="url(#${id}clip)"><image href="card-grain.webp" x="8" y="8" width="224" height="224" opacity=".66" style="mix-blend-mode:multiply"/></g>`;
 content+=rr(19,20,202,202,22,'none',cantShadow,5)+rr(19,19,202,202,22,'none','url(#'+id+'bead)',3.2)+`<path d="M19 97V42Q19 19 42 19H169Q194 19 208 27" fill="none" stroke="${cantLight}" stroke-width="1.1"/><path d="M9 85V36Q9 9 36 9H165" fill="none" stroke="#fff9da" stroke-width="1.8" opacity=".65"/><path d="M231 147V201Q231 231 201 231H65" fill="none" stroke="${deep}" stroke-width="1.6" opacity=".7"/>`;
 const [name,slug,origin]=config.motifs[motif],m=metrics.motifs[motif]||{},size=m.size||48,root=m.root||(origin==='auto'?'tl':origin);
 const bbox=m.bbox||[0,0,100,100],W=m.width||100,H=m.height||100,scale=size/Math.max(bbox[2]-bbox[0],bbox[3]-bbox[1]),w=(bbox[2]-bbox[0])*scale,h=(bbox[3]-bbox[1])*scale;
 // Inner SVG crops transparent margins only; outer clip is the actual card silhouette.
 // Normalise source origin, then mirror the SAME corner to the other three positions.
 const src=host+slug+'.png',sx=root[1]==='r'?-1:1,sy=root[0]==='b'?-1:1;
 const art=`<svg x="14" y="14" width="${w}" height="${h}" viewBox="${bbox[0]} ${bbox[1]} ${bbox[2]-bbox[0]} ${bbox[3]-bbox[1]}" overflow="hidden"><image href="${src}" width="${W}" height="${H}" filter="url(#${id}tint)"/></svg>`;
 const canonical=`<g transform="translate(${sx<0?28+w:0} ${sy<0?28+h:0}) scale(${sx} ${sy})">${art}</g>`;
 content+=`<g class="card-corner-layer" clip-path="url(#${id}outer)" opacity=".86">${[[0,0,1,1],[240,0,-1,1],[0,240,1,-1],[240,240,-1,-1]].map(([x,y,a,b])=>`<g class="pc-corner" data-size="${size}" transform="translate(${x} ${y}) scale(${a} ${b})">${canonical}</g>`).join('')}</g>`;
 if(kind==='picture'||kind==='outline'||kind==='silhouette'){let path=kind==='outline'?'outline.webp':'../../assets/words/lisa-20261127.webp';content+=`<image href="${path}" x="77" y="64" width="86" height="108" preserveAspectRatio="xMidYMid meet" ${kind==='silhouette'?'style="filter:brightness(0)"':''}/>`;if(kind==='picture')content+='<text x="120" y="190" font-size="24" font-weight="700" fill="#55432e" text-anchor="middle">лиса</text>'}
 if(kind==='word')content+='<text x="120" y="132" font-size="34" font-weight="700" fill="#55432e" text-anchor="middle">ли-са</text>';
 if(kind==='number')content+=`<text x="120" y="164" font-size="114" font-weight="800" text-anchor="middle" fill="${symbol}" stroke="${deep}" stroke-width=".8" paint-order="stroke">3</text>`;
 if(kind==='shape')content+=`<path d="M120 71L170 163Q172 169 166 169H74Q68 169 70 163Z" fill="${symbol}" stroke="${deep}" stroke-width="2"/><path d="M120 78L77 162" fill="none" stroke="#fff9de" stroke-width="1.7" opacity=".7"/>`;
 return `<svg viewBox="0 0 240 244" role="img" aria-label="${kind}" data-motif="${motif}" data-measured="${m.coverage??''}"><defs>${defs}</defs>${content}</svg>`;
}
function getTheme(id){return config.themes.find(t=>t[0]===id)}
function render(){
 const t=getTheme(active),s=state[active],pal=t[3],m=metrics.motifs[s.motif]||{};
 q('#card-theme-list').innerHTML=config.themes.map(([id,n])=>`<button class="card-theme-chip" data-card-theme="${id}" aria-pressed="${id===active}">${n}</button>`).join('');
 q('#card-palettes').innerHTML=pal.map(([n,b,o,p],i)=>`<button class="card-palette" data-card-palette="${i}" aria-pressed="${i===s.palette}" title="${b} / ${o} / ${p}"><span class="card-swatches">${[b,o,p].map(c=>`<i style="background:${c}"></i>`).join('')}</span>${n}</button>`).join('');
 q('#card-motif').innerHTML=t[2].map(k=>`<option value="${k}" ${k===s.motif?'selected':''}>${config.motifs[k][0]}</option>`).join('');
 q('#card-source').href=host+config.motifs[s.motif][1]+'/';
 q('#card-compare').setAttribute('aria-pressed',String(compare));
 q('#card-metrics-status').textContent=m.coverage!=null?`4 уголка · ${m.coverage.toFixed(2)}% площади · цель ${metrics.target.toFixed(2)}% · центр свободен${metrics.complete?'':' · проверены '+metrics.measured+'/'+metrics.total+' узоров'}`:'4 уголка · площадь оригинала не измерена: источник недоступен при проверке';
 q('#card-samples').classList.toggle('compare-cards',compare);
 q('#card-samples').innerHTML=compare?config.themes.map(([id,n,choices,pals],i)=>{const st=state[id],mm=metrics.motifs[st.motif];return `<figure class="workshop-card">${card('cmp'+i,'number',pals[st.palette],st.motif)}<figcaption>${n} · ${mm?.coverage!=null?mm.coverage.toFixed(2)+'%':'не измерено'}</figcaption></figure>`}).join(''):kinds.map(([kind,n],i)=>`<figure class="workshop-card">${card('demo'+i,kind,pal[s.palette],s.motif)}<figcaption>${n}</figcaption></figure>`).join('');
}
async function start(){
 if(config){render();return}
 if(loading)return loading;
 loading=(async()=>{try{[config,metrics]=await Promise.all(['card-themes.json','card-metrics.json'].map(p=>fetch(p+'?v='+encodeURIComponent(new URL(import.meta.url).searchParams.get('v')||'1')).then(r=>{if(!r.ok)throw Error(p);return r.json()})));state=Object.fromEntries(config.themes.map(t=>[t[0],{palette:0,motif:t[2][0]}]));render()}catch(e){q('#card-metrics-status').textContent='Не удалось загрузить параметры карточек: '+e.message;config=null}finally{loading=null}})();return loading
}
document.addEventListener('workshop-tab',e=>{if(e.detail==='card-gallery')start()});
q('#card-theme-list').addEventListener('click',e=>{const b=e.target.closest('[data-card-theme]');if(b){active=b.dataset.cardTheme;render()}});
q('#card-palettes').addEventListener('click',e=>{const b=e.target.closest('[data-card-palette]');if(b){state[active].palette=Number(b.dataset.cardPalette);render()}});
q('#card-motif').onchange=e=>{state[active].motif=e.target.value;render()};
q('#card-compare').onclick=()=>{if(config){compare=!compare;render()}};
