import type {Word,Filters} from './material-types.ts';
import {initialLearning,learningPool,matchesMaterial,type Learning} from './learning.ts';
import {availableMaterial} from './material-policy.ts';
import {combineMaterial,formMaterial} from './material-eligibility.ts';
import {compatibleTransformationMode,transformationAnswer,transformationEligibility,type TransformationMode} from './transformations.ts';
import {sortingPools,type SortGroup} from './sorting.ts';
import {mazeWordPools} from './maze-material.ts';
import type {MazeMode} from './maze.ts';
import type {ConveyorCard} from './conveyor.ts';
import type {SpeechOptions} from './speech-constructor.ts';
export type MaterialJob=
 |{kind:'learning';filters:Filters;learning:Learning;transformation?:TransformationMode;includeUniverse?:boolean;speechReading?:Pick<SpeechOptions,'kind'|'limit'|'seed'|'minWords'|'maxWords'>}
 |{kind:'sorting';groups:SortGroup[];exclusions:{learning:Learning;filters:Filters}[];pictures:boolean}
 |{kind:'maze';filters:Filters;learning:Learning;material:'pictures'|'words';mode:MazeMode};
export type LearningJobResult={kind:'learning';automatic:Word[];manual:Word[];universe:Word[]};
export type SortingJobResult={kind:'sorting';automatic:Word[][];manual:Word[][]};
export type MazeJobResult={kind:'maze';yes:ConveyorCard[];no:ConveyorCard[]};
export type MaterialResult=LearningJobResult|SortingJobResult|MazeJobResult;
export async function runRuntimeMaterialJob(words:Word[],job:MaterialJob,libraryUrl:string):Promise<MaterialResult>{
 if(job.kind==='learning'&&job.speechReading){
  const {loadSpeechReading}=await import('./speech-reading-job.ts');
  return loadSpeechReading(words,job,libraryUrl);
 }
 return runMaterialJob(words,job);
}
export function runMaterialJob(words:Word[],job:MaterialJob):MaterialResult{
 if(job.kind==='sorting')return {kind:'sorting',automatic:sortingPools(words,job.groups,job.exclusions,job.pictures),manual:sortingPools(words,job.groups,job.exclusions,job.pictures,false)};
 if(job.kind==='maze')return {kind:'maze',...mazeWordPools(words,job.filters,job.learning,job.material,job.mode)};
 if(job.speechReading)throw Error('Для подбора речевого материала нужны канонические рамки и связи.');
 const {filters,learning}=job,transformation=job.transformation&&compatibleTransformationMode(job.transformation,learning),source=transformation?availableMaterial(words,false,false):words;
 const prepare=(automatic:boolean)=>{
  const pool=learningPool(source,filters,learning,automatic);
  if(!transformation)return pool;
  return pool.filter(w=>learning.mode==='math'||learning.mode==='exercise'||transformationEligibility(w,transformation,learning.mode)==='eligible').flatMap(w=>{
   if(learning.mode==='math'||learning.mode==='exercise'||transformation==='reading')return [w];
   const answer=transformationAnswer(w,transformation);if(!answer)return [];
   const form=formMaterial(w,answer);
   if(!['any','lexical'].includes(learning.mode)&&!matchesMaterial(form,filters,learning,false))return [];
   const checked=combineMaterial(w,[form],automatic?learning:{...learning,selectionMode:'approved'});return checked?[checked]:[];
  });
 };
 return {kind:'learning',automatic:prepare(true),manual:prepare(false),universe:job.includeUniverse?learningPool(words,filters,initialLearning):[]};
}
