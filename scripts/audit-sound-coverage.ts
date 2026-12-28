import fs from 'node:fs';
import {initialLearning,groups,learningPool,defaultSoundRule,typicalConfusions,containsExcludedSound,type Learning} from '../src/learning.ts';
import {basicReadingKind} from '../src/material-types.ts';
import {defaultFilters,type Word} from '../src/model.ts';
const words:Word[]=JSON.parse(fs.readFileSync('public/library.json','utf8'));
const base=words.filter(w=>!w.aliasOf&&!w.dataDisputed&&!basicReadingKind(w));
const positions=['начало','середина','конец','стечения'] as const;
const sounds=[...new Set(Object.values(groups).flat())];
const counts=(pool:Word[])=>({total:pool.length,images:pool.filter(w=>w.variants?.length).length,examples:pool.sort((a,b)=>b.weight-a.weight).slice(0,8).map(w=>w.label)});
const out:any={themes:{},sounds:{},pairs:{},missingPhonetics:base.filter(w=>!w.phonemes?.length&&w.acquisitionAge!==undefined&&w.acquisitionAge<=7).sort((a,b)=>b.weight-a.weight).map(w=>({id:w.id,label:w.label,age:w.acquisitionAge,weight:w.weight,images:!!w.variants?.length}))};
const categories=new Set(base.flatMap(w=>(w.categories||[]).flatMap(p=>p.split('/').slice(0,2).map((_,i,a)=>a.slice(0,i+1).join('/')))));
for(const c of categories){const a=base.filter(w=>w.categories?.some(p=>p===c||p.startsWith(c+'/')));out.themes[c]={total:a.length,images:a.filter(w=>w.variants?.length).length,age3:a.filter(w=>w.acquisitionAge!==undefined&&w.acquisitionAge<=3).length,age5:a.filter(w=>w.acquisitionAge!==undefined&&w.acquisitionAge<=5).length,age7:a.filter(w=>w.acquisitionAge!==undefined&&w.acquisitionAge<=7).length};}
for(const sound of sounds){
 const byLevel:any={};for(const level of [1,2,3,4,5] as const){const l:Learning={...initialLearning,mode:'automation',materialDifficulty:level,sounds:[sound],contentKinds:['words']};const row:any={all:counts(learningPool(base,defaultFilters,l))};for(const pos of positions){row[pos]=counts(learningPool(base,defaultFilters,{...l,rules:{[sound]:{...defaultSoundRule('automation'),positions:[pos]}}}));}byLevel[level]=row;}
 out.sounds[sound]=byLevel;
 for(const other of typicalConfusions(sound)){if(!sounds.includes(other))continue;const key=[sound,other].sort().join(' / ');if(out.pairs[key])continue;
 const l:Learning={...initialLearning,mode:'differentiation',materialDifficulty:3,sounds:[sound,other],contentKinds:['words']};
 const pool=learningPool(base,defaultFilters,l);
 out.pairs[key]={first:counts(pool.filter(w=>!containsExcludedSound(w,other))),second:counts(pool.filter(w=>!containsExcludedSound(w,sound))),shared:counts(pool.filter(w=>containsExcludedSound(w,sound)&&containsExcludedSound(w,other)))};
 }
}
fs.writeFileSync(process.argv[2],JSON.stringify(out,null,2));
console.log(JSON.stringify({themeCount:Object.keys(out.themes).length,soundCount:sounds.length,pairCount:Object.keys(out.pairs).length,missingPhonetics:out.missingPhonetics.length,weakSoundImages:sounds.map(s=>({sound:s,...out.sounds[s][3].all})).sort((a,b)=>a.images-b.images).slice(0,15)}));
