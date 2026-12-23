import {matchingTags,exerciseEngines} from './settings/compatibility.ts';
export {capabilities} from './settings/compatibility.ts';
import {geometryRules} from './settings/attributes.ts';
import type {ExercisePresentation,FormatId} from './settings/format-registry.ts';
import type {ExerciseTask,Mechanic,ExerciseOptions} from './exercise-types.ts';
// The engine exposes operations. A task declares only the operations with a real answer generator.
export const operations:Record<string,string[]>={};
const pair=['Пара','Воспроизведение'];
const binaryClassify=['Однозначное соответствие','Классификация','Воспроизведение','Да/нет'];
function engines(id:string,tags:string[]){
 operations[id]=tags;
 return exerciseEngines.filter(game=>matchingTags(game,tags).length>0);
}
function presentations(id:string):ExercisePresentation[]{
 if(['one-many','speech-count','whose-trace','first-sound','last-sound','same-first','same-last','object-shape','figure-name'].includes(id))return ['image'];
 if(id==='cases')return ['word'];
 return ['word','image'];
}
const task=(id:string,module:string,category:string,title:string,tags:string[],requires:string[]=[],status:ExerciseTask['status']='available'):ExerciseTask=>({id,module,category,title,games:engines(id,tags),requires,status,materialParameters:['categoryPaths','sourceId'],assignmentParameters:['target','sound','level','from','limit','reverse'],displayParameters:['presentation','captions','quantityPictures','heterogeneous'],presentations:presentations(id),answerCheck:'explicit-target'});
/** One stable task ID; topics are material parameters, and games are compatibility. */
export const exerciseTasks:ExerciseTask[]=[
 task('sound-analysis','Фонематические процессы','Звуковой анализ','Звуковой анализ',['Однозначное соответствие','Классификация','Воспроизведение'],['phonemes']),
 task('sound-count','Фонематические процессы','Звуковой анализ','Количество звуков',['Однозначное соответствие','Классификация','Воспроизведение','Да/нет'],['phonemes']),
 task('syllable-count','Грамота','Слоговой анализ','Количество слогов',['Однозначное соответствие','Классификация','Воспроизведение','Да/нет'],['syllables']),
 task('syllable-schema','Грамота','Слоговой анализ','Схема слогов и ударения',['Однозначное соответствие','Классификация','Воспроизведение'],['syllables']),
 task('stressed-vowel','Грамота','Ударение','Ударный гласный — слово',[...pair,'Классификация'],['stress']),
 task('first-sound','Фонематические процессы','Звуки слова','Определение первого звука',['Да/нет'],['phonemes']),
 task('last-sound','Фонематические процессы','Звуки слова','Определение последнего звука',['Да/нет'],['phonemes']),
 task('same-first','Фонематические процессы','Звуки слова','Подбор слов с одинаковым первым звуком',['Совпадение по признаку','Воспроизведение'],['phonemes']),
 task('same-last','Фонематические процессы','Звуки слова','Подбор слов с одинаковым последним звуком',['Совпадение по признаку','Воспроизведение'],['phonemes']),
 task('vowel-consonant','Фонематические процессы','Классификация звуков','Гласный или согласный',binaryClassify,['phonemes']),
 task('hard-soft','Фонематические процессы','Дифференциация','Твёрдый или мягкий',binaryClassify,['phonemes']),
 task('voiced-voiceless','Фонематические процессы','Дифференциация','Звонкий или глухой',binaryClassify,['phonemes']),
 task('sound-presence','Фонематические процессы','Дифференциация','Наличие звука',['Классификация','Воспроизведение','Да/нет'],['phonemes']),
 task('one-many','Речь','Словоизменение','Один — много',pair,['plural','images']),
 task('diminutive','Речь','Словообразование','Назови ласково',pair,['diminutive','images']),
 task('gender','Речь','Словоизменение','Род и число',['Классификация','Воспроизведение','Да/нет'],['gender']),
 task('part-whole','Речь','Лексические отношения','Часть — целое',[...pair,'Классификация'],['part_of']),
 task('whose-trace','Речь','Лексические отношения','Кто оставил след?',[...pair,'Классификация'],['images','belongs_to']),
 task('dwelling','Речь','Лексические отношения','Кто где живёт',[...pair,'Классификация'],['dwells_in']),
 task('nutrition','Речь','Лексические отношения','Кто чем питается',[...pair,'Классификация'],['eats']),
 task('voice','Речь','Лексические отношения','Кто как голос подаёт',pair,['typical_voice','verb_form']),
 task('offspring','Речь','Лексические отношения','Кто чей детёныш',pair,['offspring']),
 task('produces','Речь','Лексические отношения','Кто что даёт',pair,['produces']),
 task('purpose','Речь','Лексические отношения','Что для чего',pair,['used_for']),
 task('source-product','Речь','Лексические отношения','Что из чего получают',[...pair,'Классификация'],['made_from']),
 task('profession-tool','Речь','Лексические отношения','Кому что нужно',[...pair,'Классификация'],['needs_tool']),
 task('property-object','Речь','Лексические отношения','Признак — предмет',[...pair,'Классификация','Да/нет'],['property']),
 task('riddles','Речь','Лексические отношения','Загадки',['Однозначное соответствие','Воспроизведение'],['riddles']),
 task('made-of','Речь','Лексические отношения','Из чего сделано',[...pair,'Классификация'],['made_of']),
 task('object-action','Речь','Лексические отношения','Кто что делает',[...pair,'Классификация'],['typically_does']),
 task('tool-action','Речь','Лексические отношения','Чем выполняют действие',[...pair,'Классификация'],['purpose_of']),
 task('cases','Речь','Словоизменение','Употребление падежных форм',['Однозначное соответствие','Воспроизведение'],['government','inflections']),
 task('synonyms','Речь','Значения слов','Синонимы',pair,['synonym']),
 task('antonyms','Речь','Значения слов','Антонимы',pair,['antonym']),
 task('speech-count','Речь','Словоизменение','Посчитай',['Воспроизведение'],['count_forms','gender','images']),
 task('composition','Математика','Числа','Состав числа',['Однозначное соответствие','Воспроизведение','Да/нет']),
 task('number-quantity','Математика','Числа','Число — количество',[...pair,'Классификация'],['images']),
 task('neighbors','Математика','Числа','Соседи числа',['Однозначное соответствие','Воспроизведение']),
 task('comparison','Математика','Сравнение','Больше — меньше — равно',['Классификация','Да/нет','Воспроизведение']),
 task('parity','Математика','Числа','Чётные и нечётные',['Классификация','Да/нет']),
 task('figure-rule','Математика','Форма','Фигуры по признаку',['Да/нет'],['geometry']),
 task('figure-name','Математика','Форма','Фигура — название',[...pair,'Классификация']),
 task('object-shape','Математика','Форма','Форма предмета — фигура',[...pair,'Классификация'],['pictured_shape']),
 task('translation','Иностранные языки','Лексика','Перевод слов',pair,['translation']),
 ...['schema-coloring','adjective-agreement','verb-forms','ordinal-count','number-sequence'].map(id=>task(id,'Резерв','Запланировано',id,[],[],'disabled')),
];
export const taskById=(id:string)=>exerciseTasks.find(t=>t.id===id);
export const isBinaryGame=(game:Mechanic)=>game==='conveyor'||game==='maze';
/** These rules classify only explicit, calculated answers; absence of a lexical fact is not a negative. */
export const isTargetClassification=(id:string)=>['property-object','sound-count','syllable-count','first-sound','last-sound','vowel-consonant','hard-soft','voiced-voiceless','gender','parity'].includes(id);
export function compatibleTask(id:string,game:Mechanic){const task=taskById(id);return task?.status==='available'&&task.games.includes(game);}
export const learningModes=[['any','Без темы'],['lexical','Лексика'],['automation','Звуки'],['reading','Чтение'],['structure','Слоговая структура'],['math','Математика'],['exercise','Учебные упражнения'],['saved','Мои наборы']] as const;

