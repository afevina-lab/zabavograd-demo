export function soundAction(route:string,arrows=false,check='none'){
 if(route==='odd')return 'Исключение';
 if(route==='sorting')return 'Распределение';
 if(route==='maze'&&!arrows||route==='conveyor'&&check==='material')return 'Отбор по условию';
 return 'Называние';
}
export const soundHint=(action:string)=>action==='Называние'?'Можно называть слова с несколькими целевыми звуками.':'В каждом слове только один из выбранных звуков. Он может повторяться.';
import {taskById,compatibleTask,isBinaryGame} from '../task-registry.ts';
import {acceptsSceneTask,isSceneGame} from './sceneTasks.ts';
import type {ExerciseOptions,Mechanic} from '../exercise-types.ts';
import type {TaskPreset} from '../task-presets.ts';
import type {Learning} from '../learning.ts';

export const methods:Record<string,string>={
 choice:'Выбрать подходящий ответ',sequence:'Выстроить последовательность',construct:'Собрать из частей',
 memory:'Запомнить расположение и открыть пару',matching:'Подобрать ответ к опоре',
 sorting:'Распределить по группам',conveyor:'Принять или отклонить карточку',
 transformations:'Назвать ответ и сверить с образцом',maze:'Пройти по подходящим клеткам',
 eye:'Найти общее на двух картах',odd:'Исключить лишнее по теме',
 domino:'Продолжить цепочку по совпадению',sudoku:'Заполнить пропуски без повторов'
};
const skills:Record<string,string>={
 choice:'Сравнение вариантов',sequence:'Серийная организация',construct:'Пространственный анализ',
 memory:'Зрительно-пространственная память',matching:'Установление соответствий',sorting:'Классификация',
 conveyor:'Переключение внимания',maze:'Пространственная ориентировка',transformations:'Самоконтроль',
 eye:'Избирательное внимание',odd:'Обобщение',domino:'Сравнение',sudoku:'Логическое исключение'
};
export const family=(id:string)=>id==='same-first'?'first-sound':id==='same-last'?'last-sound':id;
export const places={start:'в начале',middle:'в середине',end:'в конце'} as const;
export type Place=keyof typeof places;
export function containsAt(tokens:string[],sound:string,place?:Place){
 if(place==='start')return tokens[0]===sound;
 if(place==='end')return tokens.at(-1)===sound;
 if(place==='middle')return tokens.slice(1,-1).includes(sound);
 return tokens.includes(sound);
}
export function supported(route:string,p:TaskPreset){
 if(!acceptsSceneTask(route,p))return false;
 const id=p.learning.mode==='exercise'?p.learning.exercise?.task:undefined;
 if(!id||isSceneGame(route)||route==='sudoku')return true;
 return compatibleTask(id,route as Mechanic);
}
export function topicCandidate(id:string,game:Mechanic){
 const t=taskById(id);
 return !!t&&compatibleTask(id,game)&&(t.module==='Речь'||t.module==='Фонематические процессы'||t.module==='Грамота'||id==='object-shape');
}
export function objectiveId(l:Learning,chosen=''){
 if(l.mode==='exercise')return l.exercise?.task||'';
 if(l.mode==='lexical')return l.namingLanguage?'foreign-naming':'topics';
 if(l.mode==='structure')return 'setup:structure';
 if(l.mode==='reading')return l.contentKinds?.includes('letters')?'setup:letters':l.contentKinds?.includes('syllables')?'setup:reading:syllables':'setup:reading';
 if(l.mode==='automation'||l.mode==='differentiation')return 'setup:'+l.mode+(l.contentKinds?.includes('syllables')?':syllables':'');
 if(l.mode==='math')return chosen.startsWith('setup:arithmetic')?chosen:'setup:arithmetic';
 return chosen.startsWith('setup:perception:')?chosen:'setup:lexical';
}
const goals:Record<string,string>={
 'same-first':'Сравнить первые звуки двух слов','same-last':'Сравнить последние звуки двух слов',
 'first-sound':'Выделить первый звук','last-sound':'Выделить последний звук',
 'sound-count':'Подсчитать звуки','syllable-count':'Подсчитать слоги','syllable-schema':'Определить число слогов и ударение',
 'stressed-vowel':'Найти ударный гласный','hard-soft':'Различить твёрдый и мягкий согласный',
 'voiced-voiceless':'Различить звонкий и глухой согласный','vowel-consonant':'Определить тип звука',
 'one-many':'Образовать множественное число',diminutive:'Образовать ласковое название',gender:'Определить род или число',
 'part-whole':'Узнать целое по части','whose-trace':'Узнать животное по следу',dwelling:'Подобрать жилище',nutrition:'Подобрать корм',
 voice:'Определить голос животного',offspring:'Соотнести взрослое животное и детёныша',produces:'Связать животное и продукт',
 purpose:'Назвать назначение предмета','source-product':'Определить источник продукта','profession-tool':'Подобрать инструмент по профессии',
 'property-object':'Узнать предмет по признаку',riddles:'Узнать по описанию','made-of':'Определить материал',
 'object-action':'Подобрать действие','tool-action':'Подобрать орудие действия',cases:'Выбрать падежную форму',
 synonyms:'Подобрать близкое значение',antonyms:'Подобрать противоположное значение','speech-count':'Согласовать числительное и существительное',
 composition:'Восстановить часть или целое','number-quantity':'Соотнести число и множество',neighbors:'Восстановить соседнее число',
 comparison:'Сравнить величины',parity:'Определить чётность','figure-name':'Узнать фигуру','object-shape':'Определить форму предмета',
 'foreign-naming':'Назвать изображение на иностранном языке','figure-rule':'Отбирать фигуры по признаку',translation:'Подобрать перевод',topics:'Ознакомление и закрепление','setup:lexical':'Назвать знакомый предмет',
 'setup:perception:outline':'Узнать по контуру','setup:perception:silhouette':'Узнать по силуэту','setup:perception:same':'Найти одинаковые изображения',
 'setup:letters':'Узнать букву','setup:structure':'Воспроизвести слоговую структуру'
};
export function describe(id:string,game:string,o?:ExerciseOptions,arrows=false,check='none'){
 const binary=isBinaryGame(game as Mechanic);
 let goal=goals[id]||taskById(id)?.title||'';
 let form=o?.presentation==='image'?'Картинка':'Слово';
 if(id.startsWith('setup:arithmetic')){goal='Выполнить вычисление';form='Пример и результат'}
 if(/^setup:(automation|reading|differentiation)/.test(id)){
  const units=id.endsWith(':syllables')?'слоги':'слова';
  goal=id.includes('reading')?'Прочитать '+units:id.includes('automation')?'Произнести '+units+' с заданным звуком':'Различить целевые звуки';
  form=units==='слоги'?'Слоги':id.includes('reading')?'Написанные слова':'Картинки или слова';
 }
 if(id.startsWith('setup:arithmetic:'))goal=({add:'Сложить',subtract:'Вычесть',multiply:'Умножить',divide:'Разделить'} as Record<string,string>)[id.split(':')[2]]||goal;
 if(id==='topics'||id==='setup:lexical'||id==='setup:structure')form='Картинки или слова';
 if(id==='foreign-naming')form='Картинка и устный ответ';
 if(id==='setup:letters')form='Буквы';
 if(id.startsWith('setup:perception'))form='Пара изображений';
 if(id==='sound-presence')goal=binary&&o?.place?'Найти звук '+places[o.place]+' слова':'Определить наличие звука';
 if(id==='sound-analysis'){goal=o?.level==='sounds'?'Определить последовательность звуков':o?.level==='school'?'Разобрать слияния':'Указать позицию звука';form+=' и схема'}
 else if(id==='same-first'||id==='same-last')form='Две картинки';
 else if(id==='syllable-schema')form+=' и слоговая схема';
 else if(id==='riddles')form='Загадка и отгадка';
 else if(id==='number-quantity'||id==='speech-count')form=game==='domino'?'Точки или цифры':id==='speech-count'?'Множество и словосочетание':o?.reverse?'Число → множество':'Множество → число';
 else if(['comparison','neighbors','composition','parity'].includes(id))form='Числа или числовая схема';
 else if(['figure-name','object-shape','figure-rule'].includes(id))form='Фигура и название или предмет';
 else if(o&&!binary)form+=game==='sorting'?' и признаки групп':' и ответ';
 if(o?.reverse&&id!=='number-quantity')form+=' · обратный порядок';
 if(game==='odd'&&id==='figure-name')goal='Исключить фигуру по числу углов';
 else if(game==='odd'&&id==='setup:differentiation')goal='Различить пару звуков';
 else if(game==='odd'&&id!=='foreign-naming')goal='Выделить общий признак и исключить лишнее';
 const secondary=[skills[game]];
 if(/картин|изображ|фигур|схем/i.test(form)||['eye','sudoku'].includes(game))secondary.push('Зрительное восприятие');
 if(id==='riddles')secondary.push('Выделение существенных признаков');
 if(id==='part-whole')secondary.push('Анализ частей целого');
 if(id==='speech-count')secondary.push('Количественный счёт');
 if(id==='cause')secondary.push('Установление причинно-следственных связей');
 if(id.startsWith('same-'))secondary.push('Фонематическое сравнение');
 if(id.startsWith('setup:differentiation')){
  const method=soundAction(game,arrows,check);
  const unit=id.endsWith(':syllables')?'слоги':'слова';
  return {method,form,goal:method==='Называние'?'Произносить '+unit+' с выбранными звуками':'Различать целевые звуки',secondary:[...new Set([...secondary,'Фонематическое сравнение'])]};
 }
 if(arrows&&id==='figure-rule')return {goal:'Узнавать и называть фигуры',method:'Следовать по стрелкам',form:'Фигуры',secondary:['Зрительное восприятие','Пространственная ориентировка']};
 if(arrows)return {goal:'Следовать инструкции',method:'Выполнить маршрут',form:'Стрелки или буквы направлений',secondary:['Пространственная ориентировка','Последовательность действий']};
 return {goal,method:game==='odd'&&id!=='topics'?'Исключить по условию':methods[game],form,secondary:secondary.filter(Boolean)};
}

