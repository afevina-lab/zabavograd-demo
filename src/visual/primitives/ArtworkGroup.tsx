import {quantityLayout} from '../../quantity-layout.ts';
import {visualClasses} from './classNames.ts';
import type {ReactNode} from 'react';
const classes={root:'v-artwork-group',item:'v-artwork-group-item'};
export function ArtworkGroup({label,children,count=7,classNames=classes}:{label:string;children:ReactNode;count?:number;classNames?:typeof classes}){
 classNames=visualClasses(classes,classNames);
 return <div className={classNames.root} role="img" aria-label={label}>{quantityLayout(count).map((box,index)=><div className={classNames.item} key={index} style={{left:box.x*100+'%',top:box.y*100+'%',width:box.width*100+'%',height:box.height*100+'%'}} aria-hidden="true">{children}</div>)}</div>;
}
