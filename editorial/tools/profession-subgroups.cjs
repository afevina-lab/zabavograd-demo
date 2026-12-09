'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const store=require('../../scripts/library-store.cjs'),writer=require('../../scripts/library-analysis-writer.cjs');
const cur=store.load(require('../../scripts/library-source.cjs').resolveSource().path),db=structuredClone(cur.db);
const profession='Человек/Профессии',sport=profession+'/Спортсмены',music=profession+'/Музыканты',sportContext='Игры, творчество и увлечения/Спортивные занятия/Спортсмены';
const sports=new Set('спортсмен спортсменка футболист футболистка хоккеист хоккеистка баскетболист баскетболистка волейболист волейболистка бегун бегунья велосипедист велосипедистка лыжник лыжница гимнаст гимнастка фигурист фигуристка пловец пловчиха боксёр боксер боксёрша борец теннисист теннисистка биатлонист биатлонистка конькобежец конькобежка тяжелоатлет легкоатлет атлет марафонец штангист фехтовальщик дзюдоист каратист'.split(' '));
const musicians=new Set('музыкант музыкантша гитарист гитаристка пианист пианистка скрипач скрипачка барабанщик барабанщица трубач трубачка флейтист флейтистка виолончелист виолончелистка баянист баянистка аккордеонист аккордеонистка балалаечник гармонист саксофонист арфист арфистка контрабасист кларнетист тромбонист дирижёр дирижер композитор певец певица вокалист вокалистка органист'.split(' '));
const cats=new Set(db.categories.map(c=>c.path)),added=[],changes=[];
function ensure(path){if(cats.has(path))return;const parts=path.split('/'),parents=parts.slice(0,-1).map((_,i)=>parts.slice(0,i+1).join('/'));assert(parents.every(p=>cats.has(p)));db.categories.push({path,parent_paths:parents});cats.add(path);added.push(path)}
ensure(sport);ensure(music);
const normalize=s=>s.toLocaleLowerCase('ru').normalize('NFC');
for(const e of db.entries){
 if(e.language!=='ru'||e.kind!=='word'||e.part_of_speech!=='noun')continue;
 const k=normalize(e.lemma),old=structuredClone(e.categories);
 const hasSport=old.some(c=>c.path===sportContext||c.path===sport||c.path===profession);
 const hasMusic=old.some(c=>c.path===profession||c.path===music);
 const target=sports.has(k)&&hasSport?sport:musicians.has(k)&&hasMusic?music:null;
 if(!target)continue;
 // Keep the original parent membership so old saved topic presets still work.
 if(!e.categories.some(c=>c.path===target))e.categories.push({path:target,default_selection:true,typicality:'typical',typicality_origin:{revision:'profession-subgroups-20261209',method:'editorial_lexical_group',review_required:false}});
 if(JSON.stringify(old)!==JSON.stringify(e.categories))changes.push({id:e.id,lemma:e.lemma,before:old,after:e.categories});
}
assert.deepEqual(db.categories.slice(0,cur.db.categories.length),cur.db.categories);
assert.equal(writer.verifyUpdate(cur.db,{...db,categories:cur.db.categories},{fields:['categories'],ids:changes.map(x=>x.id)}),changes.length);
const report={source_sha256:cur.source_sha256,changes,added,counts:{athletes:db.entries.filter(e=>e.categories.some(c=>c.path===sport)).length,musicians:db.entries.filter(e=>e.categories.some(c=>c.path===music)).length,missing:db.entries.filter(e=>!e.categories.length).length}};
fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n');
report.stage=writer.stageVerified(cur,db,process.argv[2],{changed:changes.length+added.length,category_changes:changes.length});
fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({counts:report.counts,changes:changes.length,added},null,2));
