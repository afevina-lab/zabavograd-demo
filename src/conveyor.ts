import {eligibleMaterial} from './material-eligibility.ts';
import {attachMaterialProfile,materialLevel} from './material-difficulty-profile.ts';
import {mathMaterial} from './math-material.ts';
import type {TextMaterial,Word} from './material-types.ts';
import {alphabet} from './reading.ts';
import {balancedPick,containsExcludedSound,typicalConfusions,type Learning} from './learning.ts';
import {pickDistractors,partitionDifferentiation,pickUniqueMaterial} from './task-material-policy.ts';
import {distinctCaptions} from './material-policy.ts';
export type ConveyorLevel='very-slow'|'slow'|'easy'|'medium'|'hard';
export type ConveyorCard={id:string;text:string;textUnit?:TextMaterial['unit'];word?:Word;selectionWord?:Word;expected:boolean;original?:string;targetSound?:string};
export type MovingCard={card:ConveyorCard;position:number;answered:boolean;correct?:boolean;feedbackLeft?:number;exitSpeed?:number};
export type ConveyorState={cards:MovingCard[];next:number;finished:boolean;correct:number;marked:number;missed:number};
export function conveyorSpeed(level:ConveyorLevel,progress:number,conditional=true){return (level==='very-slow'?.012:level==='slow'?.022:level==='easy'?.028:level==='medium'?.035:.065)*(conditional?1:2)*(level==='easy'?1:1+Math.min(.5,Math.max(0,progress)*.5));}
export function startConveyor(deck:ConveyorCard[]):ConveyorState{return {cards:deck.length?[{card:deck[0],position:0,answered:false}]:[],next:Math.min(1,deck.length),finished:!deck.length,correct:0,marked:0,missed:0};}
export function stepConveyor(state:ConveyorState,deck:ConveyorCard[],level:ConveyorLevel,seconds:number,conditional=true,stopCenter=level==='easy'):ConveyorState{
 if(state.finished)return state;
 const speed=conveyorSpeed(level,deck.length<=1?0:(state.next-1)/(deck.length-1),conditional),delta=Math.max(0,Math.min(seconds,.1))*speed;
 let crossed=false,missed=state.missed;
 const cards:MovingCard[]=state.cards.map(item=>{const dt=Math.max(0,Math.min(seconds,.1));const feedbackLeft=Math.max(0,(item.feedbackLeft||0)-dt);const exitSpeed=item.answered?(item.exitSpeed||.25)+dt*3:0;let position=item.position+(item.answered?(feedbackLeft>0?0:dt*exitSpeed):delta);if(!item.answered&&item.position<.5&&position>=.5)crossed=true;if(stopCenter&&!item.answered)position=Math.min(.5,position);return {...item,position,exitSpeed,feedbackLeft};}).filter(item=>{if(item.position>1.15){if(!item.answered)missed++;return false}return true});
 let next=state.next;
 if(next<deck.length&&((!stopCenter&&(crossed||!cards.some(item=>!item.answered&&item.position<.5)))||(stopCenter&&!cards.length))){cards.push({card:deck[next++],position:0,answered:false});}
 return {...state,cards,next,missed,finished:next===deck.length&&!cards.length};
}
export function conveyorTarget(state:ConveyorState){return state.cards.find(item=>!item.answered);}
export function answerConveyor(state:ConveyorState,yes:boolean,conditional:boolean,feedbackSeconds=0):ConveyorState{
 const target=conveyorTarget(state);if(!target)return state;
 const right=conditional?yes===target.card.expected:yes;
 return {...state,cards:state.cards.map(item=>item===target?{...item,answered:true,correct:right,feedbackLeft:feedbackSeconds,exitSpeed:.25}:item),marked:state.marked+1,correct:state.correct+Number(right)};
}
export function conveyorErrorCount(word:string):1|2{return [...word].length>=7?2:1;}
function editDistance(a:string,b:string):number{
 let row=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+Number(a[i-1]!==b[j-1]));row=next;}
 return row[b.length];
}
export function corruptWord(word:string,edits:1|2,kind:'omit'|'insert'|'replace'|'mixed',known:Set<string>,rng=Math.random):string|null{
 if(!/^[а-яё]{2,}$/i.test(word))return null;
 const index=(n:number)=>Math.min(n-1,Math.floor(rng()*n));
 for(let attempt=0;attempt<30;attempt++){
  const letters=[...word];
  for(let i=0;i<edits;i++){
   const operation=kind==='mixed'?(['omit','insert','replace'] as const)[index(3)]:kind;
   if(operation==='omit'&&letters.length>1)letters.splice(index(letters.length),1);
   else if(operation==='insert')letters.splice(index(letters.length+1),0,alphabet[index(alphabet.length)]);
   else{const at=index(letters.length),choices=alphabet.filter(c=>c!==letters[at]);letters[at]=choices[index(choices.length)];}
  }
  const text=letters.join('');if(text!==word&&editDistance(word,text)===edits&&!known.has(text.toLocaleLowerCase('ru')))return text;
 }
 return null;
}
/** Incorrect cards must never be more than 40% in Conveyor. */
export function conveyorIncorrectCount(count:number){return Math.floor(Math.max(0,count)*.4);}
export function conveyorConditions(count:number,conditional:boolean,rng=Math.random):boolean[]{
 const invalid=conditional?conveyorIncorrectCount(count):0;
 const flags=Array.from({length:count},(_,i)=>i>=invalid);
 for(let i=flags.length-1;i>0;i--){const j=Math.min(i,Math.floor(rng()*(i+1)));[flags[i],flags[j]]=[flags[j],flags[i]];}
 return flags;
}
/**
 * When children answer whether a target sound is present, never teach that a
 * word with that phoneme is a negative. The lesson may reject it for another
 * reason (unverified alignment, unsuitable position, exclusion), but it
 * must then be omitted from this binary sound-present exercise, not marked NO.
 */
