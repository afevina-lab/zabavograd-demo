import {useFreshRound} from './useFreshRound.tsx';
import {useCallback,useLayoutEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';
import {mountScenePalette} from './phaser/mountScenePalette.ts';
import {displayText} from './exercise-generator.ts';
import {boardRectContains,matchingGroupLayout} from './phaser/boardGeometry.ts';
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
import { readingFace,readingLabel } from "./reading.ts";
import {checkMatching, type MatchElement } from "./matching.ts";
import { CardArtwork } from "./CardArtwork.tsx";
import {displayDescriptor,formatLabel,resolveExerciseFace} from './settings/format-registry.ts';
import {isDerivedFormat} from './derived-formats.ts';
import { DerivedArtwork } from "./design-system/DerivedArtwork.tsx";
import { GameToolbar } from "./GameToolbar.tsx";
import {useMatchingController} from './game-controllers/MatchingController.tsx';
import {GameSettings} from './settings/GameSettings.tsx';
function isTextFace(element:MatchElement){
 const face=resolveExerciseFace(element.word);
 return face?face.display.kind==='text':element.appearance==='word';
}
function matchingDropTarget(board:HTMLElement,x:number,y:number){
 const top=document.elementFromPoint(x,y);
 if(!top||!board.contains(top))return null;
 for(const group of board.querySelectorAll<HTMLElement>('[data-match-drop-ready]')){
  if(boardRectContains(group.getBoundingClientRect(),x,y))return group;
 }
 return null;
}
export function Matching(){
const controller=useMatchingController();
const root=useRef<HTMLDivElement>(null);
const riddles=controller.learning.exercise?.task==='riddles';
const pictureBank=controller.bank.some(e=>e.word.exercise?.response.kind==='image');
const [answerHeight,setAnswerHeight]=useState(0);
const wordBank=controller.bank.every(isTextFace);
const bankAspectRatio=wordBank?4:1;
const {errorIds,roundPlan,words,error,families,familyError,learning,setLearning,filters,setFilters,theme,setTheme,mode,setMode,size,setSize,count,setCount,manual,setManual,session,setSession,bank,setBank,placements,setPlacements,selected,setSelected,message,setMessage,paused,setPaused,checkMode,setCheckMode,verdict,setVerdict,finished,setFinished,captions,setCaptions,limits,drag,displayMode,setDisplayMode,groupDialog,available,kind,captionMode,visualWords,prepared,busy,shuffleKey,setShuffleKey,chosenGroups,setChosenGroups,familyCandidates,familyAvailable,candidates,displayCandidates,selectedGroups,groups,maxCount,setupError,placed,remaining,complete,loadRound,start,place,check,retry,remove,resize}=controller;
 const fresh=useFreshRound(()=>{if(kind)prepared.shuffle();else{setChosenGroups(null);setShuffleKey(k=>k+1)}},start,prepared.busy);
 const groupLayout=useCallback((group:(typeof session)[number],width:number,height:number)=>{
  const [anchor,...responses]=group.elements;
  return matchingGroupLayout(width,height,responses.length,isTextFace(anchor),responses.every(isTextFace),riddles,pictureBank);
 },[riddles,pictureBank]);
 const firstGroup=session[0];
 const setBankLimit=useCallback((width:number,height:number)=>{
  if(firstGroup)setAnswerHeight(groupLayout(firstGroup,width,height).responseHeight);
 },[firstGroup,groupLayout]);

const beginBankDrag=useCallback((event:ReactPointerEvent<HTMLDivElement>)=>{
 const hit=event.target;
 if(hit instanceof Element&&hit.closest('[data-match-card]'))return;
 const x=event.clientX,y=event.clientY;
 const source=Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-match-card][data-palette-card]')).find(button=>{
  const rect=button.getBoundingClientRect();
  return x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom;
 });
 if(!source)return;
 const board=source.closest<HTMLElement>('.v-matching-layout');
 const id=source.dataset.matchCard;
 if(board&&id)drag.begin(event,(px,py)=>matchingDropTarget(board,px,py),target=>place(id,target.dataset.matchGroup!),controller.runtime.beginCardDrag,undefined,source);
},[drag,place,controller.runtime]);
function artwork(e:MatchElement){if(e.word.exercise)return <ExerciseFace word={e.word}/>;if(learning.mode==='math'){
 const face=readingFace(e.word.label,learning,e.word);
 return <FitCopy game material={displayDescriptor(face)}>{face.text}</FitCopy>;
}const image=e.appearance==='word'?undefined:e.word.variants?.[0];return <>{image?(isDerivedFormat(e.appearance)?<DerivedArtwork image={image} kind={e.appearance}/>:<CardArtwork image={image} label={e.word.label}/>):<FitCopy game>{readingLabel(e.word.label,learning)}</FitCopy>}{captions&&displayMode==='image-image'&&!kind&&image&&e.appearance==='original'&&<small><CaptionText>{readingLabel(e.word.label,learning)}</CaptionText></small>}</>;}
function card(e:MatchElement,isPlaced=false){return <CardButton surface={surfaceForWord(e.word,e.appearance!=='word')} feedback={verdict[e.id]===false?"wrong":verdict[e.id]===true?"correct":"idle"} type="button" key={e.id} aria-pressed={selected===e.id} data-match-card={e.id} data-motion-id={e.id} data-palette-card data-palette-id={e.id} disabled={paused||finished||!!limits.lost} className={'matching-card '+(e.appearance==='word'?'matching-word-card ':'')+(selected===e.id?'chosen ':'')+(verdict[e.id]===false?'verdict-bad':verdict[e.id]===true?'verdict-good':'')} aria-label={isDerivedFormat(e.appearance)?formatLabel(e.appearance):e.word.label} onClick={()=>{if(drag.suppressClick())return;if(isPlaced)remove(e.id);else setSelected(e.id)}} onPointerDown={event=>{
  if(isPlaced)return;
  const board=event.currentTarget.closest<HTMLElement>('.v-matching-layout');
  if(board)drag.begin(event,(x,y)=>matchingDropTarget(board,x,y),target=>place(e.id,target.dataset.matchGroup!),controller.runtime.beginCardDrag);
 }} draggable={false}>{artwork(e)}</CardButton>;}
