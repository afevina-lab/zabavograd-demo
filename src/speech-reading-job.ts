import {loadSpeechFrames,loadSpeechGraph} from './library-loader.ts';
import {initialLearning,learningPool} from './learning.ts';
import type {LearningJobResult,MaterialJob} from './material-jobs.ts';
import {matchesReading,readingOptions,speechReadingReason,textOf} from './reading.ts';
import {createSpeechConstructor,speechTextMaterial,type SpeechFrames} from './speech-constructor.ts';
import type {SpeechGraph} from './speech-semantics.ts';
import type {Word} from './material-types.ts';

type SpeechReadingJob=Extract<MaterialJob,{kind:'learning'}>;
const empty=(id:string,label:string):Word=>({
 id,label,topic:null,subcategory:null,position:'',type:null,opposition:[],weight:100,images:0
});

export function prepareSpeechReading(words:Word[],job:SpeechReadingJob,frames:SpeechFrames,graph?:SpeechGraph):LearningJobResult{
 const {speechReading,learning,filters}=job;
 if(!speechReading)throw Error('Выберите словосочетания или предложения для чтения.');
 const reason=speechReadingReason(learning);
 if(reason)throw Error(reason);
 const reading=readingOptions(learning),hasTheme=learning.categoryPaths?.length||learning.topics?.length||filters.topic||learning.additional?.length;
 const anchors=hasTheme?learningPool(words,filters,{...initialLearning,mode:'lexical',
  categoryPaths:learning.categoryPaths,categoryPathsExact:learning.categoryPathsExact,topics:learning.topics,
  subtopics:learning.subtopics,additional:learning.additional}).map(word=>word.id):undefined;
 const excludedEntryIds=[...new Set((learning.exclusions??[]).flatMap(rule=>
  learningPool(words,rule.filters,rule.learning,false).map(word=>word.formOf??word.id)
 ))];
 const limit=speechReading.limit??30;
 const length=Math.max(0,Math.min(200,Math.floor(limit)));
 const tokenReading={...learning,reading:{...learning.reading,available:reading.available,required:[]}};
 const items=(!anchors||anchors.length)&&length?createSpeechConstructor(words,frames,graph).generate({
  ...speechReading,limit:Math.min(200,length*4),anchorIds:anchors,excludedEntryIds,allowedLetters:reading.available,
  targetSounds:learning.sounds,excludeSounds:learning.exclusionsEdited===false?[]:learning.excludedSounds
 }).items:[];
 const selected:Word[]=[];
 for(const item of items){
  if(learning.selectionMode==='approved'&&!item.tokens.some(token=>learning.approvedWordIds?.includes(token.entryId)))continue;
  const text=textOf(item.text);
  if(!reading.required.every(letter=>text.includes(letter)))continue;
  if(!item.tokens.every(token=>token.label.split(/\s+/).every(label=>matchesReading({
   ...empty(token.entryId,label),phonemes:label===token.label?token.phonemes?.slice():undefined
  },tokenReading))))continue;
  selected.push({...empty('speech:'+item.kind+':'+item.text.normalize('NFC'),item.text),textMaterial:speechTextMaterial(item)});
  if(selected.length===length)break;
 }
 return {kind:'learning',automatic:selected,manual:selected,universe:[]};
}

const sources=new Map<string,Promise<[SpeechFrames,SpeechGraph]>>();
export async function loadSpeechReading(words:Word[],job:SpeechReadingJob,libraryUrl:string){
 let source=sources.get(libraryUrl);
 if(!source){
  source=Promise.all([
   loadSpeechFrames(new URL('grammar-frames.json',libraryUrl).href),
   loadSpeechGraph(new URL('semantic-graph.json',libraryUrl).href)
  ]).catch(error=>{sources.delete(libraryUrl);throw error});
  sources.set(libraryUrl,source);
 }
 const [frames,graph]=await source;
 return prepareSpeechReading(words,job,frames,graph);
}
