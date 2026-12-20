'use strict';
const {generationData}=require('./library-generation-data.cjs');
const {soundIndex,letterMap}=require('./sound-index.cjs');
const norm=s=>s.normalize('NFC').toLocaleLowerCase('ru').replace(/\u0301/g,'');
const age=e=>e.selection?.familiarity_resolution?.estimated_aoa??e.selection?.familiarity?.components?.aoa?.value;
const numeric=n=>typeof n==='number'&&Number.isFinite(n);
function formMaterialExporter(entries,exportVariant){
 const linked=new Map();
 for(const row of entries.filter(e=>e.consolidated_form&&e.same_lexical_meaning_as===e.consolidated_form.target_id)){const id=row.consolidated_form.target_id;linked.set(id,[...(linked.get(id)||[]),row]);}
 const index=new Map();
 for(const e of entries.filter(e=>!e.same_lexical_meaning_as)){const key=norm(e.lemma);index.set(key,[...(index.get(key)||[]),e]);}
 return e=>{
  const m=e.morphology?.data||{},generated=generationData(e),forms={...generated.forms,plural:generated.forms.nomn_plur,diminutive:require('./library-diminutive-policy.cjs').diminutive(e),one:generated.countForms?.one,two:generated.countForms?.two,five:generated.countForms?.five};
  const result={},approved=linked.get(e.id)||[];
  for(const row of approved)forms['consolidated:'+row.id]=row.lemma;
  for(const [role,label] of Object.entries(forms)){
   if(typeof label!=='string'||!label.trim()||norm(label)===norm(e.lemma))continue;
   const explicit=approved.find(x=>norm(x.lemma)===norm(label));
   const matches=index.get(norm(label))||[],own=explicit||(matches.length===1?matches[0]:null);
   const metricRole=explicit?.consolidated_form.role==='plural'||['plural','nomn_plur'].includes(role)?'plural_nominative':explicit?.consolidated_form.role==='diminutive'?'diminutive':role;
   const metric=e.selection?.familiarity?.forms?.[metricRole];
   const ownAge=explicit?age(explicit):numeric(metric?.aoa?.value)&&metric.aoa.status==='own_source_value'?metric.aoa.value:own?age(own):undefined;
   const acquisitionAge=numeric(ownAge)?ownAge:age(e);
   const derived=metricRole==='diminutive'?m.diminutive_paradigms?.find(v=>v.label===label):undefined;
   const stored=m.form_profiles?.[role]||m.form_profiles?.[metricRole];
   const profile=stored?.form_label===label?stored:derived?.form_profiles?.nomn_sing||derived?.form_profiles?.nomn_plur||stored,phonetic=own?.phonetic_tags?.data;
   const ownProfile=profile?.form_label===label&&profile?.status==='automatic_candidate_needs_review'?profile:null;
   const tokens=explicit?(phonetic?.sound_tokens||own?.machine_analysis?.phonetic?.sound_tokens||ownProfile?.sound_tokens):ownProfile?.sound_tokens||phonetic?.sound_tokens||own?.machine_analysis?.phonetic?.sound_tokens||profile?.sound_tokens;
   const score=explicit?explicit.selection?.base_weight:metric?.familiarity_score;
   const candidate={label,weight:[score,own?.selection?.base_weight,e.selection?.base_weight].find(n=>numeric(n)&&n>0)??0,acquisitionAge,ageSource:numeric(ownAge)?'own':numeric(acquisitionAge)?'inherited':'unknown',phonemes:Array.isArray(tokens)&&tokens.length?tokens.map(t=>t==='й'?"й'":t):null,syllableCount:ownProfile?.syllable_count??phonetic?.syllable_count??profile?.syllable_count,dataDisputed:own?generationData(own).disputed:undefined};
   const previous=result[label];
   candidate.sounds=candidate.phonemes?soundIndex(label,candidate.phonemes,{approved:true}):undefined;
   candidate.letters=letterMap(label);
   if(explicit){candidate.formRole=explicit.consolidated_form.role;candidate.sourceId=explicit.id;candidate.diminutiveImageAllowed=explicit.consolidated_form.diminutive_image_allowed;candidate.variants=explicit.illustrations.senses.flatMap(s=>s.variants).filter(v=>require('node:fs').existsSync('public'+v.src)).map(v=>exportVariant?exportVariant(v):{id:v.id,src:v.src});candidate.familiarity=explicit.selection?.familiarity;}
   result[label]=previous?.ageSource==='own'&&candidate.ageSource!=='own'?previous:{...candidate,phonemes:candidate.phonemes||previous?.phonemes||null,syllableCount:candidate.syllableCount??previous?.syllableCount};
  }
  return result;
 };
}
module.exports={formMaterialExporter};
