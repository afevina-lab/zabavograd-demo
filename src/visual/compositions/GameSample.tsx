import type {ReactNode} from 'react';
import {CaptionText} from '../primitives/CaptionText.tsx';
import {BackMark,backColor} from '../primitives/BackMark.tsx';
import {FitCopy} from '../primitives/FitCopy.tsx';
import {SamplePicker,fixedExerciseFaceViews,type ViewOption} from './SamplePicker.tsx';
import {readingLabel} from '../../reading.ts';
import {useSettingsAlbum} from '../../settings/SettingsAlbumContext.tsx';
import type {Word} from '../../material-types.ts';
import {CardSurface} from '../primitives/Card.tsx';
import {CardArtwork} from '../../CardArtwork.tsx';
import {isDerivedFormat} from '../../derived-formats.ts';
import {DerivedArtwork} from '../../design-system/DerivedArtwork.tsx';
import {ExerciseFace} from '../../ExerciseFace.tsx';

type Props={renderFace?:(word:Word,second:boolean)=>ReactNode;boardOptions?:ViewOption[];boardChoices?:ViewOption[];navigationOptions?:ViewOption[];exerciseOptions?:ViewOption[];exerciseFaceOptions?:(word:Word|undefined,answer:boolean)=>ViewOption[]|undefined;centerOptions?:ViewOption[];backOptions?:ViewOption[];backStyle?:'numbers'|'colors'|'shapes';wordOnLeft?:boolean;options?:ViewOption[];cells?:{word?:Word|null;text:string}[];game:string;words:Word[];mode:string;caption?:boolean;toggle?:()=>void;navigation?:string;columns?:number;rows?:number;speed?:string;text?:string;answer?:string|null};
export function GameSample({renderFace,boardOptions,boardChoices,navigationOptions,exerciseOptions,exerciseFaceOptions,centerOptions,backOptions,backStyle,wordOnLeft,options,cells,game,words,mode,caption,toggle,navigation,columns,rows,speed,text,answer}:Props){
 const first=words[0],learning=useSettingsAlbum()?.learning;
 const label=(w:Word)=>learning?readingLabel(w.label,learning):w.label;
 function face(w:Word,kind:string,second=false){
  if(renderFace)return renderFace(w,second);
  const image=w.variants?.[0];
  if(w.exercise)return <div className="v-sample-exercise"><ExerciseFace word={w} answer={second&&game!=='matching'}/></div>;
  if(!image||kind==='word'||kind==='words'||kind==='math'||kind==='number')return <strong><FitCopy game>{second&&game!=='matching'?answer||w.answer||label(w):label(w)}</FitCopy></strong>;
  if(isDerivedFormat(kind))return <DerivedArtwork image={image} kind={kind}/>;
  const editable=!columns&&toggle&&(game!=='memory'||!second);
  return <><CardArtwork image={image} label={w.label}/>
   {editable?<button type="button" className="v-sample-caption" aria-pressed={!!caption}
    aria-label={caption?'Убрать подпись':'Добавить подпись'} title={caption?label(w):'Добавить подпись'}
    onClick={e=>{e.preventDefault();e.stopPropagation();toggle()}}>{caption?<CaptionText>{label(w)}</CaptionText>:'+ подпись'}</button>
    :columns&&caption?<small><FitCopy game>{label(w)}</FitCopy></small>:caption&&<small><CaptionText>{label(w)}</CaptionText></small>}</>;
 }
 const paired=!['sorting','conveyor','maze','sudoku'].includes(game);
 const picker=(name:string,choices=options,displayWord=first,answerFace=false)=>{
  if(name!=='Рубашка карточки'){
   const perFace=exerciseFaceOptions?.(displayWord,answerFace);
   if(perFace?.length)return <SamplePicker name={name} options={perFace}/>;
   if(exerciseOptions?.length)return <SamplePicker name="Материал задания" options={game==='sorting'&&options?[...options,...exerciseOptions.map((o,i)=>({...o,divider:i===0||o.divider}))]:exerciseOptions}/>;
  }
  const available=choices??(name!=='Рубашка карточки'?fixedExerciseFaceViews(displayWord,answerFace):undefined);
  return available?.length?<SamplePicker options={available} name={name}/>:null;
 };
 if(!first&&!cells?.length&&!columns&&(exerciseFaceOptions||exerciseOptions?.length||options?.length||centerOptions?.length))return <div className="v-sample" data-sample={game}><CardSurface className="v-sample-face">{picker(game==='memory'?'Парная карточка':game==='matching'?'Опорная карточка':'Вид первой карточки')}Нет материала</CardSurface>{paired&&(exerciseFaceOptions||centerOptions?.length)?<CardSurface className="v-sample-face">{picker(game==='memory'?'Основная карточка':'Вид второй карточки',centerOptions,undefined,true)}Нет материала</CardSurface>:null}</div>;
 if(!first&&!cells?.length&&!columns)return <div className="v-sample">{text||'Выберите учебный материал'}</div>;
 const example=cells?.slice(1).find(item=>item.word)??cells?.[1];
 function clue(index:number){
  if(game!=='sudoku'||!columns||words.length<columns)return null;
  const row=Math.floor(index/columns),column=index%columns;
  if((row*3+column*5)%7>=3)return null;
  const block=columns===4?2:columns===6?2:columns===9?3:1;
  return face(words[(column+row%block*(columns/block)+Math.floor(row/block))%columns],mode);
 }
 const [a,b]=mode.split('-'),memory=game==='memory',swap=memory&&(a==='image'||mode==='word-image'&&wordOnLeft===false);
 return <div className="v-sample" data-exercise={first?.exercise?.task} data-sample={game} data-speed={speed}>
 {columns&&rows?<><div className="v-cell-board"><div className="v-cell-grid" style={{gridTemplateColumns:'repeat('+columns+',1fr)',aspectRatio:columns+'/'+rows}}>
 {Array.from({length:columns*rows},(_,i)=><div key={i}>{clue(i)}</div>)}</div>{(boardOptions?.length||boardChoices?.length)?<div className="v-board-picker"><SamplePicker name="Размер поля" options={[...boardOptions??[],...(boardChoices??[]).map((o,i)=>({...o,divider:i===0}))]}/></div>:null}</div><div className="v-cell-example">{picker("Вид карточки",toggle&&options?[...options,{divider:true,label:"Подписи",selected:!!caption,choose:toggle}]:options,example?.word??first)}{example?.word?face(example.word,mode):example?.text||(first?face(first,mode):null)}{navigation&&<span className="v-route-example">{navigation}{navigationOptions?.length?<SamplePicker name="Обозначение направления" options={navigationOptions}/>:null}</span>}</div></>:
 <><CardSurface className="v-sample-face">{picker(memory?"Парная карточка":game==='matching'?'Опорная карточка':"Вид первой карточки",options,first,swap)}{face(first,swap?b:a,swap)}</CardSurface>
 {!memory&&!['sorting','conveyor'].includes(game)&&<span className="v-pair-arrow">{game==='matching'?'↔':'→'}</span>}
 {!['sorting','conveyor'].includes(game)&&<CardSurface className="v-sample-face">{picker(memory?"Основная карточка":"Вид второй карточки",memory||game==='matching'||game==='transformations'?centerOptions:options,game==='matching'?words[1]||first:first,game!=='matching'&&(!memory||mode==='word-word'))}{face(game==='matching'?words[1]||first:first,swap?a:b,!memory||mode==='word-word')}</CardSurface>}
 {memory&&<CardSurface className="v-sample-back" backColor={backStyle==='colors'?backColor():undefined} back>{picker('Рубашка карточки',backOptions)}{backStyle==='shapes'?<BackMark/>:backStyle==='colors'?null:1}</CardSurface>}</>}

 </div>
}