useLayoutEffect(()=>{
 if(!session.length)return;
 const elements=new Map(session.flatMap(group=>group.elements).map(element=>[element.id,element]));
 return mountScenePalette(controller.runtime,()=>root.current?.querySelector<HTMLElement>('.v-matching-layout'),slot=>{
  const text=slot.textContent?.trim()||'';
  if(slot.hasAttribute('data-palette-notice'))return {text,notice:true,static:true};
  if(slot.hasAttribute('data-palette-action'))return {text,action:true,material:true};
  if(slot.hasAttribute('data-palette-slot'))return {text,slot:true,static:true};
  const item=elements.get(slot.dataset.paletteId||'');
  if(!item)return {text,material:true,static:true};
  const {word,appearance}=item;
  const display=resolveExerciseFace(word)?.display??(learning.mode==='math'?readingFace(word.label,learning,word):undefined);
  const image=!display&&appearance!=='word'?word.variants?.[0]:undefined;
  const derived=isDerivedFormat(appearance);
  const caption=captions&&displayMode==='image-image'&&!kind&&image&&appearance==='original'?readingLabel(word.label,learning):undefined;
  const label=display?displayText(display):derived?formatLabel(appearance):readingLabel(word.label,learning);
  const source=derived?image?.derived?.[appearance]:undefined;
  return {text:label,display,image:derived&&!source?undefined:image,source,caption,material:true,static:slot.hasAttribute('data-palette-anchor')?true:undefined};
 },board=>Array.from(board.querySelectorAll<HTMLElement>('[data-match-group]')).flatMap(group=>{
  const slots=group.querySelector<HTMLElement>('.matching-response-slots');
  return slots?[{element:slots,heading:slots,text:'',hoverOnly:true,hoverTarget:group}]:[];
 }));
},[controller.runtime,session,bank,placements,selected,verdict,learning,displayMode,captions,kind,paused,finished,message,checkMode,limits.lost]);
return <GameScreen theme={theme} active={session.length>0} ref={root}>
 {roundPlan.confirmation}{!session.length?<GameSettings game="matching" context={controller}/>:<section className="v-play-area play-area"><GameToolbar tip={'Выбери одно задание. Сравни с ним варианты по очереди и найди пару.'} help={!paused&&!finished&&!limits.lost?{...limits.help,quantity:controller.quantity,
 captions:displayMode==='image-image'&&!kind&&learning.mode!=='math'&&learning.mode!=='exercise'?{enabled:captions,toggle:()=>setCaptions(v=>!v)}:undefined}:undefined} task={learning.mode==='exercise'?(taskById(learning.exercise?.task||'')?.title||'Упражнение'):learning.mode==='math'?'Реши и соотнеси':learning.mode==='reading'?'Прочитай и соотнеси':'Найди пару'}
 pause={<IconButton size="toolbar" label={paused?'Продолжить':'Пауза'} icon={paused?'Play':'Pause'} className="icon-button toolbar-pause"  onClick={()=>setPaused(v=>!v)}/>}
 status={<><RoundProgress value={placed.size} total={bank.length}/>{limits.status}</>}
 />
 <GameStage runtime={controller.runtime} theme={theme} phaserBackground celebrate={finished&&!limits.lost&&!Object.values(verdict).some(ok=>!ok)} className={'matching-stage '+(captionMode?'matching-stage-caption ':'')+(displayMode==='image-word'?'matching-bank-words':'')} overlay={(paused||finished&&roundPlan.isLast||limits.lost)&&<GameDialog stars={limits.lost?limits.stars(Math.min(Object.values(checkMatching(session,placements)).filter(Boolean).length,bank.length-errorIds.current.size),bank.length):finished?roundPlan.award:undefined} onNew={fresh} onRepeat={()=>roundPlan.repeat(loadRound)} title={limits.lost||(finished?(roundPlan.count>1?'Игра завершена':message):'Пауза')} onContinue={paused&&!finished&&!limits.lost?()=>setPaused(false):undefined} onSettings={()=>{setSession([]);setMessage('')}}/>}><MatchingLayout count={session.length} longest={Math.max(1,...session.flatMap(g=>g.elements.map(e=>e.word.label.length)))} runtime={controller.runtime} wordBank={wordBank} groups={<><FittedGrid runtime={controller.runtime} onCellSize={setBankLimit} groups items={session} label="Группы соотнесения" render={(g,_index,_total,groupWidth,_size,groupHeight)=>{
  const anchor=g.elements[0], responses=g.elements.slice(1), wordAnchor=anchor.appearance==='word';
  const {columns,gap,padding,sectionGap,anchorWidth,anchorHeight,responseGridWidth,responseHeight}=groupLayout(g,groupWidth,groupHeight);
  return <MatchingGroup captionPosition={captionMode?(displayMode==="word-image"?"above":"below"):undefined} className={'matching-group '+(captionMode?'matching-group-caption '+(displayMode==='word-image'?'caption-above':'caption-below'):'')} key={g.id} data-match-group={g.id} data-match-drop-ready={(placements[g.id]?.length??0)<responses.length||undefined} style={{padding,gap:sectionGap}}>
   <CardSurface surface={surfaceForWord(anchor.word,!wordAnchor)} data-palette-card data-palette-id={anchor.id} data-palette-anchor data-compact={!!placements[g.id]?.length} data-appearance={anchor.appearance} className="matching-anchor" style={{width:anchorWidth,height:anchorHeight}}>{artwork(anchor)}</CardSurface>
   <div className="matching-response-slots" style={{gridTemplateColumns:'repeat('+columns+',minmax(0,1fr))',gap,width:responseGridWidth}}>
    {responses.map((_,i)=>{const id=placements[g.id]?.[i], response=id?bank.find(e=>e.id===id):undefined;return <div key={i} className="matching-response-slot" style={{height:responseHeight}}>{response?card(response,true):<CardSlot data-palette-card data-palette-slot aria-label={'Поместить под '+anchor.word.label} disabled={!selected||paused||finished||!!limits.lost} onClick={()=>selected&&place(selected,g.id)}>+</CardSlot>}</div>})}
   </div>
  </MatchingGroup>
 }}/></>} bank={<> {!finished&&<MatchingBank><FittedGrid runtime={controller.runtime} items={bank} preferred={(answerHeight||280)*bankAspectRatio} aspectRatio={bankAspectRatio} label="Банк карточек" onPointerDownCapture={beginBankDrag} render={e=>placed.has(e.id)?<span aria-hidden="true"/>:card(e)}/></MatchingBank>}
 </>} actions={<> {!paused&&!finished&&!limits.lost&&message&&<p role="status" data-palette-notice>{message}</p>}{checkMode!=='instant'&&!finished&&<button className="v-control-button v-button v-button--primary primary" data-palette-action disabled={!complete||paused||!!limits.lost||Object.keys(verdict).length>0} onClick={check}>Проверить</button>}{checkMode==='correct'&&Object.values(verdict).some(v=>!v)&&<button className="v-control-button v-button v-button--primary primary" data-palette-action disabled={paused} onClick={retry}>Вернуть ошибки в банк</button>}
</>}/></GameStage></section>}
 </GameScreen>;
}


