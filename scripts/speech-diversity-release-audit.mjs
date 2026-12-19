import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
const output=process.argv[2];if(!output)throw Error('Missing audit path');
const words=JSON.parse(fs.readFileSync('public/library.json','utf8'));
const canonical=s=>['й','ч','щ'].includes(s)?s+"'":s;
const sounds=[...new Set(words.flatMap(w=>[...Object.keys(w.sounds||{}),...Object.values(w.formMaterials||{}).flatMap(f=>Object.keys(f.sounds||{}))]).map(canonical))].filter(s=>s.trim()&&s!=='V').sort();
const tasks=['phrase','sentence'].flatMap(kind=>sounds.map(sound=>({kind,sound})));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'speech-audit-')),rows=[],errors=[];
let next=0;
function save(){
 const sorted=[...rows].sort((a,b)=>a.kind.localeCompare(b.kind)||a.sound.localeCompare(b.sound));
 fs.writeFileSync(output,JSON.stringify({method:'isolated bounded samples; timeout is not zero available material',expected_cases:tasks.length,completed_cases:sorted.filter(r=>r.audit_status==='completed').length,timed_out_cases:sorted.filter(r=>r.audit_status==='timeout').length,failed_cases:errors.length,rows:sorted,errors},null,2)+'\n');
}
function run(task,i){
 return new Promise(resolve=>{
  const file=path.join(tmp,i+'.json');
  const child=spawn(process.execPath,['--experimental-strip-types','scripts/speech-diversity-audit.mts',file],{env:{...process.env,SPEECH_AUDIT_QUICK:'1',SPEECH_AUDIT_KIND:task.kind,SPEECH_AUDIT_SOUND:task.sound},stdio:['ignore','ignore','pipe']});
  let stderr='',timed=false;
  child.stderr.on('data',d=>{stderr=(stderr+d).slice(-6000)});
  const timer=setTimeout(()=>{timed=true;child.kill('SIGKILL')},30000);
  child.on('error',e=>{errors.push({...task,error:String(e)});});
  child.on('close',(code,signal)=>{
   clearTimeout(timer);
   if(timed)rows.push({...task,audit_status:'timeout',uniqueSampled:null,reason:'isolated_wall_clock_limit'});
   else if(code===0){try{const result=JSON.parse(fs.readFileSync(file,'utf8'));if(result.rows.length!==1)throw Error('Expected exactly one audit row');rows.push({...result.rows[0],audit_status:'completed'});}catch(e){errors.push({...task,error:String(e)});}}
   else errors.push({...task,code,signal,stderr});
   console.log(JSON.stringify({kind:task.kind,sound:task.sound,status:timed?'timeout':code===0?'completed':'failed'}));
   save();resolve();
  });
 });
}
await Promise.all(Array.from({length:Math.min(4,tasks.length)},async()=>{while(next<tasks.length){const i=next++;await run(tasks[i],i);}}));
fs.rmSync(tmp,{recursive:true,force:true});save();
if(errors.length)throw Error('Speech audit failed: '+JSON.stringify(errors));
