import test from 'node:test';
import assert from 'node:assert/strict';
import {pronunciationLevel,syllableDifficulty} from '../src/speech-difficulty.ts';
import {initialLearning,learningPool,balancedPick,type Learning} from '../src/learning.ts';
import {defaultFilters,type Word} from '../src/model.ts';
import {generateExerciseWords} from '../src/exercise-generator.ts';
import {createRequire} from 'node:module';
const {soundIndex}=createRequire(import.meta.url)('../scripts/sound-index.cjs');
const category='Дом и быт/Мебель';
const word=(label:string,phonemes:string[],status:'prototype'|'typical'|'atypical'|'conditional'='typical'):Word=>({id:label,label,phonemes,topic:category,subcategory:null,position:'',type:null,opposition:[],weight:90,acquisitionAge:2.5,images:0,sounds:soundIndex(label,phonemes,{approved:true}),categories:[category],categoryTypicality:{[category]:status}});
test('five-level speech complexity: target exempt, extra load applied only once',()=>{
 const frame=word('рама',['р','а','м','а']),rupor=word('рупор',['р','у','п','а','р']),pencil=word('карандаш',['к','а','р','а','н','д','а','ш']),mirror=word('зеркало',["з'",'э','р','к','а','л','а']);
 assert.equal(pronunciationLevel(frame,['р']),1);
 assert.equal(pronunciationLevel(rupor,['р']),3);
 assert.equal(syllableDifficulty(pencil.phonemes!),4);
 assert.equal(pronunciationLevel(pencil,['р']),4);
 assert.equal(pronunciationLevel(mirror,['р']),4);
 assert.equal(pronunciationLevel(word('пространство',['п','р','а','с','т','р','а','н','с','т','в','а']),['р']),5);
});
test('lexical and automation tasks intersect, manual selection bypasses level not target',()=>{
 const frame=word('рама',['р','а','м','а'],'prototype'),rupor=word('рупор',['р','у','п','а','р'],'prototype'),table=word('стол',['с','т','о','л'],'prototype'),outside=word('рыба',['р','ы','б','а'],'prototype');
 outside.categories=['Животный мир/Рыбы'];outside.categoryTypicality={'Животный мир/Рыбы':'prototype'};
 const speech:Learning={...initialLearning,mode:'automation',sounds:['р'],materialDifficulty:1};
 const lexical:Learning={...initialLearning,mode:'lexical',categoryPaths:[category]};
 const both:Learning={...speech,additional:[{learning:lexical,filters:defaultFilters}]};
 assert.deepEqual(balancedPick(learningPool([frame,rupor,table,outside],defaultFilters,both),1,both).map(w=>w.id),['рама']);
 const approved:Learning={...both,selectionMode:'approved',approvedWordIds:['рупор']};
 assert.deepEqual(learningPool([frame,rupor,table,outside],defaultFilters,approved).map(w=>w.id),['рупор']);
});
test('middle lexical level excludes atypical and conditional; level five admits contextual',()=>{
 const values=[word('рама',['р','а','м','а'],'prototype'),word('стол',['с','т','о','л'],'typical'),word('пуф',['п','у','ф'],'atypical'),word('трон',['т','р','о','н'],'conditional')];
 const lex:Learning={...initialLearning,mode:'lexical',categoryPaths:[category],materialDifficulty:3};
 assert.equal(balancedPick(learningPool(values,defaultFilters,lex),2,lex).every(w=>!['пуф','трон'].includes(w.label)),true);
 assert.equal(balancedPick(learningPool(values,defaultFilters,{...lex,materialDifficulty:4}),3,{...lex,materialDifficulty:4}).every(w=>w.label!=='трон'),true);
 assert.equal(learningPool(values,defaultFilters,{...lex,materialDifficulty:5}).length,4);
});
test('track relationships belong to selected image, not all variants of the lemma',()=>{
 const trace=word('след',['с',"л'",'э','т']);
 trace.variants=[{id:'bear-track',src:'/bear.webp',lexicalContext:[{label:'след медведя',role:'belongs_to',target_id:'bear',target_label:'медведь'}]},{id:'hare-track',src:'/hare.webp',lexicalContext:[{label:'след зайца',role:'belongs_to',target_id:'hare',target_label:'заяц'}]},{id:'unknown',src:'/unknown.webp'}];
 const out=generateExerciseWords([trace],{task:'whose-trace',game:'matching',presentation:'image'},3,[trace,{...word('медведь',["м'",'э','д','в',"э","т'"]),id:'bear'},{...word('заяц',['з','а','й','э','ц']),id:'hare'}]);
 assert.equal(out.length,2);
 assert.deepEqual(out.map(w=>[w.exercise?.prompt.kind==='image'?w.exercise.prompt.src:null,w.answer]),[['/bear.webp','медведь'],['/hare.webp','заяц']]);
});

