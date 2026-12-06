'use strict';
const fs=require('node:fs'),path=require('node:path'),readline=require('node:readline'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {readSource}=require('./library-source.cjs'),store=require('./library-store.cjs'),writer=require('./library-analysis-writer.cjs');
const {diminutive}=require('./library-diminutive-policy.cjs');
const norm=s=>String(s||'').normalize('NFC').toLocaleLowerCase('ru').replace(/\u0301/g,'').trim();
const single=s=>/^[а-яё]+(?:-[а-яё]+)*$/u.test(s);
const disallowed=new Set(['derogatory','pejorative','offensive','vulgar','obsolete','archaic','dialectal','rare','slang']);
function links(row){
 if(row.lang_code!=='ru'||row.pos!=='noun')return [];
 const child=norm(row.word);if(!single(child))return [];
 const out=[];
 for(const sense of row.senses||[]){
  const tags=sense.tags||[];
  if(!tags.includes('diminutive')||tags.some(t=>disallowed.has(t)))continue;
  for(const f of sense.form_of||[]){const parent=norm(f.word);if(single(parent)&&parent!==child)out.push([parent,child]);}
 }
 return out;
}
async function run(input,dest,report){
 const source=readSource(),current=store.load(source.path),db=structuredClone(current.db),byLemma=new Map(),evidence=new Map(),reverse=new Map();
 for(const e of db.entries){
  const pos=e.part_of_speech||e.legacy_source?.raw?.part_of_speech||e.morphology?.data?.automatic_proposal?.part_of_speech;
  if(e.kind==='word'&&e.language==='ru'&&!e.same_lexical_meaning_as&&['noun','NOUN'].includes(pos)){
   const k=norm(e.lemma);byLemma.set(k,[...(byLemma.get(k)||[]),e]);
  }
 }
 const hash=crypto.createHash('sha256');let lines=0,pairs=0;
 const stream=fs.createReadStream(input);stream.on('data',c=>hash.update(c));
 for await(const line of readline.createInterface({input:stream,crlfDelay:Infinity})){
  if(!line.trim())continue;const row=JSON.parse(line);lines++;
  for(const [parent,child]of links(row)){
   if(!byLemma.has(parent))continue;
   if(!evidence.has(parent))evidence.set(parent,new Set());evidence.get(parent).add(child);
   if(!reverse.has(child))reverse.set(child,new Set());reverse.get(child).add(parent);pairs++;
  }
 }
 assert(lines>10000&&pairs>0,'Incomplete or incompatible dictionary download');
 const digest=hash.digest('hex'),added=[],review=[];
 const age=e=>e?.selection?.familiarity_resolution?.estimated_aoa??e?.selection?.familiarity?.components?.aoa?.value;
 const before=db.entries.filter(e=>diminutive(e)).length;
 for(const [parent,children]of evidence){
  const base=byLemma.get(parent);if(base.length!==1){review.push({parent,children:[...children],reason:'homonymous_base'});continue;}
  const e=base[0],m=e.morphology?.data;if(!m||diminutive(e)||m.diminutive||m.external_diminutive||e.editorial?.disputed||['disputed','rejected'].includes(e.editorial?.status)||['disputed','rejected'].includes(m.form_reviews?.diminutive?.status)||m.form_reviews?.diminutive?.disputed)continue;
  const candidates=[...children].filter(c=>reverse.get(c)?.size===1);
  const known=candidates.map(c=>({c,entry:byLemma.get(c)?.length===1?byLemma.get(c)[0]:null})).filter(x=>x.entry&&Number.isFinite(age(x.entry))).sort((a,b)=>age(a.entry)-age(b.entry)||(b.entry.selection?.base_weight||0)-(a.entry.selection?.base_weight||0));
  const child=candidates.length===1?candidates[0]:known[0]?.c;
  if(!child){review.push({id:e.id,parent,children:[...children],reason:'ambiguous_or_no_preferred_form'});continue;}
  m.external_diminutive={value:child,status:'machine_checked',source:'Wiktionary contributors via Kaikki/Wiktextract',source_page:'https://en.wiktionary.org/wiki/'+encodeURIComponent(child),source_sha256:digest,license:'https://creativecommons.org/licenses/by-sa/4.0/',method:'explicit_diminutive_form_of_unique_base'};
  added.push({id:e.id,parent,child,alternatives:candidates.filter(c=>c!==child)});
 }
 const changed=writer.verifyUpdate(current.db,db,{fields:['morphology']});assert.equal(changed,added.length);
 const staged=writer.stageVerified(current,db,dest,{changed});
 fs.writeFileSync(report,JSON.stringify({source_sha256:current.source_sha256,dictionary_sha256:digest,lines,pairs,before,after:db.entries.filter(e=>diminutive(e)).length,added,review,staged},null,2)+'\n');
 console.log(JSON.stringify({before,after:before+added.length,added:added.length,review:review.length}));
}
module.exports={links};
if(require.main===module)run(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
