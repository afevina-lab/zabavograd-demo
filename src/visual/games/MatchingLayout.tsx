import {useLayoutEffect,useRef,useState} from 'react';
import {matchingLayout} from '../../matching-layout.ts';
import {GameActions} from '../compositions/GameActions.tsx';
import {visualClasses} from '../primitives/classNames.ts';
import type {ReactNode} from 'react';
const classes={root:'v-matching-layout',groups:'v-matching-groups'};
export function MatchingLayout({groups,bank,actions,classNames=classes,count=1,longest=0,wordBank=false}:{groups:ReactNode;bank?:ReactNode;actions?:ReactNode;classNames?:typeof classes;count?:number;longest?:number;wordBank?:boolean}){
 classNames=visualClasses(classes,classNames);
 const ref=useRef<HTMLDivElement>(null),[bounds,setBounds]=useState({width:1,height:1});
 useLayoutEffect(()=>{const n=ref.current;if(!n)return;const o=new ResizeObserver(([e])=>setBounds(e.contentRect));o.observe(n);return()=>o.disconnect()},[]);
 const layout=matchingLayout(bounds.width,bounds.height,count,longest,wordBank);
 return <div ref={ref} data-direction={layout.direction} className={classNames.root} style={{gridTemplateColumns:layout.direction==='row'?`minmax(0,${1-layout.fraction}fr) minmax(0,${layout.fraction}fr)`:'minmax(0,1fr)',gridTemplateRows:layout.direction==='row'?'minmax(0,1fr) auto':`minmax(0,${1-layout.fraction}fr) minmax(0,${layout.fraction}fr) auto`}}><div className={classNames.groups}>{groups}</div>{bank}<GameActions className="matching-layout-actions">{actions}</GameActions></div>;
}