export function validConveyorNegative(word:Word,learning:Learning):boolean{
 if(!['automation','differentiation','search'].includes(learning.mode))return true;
 if(learning.searchTarget==='letter')
  return !learning.sounds.some(letter=>Boolean(word.letters?.[letter]?.length));
 return !learning.sounds.some(sound=>containsExcludedSound(word,sound));
}
export function isCloseConveyorDistractor(word:Word,learning:Learning):boolean{
 if(['automation','differentiation','search'].includes(learning.mode)){
  const confusions=[...new Set(learning.sounds.flatMap(typicalConfusions))].filter(s=>!learning.sounds.includes(s));
  return confusions.some(s=>containsExcludedSound(word,s));
 }
 if(learning.mode==='lexical'){
  const targets=learning.categoryPaths?.length?learning.categoryPaths:(learning.topics||[]);
  const paths=word.categories?.length?word.categories:(word.topic?[word.topic]:[]);
  return paths.some(path=>targets.some(target=>path!==target&&path.split('/')[0]===target.split('/')[0]));
 }
 return false;
}
/** At least 70% of the negative slots come from close contrasts when available.
 * Positive and negative items cannot repeat an ID or displayed caption.
 */
export function materialConveyorDeck(positives:Word[],negatives:Word[],count:number,learning:Learning,rng=Math.random):ConveyorCard[]{
 positives=positives.map(w=>eligibleMaterial(w,learning)).filter((w):w is Word=>!!w);
 negatives=negatives.map(w=>eligibleMaterial(w,learning)).filter((w):w is Word=>!!w);
 const targets=learning.mode==='differentiation'&&learning.sounds.length>1?learning.sounds.filter(s=>{const p=partitionDifferentiation(positives,learning,s);return p.yes.length&&p.no.length}):[];
 if(learning.mode==='differentiation'&&!targets.length)throw Error('Недостаточно материала для дифференциации.');
 const target=targets[Math.floor(rng()*targets.length)];
 const differentiated=target?partitionDifferentiation(positives,learning,target):null;
 const yes=distinctCaptions(differentiated?.yes||positives),no=distinctCaptions(differentiated?.no||negatives);
 const invalid=Math.min(conveyorIncorrectCount(count),no.length?conveyorIncorrectCount(count):0);
 const valid=pickUniqueMaterial(yes,count-invalid,w=>w.label.toLocaleLowerCase('ru'),rng,w=>w.weight,w=>w);
 const validLabels=new Set(valid.map(w=>w.label.toLocaleLowerCase('ru')));
 const wrongPool=no.filter(w=>!validLabels.has(w.label.toLocaleLowerCase('ru')));
 const incorrect=target?pickUniqueMaterial(wrongPool,invalid,w=>w.label.toLocaleLowerCase('ru'),rng,w=>w.weight,w=>w):pickDistractors(wrongPool,invalid,learning,rng);
 const flags=conveyorConditions(count,invalid>0,rng);
 let good=0,bad=0;
 return flags.map((expected,i)=>{const word=expected?valid[good++]:incorrect[bad++];return {id:'word-'+i,text:word.label,word,original:word.label,expected,targetSound:target};});
}
export function arithmeticDeck(count:number,max:number,conditional:boolean,rng=Math.random,operations:{add:boolean;subtract:boolean;multiply?:boolean;divide?:boolean;includeZero?:boolean}={add:true,subtract:true},learning?:Learning):ConveyorCard[]{
 const available=([
  ['add','add'],['subtract','subtract'],['multiply','multiply'],['divide','divide']
 ] as const).filter(([key])=>operations[key]===true);
 if(!available.length)throw Error('Выберите хотя бы одно арифметическое действие.');
 const pools=available.map(([key])=>mathMaterial({...(learning?learning.math:{target:max}),add:key==='add',subtract:key==='subtract',multiply:key==='multiply',divide:key==='divide',includeZero:operations.includeZero},learning?materialLevel(learning):undefined).map(w=>learning?attachMaterialProfile(w,learning):w)).filter(pool=>pool.length>0);
 if(!pools.length)throw Error('Для выбранных условий нет примеров. Увеличьте число или включите 0.');
 const flags=conveyorConditions(count,conditional,rng);
 const selections=learning?pools.map((pool,i)=>pickUniqueMaterial(pool,Math.floor(count/pools.length)+Number(i<count%pools.length),w=>w.id,rng,w=>w.weight,w=>w)):null;
 return flags.map((expected,i)=>{
  const pool=pools[i%pools.length],w=selections?selections[i%pools.length][Math.floor(i/pools.length)]:pool[Math.floor(rng()*pool.length)],result=Number(w.answer);
  const wrong=result===max?result-1:result+1;
  return {id:'math-'+i,text:conditional?w.label+' = '+(expected?result:wrong):w.label,textUnit:'expression',original:w.answer,expected,selectionWord:learning?w:undefined};
 });
}

export function compositionDeck(count:number,target:number,includeZero=true):ConveyorCard[]{if(!includeZero&&target<2)throw Error('Состав числа без нуля доступен от 2.');return Array.from({length:count},(_,i)=>{const a=includeZero?i%(target+1):1+i%(target-1);return {id:'composition-'+i,text:target+' = '+a+' + ?',textUnit:'expression',original:String(target-a),expected:true}})}

