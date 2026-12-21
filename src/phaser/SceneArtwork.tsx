import {useId} from 'react';
import {CardArtwork} from '../CardArtwork.tsx';
import type {ImageVariant} from '../material-types.ts';
export function SceneArtwork({image,label}:{image:ImageVariant;label:string}){
 const id='shape'+useId().replace(/[^a-z0-9]/gi,'');
 const face=<CardArtwork image={image} label={label}/>;
 if(!image.sceneView||image.sceneView==='same')return face;
 const outline=image.sceneView==='outline';
 return <span style={{position:'relative',display:'block',width:'100%',height:'100%',filter:outline?'url(#'+id+')':'brightness(0)'}}>
  {outline&&<svg width="0" height="0" style={{position:'absolute'}} aria-hidden="true"><defs><filter id={id}>
   <feMorphology in="SourceAlpha" operator="erode" radius="2" result="inside"/>
   <feComposite in="SourceAlpha" in2="inside" operator="out"/>
  </filter></defs></svg>}
  {face}
 </span>;
}
