'use strict';
const {generationData}=require('./library-generation-data.cjs');
const {soundIndex,letterMap}=require('./sound-index.cjs');
const norm=s=>s.normalize('NFC').toLocaleLowerCase('ru').replace(/\u0301/g,'');
const age=e=>e.selection?.familiarity_resolution?.estimated_aoa??e.selection?.familiarity?.components?.aoa?.value;
const numeric=n=>typeof n==='number'&&Number.isFinite(n);
function formMaterialExporter(entries){
 const index=new Map();
 for(const e of entries.filter(e=>!e.same_lexical_meaning_as)){const key=norm(e.lemma);index.set(key,[...(index.get(key)||[]),e]);}
 return e=>{
  const m=e.morphology?.data||{},generated=generationData(e),forms={...generated.forms,plural:m.plural_nominative||generated.forms.nomn_plur,diminutive:require('./library-diminutive-policy.cjs').diminutive(e),one:generated.countForms?.one,two:generated.countForms?.two,five:generated.countForms?.five};
  const result={};
  for(const [role,label] of Object.entries(forms)){
   if(typeof label!=='string'||!label.trim()||norm(label)===norm(e.lemma))continue;
   const matches=index.get(norm(label))||[],own=matches.length===1?matches[0]:null;
   const metricRole=['plural','nomn_plur'].includes(role)?'plural_nominative':role;
   const metric=e.selection?.familiarity?.forms?.[metricRole];
   const ownAge=numeric(metric?.aoa?.value)&&metric.aoa.status==='own_source_value'?metric.aoa.value:own?age(own):undefined;
   const acquisitionAge=numeric(ownAge)?ownAge:age(e);
   const profile=m.form_profiles?.[role]||m.form_profiles?.[metricRole],phonetic=own?.phonetic_tags?.data;
   const tokens=phonetic?.sound_tokens||own?.machine_analysis?.phonetic?.sound_tokens||profile?.sound_tokens;
   const score=metric?.familiarity_score;
   const candidate={label,weight:numeric(score)?score:own?.selection?.base_weight??e.selection?.base_weight??0,acquisitionAge,ageSource:numeric(ownAge)?'own':numeric(acquisitionAge)?'inherited':'unknown',phonemes:Array.isArray(tokens)&&tokens.length?tokens.map(t=>t==='й'?"й'":t):null,syllableCount:phonetic?.syllable_count??profile?.syllable_count,dataDisputed:own?generationData(own).disputed:undefined};
   const previous=result[label];
   candidate.sounds=candidate.phonemes?soundIndex(label,candidate.phonemes,{approved:true}):undefined;
   candidate.letters=letterMap(label);
   result[label]=previous?.ageSource==='own'&&candidate.ageSource!=='own'?previous:{...candidate,phonemes:candidate.phonemes||previous?.phonemes||null,syllableCount:candidate.syllableCount??previous?.syllableCount};
  }
  return result;
 };
}
module.exports={formMaterialExporter};
