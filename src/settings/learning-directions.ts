/** Pedagogical navigation, independent of the word-library tree and game mechanics.
 * Planned objectives are documented separately; only supported presets get selectable leaves. */
export const learningDirections=[
 'Раннее развитие','Окружающий мир','Развитие речи','Грамота и чтение',
 'Математика','Познавательное развитие','Русский язык','Иностранные языки'
] as const;
export const lexicalSection='Лексический строй речи';
export const grammarSection='Грамматический строй речи';
export const topicLearningTitle='Ознакомление и закрепление';
export const lexicalRelationIds=[
 'part-whole','whose-trace','dwelling','nutrition','voice','offspring','produces','purpose',
 'source-product','profession-tool','property-object','made-of','object-action','tool-action','riddles','synonyms','antonyms'
] as const;
export function isLexicalRelation(id:string):boolean{
 return (lexicalRelationIds as readonly string[]).includes(id);
}
