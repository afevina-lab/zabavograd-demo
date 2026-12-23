import {useEffect,useMemo,useState} from 'react';
import type {DerivedFormat} from '../derived-formats.ts';
import type {Word} from '../material-types.ts';
import {preferredMaterialOrder} from '../material-selection.ts';
import {manualMaterial} from '../material-eligibility.ts';
import {prepareMaterial} from './DerivedArtwork.tsx';
export function usePreparedMaterial(words:Word[],kind:DerivedFormat|null,limit=words.length,automaticWords=words,extraKind?:DerivedFormat){
 const [revision,setRevision]=useState(0),[priority,setPriority]=useState<{source:Word[];ids:string[]}|null>(null);
 const order=useMemo(()=>{if(!kind)return [];const chosen=priority?.source===words?priority.ids:[];return [...chosen.flatMap(id=>words.find(w=>w.id===id)?[manualMaterial(words.find(w=>w.id===id)!)]:[]),...preferredMaterialOrder(automaticWords.filter(w=>w.weight>0&&!chosen.includes(w.id)),Math.max(0,limit-chosen.length))];},[words,automaticWords,priority,revision,limit,kind]);
 const [state,setState]=useState<{source:Word[];kind:typeof kind;extraKind?:DerivedFormat;limit:number;words:Word[];done:number;ready:boolean}|null>(null);
 const [cancelled,setCancelled]=useState<Word[]|null>(null);const stopped=cancelled===order;
 useEffect(()=>{if(!kind||stopped)return;const c=new AbortController();setState({source:order,kind,extraKind,limit,words:[],done:0,ready:false});
 void prepareMaterial(order,extraKind?[kind,extraKind]:[kind],c.signal,done=>setState(s=>s?.source===order?{...s,done}:s),limit).then(result=>{if(!c.signal.aborted)setState({source:order,kind,extraKind,limit,words:result,done:result.length,ready:true})});return()=>c.abort();
 },[order,kind,extraKind,limit,stopped]);
 const current=state?.source===order&&state.kind===kind&&state.extraKind===extraKind&&state.limit===limit;
 return {manual:priority?.source===words&&!!priority.ids.length,words:!kind?words:current&&state.ready&&!stopped?state.words:[],busy:!!kind&&!stopped&&!(current&&state.ready),done:current?state.done:0,cancelled:stopped,cancel:()=>setCancelled(order),retry:()=>setCancelled(null),shuffle:()=>{setPriority(null);setRevision(n=>n+1)},select:(ids:string[])=>setPriority({source:words,ids})};
}

