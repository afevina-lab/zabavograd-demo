'use strict';
// A derived, isolated editorial preview, never input to a game or the
// canonical library. The normal runtime data remains unchanged.
const fs=require('node:fs'),path=require('node:path');
const {readSource}=require('./library-source.cjs');
const {validateFrames}=require('./grammar-review.cjs');
const {validateExport}=require('./semantic-review.cjs');
const {audit,plan}=require('./grammar-stage-reviewed-situations.cjs');
function build(current){
 const {db,sha256}=current;
 const baseFrames=validateFrames(db),baseGraph=validateExport(db);
 const report=audit(db);
 const summary={verified:report.verified,drafts:report.drafts,relations:report.relations,types:report.types,roles:report.roles};
 const base={version:1,source_sha256:sha256,summary,review:report.review.map(f=>({id:f.id,verb_id:f.verb_id,status:f.status,roles:f.roles.map(r=>({role:r.role,existing:r.already.length,missing:r.missing.length,extra:r.extra.length}))}))};
 try{
  const candidate=plan(db),frames=validateFrames(candidate.db).frames,graph=validateExport(candidate.db).relations;
  const oldFrames=new Map(baseFrames.frames.map(f=>[f.id,JSON.stringify(f)])),oldRelations=new Map(baseGraph.relations.map(r=>[r.id,JSON.stringify(r)]));
  return {...base,candidate:{frames:frames.filter(f=>oldFrames.get(f.id)!==JSON.stringify(f)),relations:graph.filter(r=>oldRelations.get(r.id)!==JSON.stringify(r)),frameCount:frames.length,relationCount:graph.length,migrated:candidate.migrated.length,skipped:candidate.skipped}};
 }catch(e){return {...base,candidate:null,candidate_error:e instanceof Error?e.message:String(e)};}
}
if(require.main===module){
 const root=path.resolve(__dirname,'../public/preview/library-workshop');
 fs.mkdirSync(root,{recursive:true});
 const data=build(readSource());
 fs.writeFileSync(path.join(root,'speech-preview.json'),JSON.stringify(data)+'\n');
 console.log('Speech workshop: '+data.summary.verified+' canonical frames, '+(data.candidate?.frameCount??'candidate unavailable')+' in editorial preview');
}
module.exports={build};
