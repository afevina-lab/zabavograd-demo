import test from 'node:test';
import assert from 'node:assert/strict';
import {publicTopicPath,worldTopic,vocabularyTopic} from '../src/settings/topic-navigation.ts';
test('profession subgroups are visible but sports and abstract themes remain internal',()=>{
 for(const name of ['Спортсмены','Музыканты']){
  const p='Человек/Профессии/'+name;
  assert.equal(publicTopicPath(p),p);
  assert.equal(worldTopic(p),true);
 }
 for(const p of ['Игры, творчество и увлечения/Спортивные занятия','Игры, творчество и увлечения/Спортивные занятия/Спортсмены','Игры, творчество и увлечения/Спортивный инвентарь','Расширенный словарь/Абстрактные понятия/Мышление и познание']){
  assert.equal(vocabularyTopic(p),'internal');
  assert.equal(publicTopicPath(p),null);
  assert.equal(worldTopic(p),false);
 }
 assert.equal(publicTopicPath('Игры, творчество и увлечения/Зимние забавы'),'Игры, творчество и увлечения/Зимние забавы');
});
