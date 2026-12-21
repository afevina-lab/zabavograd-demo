import proposals from './picture-proposals.mjs?v=2';

const colors={красный:'#d64038',зелёный:'#66a440',жёлтый:'#ffd33d',синий:'#297ac0',белый:'#fff',оранжевый:'#ff922d',фиолетовый:'#9056b3',бежевый:'#ead3ad',разноцветный:'conic-gradient(#e55342,#ffdf40,#63b355,#489ce0,#e55342)'};
const facets={color:'Цвет',shape:'Форма'};
async function materialProposals(){
 const res=await fetch(new URL('./material-suggestions.json',import.meta.url),{cache:'no-store'});
 if(!res.ok)throw Error('Не удалось получить предложения по материалам.');
 const data=await res.json(),counts=new Map();
 return data.map(v=>{
  const n=(counts.get(v.id)||0)+1;counts.set(v.id,n);
  const label=data.some(x=>x.id===v.id&&x.variant!==v.variant)?v.word+' · '+n:v.word;
  return {id:v.id,lemma:v.word,meaning:v.meaning,label,material:v,target:{sense_id:v.sense,variant_id:v.variant,src:v.src,asset_sha256:v.hash},value:{material:[v.attribute]}};
 });
}
const status={accept:'Принято',edit:'Изменено',reject:'Отклонено'};
const key=p=>[p.id,p.target.sense_id,p.target.variant_id].join('|');
export const samePicture=(a,b)=>a.target&&b.target&&key(a)===key(b);
export function initPictures({$,node,button,option,get,getDraft,save,remove,open,safe}){
 let materials=true;
 let catalog,index,items=[],selected=0,mode='pending',version=0,loading=false;
 const host=$('pictureReview'),title=$('pictureCount'),list=$('pictureList');
 function switchGroup(next){
  materials=next;
  $('reviewMaterials').setAttribute('aria-pressed',String(next));
  $('reviewColors').setAttribute('aria-pressed',String(!next));
  $('pictureHeading').textContent=next?'Материал предмета':'Цвет и форма';
  if(catalog)reset(catalog);
 }
 $('reviewMaterials').onclick=()=>switchGroup(true);
 $('reviewColors').onclick=()=>switchGroup(false);
 const draftFor=p=>getDraft().find(op=>samePicture(op,p));
 function reset(next){
  catalog=next;index=new Map(next.rows.map(r=>[r.id,r]));
  version++;items=[];selected=0;loading=false;mode='pending';
  if(!$('review').hidden)load().catch(safe);
 }
 async function load(){
  if(!catalog||loading)return;
  loading=true;
  const token=version,cache=new Map();
  title.textContent='Сверяем изображения…';list.replaceChildren();host.replaceChildren();
  $('pictureError').textContent='';
  const candidates=materials?await materialProposals():proposals;
  if(token!==version)return;
  const results=await Promise.allSettled(candidates.map(async p=>{
   const row=index.get(p.id);
   if(row?.lemma!==p.lemma||(row.meaning??null)!==p.meaning)throw Error('Слово изменилось');
   const info=row.pictureKeys?.find(([sense,id])=>sense===p.target.sense_id&&id===p.target.variant_id);
   if(info&&info[2]===p.target.asset_sha256&&info[3]===p.target.src&&!info[4]&&!info[5]&&Object.entries(p.value).every(([f,ids])=>ids.every(id=>index.get(id)?.facet===f&&!index.get(id)?.alias))){
    return {...p,source_sha256:catalog.source_sha256,expect:null,prior:null};
   }
   if(!cache.has(row.file))cache.set(row.file,get('entries/'+row.file));
   const d=await cache.get(row.file),t=p.target;
   const v=d.entry.illustrations?.senses?.find(s=>s.id===t.sense_id)?.variants?.find(x=>x.id===t.variant_id);
   if(d.source_sha256!==catalog.source_sha256||d.entry.id!==p.id||v?.src!==t.src||d.asset_hashes?.[t.sense_id+'|'+t.variant_id]!==t.asset_sha256)throw Error('Снимок устарел');
   if(v.picture_review?.asset_sha256===t.asset_sha256&&(!p.material||v.picture_review.proposal?.material))return null;
   const value={};
   for(const [facet,ids] of Object.entries(p.value)){
    if(ids.some(id=>index.get(id)?.facet!==facet||index.get(id).alias))throw Error('Признак изменился');
    if(!v.visual_observations?.facts?.some(f=>f.status==='verified'&&index.get(f.value_id)?.facet===facet))value[facet]=ids;
   }
   if(!Object.keys(value).length)return null;
   return {...p,value,source_sha256:d.source_sha256,expect:v.visual_observations??null,prior:v.picture_review??null};
  }));
  if(token!==version)return;
  items=results.flatMap(x=>x.status==='fulfilled'&&x.value?[x.value]:[]);
  const failed=results.filter(x=>x.status==='rejected').length;
  $('pictureError').textContent=failed?'Не удалось сверить '+failed+' изображений. Обновите данные.':'';
  draw();
 }
 function draw(){
  if(!catalog||!loading)return;
  const pending=items.filter(p=>!draftFor(p)),done=items.filter(p=>draftFor(p));
  const rows=mode==='pending'?pending:done;
  title.textContent='Осталось '+pending.length+' из '+items.length;
  for(const [id,value,n] of [['todoPics','pending',pending.length],['donePics','done',done.length]]){
   const el=$(id);el.textContent=(value==='pending'?'Ожидают':'В черновике')+' · '+n;
   el.setAttribute('aria-pressed',String(mode===value));
   el.onclick=()=>{mode=value;selected=0;draw()};
  }
  selected=Math.min(selected,Math.max(0,rows.length-1));
  host.replaceChildren();list.replaceChildren();
  if(!rows.length){node('p',mode==='pending'?'Больше нет предложений для проверки.':'Пока нет решений.',host);return}
  rows.forEach((p,i)=>{
   const b=button(p.label,list,()=>{selected=i;draw()});
   b.setAttribute('aria-pressed',String(i===selected));
   if(i===selected)list.scrollLeft=b.offsetLeft-list.offsetLeft-30;
  });
  const p=rows[selected],op=draftFor(p);
  const frame=node('div',undefined,host);frame.className='picFrame';
  const picture=node('img',undefined,frame);picture.alt=p.label;
  const side=node('div',undefined,host);
  node('small','Изображение '+(selected+1)+' из '+rows.length,side);
  node('h3',p.label,side);
  const fields=node('div',undefined,side),actions=node('div',undefined,side);
  actions.className='picButtons';
  const note=node('p','Проверяем файл…',side);note.className='hint';
  const controls=node('div',undefined,side);controls.className='picButtons';
  button('← Назад',controls,()=>{selected--;draw()}).disabled=selected===0;
  button('Пропустить →',controls,()=>{selected=(selected+1)%rows.length;draw()}).disabled=rows.length===1;
  button('Карточка слова',controls,()=>open(index.get(p.id)));
  const fieldsByType=p.material?{material:'Материал'}:facets;
  if(p.material){
   const info=node('div',undefined,side);
   node('p',p.lemma+' — из '+p.material.from+' — '+p.material.form,info);
   if(p.material.review)node('small','Уточните материал по рисунку.',info);
   side.insertBefore(info,fields);
  }
  function show(value){
   fields.replaceChildren();
   for(const [f,ids] of Object.entries(value||{})){
    const line=node('p',undefined,fields);
    node('span',fieldsByType[f],line);
    for(const id of ids){
     const label=index.get(id)?.lemma||id;
     const pill=node('b',label,line);
     if(colors[label]){const sw=node('i',undefined,pill);sw.style.background=colors[label];pill.prepend(sw)}
    }
   }
  }
  function decide(decision,value){
   if(draftFor(p)||p.source_sha256!==catalog.source_sha256)return;
   if(!Object.keys(value).length&&decision!=='reject'){note.textContent='Выберите хотя бы один признак.';return}
   save({id:p.id,lemma:p.lemma,meaning:p.meaning,source_sha256:p.source_sha256,kind:decision==='reject'?'picture_rejection':'image_observation',target:p.target,expect:p.expect,value,review:{decision,prior:p.prior,proposal:p.value}});
  }
  function edit(){
   fields.replaceChildren();actions.replaceChildren();
   const picks={};
   for(const [f,name] of Object.entries(fieldsByType)){
    if(p.expect?.facts?.some(x=>x.status==='verified'&&index.get(x.value_id)?.facet===f))continue;
    const el=node('select',undefined,node('label',name,fields));picks[f]=el;
    option(el,'','Не указывать');
    for(const x of catalog.rows.filter(x=>x.facet===f&&!x.alias))option(el,x.id,x.lemma);
    el.value=p.value[f]?.[0]||'';
   }
   if(picks.color){
    const extra=node('select',undefined,node('label','Второй цвет',fields));
    option(extra,'','Не указывать');
    for(const x of catalog.rows.filter(x=>x.facet==='color'&&!x.alias))option(extra,x.id,x.lemma);
    extra.value=p.value.color?.[1]||'';picks.extra=extra;
   }
   button('Принять изменения',actions,()=>{
    if(picks.material){decide('edit',picks.material.value?{material:[picks.material.value]}:{});return}
    const colors=[...new Set([picks.color?.value,picks.extra?.value].filter(Boolean))];
    decide('edit',{...(colors.length?{color:colors}:{}),...(picks.shape?.value?{shape:[picks.shape.value]}:{})});
   }).className='primary';
   button('Отмена',actions,draw);
  }
  show(p.value);
  if(op){
   node('strong',status[op.review?.decision]||'Ручная правка',actions);
   if(op.value&&op.kind!=='picture_rejection')show(op.value);
   button('Вернуть на проверку',actions,()=>remove(op));
  }
  (async()=>{
   const response=await fetch(new URL('../../'+p.target.src.slice(1),location.href));
   if(!response.ok)throw Error();
   const bytes=await response.arrayBuffer();
   const digest=await crypto.subtle.digest('SHA-256',bytes);
   if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==p.target.asset_sha256)throw Error();
   const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
   try{picture.src=url;await picture.decode()}finally{URL.revokeObjectURL(url)}
   if(!host.contains(frame))return;
   note.textContent='Решение касается только этого рисунка.';
   if(!op){
    button('Принять',actions,()=>decide('accept',p.value)).className='primary';
    button('Изменить',actions,edit);
    button('Отклонить',actions,()=>decide('reject',{})).className='decline';
   }
  })().catch(()=>{note.textContent='Не удалось подтвердить изображение. Обновите данные.'});
 }
 return {reset,activate:()=>{if(!loading)load().catch(safe)},draw};
}
