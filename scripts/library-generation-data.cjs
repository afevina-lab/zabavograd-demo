'use strict';
const blocked=new Set(['homograph_or_ambiguous_analysis','lemma_differs_from_card','part_of_speech_conflict','editorial_gender_conflict','grammatical_number_must_be_confirmed']);
const {autoQuantityAllowed}=require('./library-quantity-policy.cjs');
function generationData(e){
 const m=e.morphology?.data||{},p=m.automatic_proposal;
 const disputed=e.editorial?.disputed===true||['rejected','disputed'].includes(e.editorial?.status);
 const safe=p&&p.lemma?.toLocaleLowerCase('ru')===e.lemma.toLocaleLowerCase('ru')&&!p.flags?.some(f=>blocked.has(f))&&p.status!=='rejected'&&p.status!=='disputed';
 const admitted=m.approved_form_subset?.status==='machine_checked'&&m.approved_form_subset.usable_for_generation===true;
 const consensus=m.picture_form_consensus?.status==='machine_checked'?m.picture_form_consensus:{};
 const lexical=m.lexical_consensus?.status==='machine_checked'?m.lexical_consensus:{};
 const direct={nomn_sing:m.count_one,nomn_plur:m.plural_nominative,gent_sing:m.genitive_singular||m.count_three,gent_plur:m.genitive_plural||m.count_five};
 const explicit=Object.fromEntries(Object.entries(direct).filter(([k,v])=>typeof v==='string'&&v.trim()));
 const rawForms=disputed?{}:{...(lexical.forms||{}),...(consensus.forms||{}),...(admitted?m.approved_form_subset.forms:safe?p.forms||{}:{}),...explicit};
 const formReviews=m.form_reviews||{};
 const forms=Object.fromEntries(Object.entries(rawForms).filter(([key,value])=>typeof value==='string'&&value.trim()&&!['disputed','rejected'].includes(formReviews[key]?.status)&&formReviews[key]?.disputed!==true));
 const gram=(safe?p.grammemes:consensus.grammemes)||[lexical.part_of_speech==='noun'?'NOUN':'',...(lexical.grammemes||[])].filter(Boolean).join(','),match=gram.match(/\b(masc|femn|neut)\b/);
 const gender=['rejected','disputed'].includes(m.gender_review?.status)?null:m.gender||({masc:'м',femn:'ж',neut:'ср'}[match?.[1]])||null;
 const autoQuantity=!disputed&&autoQuantityAllowed(e,forms,gram);
 const counting=!disputed&&m.counting_enabled!==false&&(m.counting_enabled===true||autoQuantity);
 const countForms=counting&&!['disputed','rejected'].includes(m.counting_review?.status)?{one:forms.nomn_sing,two:forms.gent_sing,five:forms.gent_plur}:undefined;
 return {forms,gender,autoQuantity,countForms:countForms?.one&&countForms.two&&countForms.five?countForms:undefined,disputed};
}
module.exports={generationData};