/** A yes/no game must state the condition that actually drives its check. */
export function exerciseRuleTitle(o?:ExerciseOptions):string{
 if(!o)return 'Упражнение';
 const sound=o.sound?.toUpperCase();
 if(o.task==='sound-presence'&&sound)return 'Есть ли звук ['+sound+']'+(o.place&&isBinaryGame(o.game)?' '+({start:'в начале',middle:'в середине',end:'в конце'}[o.place])+' слова':'')+'?';
 if(o.task==='composition')return 'Состав числа '+(o.from!==undefined&&o.from!==(o.limit??7)?o.from+'–':'')+(o.limit??7);
 if(o.task==='figure-rule')return geometryRules[o.geometry||'four'];
 if(o.task==='comparison')return 'Верно ли сравнение?';
 const title=taskById(o.task)?.title||'Упражнение';
 if(!isTargetClassification(o.task)||!o.target)return title;
 if(o.task==='first-sound')return 'Первый звук '+o.target;
 if(o.task==='last-sound')return 'Последний звук '+o.target;
 if(o.task==='sound-count')return 'Количество звуков: '+o.target;
 if(o.task==='syllable-count')return 'Количество слогов: '+o.target;
 if(['hard-soft','voiced-voiceless'].includes(o.task)&&sound)return 'Звук ['+sound+']: '+o.target;
 return title+': '+o.target;
}

