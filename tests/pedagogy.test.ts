import test from 'node:test';
import assert from 'node:assert/strict';
import {containsAt,describe,family,topicCandidate} from '../src/settings/pedagogy.ts';
import {generateExerciseWords} from '../src/exercise-generator.ts';
import type {Word} from '../src/material-types.ts';

test('Один навык, разные действия и сопутствующие цели',()=>{
 assert.equal(family('same-first'),'first-sound');
 assert.notEqual(describe('same-first','matching').goal,describe('first-sound','matching').goal);
 assert.equal(topicCandidate('sound-count','memory'),false);
 assert.equal(topicCandidate('sound-presence','maze'),true);
 assert.equal(topicCandidate('dictionary','matching'),false);
 assert.deepEqual(describe('topics','maze',undefined,true).secondary,['Пространственная ориентировка','Последовательность действий']);
 assert.ok(describe('same-first','memory').secondary.includes('Зрительно-пространственная память'));
 assert.ok(!describe('topics','matching').secondary.includes('Установление причинно-следственных связей'));
});
test('В лабиринте и конвейере место звука меняет правильный ответ',()=>{
 const words=['сок','оса','нос','кот'].map((label,i)=>({label,id:String(i),phonemes:[...label],weight:100,variants:[],categories:[],type:1,opposition:[]} as unknown as Word));
 for(const game of ['maze','conveyor'] as const){
 for(const [i,place] of (['start','middle','end'] as const).entries()){
 const rows=generateExerciseWords(words,{game,task:'sound-presence',sound:'с',place,presentation:'word'});
 assert.deepEqual(rows.filter(w=>w.exercise?.expected).map(w=>w.exercise?.sourceId),[String(i)]);
 assert.equal(rows.length,4);
 }}
 assert.ok(!containsAt(["с'"],'с','start'));
 assert.ok(containsAt(['с','с','с'],'с','middle'));
});
