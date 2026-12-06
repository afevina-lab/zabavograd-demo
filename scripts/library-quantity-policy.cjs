'use strict';
// A probable single-object illustration is not a visually verified exact count.
const norm=s=>String(s||'').normalize('NFC').toLocaleLowerCase('ru').replace(/\u0301/g,'');
const mass=new Set('вода молоко сахар соль мука мёд мед рис крупа песок снег лёд лед грязь пыль воздух дым пар шерсть бельё белье мясо тесто масло творог кефир сок чай кофе сливки дрожжи макароны дрова мусор трава листва зелень овёс овес пшеница рожь железо золото серебро древесина стекло пластик резина глина шерсть варенье сметана смола кровь'.split(' '));
// Shared unit artwork is useful for either a valid plural task or a valid counting paradigm.
// A disputed nominative plural must not disable independent genitive forms.
function autoQuantityAllowed(e,forms,gram=''){
 const m=e.morphology?.data||{};
 const pos=e.part_of_speech||e.legacy_source?.raw?.part_of_speech||m.automatic_proposal?.part_of_speech;
 if(m.counting_enabled===false||['rejected','disputed'].includes(m.counting_review?.status)||e.same_lexical_meaning_as||e.editorial?.disputed||['disputed','rejected'].includes(e.editorial?.status))return false;
 if(!['noun','NOUN'].includes(pos)&&!/^NOUN[, ]/.test(gram))return false;
 if(!forms.nomn_sing||norm(forms.nomn_sing)!==norm(e.lemma)||(!forms.nomn_plur&&!(forms.gent_sing&&forms.gent_plur))||/\b(?:Sgtm|Pltm|Abst|Coll|Geox|Name|Surn|Patr)\b/.test(gram))return false;
 if(mass.has(norm(e.lemma)))return false;
 if(norm(e.lemma)==='дерево'&&!(e.categories||[]).some(c=>/растени|деревья|лес/i.test(c.path)))return false;
 if(['low','very_low'].includes(e.imageability?.level)&&!e.illustrations?.senses?.some(s=>s.variants?.length))return false;
 if((e.categories||[]).some(c=>String(c.path).split('/').some(part=>/^(обувь|абстрактные понятия|абстрактная лексика|вещества и материалы|вещества|материалы|эмоции и чувства|чувства и эмоции)$/iu.test(part.trim()))))return false;
 return true;
}
function probableUnit(e,v,allowed){
 if(!allowed||v.quantity_observation||v.depictedCount!=null)return false;
 const notes=[v.depiction,v.label,v.review_note].filter(Boolean).join(' ');
 if(/множествен|несколько|группа|пара |комплект|набор|куча|стая|букет|связка|коллекция|plural|multiple|group|pair/i.test(notes))return false;
 return (!v.label||norm(v.label)===norm(e.lemma)||v.depiction==='default')&&(!v.depiction||['default','single','single_object','один предмет'].includes(v.depiction));
}
module.exports={autoQuantityAllowed,probableUnit};