/** The presentation switch changes the variable face of an exercise, not its fixed answer.
 * A sound-analysis answer, for instance, stays a sound scheme in both presentations. */
export function exercisePresentations(o:Pick<ExerciseOptions,'task'|'game'>):readonly ExercisePresentation[]{
 const task=taskById(o.task);
 if(!task||!compatibleTask(o.task,o.game))return [];
 if(o.task==='property-object'&&isBinaryGame(o.game)||o.task==='translation'&&o.game==='matching')return ['image'];
 return task.presentations;
}

export function resolveExercisePresentation(o:ExerciseOptions):ExercisePresentation|undefined{
 const allowed=exercisePresentations(o);
 return allowed.includes(o.presentation??'word')?o.presentation??'word':allowed[0];
}

export const exerciseRelationTypes:Record<string,string[]>={'part-whole':['part_of'],'whose-trace':['belongs_to'],'dwelling':['dwells_in'],'nutrition':['eats','feeds_on'],'voice':['typical_voice'],'offspring':['offspring'],'produces':['produces'],'purpose':['used_for'],'source-product':['made_from'],'profession-tool':['needs_tool'],'property-object':['typically_has_property'],'synonyms':['synonym'],'antonyms':['antonym'],'made-of':['made_of'],'object-action':['typically_does'],'tool-action':['purpose_of']};
export const exerciseReversed=(o:ExerciseOptions)=>!!o.reverse!==(o.task==='property-object');

/** Presentation is a property of the generated prompt/response, not of its
 * entire exercise. These are the faces that the existing generator changes
 * when its presentation parameter changes. Other faces are fixed Displays. */
export type ExerciseFaceSide='prompt'|'response';
export function exerciseVariableFaces(o:ExerciseOptions):readonly ExerciseFaceSide[]{
 if(!compatibleTask(o.task,o.game))return [];
 if(o.task==='comparison')return ['prompt'];
 if(taskById(o.task)?.module==='Математика'||exercisePresentations(o).length<2)return [];
 if(o.task==='diminutive'||o.task==='tool-action')return ['prompt','response'];
 if(o.task==='stressed-vowel')return ['sorting','transformations'].includes(o.game)?['prompt']:['response'];
 if(o.task==='riddles')return ['response'];
 const reversible=o.task==='translation'||!!exerciseRelationTypes[o.task];
 return [reversible&&exerciseReversed(o)?'response':'prompt'];
}

/** Existing persistence keys remain the generator's input contract. */
export function exerciseChoiceFormats(o:ExerciseOptions):readonly FormatId[]{
 return !exerciseVariableFaces(o).length?[]:o.task==='comparison'?['number','quantity']:exercisePresentations(o);
}
export function exerciseChoiceFormat(o:ExerciseOptions):FormatId|undefined{
 return o.task==='comparison'?(o.quantityPictures?'quantity':'number'):resolveExercisePresentation(o);
}
export function withExerciseChoiceFormat(o:ExerciseOptions,id:FormatId):ExerciseOptions{
 if(!exerciseChoiceFormats(o).includes(id))return o;
 if(o.task==='comparison')return {...o,quantityPictures:id==='quantity'};
 return id==='word'||id==='image'?{...o,presentation:id}:o;
}
