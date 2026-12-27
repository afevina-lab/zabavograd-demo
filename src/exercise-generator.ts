import {MAX_QUANTITY_ITEMS} from './quantity-layout.ts';
import {attachMaterialProfile} from './material-difficulty-profile.ts';
import {shapeMatches} from './settings/attributes.ts';
import {containsAt} from './settings/pedagogy.ts';
import {soundSchemeRole,syllableSchemeStress} from './schema-presentation.ts';
import type {SyllableSchemeDisplay,TextMaterial,Word} from './material-types.ts';
import type {Learning} from './learning.ts';
import {blockingTypes,pairsConflict} from './semantic-pair-policy.ts';
import {eligibleMaterial,combineMaterial,formMaterial} from './material-eligibility.ts';
import type {Display,ExerciseOptions} from './exercise-types.ts';
import {compatibleTask,exerciseTasks,isBinaryGame,isTargetClassification,exercisePresentations,resolveExercisePresentation,exerciseRelationTypes as relationType,exerciseReversed,exerciseVariableFaces} from './task-registry.ts';
const vowels='аэоуыи',clean=(s:string)=>s.replace(/[’']/g,'');
const text=(value:string,unit?:TextMaterial['unit']):Display=>unit?{kind:'text',text:value,unit}:{kind:'text',text:value};
export function displayText(d:Display):string{
 switch(d.kind){case 'text':return d.text;case 'image':return d.label;case 'sounds':return d.level==='positions'?(d.positions||[]).map(n=>['Начало','Середина','Конец'][n]).join(', '):d.tokens.map(s=>({vowel:'🟥',soft:'🟩',hard:'🟦'})[soundSchemeRole(s)]).join(' ');case 'syllables':{const stress=syllableSchemeStress(d);return Array.from({length:d.count},(_,i)=>i+1===stress?'▬́':'▬').join(' ');}case 'quantity':return String(d.count);case 'composition':return (d.whole??'?')+' = '+(d.parts[0]??'?')+' + '+(d.parts[1]??'?');case 'comparison':return d.left+' '+(d.operator||'?')+' '+d.right;case 'shape':return d.shape;}
}
function visualKey(d:Display){if(d.kind==='quantity')return JSON.stringify([d.kind,d.count,d.srcs]);if(d.kind==='image')return JSON.stringify([d.src,d.scale??1]);return displayText(d).toLocaleLowerCase('ru');}
const base=(id:string):Word=>({id,label:'',topic:null,subcategory:null,position:'',type:null,opposition:[],weight:70,images:0});
export const countingImage=(w:Word)=>w.variants?.find(v=>v.depictedCount===1)|| (w.autoQuantityAllowed?w.variants?.find(v=>v.depictedCount==null&&v.quantityUnit==='inferred'):undefined);
const wordDisplay=(w:Word,o:ExerciseOptions):Display=>o.presentation==='image'&&w.variants?.[0]?{kind:'image',src:w.variants[0].src,label:w.label}:text(w.label);
function entry(task:string,id:string,prompt:Display,response:Display,source?:Word,expected?:boolean):Word{
 return {...(source||base(id)),id:'exercise:'+task+':'+id,label:displayText(prompt),answer:displayText(response),exercise:{task,prompt,response,group:displayText(response),sourceId:source?.id,expected},materialKind:undefined,weight:Math.max(1,source?.weight||70)};
}
function genderOf(w:Word){return ['м','masc','мужской'].includes(w.gender||'')?'м': ['ж','femn','женский'].includes(w.gender||'')?'ж':['ср','neut','средний'].includes(w.gender||'')?'ср':null;}
export function countedPhrase(w:Word,n:number){
 if(!w.countForms)return null;const gender=genderOf(w);if(!gender)return null;
 const number=n===1?gender==='ж'?'одна':gender==='ср'?'одно':'один':n===2?gender==='ж'?'две':'два':n===3?'три':n===4?'четыре':'пять';
 return number+' '+(n===1?w.countForms.one:n<5?w.countForms.two:w.countForms.five);
}
const figures:Record<string,string>={'круг':'circle','квадрат':'square','треугольник':'triangle','прямоугольник':'rectangle','овал':'oval','ромб':'rhombus','трапеция':'trapezoid','пятиугольник':'pentagon','шестиугольник':'hexagon'};
export function generateExerciseWords(words:Word[],o:ExerciseOptions,materialDifficulty?:1|2|3|4|5,universe:Word[]=words,learning?:Learning):Word[]{
 if(!compatibleTask(o.task,o.game))return [];
 const policy:Learning=learning??{mode:'exercise',sounds:[],rules:{},preferShared:false,materialDifficulty:materialDifficulty??6,exercise:o};
 if(o.task==='figure-rule')return Object.entries(figures).map(([label,shape],i)=>{
  const yes=shapeMatches(shape,o.geometry||'four');
  const source=attachMaterialProfile({...base('geometry-'+i),mathBand:shape==='pentagon'||shape==='hexagon'?3:1},policy);
  return {...entry(o.task,shape,{kind:'shape',shape,color:'#358e9d'},text(yes?'Да':'Нет'),source,yes),label};
 });
 // Use the same variable-face policy as the settings and task catalog.
 const presentation=resolveExercisePresentation(o);
 if(presentation!==o.presentation)o={...o,presentation};
 // A rule-based maze uses the same explicit true/false material contract as Conveyor.
 if(o.game==='maze')return generateExerciseWords(words,{...o,game:'conveyor'},materialDifficulty,universe,learning);
 const numeric=['composition','neighbors','comparison','parity','number-quantity'].includes(o.task);
 const needsPictures=o.task==='number-quantity'||o.task==='comparison'&&o.quantityPictures;
 const byId=new Map<string,Word>(numeric?[]:universe.map(w=>[w.id,w]));
 const source=numeric&&!needsPictures?[]:words.filter(w=>!w.speechName&&!w.aliasOf&&!w.dataDisputed&&!w.exercise&&(o.presentation!=='image'||!!w.variants?.length||['figure-name','tool-action'].includes(o.task))).map(w=>eligibleMaterial(w,policy)).filter((w):w is Word=>!!w);
 const minimum=o.task==='composition'?2:1;
 const limit=Math.max(minimum,Math.min(o.task==='number-quantity'&&o.game==='matching'?10:['composition','number-quantity'].includes(o.task)?20:1000,o.limit??(o.task==='composition'?7:10)));
 const from=Math.max(minimum,Math.min(limit,o.from??(o.task==='composition'?limit:minimum)));
 const result:Word[]=[],seed=o.seed??0;
 // Never generate an answer based on quantities that the renderer would truncate.
 if(o.task==='comparison'&&o.quantityPictures&&limit>MAX_QUANTITY_ITEMS)return [];
 const add=(w:Word,p:Display,r:Display,suffix='',expected?:boolean,members:Word[]=[])=>{const checked=combineMaterial(w,members,policy);if(checked)result.push(entry(o.task,w.id+suffix,p,r,checked,expected));};
 if(['composition','neighbors','comparison','parity','number-quantity'].includes(o.task)){
  const pictures=source.filter(w=>countingImage(w)).map(w=>({...w,variants:[countingImage(w)!]}));
  const comparisonPictures=o.task==='comparison'&&o.quantityPictures?pictures.slice(0,MAX_QUANTITY_ITEMS).map(w=>w.variants![0].src):undefined;
  const quantity=(n:number,offset=seed):Display=>{const selected=Array.from({length:Math.max(1,n)},(_,i)=>pictures[((o.heterogeneous?i:0)+offset)%pictures.length]).filter(Boolean);return {kind:'quantity',count:n,srcs:selected.map(w=>w.variants![0].src),labels:selected.map(w=>w.label),seed};};
  const examples=new Map<string,number>();
  if(o.game==='sorting'&&o.task==='number-quantity'){
   for(let i=0;i<pictures.length&&examples.size<8;i++){
    const index=(i+seed)%pictures.length;
    examples.set(pictures[index].variants[0].src,index);
   }
  }
  for(let n=o.task==='neighbors'?Math.max(from+1,2):from;n<=limit;n++){
   const w={...base(String(n)),mathBand:(o.task==='composition'?(n<=3?1:n<=5?2:n<=7?3:n<=9?4:5):o.task==='number-quantity'?(n<=3?1:n<=5?2:n<=7?3:n<=10?4:5):n<=5?1:n<=10?2:n<=20?3:n<=100?4:5) as 1|2|3|4|5};
   if(o.task==='composition'){
    for(let a=1;a<n;a++){
     if(o.game==='conveyor'){
      for(const valid of [true,false]){const b=n-a+(valid?0:1),expected=a+b===n;add(w,{kind:'composition',whole:null,parts:[a,b]},text(expected?'Да':'Нет'),':'+a+':'+b,expected);}
     }else{const missing=(a+seed)%2;add(w,{kind:'composition',whole:n,parts:missing?[n-a,null]:[null,n-a]},text(String(a),'number'),':'+a);}
    }
   }
   if(o.task==='neighbors'&&n<limit)add(w,text((n-1)+'  ?  '+(n+1),'expression'),text(String(n),'number'));
   if(o.task==='parity')add(w,text(String(n),'number'),text(n%2?'Нечётные':'Чётные'));
   if(o.task==='number-quantity'&&o.game==='sorting'){
    const seen=new Set<string>();
    for(const index of examples.values()){
     const q=quantity(n,index);
     if(q.kind!=='quantity')continue;
     const key=JSON.stringify([...(q.srcs||[])].sort());
     if(seen.has(key))continue;
     seen.add(key);
     add(w,q,text(String(n),'number'),':'+index);
    }
   }else if(o.task==='number-quantity'&&pictures.length&&n<=20){const q=quantity(n);const reverse=o.game==='matching'&&!!o.reverse;add(w,reverse?text(String(n),'number'):q,reverse?q:text(String(n),'number'));}
   if(o.task==='comparison')for(const other of [n-1,n,n+1].filter(value=>value>=from&&value<=limit)){
    if(o.quantityPictures&&!pictures.length)continue;
    const sign=n<other?'<':n>other?'>':'=';
    // Both the comparison and its answer remain explicit; NO is never inferred from a missing fact.
    const prompt:Display={kind:'comparison',left:n,right:other,srcs:comparisonPictures,seed};
    if(o.game==='conveyor')for(const candidate of ['<','=','>'])add(w,{...prompt,operator:candidate},text(candidate===sign?'Да':'Нет'),':'+other+candidate,candidate===sign);
    else add(w,prompt,text(sign),':'+other);
   }
  }
 }else if(o.task==='property-object'&&isBinaryGame(o.game)){
  // Classify only the exact picture. Missing or conflicting annotations cannot answer a yes/no question.
  const shapes:Record<string,string>={'круглый':'Без углов','овальный':'Без углов','квадратный':'С углами','прямоугольный':'С углами','треугольный':'С углами'};
  for(const w of source)for(const v of w.variants||[]){
   const labels=new Set((v.depictedFacts||[]).filter(f=>f.facet==='shape'&&f.kind==='attribute'&&f.polarity==='present').map(f=>shapes[f.label]));
   const group=[...labels][0];
   if(labels.size!==1||!group)continue;
   add({...w,variants:[v]},{kind:'image',src:v.src,label:w.label},text(group),':'+v.id);
  }
 }else if(relationType[o.task]){
  const candidates:Array<{word:Word;target:string;label:string;all:Set<string>;variantId?:string}>=[];
  for(const w of source){
   const types=relationType[o.task];
   const relations=(w.relations||[]).filter(r=>types.includes(r.type));
   const blockers=blockingTypes(types);
   const generalAll=new Set((w.relations||[]).filter(r=>blockers.has(r.type)).map(r=>r.targetId));
   const variantBlockers=(v:NonNullable<Word['variants']>[number])=>{
    const ids=(v.scopedRelations||[]).filter(r=>r.direction==='forward'&&blockers.has(r.type)).map(r=>r.target_id);
    for(const r of v.lexicalContext||[])if((types.includes('part_of')&&r.role==='part_of'||types.includes('belongs_to')&&r.role==='belongs_to'&&w.label==='след')&&r.target_id)ids.push(r.target_id);
    return ids;
   };
   const visibleBlockers=o.presentation==='image'?(w.variants?.[0]?variantBlockers(w.variants[0]):[]):(w.variants||[]).flatMap(variantBlockers);
   const permitted=(s:string|undefined,scoped=false)=>!materialDifficulty||!s||s==='characteristic'||s==='allowed'&&materialDifficulty>=3||s==='contextual'&&(scoped||materialDifficulty===5);
   const scoped=o.presentation==='image'?(w.variants||[]).flatMap(v=>{
    const edges=(v.scopedRelations||[]).filter(r=>r.direction==='forward'&&types.includes(r.type)).map(r=>({targetId:r.target_id,label:r.target_label,characteristicness:r.characteristicness}));
    for(const r of v.lexicalContext||[])if((types.includes('part_of')&&r.role==='part_of'||types.includes('belongs_to')&&r.role==='belongs_to'&&w.label==='след')&&r.target_id&&r.target_label)edges.push({targetId:r.target_id,label:r.target_label,characteristicness:'contextual'});
    return [...new Map(edges.map(r=>[r.targetId,r])).values()].filter(r=>permitted(r.characteristicness,true)).map(r=>({word:{...w,variants:[v]},variantId:v.id,target:r.targetId,label:r.label,all:new Set([...generalAll,...variantBlockers(v),...edges.map(x=>x.targetId)])}));
   }):[];
   for(const r of relations){
    if(!permitted(r.characteristicness))continue;
    let label=r.label;
    if(o.task==='voice'){label=r.forms?.present_3sg||'';if(!label)continue;} if(o.task==='object-action'){label=r.forms?.present_3sg||r.label;}
    candidates.push({word:w,target:r.targetId,label,all:new Set([...generalAll,...visibleBlockers])});
   }
   candidates.push(...scoped);
  }
  // Choose from all verified alternatives, not permanently the first edge in the dictionary.
  // Keep one unambiguous partner per visible face for pair games.
  const hash=(s:string)=>{let h=(2166136261+seed)>>>0;for(const ch of s){h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;}return h;};
  if(o.seed!==undefined)candidates.sort((a,b)=>hash(a.word.id+':'+a.target+':'+(a.variantId||''))-hash(b.word.id+':'+b.target+':'+(b.variantId||'')));
  const chosen:typeof candidates=[];
  for(const c of candidates){
   const target=byId.get(c.target);
   // Unknown lexical answers cannot pass an age-limited automatic selection.
   if(!target&&materialDifficulty&&materialDifficulty<5&&policy.selectionMode!=='approved')continue;
   const checked=combineMaterial(c.word,target?[formMaterial(target,c.label)]:[],policy);
   if(!checked)continue;
   c.word=checked;
   if(['memory','matching'].includes(o.game)&&chosen.some(p=>p.word.id===c.word.id&&p.variantId===c.variantId))continue;
   if(['memory','matching'].includes(o.game)&&chosen.some(p=>pairsConflict(p,c,relationType[o.task],byId)))continue;
   chosen.push(c);const p=wordDisplay(c.word,o),r=o.task==='tool-action'&&o.presentation==='image'&&target?.variants?.[0]?{kind:'image' as const,src:target.variants[0].src,label:target.label}:text(c.label),reverse=exerciseReversed(o);
   if(o.game==='sorting'){const row=entry(o.task,reverse?c.target:c.word.id+(c.variantId?':'+c.variantId:''),reverse?r:p,reverse?p:r,c.word);row.exercise!.sourceId=reverse?c.target:c.word.id;result.push(row);}
   else add(c.word,reverse?r:p,reverse?p:r,':'+c.target+(c.variantId?':'+c.variantId:''));
  }
 }else for(const w of source){
  const p=wordDisplay(w,o),sounds=w.phonemes||[],syllables=w.syllableCount??sounds.filter(s=>vowels.includes(clean(s))).length;
  const first=sounds[0],last=sounds.at(-1),target=o.sound||'с';
  if(o.task==='sound-analysis'&&sounds.length){
   const positions=[...new Set(sounds.flatMap((s,i)=>s===target?[i===0?0:i===sounds.length-1?2:1]:[]))];
   if((o.level??'positions')==='positions'&&(!positions.length||o.singlePosition&&positions.length!==1))continue;
   add(w,p,{kind:'sounds',tokens:sounds,level:o.level??'positions',positions,targetSound:target,stress:w.stressSyllable});
  }
  if(o.task==='sound-count'&&sounds.length)add(w,p,text(String(sounds.length),'number'));
  if(o.task==='syllable-count'&&syllables>0)add(w,p,text(String(syllables),'number'));
  if(o.task==='syllable-schema'&&syllables>0){
   const scheme:SyllableSchemeDisplay={kind:'syllables',count:syllables};
   const stress=syllableSchemeStress({...scheme,stress:w.stressSyllable});
   add(w,p,stress===undefined?{...scheme,variant:'count'}:{...scheme,variant:'stress',stress});
  }
  if(o.task==='stressed-vowel'&&w.stressedVowel){const vowel=text('['+w.stressedVowel.toLocaleLowerCase('ru')+']');const classify=exerciseVariableFaces(o).includes('prompt');add(w,classify?p:vowel,classify?vowel:p);}
  if(o.task==='first-sound'&&first)add(w,p,text('['+first+']'));
  if(o.task==='last-sound'&&last)add(w,p,text('['+last+']'));
  if(o.task==='vowel-consonant'&&first&&(o.includeIotated||!['е','ё','ю','я'].includes(w.label[0]?.toLocaleLowerCase('ru'))))add(w,p,text(vowels.includes(clean(first))?'Гласный':'Согласный'));
  if(o.task==='sound-presence'&&sounds.length){
   const yes=containsAt(sounds,target,isBinaryGame(o.game)?o.place:undefined);
   add(w,p,text(yes?'Есть звук':'Нет звука'),'',yes);
  }
  if(o.task==='hard-soft'&&sounds.length){const hard=sounds.includes(clean(target)),soft=sounds.includes(clean(target)+"'");if(hard!==soft)add(w,p,text(hard?'Твёрдый':'Мягкий'));}
  if(o.task==='voiced-voiceless'&&sounds.length){const pairs:Record<string,string>={б:'п',в:'ф',г:'к',д:'т',ж:'ш',з:'с'},voiced=clean(target),voiceless=pairs[voiced]||'с',a=sounds.some(s=>clean(s)===voiced),b=sounds.some(s=>clean(s)===voiceless);if(a!==b)add(w,p,text(a?'Звонкий':'Глухой'));}
  if(o.task==='one-many'){
   const plural=w.verifiedForms?.plural||w.suggestedForms?.plural||w.inflections?.nomn_plur;
   const image=countingImage(w),group=w.variants?.find(v=>(v.depictedCount??0)>1);if(plural&&image&&(group||w.autoQuantityAllowed!==false))add(w,{kind:'image',src:image.src,label:w.label},group?{kind:'image',src:group.src,label:plural}:{kind:'quantity',count:7,srcs:[image.src],seed},'',undefined,[formMaterial(w,plural)]);
   if(result.at(-1)?.exercise?.sourceId===w.id){result.at(-1)!.answer=plural!;result.at(-1)!.exercise!.group=plural!;}
  }
  if(o.task==='diminutive'){
   const form=w.verifiedForms?.diminutive||w.suggestedForms?.diminutive;
   if(form){
     const linked=w.formMaterials?.[form];
     // A confirmed form image takes precedence. An explicit prohibition or
     // consolidation with no suitable image must never fall back to another sense.
     const candidates=universe.filter(v=>!v.speechName&&!v.aliasOf&&!v.dataDisputed&&v.label.toLocaleLowerCase('ru')===form.toLocaleLowerCase('ru'));
     const compatible=(v:Word)=>{
      if(v.meaning&&v.meaning!==w.meaning)return false;
      const a=w.categories||[],b=v.categories||[];
      return (!a.length&&!b.length)||a.some(x=>b.some(y=>x===y||x.startsWith(y+'/')||y.startsWith(x+'/')));
     };
     const fallback=candidates.length===1&&compatible(candidates[0])?candidates[0].variants?.[0]:undefined;
     const own=linked?.diminutiveImageAllowed===false?undefined:linked?.variants?.[0]??(linked?.sourceId?undefined:fallback);
     const response:Display=o.presentation==='image'&&w.variants?.[0]?own?{kind:'image',src:own.src,label:form}:{kind:'image',src:w.variants[0].src,label:form,scale:.5}:text(form);
     add(w,p,response,'',undefined,[formMaterial(w,form)]);
    }
  }
  if(o.task==='gender'){
   const gender=genderOf(w),plural=w.gender==='мн'||(!w.inflections?.nomn_sing&&!!w.inflections?.nomn_plur);
   if(plural&&o.genderDisplay==='possessive'&&o.includePlural)add(w,p,text('Мои'));
   else if(gender)add(w,p,text(o.genderDisplay==='possessive'?{м:'Мой',ж:'Моя',ср:'Моё'}[gender]:{м:'Мужской род',ж:'Женский род',ср:'Средний род'}[gender]));
  }
   if(o.task==='speech-count'&&countingImage(w)&&w.countForms&&genderOf(w)&&(!o.sourceId||w.id===o.sourceId)){
   const forms=[w.countForms.one,w.countForms.two,w.countForms.five].map(label=>formMaterial(w,label));
   for(let n=1;n<=5;n++){const phrase=countedPhrase(w,n);if(phrase)add(w,{kind:'quantity',count:n,srcs:[countingImage(w)!.src],seed},text(phrase,'phrase'),':'+n,undefined,forms);}
  }
  if(o.task==='figure-name'&&figures[w.label])for(let i=0;i<(o.game==='sorting'?3:1);i++)add(w,{kind:'shape',shape:figures[w.label],color:['#d88a38','#498ba8','#9766ab'][i],scale:.75+i*.1},text(w.label),':'+i);
  if(o.task==='object-shape')for(const v of w.variants||[])for(const fact of v.depictedFacts||[]){if(fact.kind==='attribute'&&fact.polarity==='present'&&fact.facet==='shape'){
   const names:Record<string,string>={'круглый':'circle','квадратный':'square','треугольный':'triangle','прямоугольный':'rectangle','овальный':'oval'};if(names[fact.label])add(w,{kind:'image',src:v.src,label:w.label},{kind:'shape',shape:names[fact.label]},':'+v.id);
  }}
  if(o.task==='riddles'){
   const riddles=w.riddles||[];
   const offset=riddles.length?((seed%riddles.length)+riddles.length)%riddles.length:0;
   for(const r of [...riddles.slice(offset),...riddles.slice(0,offset)]){
    const v=r.variantId?w.variants?.find(v=>v.id===r.variantId):w.variants?.[0];
    if(o.presentation==='image'&&(r.textOnly||!v))continue;
    add(w,text(r.text,'riddle'),o.presentation==='image'&&v?{kind:'image',src:v.src,label:r.answer}:text(r.answer),':'+r.id);
   }
  }
  if(o.task==='cases'){
   const suffix:Record<string,string>={nom:'nomn',gen:'gent',dat:'datv',acc:'accs',ins:'ablt',prep:'loct'};
   for(const frame of w.government||[])for(const id of frame.participants){
    const participant=byId.get(id),k=suffix[frame.case];if(!participant||!k)continue;
    const forms=participant.inflections||{},singular=!!forms.nomn_sing;
    const inflected=forms[k+(singular?'_sing':'_plur')];if(!inflected)continue;
    const prefix=w.label+(frame.preposition?' '+frame.preposition:'');
    add(w,text(prefix+' ('+participant.label+')','phrase'),text(prefix+' '+inflected,'phrase'),':'+id+':'+frame.case+':'+frame.preposition,undefined,[formMaterial(participant,inflected)]);
   }
  }
  if(o.task==='translation'){
   const t=w.translations?.[o.language||'en'];if(!t||t.disputed||!t.text)continue;
   const articleAllowed=t.countable!==false&&(t.number!=='plural'||['fr','es'].includes(o.language||'en'));
   if(o.article&&articleAllowed&&!t.article)continue;
   const answer=text((o.article&&articleAllowed?t.article+' ':'')+t.text);if(o.game==='matching'){const picture=w.variants?.[0];if(picture)add(w,{kind:'image',src:picture.src,label:t.text},answer);}else add(w,o.reverse?answer:p,o.reverse?p:answer);
  }
 }
 if(o.task==='same-first'||o.task==='same-last'){
  const index=new Map<string,Word[]>();for(const w of source){const sound=o.task==='same-first'?w.phonemes?.[0]:w.phonemes?.at(-1);if(sound)(index.get(sound)||index.set(sound,[]).get(sound)!).push(w);}
  for(const [sound,values]of index){const start=((seed%values.length)+values.length)%values.length,ordered=[...values.slice(start),...values.slice(0,start)];const a=ordered[0],b=ordered.find(w=>w.id!==a.id&&w.label!==a.label&&w.variants?.[0]?.src!==a.variants?.[0]?.src);if(b)add(a,wordDisplay(a,o),wordDisplay(b,o),':'+sound,undefined,[b]);}
 }
 const classified=isBinaryGame(o.game)&&isTargetClassification(o.task);
 const filtered=classified?result.map(w=>({...w,exercise:{...w.exercise!,expected:o.target===undefined?undefined:w.exercise!.group===o.target}})):result.filter(w=>!o.target||w.exercise!.group===o.target);
 if(o.game==='memory'||o.game==='matching'){
  const ambiguousCasePrompts=new Set<string>();
  if(o.task==='cases'){
   // A bare prompt does not specify which case to use when both frames apply.
   const firstResponse=new Map<string,string>();
   for(const {exercise} of filtered){
    const prompt=visualKey(exercise!.prompt),response=visualKey(exercise!.response);
    const previous=firstResponse.get(prompt);
    if(previous===undefined)firstResponse.set(prompt,response);
    else if(previous!==response)ambiguousCasePrompts.add(prompt);
   }
  }
  const prompts=new Set<string>(),responses=new Set<string>(),riddleAnswers=new Set<string>();
  return filtered.filter(w=>{
   const {prompt,response}=w.exercise!;
   const p=visualKey(prompt),r=visualKey(response);
   // Distinct pictures may still represent the same solution to a riddle.
   const answer=o.task==='riddles'?displayText(response).normalize('NFC').trim().toLocaleLowerCase('ru'):undefined;
   if(ambiguousCasePrompts.has(p)||prompts.has(p)||responses.has(r)||answer!==undefined&&riddleAnswers.has(answer))return false;
   prompts.add(p);
   responses.add(r);
   if(answer!==undefined)riddleAnswers.add(answer);
   return true;
  });
 }
 return filtered;
}
/** Validate a real playable pool rather than declaring a task unavailable for one arbitrary sound. */
export function validExercisePool(rows:Word[],game:ExerciseOptions['game']){
 if(game==='sorting'){const counts=new Map<string,number>();for(const w of rows)counts.set(w.exercise!.group,(counts.get(w.exercise!.group)||0)+1);return [...counts.values()].filter(n=>n>=2).length>=2;}
 if(isBinaryGame(game))return rows.some(w=>w.exercise?.expected===true)&&rows.some(w=>w.exercise?.expected===false);
 return rows.length>=(game==='memory'?3:game==='matching'?2:1);
}
export function classificationTargets(rows:Word[]):string[]{
 const counts=new Map<string,number>();for(const row of rows){const group=row.exercise!.group;counts.set(group,(counts.get(group)||0)+1);}
 return counts.size<2?[]:[...counts.keys()].sort((a,b)=>Math.min(counts.get(b)!,rows.length-counts.get(b)!)-Math.min(counts.get(a)!,rows.length-counts.get(a)!));
}
const presetOptionsCache=new WeakMap<Word[],Map<string,ExerciseOptions|null>>();
export function exercisePresetOptions(words:Word[],id:string,game:ExerciseOptions['game']):ExerciseOptions|undefined{
 let cache=presetOptionsCache.get(words);if(!cache){cache=new Map();presetOptionsCache.set(words,cache);}
 const key=game+':'+id;if(cache.has(key))return cache.get(key)??undefined;
 const task=exerciseTasks.find(t=>t.id===id);if(!task||!compatibleTask(id,game)){cache.set(key,null);return undefined;}
 const sounds=id==='voiced-voiceless'?['б','в','г','д','ж','з']:id==='hard-soft'?['с',...'бвгдзклмнпртфх']:['sound-presence','sound-analysis'].includes(id)?['с',...new Set(words.flatMap(w=>w.phonemes||[]))]:['с'];
 const levels:NonNullable<ExerciseOptions['level']>[]=id==='sound-analysis'?['positions','sounds']:['positions'];
 // Forced image tasks must use image data for both availability and the actual preset.
 const allowed=exercisePresentations({task:id,game});
 const preference=task.module==='Математика'||id==='translation'||['synonyms','antonyms'].includes(id)?['word','image']:['image','word'];
 const presentations=allowed.slice().sort((a,b)=>preference.indexOf(a)-preference.indexOf(b));
 for(const presentation of presentations)for(const level of levels)for(const sound of new Set(sounds)){
  let options:ExerciseOptions={task:id,game,level,sound,...(id==='sound-analysis'?{singlePosition:true}:{}),limit:7,limitManual:false,presentation};
  let rows=generateExerciseWords(words,options);
  if(isBinaryGame(game)&&isTargetClassification(id)){
   const target=classificationTargets(rows)[0];if(!target)continue;
   options={...options,target};rows=generateExerciseWords(words,options);
  }
  if(validExercisePool(rows,game)){cache.set(key,options);return options;}
 }
 cache.set(key,null);return undefined;
}
const availabilityCache=new WeakMap<Word[],Map<ExerciseOptions['game'],typeof exerciseTasks>>();
export function availableExerciseTasks(words:Word[],game:ExerciseOptions['game']){
 let cached=availabilityCache.get(words);if(!cached){cached=new Map();availabilityCache.set(words,cached)}const previous=cached.get(game);if(previous)return previous;
 const tasks=exerciseTasks.filter(t=>Boolean(exercisePresetOptions(words,t.id,game)));
 cached.set(game,tasks);return tasks;
}

/** The catalog remains inspectable even when a task is hidden for lack of data. */
export function exerciseCatalog(words:Word[],game:ExerciseOptions['game']){
 const available=new Set(availableExerciseTasks(words,game).map(t=>t.id));
 return exerciseTasks.map(t=>({...t,status:t.status==='disabled'?'disabled' as const:available.has(t.id)?'available' as const:'planned' as const,unavailableReason:t.status==='disabled'?'Резерв без подключения':!compatibleTask(t.id,game)?'Несовместимая механика':!available.has(t.id)?'Недостаточно подходящих данных':undefined}));
}

