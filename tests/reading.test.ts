import test from 'node:test';
import assert from 'node:assert/strict';
import {balancedPick,initialLearning,learningPool,matchesMaterial} from '../src/learning.ts';
import {defaultFilters,type Word} from '../src/model.ts';
import {generateCombinations,effectivePatterns,compatibleMemoryMode,divideIntoSyllables,readingLabel,readingFace,readingOptions,syllableChains} from '../src/reading.ts';
import {basicReadingKind} from '../src/material-types.ts';
import {readingBand} from '../src/material-difficulty-profile.ts';
import {eligibleMaterial} from '../src/material-eligibility.ts';
import {displayDescriptor} from '../src/settings/format-registry.ts';
const word=(label:string):Word=>({id:label,label,topic:null,subcategory:null,position:'',type:null,opposition:[],weight:100,images:0});
test('generated letters and syllables retain their unit in the reading face',()=>{
 const learning={...initialLearning,mode:'reading' as const,contentKinds:['letters','syllables'] as ('letters'|'syllables')[],syllablePatterns:['CV' as const]};
 const rows=learningPool([],defaultFilters,learning);
 for(const [kind,unit] of [['letters','letter'],['syllables','syllable']] as const){
  const row=rows.find(w=>basicReadingKind(w)===kind);
  assert(row);
  assert.equal(Object.hasOwn(row,'materialKind'),false);
  assert.deepEqual(row.textMaterial,{text:row.label,unit});
  assert.deepEqual(displayDescriptor(readingFace(row.label,learning,row)),{unit,format:'word',variant:'plain'});
  assert.equal(readingFace(row.label,learning,{materialKind:kind}).unit,unit);
 }
 const chain=syllableChains(rows.filter(row=>basicReadingKind(row)==='syllables'),2)[0];
 assert.deepEqual(chain.textMaterial,{text:chain.label,unit:'syllable'});
 assert.equal(readingFace(chain.textMaterial!,learning).text,chain.label.toUpperCase());
 const split=readingFace('молоко',{...learning,reading:{...readingOptions(learning),splitSyllables:true}});
 assert.equal(split.text,'МО-ЛО-КО');
 assert.deepEqual(displayDescriptor(split),{unit:'word',format:'word',variant:'syllable-split'});
 const plain=readingFace('молоко',{...learning,reading:{...readingOptions(learning),splitSyllables:false}});
 assert.deepEqual(displayDescriptor(plain),{unit:'word',format:'word',variant:'plain'});
});
test('filtering and sampling use the explicit reading unit with legacy fallback',()=>{
 const learning={
  ...initialLearning,mode:'reading' as const,contentKinds:['letters','syllables','words'] as ('letters'|'syllables'|'words')[],
  syllablePatterns:['CV' as const],materialDifficulty:2 as const,categoryPaths:['Животный мир'],
  reading:{available:[...'акот'],required:['к'],min:3,max:3,excludeClusters:false},
 };
 const letter:Word={...word('о'),textMaterial:{unit:'letter',text:'о'}};
 const syllable:Word={...word('ка'),textMaterial:{unit:'syllable',text:'ка'},syllablePattern:'CV'};
 const legacySyllable:Word={...word('ко'),materialKind:'syllables',syllablePattern:'CV'};
 const animal={...word('кот'),phonemes:['к','о','т'],acquisitionAge:3,categories:['Животный мир']};
 const offTopic={...word('ток'),acquisitionAge:3,categories:['Транспорт']};
 assert.equal(eligibleMaterial(letter,learning)?.selectionProfile?.band,1);
 assert.equal(eligibleMaterial(syllable,learning)?.selectionProfile?.band,1);
 assert.equal(readingBand(legacySyllable),readingBand(syllable));
 assert(matchesMaterial(letter,defaultFilters,learning),'A letter need not include the required letter');
 assert(matchesMaterial(legacySyllable,defaultFilters,learning));
 assert(!matchesMaterial({...syllable,label:'та'},defaultFilters,learning));
 assert(!matchesMaterial({...syllable,label:'ак',syllablePattern:'VC'},defaultFilters,learning));
 const rows=learningPool([letter,syllable,legacySyllable,animal,offTopic],defaultFilters,learning);
 for(const item of [letter,syllable,legacySyllable,animal])assert(rows.some(row=>row.id===item.id),item.id);
 assert(!rows.some(row=>row.id===offTopic.id));
 const picked=balancedPick(rows,3,learning,()=>.5);
 assert.deepEqual(picked.map(row=>basicReadingKind(row)??'words'),['letters','syllables','words']);
 assert.equal(basicReadingKind({...legacySyllable,textMaterial:{unit:'word',text:'ко'}}),undefined);
});
test('reading uses letters and requires all selected letters',()=>{
 const l={...initialLearning,mode:'reading' as const,reading:{available:[...'котсыр'],required:['к','о'],min:3,max:3}};
 assert.deepEqual(learningPool(['кот','ток','сыр','крот'].map(word),defaultFilters,l).map(w=>w.label),['кот','ток']);
});
test('cluster exclusion overrides patterns and filters words',()=>{
 const l={...initialLearning,mode:'reading' as const,contentKinds:['words','syllables'] as const as ('words'|'syllables')[],syllablePatterns:['CCV','VCC','VCV'] as ('CCV'|'VCC'|'VCV')[],reading:{available:[...'кат'],excludeClusters:true}};
 assert.deepEqual(effectivePatterns(l),['VCV']);
 assert.ok(generateCombinations(l).some(w=>w.label==='ака'));
 assert.ok(!learningPool([word('трактор')],defaultFilters,l).some(w=>w.label==='трактор'));
 assert.equal(compatibleMemoryMode('word-image',l),'word-word');
});
test('generated speech material follows target and excludes soft opposition',()=>{
 const l={...initialLearning,mode:'automation' as const,sounds:['р'],contentKinds:['syllables'] as ('syllables')[],excludedSounds:["р'"]};
 const pool=learningPool([],defaultFilters,l);
 assert.ok(pool.some(w=>w.label==='ра'));
 assert.ok(!pool.some(w=>w.label==='ри'));
 assert.ok(pool.every(w=>w.sounds?.['р']));
});
test('assimilation is opt-in and target slots constrain generated combinations',()=>{
 const w={...word('артист'),sounds:{р:[{position:'середина',before:null,after:"т'",eligibility:'before_soft_consonant'}]}};
 const l={...initialLearning,mode:'automation' as const,sounds:['р']};
 assert.equal(learningPool([w],defaultFilters,l).length,0);
 assert.equal(learningPool([w],defaultFilters,{...l,rules:{р:{positions:['стечения'],clusters:null,allowAssimilation:true}}}).length,1);
 const pool=learningPool([],defaultFilters,{...l,contentKinds:['syllables'],syllablePatterns:['CCV'],targetSlots:{CCV:[1]}});
 assert.ok(pool.length>0);
 assert.ok(pool.every(w=>w.phonemes?.[1]==='р'));
});

