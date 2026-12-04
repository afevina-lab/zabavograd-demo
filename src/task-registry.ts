import type {ExerciseTask,Mechanic} from './exercise-types.ts';
const pair:Mechanic[]=['memory','matching','transformations'],classify:Mechanic[]=['matching','sorting'];
const task=(id:string,module:string,category:string,title:string,games:Mechanic[],requires:string[]=[],status:ExerciseTask['status']='available'):ExerciseTask=>({id,module,category,title,games,requires,status,materialParameters:['categoryPaths','sourceId'],assignmentParameters:['target','sound','level','limit','reverse'],displayParameters:['presentation','captions','quantityPictures','heterogeneous'],presentations:['one-many','speech-count','whose-trace'].includes(id)?['image']:['word','image'],answerCheck:'explicit-target'});
/** One stable task ID; topics are material parameters, and games are compatibility. */
export const exerciseTasks:ExerciseTask[]=[
 task('sound-analysis','Фонематические процессы','Звуковой анализ','Звуковой анализ',classify,['phonemes']),
 task('sound-count','Фонематические процессы','Звуковой анализ','Количество звуков',classify,['phonemes']),
 task('syllable-count','Грамота','Слоговой анализ','Количество слогов',['matching','sorting','transformations'],['syllables']),
 task('syllable-schema','Грамота','Слоговой анализ','Слоговая схема',classify,['syllables']),
 task('stressed-vowel','Грамота','Ударение','Ударный гласный — слово',[...pair,'sorting'],['stress']),
 task('first-sound','Фонематические процессы','Звуки слова','Первый звук',[...classify,'transformations'],['phonemes']),
 task('last-sound','Фонематические процессы','Звуки слова','Последний звук',[...classify,'transformations'],['phonemes']),
 task('same-first','Фонематические процессы','Звуки слова','Одинаковый первый звук',['matching'],['phonemes']),
 task('same-last','Фонематические процессы','Звуки слова','Одинаковый последний звук',['matching'],['phonemes']),
 task('vowel-consonant','Фонематические процессы','Классификация звуков','Гласный или согласный',['sorting'],['phonemes']),
 task('hard-soft','Фонематические процессы','Дифференциация','Твёрдый или мягкий',['sorting'],['phonemes']),
 task('voiced-voiceless','Фонематические процессы','Дифференциация','Звонкий или глухой',['sorting'],['phonemes']),
 task('sound-presence','Фонематические процессы','Дифференциация','Есть звук — нет звука',['sorting','conveyor'],['phonemes']),
 task('one-many','Речь','Словоизменение','Один — много',pair,['plural','images']),
 task('diminutive','Речь','Словообразование','Назови ласково',pair,['diminutive','images']),
 task('gender','Речь','Словоизменение','Род и число',['sorting','transformations'],['gender']),
 task('part-whole','Речь','Лексические отношения','Часть — целое',[...pair,'sorting'],['part_of']),
 task('whose-trace','Речь','Лексические отношения','Кто оставил след?',[...pair,'sorting'],['images','belongs_to']),
 task('dwelling','Речь','Лексические отношения','Кто где живёт',[...pair,'sorting'],['dwells_in']),
 task('nutrition','Речь','Лексические отношения','Кто чем питается',[...pair,'sorting'],['eats']),
 task('voice','Речь','Лексические отношения','Кто как голос подаёт',pair,['typical_voice','verb_form']),
 task('offspring','Речь','Лексические отношения','Кто чей детёныш',pair,['offspring']),
 task('produces','Речь','Лексические отношения','Кто что даёт',pair,['produces']),
 task('purpose','Речь','Лексические отношения','Что для чего',pair,['used_for']),
 task('source-product','Речь','Лексические отношения','Что из чего получают',[...pair,'sorting'],['made_from']),
 task('profession-tool','Речь','Лексические отношения','Кому что нужно',[...pair,'sorting'],['needs_tool']),
 task('property-object','Речь','Лексические отношения','Признак — предмет',[...pair,'sorting','conveyor'],['property']),
 task('synonyms','Речь','Значения слов','Синонимы',pair,['synonym']),
 task('antonyms','Речь','Значения слов','Антонимы',pair,['antonym']),
 task('speech-count','Речь','Словоизменение','Посчитай',['transformations'],['count_forms','gender','images']),
 task('composition','Математика','Числа','Состав числа',['matching','transformations','conveyor']),
 task('number-quantity','Математика','Числа','Число — количество',[...pair,'sorting'],['images']),
 task('neighbors','Математика','Числа','Соседи числа',['matching','transformations']),
 task('comparison','Математика','Сравнение','Больше — меньше — равно',['sorting','conveyor','transformations']),
 task('parity','Математика','Числа','Чётные и нечётные',['sorting']),
 task('figure-name','Математика','Форма','Фигура — название',[...pair,'sorting']),
 task('object-shape','Математика','Форма','Форма предмета — фигура',[...pair,'sorting'],['pictured_shape']),
 task('translation','Иностранные языки','Лексика','Перевод слов',pair,['translation']),
 ...['schema-coloring','cases','adjective-agreement','verb-forms','made-of','object-action','tool-action','ordinal-count','number-sequence'].map(id=>task(id,'Резерв','Запланировано',id,[],[],'disabled')),
];
export const taskById=(id:string)=>exerciseTasks.find(t=>t.id===id);
export function compatibleTask(id:string,game:Mechanic){const task=taskById(id);return task?.status==='available'&&task.games.includes(game);}
export const learningModes=[['any','Без темы'],['lexical','Лексика'],['automation','Звуки'],['reading','Чтение'],['structure','Слоговая структура'],['math','Математика'],['exercise','Учебные упражнения'],['saved','Мои наборы']] as const;
