import {useCallback} from 'react';
import {usePlayLayout,type PlayRuntime} from '../../phaser/PlayScene.tsx';
import {matchingLayout} from '../../matching-layout.ts';
import {GameActions} from '../compositions/GameActions.tsx';
import {visualClasses} from '../primitives/classNames.ts';
import type {ReactNode} from 'react';
const classes={root:'v-matching-layout',groups:'v-matching-groups'};
export function MatchingLayout({groups,bank,actions,classNames=classes,count=1,longest=0,wordBank=false,runtime}:{groups:ReactNode;bank?:ReactNode;actions?:ReactNode;classNames?:typeof classes;count?:number;longest?:number;wordBank?:boolean;runtime:PlayRuntime}){
 classNames=visualClasses(classes,classNames);
 const measure=useCallback((width:number,height:number)=>matchingLayout(width,height,count,longest,wordBank),[count,longest,wordBank]);
 const {setElement,geometry}=usePlayLayout(runtime,measure);
 const layout=geometry??{direction:'column',fraction:.5};
 return <div ref={setElement} data-direction={layout.direction} className={classNames.root} style={{gridTemplateColumns:layout.direction==='row'?`minmax(0,${1-layout.fraction}fr) minmax(0,${layout.fraction}fr)`:'minmax(0,1fr)',gridTemplateRows:layout.direction==='row'?'minmax(0,1fr) auto':`minmax(0,${1-layout.fraction}fr) minmax(0,${layout.fraction}fr) auto`}}><div className={classNames.groups}>{groups}</div>{bank}<GameActions className="matching-layout-actions">{actions}</GameActions></div>;
}
