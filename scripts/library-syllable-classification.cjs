'use strict';
// The approved extended taxonomy is not the historical numeric Markova filter.
const taxonomy=require('../outputs/library-syllable-structure.json');
const vowels=new Set('аоуыэи'),consonants=new Set([...('бвгдзклмнпрстфх'.split('').flatMap(s=>[s,s+"'"])),'ж','ш','ц','ч',"ч'",'щ',"щ'",'й',"й'"]);
const levels=Object.fromEntries(Object.entries(taxonomy.levels).flatMap(([level,codes])=>codes.map(c=>[c,level])));
function classify(tokens){
 if(!Array.isArray(tokens)||!tokens.length||tokens.some(t=>!vowels.has(t)&&!consonants.has(t)))return null;
 const n=tokens.filter(t=>vowels.has(t)).length;if(!n)return null;
 const pattern=tokens.map(t=>vowels.has(t)?'V':'C').join('');
 const runs=[...pattern.matchAll(/C{2,}/g)],c=runs.length,max=Math.max(0,...runs.map(r=>r[0].length)),closed=pattern.endsWith('C'),first=runs[0]?.index===0,last=runs[0]&&runs[0].index+runs[0][0].length===pattern.length;
 let code=null;
 if(n===1){if(!c&&closed)code='3';else if(c===1&&max===2)code=first?'11':last?'12':null;else if(c===1&&max>=3&&closed)code='12.2';else if(c===2)code=max>=3?'12.3':'12.1';}
 else if(n===2){if(!c)code=closed?'4':'1';else if(c===1&&max===2)code=first?(closed?'6.1':'5.1'):last?'6.2':closed?'6':'5';else if(c===1)code='13.1';else if(c===2&&max===2)code='13';else code='13.2';}
 else if(n===3){if(!c)code=closed?'7':'2';else if(c===1)code=max>=3?'10.1':closed?'9':'8';else if(c===2&&max===2)code='10';else code='10.2';}
 else if(n===4){if(!c)code=closed?'14.1':'14';else code=c===1&&max===2?'14.2':'14.3';}
 else code=c?'15.1':'15';
 // Cases absent from the approved table (e.g. open monosyllables) stay explicitly unclassified.
 return code?{code,level:levels[code],syllable_count:n,clusters:runs.map(r=>({start:r.index,length:r[0].length})),closed_end:closed}:null;
}
const legacy={'1':1,'2':2,'3':3,'4':4,'5':5,'6':6,'7':7,'8':8,'9':9,'10':10,'11':11,'13':12,'14':13,'14.1':14,'14.2':14,'14.3':14};
function legacyType(code){return legacy[code]??null;}
module.exports={classify,legacyType,levels};
