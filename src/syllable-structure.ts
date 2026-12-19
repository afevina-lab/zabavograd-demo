export const syllableStructureDescriptions:Record<number,string>={
  1:'Двусложные слова из открытых слогов',2:'Трёхсложные слова из открытых слогов',
  3:'Односложные слова',4:'Двусложные слова с закрытым слогом',
  5:'Двусложные слова со стечением согласных в середине',
  6:'Двусложные слова с закрытым слогом и стечением',
  7:'Трёхсложные слова с закрытым слогом',
  8:'Трёхсложные слова со стечением в середине',
  9:'Трёхсложные слова со стечением и закрытым слогом',
  10:'Трёхсложные слова с двумя стечениями согласных',
  11:'Односложные слова со стечением согласных',
  12:'Двусложные слова с двумя стечениями',
  13:'Четырёхсложные слова из открытых слогов',
  14:'Четырёхсложные слова со сложной слоговой структурой'
 };

/** Canonical types keep their library IDs. Five or more syllables form
 * a separate filter, without renumbering the library's existing records. */
export const structureRows=[
 ['Без стечений',3,1,2,13],
 ['С закрытым слогом',0,4,7,0],
 ['Со стечением',11,5,8,0],
 ['Стечение и закрытый слог',0,6,9,0],
 ['С двумя и более стечениями',0,12,10,0],
 ['Сложная структура',0,0,0,14]
] as const;
export function longStructure(label:string){
 const word=label.toLowerCase().replaceAll('́','');
 if(!/^[а-яё]+$/.test(word)||(word.match(/[аеёиоуыэюя]/g)?.length??0)<5)return -1;
 const clusters=word.replace(/[ьъ]/g,'').match(/[бвгджзйклмнпрстфхцчшщ]{2,}/g)?.length??0;
 const closed=!/[аеёиоуыэюя]$/.test(word);
 return clusters>=2?4:clusters?closed?3:2:closed?1:0;
}
