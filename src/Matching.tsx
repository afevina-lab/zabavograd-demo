import {useFreshRound} from './useFreshRound.tsx';
import {useState} from 'react';
import {CaptionText} from './visual/primitives/CaptionText.tsx';
import {RoundProgress} from './visual/compositions/RoundStatus.tsx';
import {GameScreen,GameStage} from './design-system/GameShell.tsx';
import { surfaceForWord } from "./visual/primitives/cardSurface.ts";
import { FitCopy } from "./visual/primitives/FitCopy.tsx";
import { taskById } from "./task-registry.ts";
import { ExerciseFace } from "./ExerciseFace.tsx";
import { FittedGrid } from "./visual/games/FittedGrid.tsx";
import { MatchingGroup } from "./visual/games/MatchingGroup.tsx";
import { CardSlot } from "./visual/primitives/CardSlot.tsx";
import { MatchingBank } from "./visual/games/MatchingBank.tsx";
import { IconButton } from "./visual/primitives/Buttons.tsx";
import { MatchingLayout } from "./visual/games/MatchingLayout.tsx";
import { CardButton, CardSurface } from "./visual/primitives/Card.tsx";
import { GameDialog } from "./design-system/GameDialog.tsx";
import { readingLabel } from "./reading.ts";
import {checkMatching, type MatchElement } from "./matching.ts";
import { CardArtwork } from "./CardArtwork.tsx";
import {formatLabel} from './settings/format-registry.ts';
import {isDerivedFormat} from './derived-formats.ts';
import { DerivedArtwork } from "./design-system/DerivedArtwork.tsx";
import { GameToolbar } from "./GameToolbar.tsx";
import {useMatchingController} from './game-controllers/MatchingController.tsx';
import {GameSettings} from './settings/GameSettings.tsx';
export function Matching(){
const controller=useMatchingController();
const riddles=controller.learning.exercise?.task==='riddles';
const pictureBank=controller.bank.some(e=>e.word.exercise?.response.kind==='image');
const [cardUnit,setCardUnit]=useState(0);
const {errorIds,roundPlan,words,error,families,familyError,learning,setLearning,filters,setFilters,theme,setTheme,mode,setMode,size,setSize,count,setCount,manual,setManual,session,setSession,bank,setBank,placements,setPlacements,selected,setSelected,message,setMessage,paused,setPaused,checkMode,setCheckMode,verdict,setVerdict,finished,setFinished,captions,setCaptions,limits,drag,displayMode,setDisplayMode,groupDialog,available,kind,captionMode,visualWords,prepared,busy,shuffleKey,setShuffleKey,chosenGroups,setChosenGroups,familyCandidates,familyAvailable,candidates,displayCandidates,selectedGroups,groups,maxCount,setupError,placed,remaining,complete,loadRound,start,place,check,retry,remove,resize}=controller;
 const fresh=useFreshRound(()=>{if(kind)prepared.shuffle();else{setChosenGroups(null);setShuffleKey(k=>k+1)}},start,prepared.busy);

function artwork(e:MatchElement,size=132){if(e.word.exercise)return <ExerciseFace word={e.word}/>;const image=e.appearance==='word'?undefined:e.word.variants?.[0];return <>{image?(isDerivedFormat(e.appearance)?<DerivedArtwork image={image} kind={e.appearance}/>:<CardArtwork image={image} label={e.word.label}/>):<FitCopy game>{readingLabel(e.word.label,learning)}</FitCopy>}{captions&&displayMode==='image-image'&&!kind&&image&&e.appearance==='original'&&<small><CaptionText>{readingLabel(e.word.label,learning)}</CaptionText></small>}</>;}
function card(e:MatchElement,isPlaced=false,size=132,cardWidth=size,cardHeight=size){return <CardButton surface={surfaceForWord(e.word,e.appearance!=='word')} feedback={verdict[e.id]===false?"wrong":verdict[e.id]===true?"correct":"idle"} style={{width:isPlaced?cardWidth:(e.appearance==='word'?'100%':size),height:isPlaced?cardHeight:(e.appearance==='word'&&!pictureBank?size/4:size)}} type="button" key={e.id} aria-pressed={selected===e.id} data-match-card={e.id} disabled={paused||finished||!!limits.lost} className={'matching-card '+(e.appearance==='word'?'matching-word-card ':'')+(selected===e.id?'chosen ':'')+(verdict[e.id]===false?'verdict-bad':verdict[e.id]===true?'verdict-good':'')} aria-label={isDerivedFormat(e.appearance)?formatLabel(e.appearance):e.word.label} onClick={()=>{if(drag.suppressClick())return;if(isPlaced)remove(e.id);else setSelected(e.id)}} onPointerDown={event=>{if(!isPlaced)drag.begin(event,'[data-match-group]',target=>place(e.id,target.dataset.matchGroup!));}}>{artwork(e,size)}</CardButton>;}
return <GameScreen theme={theme} active={session.length>0} >
 {roundPlan.confirmation}{!session.length?<GameSettings game="matching" context={controller}/>:<section className="v-play-area play-area"><GameToolbar tip={'Выбери одно задание. Сравни с ним варианты по очереди и найди пару.'} help={!paused&&!finished&&!limits.lost?{...limits.help,quantity:controller.quantity,
 captions:displayMode==='image-image'&&!kind&&learning.mode!=='math'&&learning.mode!=='exercise'?{enabled:captions,toggle:()=>setCaptions(v=>!v)}:undefined}:undefined} task={learning.mode==='exercise'?(taskById(learning.exercise?.task||'')?.title||'Упражнение'):learning.mode==='math'?'Реши и соотнеси':learning.mode==='reading'?'Прочитай и соотнеси':'Найди пару'}
 pause={<IconButton size="toolbar" label={paused?'Продолжить':'Пауза'} icon={paused?'Play':'Pause'} className="icon-button toolbar-pause"  onClick={()=>setPaused(v=>!v)}/>}
 status={<><RoundProgress value={placed.size} total={bank.length}/>{limits.status}</>}
 />
 <GameStage runtime={controller.runtime} theme={theme}  className={'matching-stage '+(captionMode?'matching-stage-caption ':'')+(displayMode==='image-word'?'matching-bank-words':'')}>{(paused||finished&&roundPlan.isLast||limits.lost)&&<GameDialog stars={limits.lost?limits.stars(Math.min(Object.values(checkMatching(session,placements)).filter(Boolean).length,bank.length-errorIds.current.size),bank.length):finished?roundPlan.award:undefined} onNew={fresh} onRepeat={()=>roundPlan.repeat(loadRound)} title={limits.lost||(finished?(roundPlan.count>1?'Игра завершена':message):'Пауза')} onContinue={paused&&!finished&&!limits.lost?()=>setPaused(false):undefined} onSettings={()=>{setSession([]);setMessage('')}}/>}<MatchingLayout count={session.length} longest={Math.max(1,...session.flatMap(g=>g.elements.map(e=>e.word.label.length)))} onCardSize={setCardUnit} wordBank={!pictureBank&&(displayMode==='image-word'||displayMode==='word-word')} groups={<><FittedGrid groups items={session} label="Группы соотнесения" render={(g,_index,_total,groupWidth,_size,groupHeight)=>{
  const anchor=g.elements[0], responses=g.elements.slice(1), wordAnchor=anchor.appearance==='word';
  const wordResponses=responses.every(e=>e.appearance==='word'), columns=wordResponses?1:Math.min(2,responses.length);
  const rows=Math.ceil(responses.length/columns), gap=8;
  const size=Math.max(1,Math.min((groupWidth-16-gap*(columns-1))/columns,(groupHeight-16-gap*rows)/(rows+1)));
  const allWords=wordAnchor&&wordResponses;
  const cardWidth=riddles?Math.max(1,groupWidth-16):allWords?Math.max(1,Math.min(240,groupWidth-16)):size;
  const cardHeight=riddles?Math.max(1,(groupHeight-gap-16)*.55):allWords?Math.max(1,Math.min(48,(groupHeight-16-gap*rows)/(rows+1))):size;
  const responseHeight=riddles?Math.min(cardWidth,Math.max(1,groupHeight-gap-16-cardHeight)):cardHeight;
  const responseWidth=riddles&&pictureBank?responseHeight:cardWidth;
  return <MatchingGroup captionPosition={captionMode?(displayMode==="word-image"?"above":"below"):undefined} className={'matching-group '+(captionMode?'matching-group-caption '+(displayMode==='word-image'?'caption-above':'caption-below'):'')} key={g.id} data-match-group={g.id}>
   <CardSurface surface={surfaceForWord(anchor.word,!wordAnchor)} data-compact={!!placements[g.id]?.length} data-appearance={anchor.appearance} className="matching-anchor" style={{width:cardWidth,height:cardHeight}}>{artwork(anchor,size)}</CardSurface>
   <div className="matching-response-slots" style={{gridTemplateColumns:'repeat('+columns+',minmax(0,1fr))',gap,width:columns*responseWidth+gap*(columns-1)}}>
    {responses.map((_,i)=>{const id=placements[g.id]?.[i], response=id?bank.find(e=>e.id===id):undefined;return <div key={i} className="matching-response-slot">{response?card(response,true,size,responseWidth,responseHeight):<CardSlot style={{width:responseWidth,height:responseHeight,minWidth:0,minHeight:0}} aria-label={'Поместить под '+anchor.word.label} disabled={!selected||paused||finished||!!limits.lost} onClick={()=>selected&&place(selected,g.id)}>+</CardSlot>}</div>})}
   </div>
  </MatchingGroup>
 }}/></>} bank={<> {!finished&&<MatchingBank><FittedGrid items={bank} preferred={(cardUnit||280)*(!pictureBank&&bank.every(e=>e.appearance==='word')?4:1)} aspectRatio={!pictureBank&&bank.every(e=>e.appearance==='word')?4:1} label="Банк карточек" render={(e,index,total,width,size)=>placed.has(e.id)?<span aria-hidden="true"/>:card(e,false,size)}/></MatchingBank>}
 </>} actions={<> {!paused&&!finished&&!limits.lost&&message&&<p role="status">{message}</p>}{checkMode!=='instant'&&!finished&&<button className="v-control-button v-button v-button--primary primary" disabled={!complete||paused||!!limits.lost||Object.keys(verdict).length>0} onClick={check}>Проверить</button>}{checkMode==='correct'&&Object.values(verdict).some(v=>!v)&&<button className="v-control-button v-button v-button--primary primary" disabled={paused} onClick={retry}>Вернуть ошибки в банк</button>}
</>}/></GameStage></section>}
 </GameScreen>;
}


