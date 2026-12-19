import {useState} from 'react';
import {DecisionDialog} from '../visual/compositions/DecisionDialog.tsx';
import {DialogActions as Actions} from '../visual/compositions/DialogActions.tsx';
import {DialogContent} from '../visual/compositions/DialogContent.tsx';
import {ScoreStars} from '../visual/primitives/ScoreStars.tsx';
export function DialogActions({onSettings,onContinue,onRepeat}:{onSettings:()=>void;onContinue?:()=>void;onRepeat?:()=>void}){
 return <Actions onSettings={onSettings} action={{kind:onContinue?'continue':'repeat',onClick:onContinue||onRepeat||onSettings}}/>;
}
export function GameDialog({title,onNew,onContinue,onSettings,onRepeat,description,stars}:{onNew?:()=>void;title:string;onContinue?:()=>void;onSettings:()=>void;onRepeat?:()=>void;description?:string;stars?:number}){
 const [chooseRepeat,setChooseRepeat]=useState(false);
 if(chooseRepeat)return <DecisionDialog title="Повторить игру?" description="Выберите материал для следующей игры." onDismiss={()=>setChooseRepeat(false)} actions={[{id:'same',label:'С тем же материалом',onClick:()=>{setChooseRepeat(false);onRepeat?.()}},{id:'new',label:'Выбрать новый материал',onClick:()=>{setChooseRepeat(false);onNew?.()}},{id:'cancel',label:'Назад',tone:'quiet',onClick:()=>setChooseRepeat(false)}]}/>;
 return <div className={'v-game-overlay overlay '+(stars===undefined?'game-dialog':'result')} role="dialog" aria-modal="true" aria-label={title}>
  <DialogContent framed title={title} description={description} award={stars!==undefined?<ScoreStars value={stars}/>:undefined} actions={<DialogActions onContinue={onContinue} onSettings={onSettings} onRepeat={onRepeat?()=>setChooseRepeat(true):undefined}/>}/>
 </div>;
}


