/** Project the detailed library taxonomy into teaching topics. Canonical memberships are
 * retained in presets; this module never changes the dictionary or semantic relations. */
const internalRoots=new Set(['Расширенный словарь','Обобщающие понятия','Математические представления','Наречия','Служебные слова','Местоимения']);
const internalParts=new Set(['Вспомогательные','Детёныши','Самцы','Самки','Жилища животных','Части тела животных','Части предметов','Части посуды','Части мебели','Части транспорта','Части одежды','Части дверей и окон','Части дома','Части растений','Части инструментов','Части и механизмы','Корм животных','Места содержания животных','Покровы животных','Продукты животного происхождения','Следы животных','Крепёжные и вспомогательные материалы']);
export function vocabularyTopic(path:string):'subjects'|'actions'|'attributes'|'internal'{
 const root=path.split('/')[0];
 return root==='Действия'?'actions':root==='Признаки'?'attributes':internalRoots.has(root)?'internal':'subjects';
}
export function publicTopicPath(path:string):string|null{
 const parts=path.split('/'),root=parts[0],kind=vocabularyTopic(path);
 if(kind==='internal'||parts.some(p=>internalParts.has(p)))return null;
 if(root==='Общество и окружающая среда'&&parts[1]==='Безопасность')return null;
 // Food and botanical memberships are independent. Never merge the edible
 // food category with every member of a botanical category.
 if(kind==='actions'||kind==='attributes')return parts.slice(0,3).join('/');
 if(root==='Человек'&&parts[1]==='Люди'&&parts[2]==='Семья')return 'Человек/Семья';
 if(root==='Человек'&&['Люди','Части тела'].includes(parts[1]))return parts.slice(0,2).join('/');
 if(root==='Человек'&&parts[1]==='Профессии')return root+'/Профессии/'+(['Музыканты','Спортсмены'].includes(parts[2])?parts[2]:'Основные');
 if(root==='Игры, творчество и увлечения'){
  if(['Сказочные персонажи и предметы','Игровые понятия','Спортивные занятия'].includes(parts[1]))return null;
  if(['Рыбалка и принадлежности','Рыбалка'].includes(parts[1]))return root+'/Увлечения/Рыбалка';
  if(['Шитьё и рукоделие','Рукоделие','Шитьё','Вязание','Вышивание'].includes(parts[1]))return root+'/Увлечения/Рукоделие';
  if(parts[1]==='Увлечения'&&['Шитьё','Вязание','Вышивание','Рукоделие'].includes(parts[2]))return root+'/Увлечения/Рукоделие';
  if(parts[1]==='Увлечения')return parts.slice(0,3).join('/');
 }
 if(root==='Животный мир'&&parts[1]==='Птицы'&&parts[2]==='Другие')return parts.slice(0,2).join('/');
 if(root==='Животный мир'&&parts[1]==='Птицы'&&parts[2]==='Птенцы домашних птиц')return null;
 if(root==='Дом и быт'&&parts[1]==='Интерьер и украшения')return root+'/Предметы домашнего обихода';
 if(root==='Еда и напитки'&&parts[1]==='Прочие продукты')return root;
 if(['Еда и напитки','Растительный мир и грибы'].includes(root)&&['Фрукты','Ягоды'].includes(parts[1])&&parts[2]==='Бахчевые')return parts.slice(0,3).join('/');
 // Preserve familiar pedagogical subgroups; collapse technical storage detail.
 const detailed=['Животный мир','Животные'].includes(root)||root==='Человек'&&parts[1]==='Одежда, обувь и аксессуары'||root==='Растительный мир и грибы'&&parts[1]==='Ягоды'||root==='Общество и окружающая среда'&&['Транспорт и специальная техника','Город и село','Страны'].includes(parts[1])||root==='Дом и быт'&&parts[1]==='Посуда и кухонные принадлежности'||root==='Время и календарь'&&parts[1]==='Времена года';
 return parts.slice(0,detailed?3:2).join('/');
}
export function worldTopic(path:string):boolean{return vocabularyTopic(path)==='subjects'&&publicTopicPath(path)!==null;}
export function topicDisplayTitle(path:string):string{
 const title=path.split('/').at(-1)||path;
 return ({'Животный мир':'Животные','Зимующие и оседлые':'Зимующие птицы','Посуда и кухонные принадлежности':'Посуда','Транспорт и специальная техника':'Транспорт и техника','Учёба и образование':'Детский сад и школа','Одежда, обувь и аксессуары':'Одежда, обувь, головные уборы и аксессуары','Сельская местность':'Село','Общество и окружающая среда':'Социальный мир','Торговля и покупки':'Магазин и покупки','Выпечка':'Хлебобулочные изделия и выпечка','Природа и окружающий мир':'Неживая природа'} as Record<string,string>)[title]||title;
}

/** New UI selections list exact source leaves; legacy saved parents retain prefix matching. */
export function mostSpecificCategories(paths:readonly string[]):string[]{
 const unique=[...new Set(paths)];
 return unique.filter(p=>!unique.some(other=>other!==p&&other.startsWith(p+'/')));
}
export function matchesTopicSelection(categories:readonly string[]|undefined,selected:readonly string[],exact=false):boolean{
 if(exact)return mostSpecificCategories(categories||[]).some(p=>selected.includes(p));
 return (categories||[]).some(p=>selected.some(c=>p===c||p.startsWith(c+'/')));
}
export function isDefaultOffTopic(path:string):boolean{
 return path.split('/').some(part=>part==='Аксессуары'||part==='Бахчевые');
}
export function defaultTopicMembers(node:string,members:readonly string[]):string[]{
 return isDefaultOffTopic(node)?[...members]:members.filter(path=>!isDefaultOffTopic(path));
}
