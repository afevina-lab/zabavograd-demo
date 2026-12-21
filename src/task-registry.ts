import type {ExerciseTask,Mechanic,ExerciseOptions} from './exercise-types.ts';
const pair:Mechanic[]=['memory','matching','transformations'];
const binaryClassify:Mechanic[]=['matching','sorting','transformations','conveyor'];
const task=(id:string,module:string,category:string,title:string,games:Mechanic[],requires:string[]=[],status:ExerciseTask['status']='available'):ExerciseTask=>({id,module,category,title,games,requires,status,materialParameters:['categoryPaths','sourceId'],assignmentParameters:['target','sound','level','limit','reverse'],displayParameters:['presentation','captions','quantityPictures','heterogeneous'],presentations:['one-many','speech-count','whose-trace','first-sound','last-sound','same-first','same-last'].includes(id)?['image']:['word','image'],answerCheck:'explicit-target'});
/** One stable task ID; topics are material parameters, and games are compatibility. */
export const exerciseTasks:ExerciseTask[]=[
 task('sound-analysis','Фонематические процессы','Звуковой анализ','Звуковой анализ',['matching','sorting','transformations'],['phonemes']),
 task('sound-count','Фонематические процессы','Звуковой анализ','Количество звуков',['matching','sorting','transformations','conveyor'],['phonemes']),
 task('syllable-count','Грамота','Слоговой анализ','Количество слогов',['matching','sorting','transformations','conveyor'],['syllables']),
 task('syllable-schema','Грамота','Слоговой анализ','Схема слогов и ударения',['matching','sorting','transformations'],['syllables']),
 task('stressed-vowel','Грамота','Ударение','Ударный гласный — слово',[...pair,'sorting'],['stress']),
 task('first-sound','Фонематические процессы','Звуки слова','Определение первого звука',['conveyor'],['phonemes']),
 task('last-sound','Фонематические процессы','Звуки слова','Определение последнего звука',['conveyor'],['phonemes']),
 task('same-first','Фонематические процессы','Звуки слова','Подбор слов с одинаковым первым звуком',pair,['phonemes']),
 task('same-last','Фонематические процессы','Звуки слова','Подбор слов с одинаковым последним звуком',pair,['phonemes']),
 task('vowel-consonant','Фонематические процессы','Классификация звуков','Гласный или согласный',binaryClassify,['phonemes']),
 task('hard-soft','Фонематические процессы','Дифференциация','Твёрдый или мягкий',binaryClassify,['phonemes']),
 task('voiced-voiceless','Фонематические процессы','Дифференциация','Звонкий или глухой',binaryClassify,['phonemes']),
 task('sound-presence','Фонематические процессы','Дифференциация','Есть звук — нет звука',binaryClassify,['phonemes']),
 task('one-many','Речь','Словоизменение','Один — много',pair,['plural','images']),
 task('diminutive','Речь','Словообразование','Назови ласково',pair,['diminutive','images']),
 task('gender','Речь','Словоизменение','Род и число',['sorting','transformations','conveyor'],['gender']),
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
 task('riddles','Речь','Лексические отношения','Загадки',['matching','transformations'],['riddles']),
 task('made-of','Речь','Лексические отношения','Из чего сделано',[...pair,'sorting'],['made_of']),
 task('object-action','Речь','Лексические отношения','Кто что делает',[...pair,'sorting'],['typically_does']),
 task('tool-action','Речь','Лексические отношения','Чем выполняют действие',[...pair,'sorting'],['purpose_of']),
 task('cases','Речь','Словоизменение','Употребление падежных форм',['matching','transformations'],['government','inflections']),
 task('synonyms','Речь','Значения слов','Синонимы',pair,['synonym']),
 task('antonyms','Речь','Значения слов','Антонимы',pair,['antonym']),
 task('speech-count','Речь','Словоизменение','Посчитай',['transformations'],['count_forms','gender','images']),
 task('composition','Математика','Числа','Состав числа',['matching','transformations','conveyor']),
 task('number-quantity','Математика','Числа','Число — количество',[...pair,'sorting'],['images']),
 task('neighbors','Математика','Числа','Соседи числа',['matching','transformations']),
 task('comparison','Математика','Сравнение','Больше — меньше — равно',['sorting','conveyor','transformations']),
 task('parity','Математика','Числа','Чётные и нечётные',['sorting','conveyor']),
 task('figure-name','Математика','Форма','Фигура — название',[...pair,'sorting']),
 task('object-shape','Математика','Форма','Форма предмета — фигура',[...pair,'sorting'],['pictured_shape']),
 task('translation','Иностранные языки','Лексика','Перевод слов',pair,['translation']),
 ...['schema-coloring','adjective-agreement','verb-forms','ordinal-count','number-sequence'].map(id=>task(id,'Резерв','Запланировано',id,[],[],'disabled')),
];
export const taskById=(id:string)=>exerciseTasks.find(t=>t.id===id);
export const isBinaryGame=(game:Mechanic)=>game==='conveyor'||game==='maze';
/** These rules classify only explicit, calculated answers; absence of a lexical fact is not a negative. */
export const isTargetClassification=(id:string)=>['sound-count','syllable-count','first-sound','last-sound','vowel-consonant','hard-soft','voiced-voiceless','gender','parity'].includes(id);
export function compatibleTask(id:string,game:Mechanic){const task=taskById(id);return task?.status==='available'&&task.games.includes(game==='maze'?'conveyor':game);}
export const learningModes=[['any','Без темы'],['lexical','Лексика'],['automation','Звуки'],['reading','Чтение'],['structure','Слоговая структура'],['math','Математика'],['exercise','Учебные упражнения'],['saved','Мои наборы']] as const;

/** A yes/no game must state the condition that actually drives its check. */
export function exerciseRuleTitle(o?:ExerciseOptions):string{
 if(!o)return 'Упражнение';
 const sound=o.sound?.toUpperCase();
 if(o.task==='sound-presence'&&sound)return 'Есть ли звук ['+sound+']'+(o.place&&isBinaryGame(o.game)?' '+({start:'в начале',middle:'в середине',end:'в конце'}[o.place])+' слова':'')+'?';
 if(o.task==='composition')return 'Состав числа '+(o.limit??7);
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