// A single entrance in the task tree can offer several executable presets.
export function section(p:TaskPreset){
 if(/^setup:automation(:|$)/.test(p.id))return 'Автоматизация';
 if(/^setup:differentiation(:|$)/.test(p.id))return 'Дифференциация';
 if(/^setup:arithmetic(:|$)/.test(p.id))return 'Арифметические действия';
 if(p.id.startsWith('setup:perception:'))return 'Зрительное восприятие';
 const id=p.learning.exercise?.task||'';
 if(taskById(id)?.module==='Фонематические процессы')return 'Фонематические процессы';
 if(taskById(id)?.category==='Лексические отношения')return 'Лексические отношения';
 return '';
}
export function subtaskLabel(p:TaskPreset){
 if(/^setup:(automation|differentiation)/.test(p.id))return p.id.endsWith(':syllables')?'Слоги':'Слова';
 if(p.id==='setup:arithmetic')return 'Несколько действий';
 const id=p.learning.exercise?.task;
 return id&&goals[id]||p.title;
}
export function subtaskGroup(p:TaskPreset){
 const id=p.learning.exercise?.task||'';
 if(['hard-soft','voiced-voiceless','vowel-consonant','sound-presence'].includes(id))return 'Фонематические представления';
 if(section(p)==='Фонематические процессы')return 'Фонематический анализ';
 return taskById(id)?.category||section(p)||'По теме';
}
export function oddSounds(words:{phonemes?:readonly string[]|null}[],required:number){
 const counts=new Map<string,number>();
 let total=0;
 for(const w of words)if(w.phonemes?.length){
  total++;
  for(const s of new Set(w.phonemes))counts.set(s,(counts.get(s)||0)+1);
 }
 return [...counts].filter(([,n])=>n>=required&&n<total).map(([s])=>s).sort();
}

