const store=require('./scripts/library-store.cjs'),{db}=store.load('outputs/library-modules'),assert=require('node:assert/strict'),fs=require('fs');
const groups={},idx=new Map(db.entries.map(e=>[e.id,e]));
for(const e of db.entries)for(const [k,d] of Object.entries(e.workshop_decisions||{}))if(d.type==='frame'&&d.decision==='reserve')(groups[d.proposal.replace(e.lemma,'V')]??=[]).push(e.lemma);
const read=ref=>store.load('/tmp/'+ref+'/outputs/library-modules').db;
const before=read('faa776c2ceca204e2d4dc4da4767e30d5cb818bd'),after=read('0a6eb2559a0350343150636949a667266d9e2313'),old=before.entries,next=after.entries,diff={},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
console.log('SIZES',old.length,next.length,idx.size);
for(let i=0;i<old.length;i++){
 const a=old[i],b=next[i],c=idx.get(a.id);assert.equal(a.id,b.id);
 for(let k of new Set([...Object.keys(a),...Object.keys(b)]))if(!same(a[k],b[k])){
 if(!same(a[k],c[k])&&!same(b[k],c[k]))throw Error('Conflict '+k+' '+a.id);
 diff[k]=(diff[k]||0)+1;
 if(k in b)c[k]=b[k];else delete c[k];
 }}
assert.deepEqual(before.categories,db.categories);db.categories=after.categories;
console.log('DIFF',JSON.stringify(diff));

assert.equal(next.length,old.length);assert.equal(db.entries.length,next.length);
const incoming=require('./models.json'),hash=x=>require('crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0,24);
const existing=db.speech_frames.length;
const ids=[];
for(const {shape,verb_id,roles,semantic_intent} of incoming){
 const v=idx.get(verb_id);
 const matches=Object.values(v.workshop_decisions).filter(d=>d.type==='frame'&&d.decision==='reserve'&&d.proposal===shape);
 assert.equal(matches.length,1,shape);
 const id='frame-'+hash([verb_id,semantic_intent,roles.map(x=>[x.role,x.case,x.preposition,x.allowed_entry_ids])]);
 assert(!ids.includes(id));ids.push(id);
 const frame={id,verb_id,roles,semantic_intent,status:'verified',usable_for_generation:true,
 review:{sense_checked:true,grammar_checked:true,typical_for_children:true,independent_authoring:true,publication_clearance:true,human_reviewed:false},
 attribution:{source:'editorial',source_revision:'workshop-20261221',editorial_derivation:true}};
 const match=db.speech_frames.find(f=>f.verb_id===verb_id&&same(f.roles,roles));
 if(!match)db.speech_frames.push(frame);
 matches[0].editorial_frame_id=match?.id||id;
 ids[ids.length-1]=match?.id||id;
}
assert.equal(ids.length,198);
console.log('FRAMES',existing,db.speech_frames.length);
fs.writeFileSync('/tmp/ids.json',JSON.stringify(ids));
require('./scripts/grammar-review.cjs').validateFrames(db);
store.create('/tmp/candidate',db);
