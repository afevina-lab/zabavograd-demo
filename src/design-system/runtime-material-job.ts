import type {Word} from '../material-types.ts';
import {runMaterialJob,type MaterialJob,type MaterialResult} from '../material-jobs.ts';
export async function runRuntimeMaterialJob(words:Word[],job:MaterialJob,libraryUrl:string):Promise<MaterialResult>{
 if(job.kind==='learning'&&job.speechReading){
  const {loadSpeechReading}=await import('../speech-reading-job.ts');
  return loadSpeechReading(words,job,libraryUrl);
 }
 return runMaterialJob(words,job);
}
