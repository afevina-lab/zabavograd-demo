const vowels='аэоуыиеёюя',consonants='бвгджзйклмнпрстфхцчшщ';
export function readingPhenomena(label:string,tokens:string[]|null|undefined){
 if(!tokens?.length)return null;
 const letters=[...label.toLocaleLowerCase('ru').replace(/\u0301/g,'')],sounds=tokens.map(s=>s.replace(/[’']/g,''));
 const written=letters.filter(c=>vowels.includes(c)),spoken=sounds.filter(c=>'аэоуыи'.includes(c));
 const base:Record<string,string>={е:'э',ё:'о',ю:'у',я:'а'};
 const reduction=written.length!==spoken.length||written.some((c,i)=>'оея'.includes(c)&&(base[c]||c)!==spoken[i]);
 const extraY=letters.filter((c,i)=>'еёюя'.includes(c)&&(i===0||vowels.includes(letters[i-1])||'ьъ'.includes(letters[i-1]))).length;
 let remainingY=extraY;
 const actual=sounds.filter(c=>consonants.includes(c)).filter(c=>{if(c==='й'&&remainingY){remainingY--;return false;}return true;});
 const expected=letters.filter(c=>consonants.includes(c));
 const pairs=['бп','вф','гк','дт','жш','зс'];
 const consonantChange=actual.length<expected.length||expected.length===actual.length&&expected.some((c,i)=>c!==actual[i]&&pairs.some(p=>p.includes(c)&&p.includes(actual[i])));
 return {vowelReduction:reduction,consonantChange};
}
