import {BoundedArtwork} from '../visual/primitives/BoundedArtwork.tsx';
import {fillPrepared} from '../prepared-selection.ts';
import {useEffect,useState} from 'react';
import {artworkMask,maskPixels,noisePixels} from '../artwork-mask.ts';
import type {DerivedFormat} from '../derived-formats.ts';
import {formatLabel} from '../settings/format-registry.ts';
import type {ImageVariant,Word} from '../material-types.ts';
type Prepared={src:string;bounds:NonNullable<ImageVariant['bounds']>};
const cache=new Map<string,Prepared|null>(),pending=new Map<string,Promise<Prepared|null>>();
const queue:Array<()=>void>=[];let running=0;
function schedule<T>(task:()=>Promise<T>):Promise<T>{return new Promise((resolve,reject)=>{queue.push(()=>{running++;task().then(resolve,reject).finally(()=>{running--;pump()})});pump()})}
function pump(){while(running<4&&queue.length)queue.shift()!()}
function derive(src:string,kind:DerivedFormat):Promise<Prepared|null>{
 const key=src+'|'+kind;
 if(cache.has(key)){const hit=cache.get(key)!;cache.delete(key);cache.set(key,hit);return Promise.resolve(hit)}
 if(pending.has(key))return pending.get(key)!;
 const promise=schedule(()=>new Promise<Prepared|null>(resolve=>{
  const img=new Image();let ended=false;
  const finish=(value:Prepared|null)=>{if(ended)return;ended=true;clearTimeout(timeout);img.onload=null;img.onerror=null;resolve(value)};
  const timeout=setTimeout(()=>{finish(null);img.src=''},15000);
  img.onload=()=>{try{
   const scale=Math.min(1,384/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.round(img.naturalWidth*scale),h=Math.round(img.naturalHeight*scale),canvas=document.createElement('canvas');
   canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx){finish(null);return}
   ctx.drawImage(img,0,0,w,h);const rgba=ctx.getImageData(0,0,w,h).data,mask=artworkMask(rgba,w,h);if(!mask){finish(null);return}
   let left=w,top=h,right=0,bottom=0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(mask[y*w+x]){left=Math.min(left,x);right=Math.max(right,x+1);top=Math.min(top,y);bottom=Math.max(bottom,y+1)}
   const padding=Math.max(3,Math.round(Math.max(right-left,bottom-top)*.075));left=Math.max(0,left-padding);top=Math.max(0,top-padding);right=Math.min(w,right+padding);bottom=Math.min(h,bottom+padding);
   const output=ctx.createImageData(w,h);output.data.set(kind==='noise'?noisePixels(rgba,mask,w,h):maskPixels(mask,w,h,kind==='outline'));ctx.putImageData(output,0,0);
   // Both faces use exactly this crop and source coordinate system.
   finish({src:canvas.toDataURL(),bounds:{x:left/scale,y:top/scale,width:(right-left)/scale,height:(bottom-top)/scale,sourceWidth:img.naturalWidth,sourceHeight:img.naturalHeight}});
  }catch{finish(null)}};
  img.onerror=()=>finish(null);img.src=src;
 })).then(value=>{pending.delete(key);cache.set(key,value);while(cache.size>128)cache.delete(cache.keys().next().value!);return value});
 pending.set(key,promise);return promise;
}
export function prepareArtwork(image:ImageVariant,kind:DerivedFormat){return derive(import.meta.env.BASE_URL+image.src.replace(/^\//,''),kind)}
export async function prepareMaterial(words:Word[],kinds:readonly DerivedFormat[],signal:AbortSignal,onProgress:(done:number)=>void=()=>{},limit=words.length){
 return fillPrepared(words,limit,async word=>{for(const image of word.variants||[]){if(signal.aborted)return null;const prepared=await Promise.all(kinds.map(kind=>prepareArtwork(image,kind)));if(signal.aborted)return null;if(prepared.length&&prepared.every(Boolean))return {...word,variants:[{...image,bounds:prepared[0]!.bounds,derived:Object.fromEntries(kinds.map((kind,i)=>[kind,prepared[i]!.src]))}]};}return null;},()=>signal.aborted,onProgress);
}

export function DerivedArtwork({image,kind,onReady}:{image:ImageVariant;kind:DerivedFormat;onReady?:(ok:boolean)=>void}){
 const src=image.derived?.[kind],embedded=src&&image.bounds?{src,bounds:image.bounds}:null;
 const [result,setResult]=useState<{key:string;value:Prepared|null}|null>(null);
 const url=import.meta.env.BASE_URL+image.src.replace(/^\//,'');
 const key=url+'|'+kind;
 useEffect(()=>{let current=true;if(src&&image.bounds){onReady?.(true);return}
 void derive(url,kind).then(value=>{if(current){setResult({key,value});onReady?.(!!value)}});return()=>{current=false}
 },[url,src,onReady,image.bounds,kind,key]);
 const prepared=result?.key===key?result.value:undefined,value=embedded||prepared;
 return value?<BoundedArtwork src={value.src} bounds={value.bounds} label={formatLabel(kind)} className="bounded-image"/>:<span role="status">{prepared===undefined?'Подготовка изображения…':'Не удалось отделить фон. Выберите другое изображение.'}</span>;
}

