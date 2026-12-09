/** Project the detailed library taxonomy into teaching topics. Canonical memberships are
 * retained in presets; this module never changes the dictionary or semantic relations. */
const internalRoots=new Set(['Расширенный словарь','Обобщающие понятия','Математические представления','Наречия']);
const internalParts=new Set(['Вспомогательные','Детёныши','Самцы','Самки','Жилища животных','Части тела животных','Части предметов','Части посуды','Части мебели','Части транспорта','Части одежды','Части дверей и окон','Части дома','Части растений','Части инструментов','Части и механизмы','Корм животных','Места содержания животных','Покровы животных','Продукты животного происхождения','Следы животных','Крепёжные и вспомогательные материалы']);
export function vocabularyTopic(path:string):'subjects'|'actions'|'attributes'|'internal'{
 const [root,group]=path.split('/');
 if(root==='Игры, творчество и увлечения'&&['Спортивные занятия','Спортивный инвентарь','Спорт'].includes(group))return 'internal';
 return root==='Действия'?'actions':root==='Признаки'?'attributes':internalRoots.has(root)?'internal':'subjects';
}
export function publicTopicPath(path:string):string|null{
 const parts=path.split('/'),root=parts[0],kind=vocabularyTopic(path);
 if(kind==='internal'||parts.some(p=>internalParts.has(p)))return null;
 if(root==='Общество и окружающая среда'&&parts[1]==='Безопасность')return null;
 // Food and botanical memberships are independent. Never merge the edible
 // food category with every member of a botanical category.
 if(kind==='actions'||kind==='attributes')return parts.slice(0,3).join('/');
 // Preserve familiar pedagogical subgroups; collapse technical storage detail.
 const detailed=['Животный мир','Животные'].includes(root)||root==='Человек'&&['Одежда, обувь и аксессуары','Люди','Части тела','Профессии'].includes(parts[1])||root==='Растительный мир и грибы'&&parts[1]==='Ягоды'||root==='Общество и окружающая среда'&&parts[1]==='Транспорт и специальная техника';
 return parts.slice(0,detailed?3:2).join('/');
}
export function worldTopic(path:string):boolean{return vocabularyTopic(path)==='subjects'&&publicTopicPath(path)!==null;}
export function topicDisplayTitle(path:string):string{
 const title=path.split('/').at(-1)||path;
 return ({'Животный мир':'Животные','Посуда и кухонные принадлежности':'Посуда','Транспорт и специальная техника':'Транспорт','Учёба и образование':'Школа','Природа и окружающий мир':'Неживая природа'} as Record<string,string>)[title]||title;
}