const families:Record<string,string>={
 'Фонематические представления':'vowel-consonant hard-soft voiced-voiceless sound-presence pairs',
 'Фонематический анализ':'first-sound last-sound sound-count sound-analysis sound-order sound-total',
 'Фонематический синтез':'sound-blend sound-change',
 'Слоговая структура и ударение':'syllable-count syllable-schema stressed-vowel setup:structure syllable-change',
 'Автоматизация звуков':'setup:automation setup:automation:syllables automation-phrases',
 'Дифференциация звуков':'setup:differentiation setup:differentiation:syllables contrast-phrases',
 'Словоизменение':'one-many gender cases many-gen verb-forms',
 'Словообразование':'diminutive possessive relative prefix',
 'Согласование':'adjective-agreement speech-count',
 'Лексические отношения':'part-whole whose-trace dwelling nutrition voice offspring produces purpose source-product profession-tool property-object made-of object-action tool-action riddles',
 'Значения слов':'synonyms antonyms classes setup:lexical',
 'Связная речь':'story sentence dialogue errors',
 'Геометрические фигуры':'figure-name figure-rule object-shape geometry',
 'Число и счёт':'number-quantity neighbors comparison parity composition quantity ordinal-count number-sequence equal-sets',
 'Арифметические действия':'setup:arithmetic setup:arithmetic:add setup:arithmetic:subtract setup:arithmetic:multiply setup:arithmetic:divide equations math-story',
 'Зрительное восприятие':'setup:perception:same setup:perception:outline setup:perception:silhouette missing visual-noise',
 'Логическое мышление':'logic analogy cause',
 'Чтение':'setup:reading setup:reading:syllables syllable-merge word-build phrase-read meaning reading-fluency',
 'Буквы и звуки':'setup:letters letter-shape letter-sound',
 'Представления об окружающем мире':'topics family animals chicks habitat plants growth professions house clothes transport weather safety social',
 'Иностранная лексика':'foreign-naming translation articles foreign-forms',
 'Орфография':'dictionary spelling signs',
 'Раннее развитие':'early-recognition early-sensory early-action early-speech early-amount early-space early-sound'
};
export const parentTask=(id:string,title:string)=>Object.keys(families).find(k=>families[k].split(' ').includes(id))||title;
