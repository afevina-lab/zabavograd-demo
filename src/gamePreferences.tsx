import {useEffect,useState,type ReactNode,createContext,useContext} from 'react';
import {DecisionDialog} from './visual/compositions/DecisionDialog.tsx';
import {requestLibrary} from './useLibrary.ts';

const game=typeof location==='undefined'?'memory':new URLSearchParams(location.search).get('game')||'memory';
const key='zabavograd.game.v1.'+game;
function read():Record<string,unknown>{
 try{
  const value=JSON.parse(localStorage.getItem(key)||'{}');
  if(value&&typeof value==='object'&&!Array.isArray(value))return value;
 }catch{}
 return {};
}
const saved=read();
function transferring(){
 try{return JSON.parse(sessionStorage.getItem('zg-settings-task-transfer')||'null')?.game===game}
 catch{return false}
}
const restore=Object.keys(saved).length>0&&!transferring();
export function useSetting<T>(name:string,initial:T|(()=>T)){
 const [value,setValue]=useState<T>(()=>{
  const base=typeof initial==='function'?(initial as ()=>T)():initial;
  const previous=saved[name];
  return previous!=null&&(base===undefined||typeof previous===typeof base)&&Array.isArray(previous)===Array.isArray(base)?previous as T:base;
 });
 useEffect(()=>{
  try{
   if(JSON.stringify(saved[name])===JSON.stringify(value))return;
   saved[name]=value;
   localStorage.setItem(key,JSON.stringify(saved));
  }catch{}
 },[name,value]);
 return [value,setValue] as const;
}
const RestoreContext=createContext<ReactNode>(null);
export function RestorePrompt(){return <>{useContext(RestoreContext)}</>}
export function RestoreSettings({children}:{children:ReactNode}){
 const [pending,setPending]=useState(restore);
 const keep=()=>setPending(false);
 useEffect(()=>{if(restore)requestLibrary()},[]);
 const prompt=pending&&<DecisionDialog title="Показать последние настройки?" description="Настройки этой игры сохранены на этом устройстве." onDismiss={keep} actions={[
  {id:'keep',label:'Показать',onClick:keep},
  {id:'reset',label:<span data-restore-reset>Сбросить</span>,tone:'secondary',onClick:()=>{
   try{localStorage.removeItem(key)}catch{keep();return}
   location.reload();
  }}
 ]}/>;
 return <RestoreContext.Provider value={prompt}>{children}</RestoreContext.Provider>;
}
