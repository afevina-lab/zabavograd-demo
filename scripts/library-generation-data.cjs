'use strict';
const blocked=new Set(['homograph_or_ambiguous_analysis','lemma_differs_from_card','part_of_speech_conflict','editorial_gender_conflict','grammatical_number_must_be_confirmed']);
const countable=new Set('роза кот кошка собака заяц лиса медведь белка ёж слон жираф корова лошадь коза овца свинья кролик утка гусь петух курица яблоко груша лимон апельсин банан огурец помидор морковь мяч кубик кукла стол стул шкаф чашка ложка тарелка машина самолёт корабль книга карандаш цветок гриб'.split(' '));
function generationData(e){
 const m=e.morphology?.data||{},p=m.automatic_proposal;
 const disputed=e.editorial?.disputed===true||['rejected','disputed'].includes(e.editorial?.status);
 const safe=p&&p.lemma?.toLocaleLowerCase('ru')===e.lemma.toLocaleLowerCase('ru')&&!p.flags?.some(f=>blocked.has(f))&&p.status!=='rejected'&&p.status!=='disputed';
 const admitted=m.approved_form_subset?.status==='machine_checked'&&m.approved_form_subset.usable_for_generation===true;
 const rawForms=disputed?{}:admitted?m.approved_form_subset.forms:safe?p.forms||{}:{};
 const formReviews=m.form_reviews||{};
 const forms=Object.fromEntries(Object.entries(rawForms).filter(([key,value])=>typeof value==='string'&&value.trim()&&!['disputed','rejected'].includes(formReviews[key]?.status)&&formReviews[key]?.disputed!==true));
 const gram=(safe?p.grammemes:'')||'',match=gram.match(/\b(masc|femn|neut)\b/);
 const gender=['rejected','disputed'].includes(m.gender_review?.status)?null:m.gender||({masc:'м',femn:'ж',neut:'ср'}[match?.[1]])||null;
 const counting=m.counting_enabled===true||countable.has(e.lemma)&&!/(?:Sgtm|Pltm)/.test(gram);
 const countForms=counting&&!['disputed','rejected'].includes(m.counting_review?.status)?{one:m.count_one||forms.nomn_sing,two:m.count_three||forms.gent_sing,five:m.count_five||forms.gent_plur}:undefined;
 return {forms,gender,countForms:countForms?.one&&countForms.two&&countForms.five?countForms:undefined,disputed};
}
module.exports={generationData};