test('written syllables use hyphens and safe Russian syllable boundaries',()=>{
 const cases:[string,string][]=[
  ['дельфин','дель-фин'],['подсолнух','под-сол-нух'],
  ['пальто','паль-то'],['письмо','пись-мо'],['коньки','конь-ки'],
  ['майка','май-ка'],['чайник','чай-ник'],['семья','се-мья'],
  ['подъезд','подъ-езд'],['корзина','кор-зи-на'],['картошка','кар-тош-ка'],
  ['кошка','кош-ка'],['доска','дос-ка'],['сестра','се-стра'],
  ['капуста','ка-пу-ста'],['арбуз','ар-буз'],['корова','ко-ро-ва'],
  ['машина','ма-ши-на'],['аист','а-ист'],['кот','кот'],
  ['вьюга','вью-га']
 ];
 for(const [word,expected] of cases){
  assert.equal(divideIntoSyllables(word),expected,word);
  assert.equal(divideIntoSyllables(word.toLocaleUpperCase('ru')),expected.toLocaleUpperCase('ru'),word+' uppercase');
  assert.equal(expected.replaceAll('-',''),word);
  assert.equal((expected.match(/-/g)||[]).length,([...word].filter(c=>'аеёиоуыэюя'.includes(c)).length-1),word+' vowel count');
 }
});
test('syllable display works in reading and in other tasks without changing stored text',()=>{
 const l={...initialLearning,mode:'reading' as const,reading:{splitSyllables:true}};
 assert.equal(readingLabel('дельфин, подсолнух!',l),'ДЕЛЬ-ФИН, ПОД-СОЛ-НУХ!');
 assert.equal(readingLabel('подсолнух',initialLearning),'подсолнух');
 assert.equal(readingLabel('подсолнух',{...initialLearning,mode:'reading'}),'ПОДСОЛНУХ');
 assert.equal(readingLabel('дельфин',{...initialLearning,mode:'lexical',reading:{splitSyllables:true}}),'ДЕЛЬ-ФИН');
 assert.equal(readingLabel('со\u0301ва',l),'СО\u0301-ВА');
});
