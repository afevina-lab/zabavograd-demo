const store=require('./scripts/library-store.cjs'),{db}=store.load('outputs/library-modules'),assert=require('node:assert/strict'),fs=require('fs');
const groups={},idx=new Map(db.entries.map(e=>[e.id,e]));
for(const e of db.entries)for(const [k,d] of Object.entries(e.workshop_decisions||{}))if(d.type==='frame'&&d.decision==='reserve')(groups[d.proposal.replace(e.lemma,'V')]??=[]).push(e.lemma);
console.log('GROUPS',JSON.stringify(groups));console.log('EXAMPLE',JSON.stringify(db.speech_frames[0]));
console.log('SCRIPTS',require('child_process').execSync('git ls-files | grep -E "(speech|sentence|phrase).*\\.(ts|js|mjs)$"').toString());
const read=ref=>store.load('/tmp/'+ref+'/outputs/library-modules').db.entries;
const old=read('faa776c2ceca204e2d4dc4da4767e30d5cb818bd'),next=read('0a6eb2559a0350343150636949a667266d9e2313'),diff={},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
console.log('SIZES',old.length,next.length,idx.size);
for(let i=0;i<old.length;i++){
 const a=old[i],b=next[i],c=idx.get(a.id);assert.equal(a.id,b.id);
 for(let k of new Set([...Object.keys(a),...Object.keys(b)]))if(!same(a[k],b[k])){
 if(!same(a[k],c[k])&&!same(b[k],c[k]))throw Error('Conflict '+k+' '+a.id);
 diff[k]=(diff[k]||0)+1;
 if(k in b)c[k]=b[k];else delete c[k];
 }}
console.log('DIFF',JSON.stringify(diff));
