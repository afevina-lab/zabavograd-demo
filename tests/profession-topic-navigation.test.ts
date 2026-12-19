import test from 'node:test';
import assert from 'node:assert/strict';
import {publicTopicPath,worldTopic,vocabularyTopic} from '../src/settings/topic-navigation.ts';
test('profession subgroups and equipment are visible, sports activities remain hidden',()=>{
 for(const name of ['Спортсмены','Музыканты']){
  const p='Человек/Профессии/'+name;
  assert.equal(publicTopicPath(p),p);
  assert.equal(worldTopic(p),true);
 }
 for(const p of ['Игры, творчество и увлечения/Спортивные занятия','Игры, творчество и увлечения/Спортивные занятия/Спортсмены','Расширенный словарь/Абстрактные понятия/Мышление и познание']){
  if(p.startsWith('Расширенный словарь/'))assert.equal(vocabularyTopic(p),'internal');
  assert.equal(publicTopicPath(p),null);
  assert.equal(worldTopic(p),false);
 }
 assert.equal(worldTopic('Игры, творчество и увлечения/Спортивный инвентарь'),true);
 assert.equal(publicTopicPath('Игры, творчество и увлечения/Зимние забавы'),'Игры, творчество и увлечения/Зимние забавы');
});
