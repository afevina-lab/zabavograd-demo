import {places} from './pedagogy.ts';
export const conditionVocabulary=[
 {id:'sound',labels:['звук','звуки','звука','звуком']},
 {id:'letter',labels:['буква','буквы','букву','буквой']},
 {id:'position',labels:Object.values(places)},
 {id:'cluster',labels:['без стечения','со стечением']},
 {id:'structure',labels:['тип']},
 {id:'syllables',labels:['слог','слога','слогов']},
 {id:'range',labels:['до','от','в пределах']},
 {id:'answer',labels:['ответ','результат']},
 {id:'zero',labels:['без нуля']},
 {id:'tenTransition',labels:['переход через десяток','с переходом через десяток','без перехода через десяток']},
 {id:'mode',labels:['автоматизация','дифференциация','чтение','окружающий мир']},
 {id:'arithmetic',labels:['сложение','вычитание','умножение','деление']}
] as const;
export const conditionLabels=()=>conditionVocabulary.flatMap(c=>[...c.labels]);
