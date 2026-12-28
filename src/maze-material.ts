import {eligibleMaterial} from './material-eligibility.ts';
import {basicReadingKind,type Word,type Filters} from './material-types.ts';
import {singleTarget,initialLearning,learningPool,type Learning} from './learning.ts';
import {alphabet,contentKinds,materialCandidates,readingOptions,textOf} from './reading.ts';
import {validDistractor} from './task-material-policy.ts';
import {validConveyorNegative,type ConveyorCard} from './conveyor.ts';
import {canSelectAutomatically,isCanonicalMaterial} from './material-policy.ts';
import type {MazeMode} from './maze.ts';
const card=(w:Word,expected:boolean):ConveyorCard=>({id:w.id,text:basicReadingKind(w)==='letters'?w.label.toLocaleUpperCase('ru'):w.label,word:w,expected});
export function mazeWordPools(words:Word[],filters:Filters,l:Learning,material:'pictures'|'words',mode:MazeMode):{yes:ConveyorCard[];no:ConveyorCard[]}{
 const display=(w:Word)=>material==='words'||l.mode==='exercise'||!!w.variants?.length;
 const kinds=contentKinds(l),r=readingOptions(l),required=l.mode==='reading'&&kinds.includes('letters')?r.required:[];
 const suitable=learningPool(words,filters,l).filter(display).filter(w=>mode!=='rule'||l.mode!=='differentiation'||singleTarget(w,l.sounds)).filter(w=>basicReadingKind(w)!=='letters'||!required.length||required.includes(textOf(w.label)));
 if(mode==='arrows'&&l.exercise?.task==='figure-rule')return {yes:suitable.map(w=>card(w,true)),no:[]};
 if(l.mode==='exercise')return {yes:suitable.filter(w=>mode==='arrows'?w.exercise?.expected!==false:w.exercise?.expected===true).map(w=>card(w,true)),no:suitable.filter(w=>w.exercise?.expected===false).map(w=>card(w,false))};
 if(mode==='arrows'||l.mode==='differentiation')return {yes:suitable.map(w=>card(w,true)),no:[]};
 const ids=new Set(suitable.map(w=>w.id)),labels=new Set(suitable.map(w=>textOf(w.label)));
 // Generated letters and syllables are not in the stored word library. Use
 // the same kind for negative cards, rather than ordinary dictionary words.
 let universe:Word[];
 if(l.mode==='reading'){
  const unrestricted:Learning={...initialLearning,mode:'reading',contentKinds:kinds,syllablePatterns:l.syllablePatterns,reading:{available:alphabet,required:[],min:1,max:Infinity,excludeClusters:false}};
  universe=materialCandidates(words,unrestricted).filter(w=>kinds.includes(basicReadingKind(w)||'words'));
 }else if(['automation','search'].includes(l.mode)){
  const unrestricted:Learning={...l,sounds:[],rules:{},excludedSounds:[],targetSlots:undefined,categoryPaths:undefined,additional:undefined,exclusions:undefined,approvedWordIds:undefined,selectionMode:'automatic'};
  universe=materialCandidates(words,unrestricted).filter(w=>kinds.includes(basicReadingKind(w)||'words'));
 }else universe=learningPool(words,filters,initialLearning);
 const negative=universe.map(w=>eligibleMaterial(w,l)).filter((w):w is Word=>!!w).filter(w=>isCanonicalMaterial(w)&&canSelectAutomatically(w)&&display(w)&&!ids.has(w.id)&&!labels.has(textOf(w.label))&&(!['automation','search'].includes(l.mode)||l.searchTarget==='letter'||!!w.phonemes)&&validConveyorNegative(w,l)&&validDistractor(w,l)&&(l.mode!=='lexical'||!!w.categories?.length));
 return {yes:suitable.map(w=>card(w,true)),no:negative.map(w=>card(w,false))};
}

