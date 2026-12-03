import {test} from 'node:test';
import assert from 'node:assert/strict';
import {framePair} from '../src/phaser/framePair.ts';
test('pair camera fits both complete cards at edges, across aspect ratios',()=>{
 for(const [width,height] of [[1440,800],[390,700],[760,340]]){
  const size=Math.min(width,height)/5;
  for(const cards of [
   [{x:size/2+18,y:size/2+18,size},{x:size*1.5+30,y:size/2+18,size}],
   [{x:size/2+18,y:size/2+18,size},{x:width-size/2-18,y:height-size/2-18,size}],
   [{x:width-size/2-18,y:height-size/2-18,size},{x:width-size*1.5-30,y:height-size/2-18,size}]
  ]){
   const f=framePair({width,height},cards);
   assert(f.zoom>=1&&f.zoom<=1.65);
   for(const c of cards){
    const x=width/2+(c.x-f.scrollX-width/2)*f.zoom;
    const y=height/2+(c.y-f.scrollY-height/2)*f.zoom;
    const half=c.size*f.zoom/2;
    assert(x-half>=-1e-7&&x+half<=width+1e-7&&y-half>=-1e-7&&y+half<=height+1e-7,JSON.stringify({f,c,width,height}));
   }
  }
 }
});
test('nearby central pair zooms without moving its apparent midpoint',()=>{
 const f=framePair({width:1000,height:600},[{x:430,y:300,size:100},{x:570,y:300,size:100}]);
 assert.equal(f.zoom,1.65);assert.equal(f.scrollX,0);assert.equal(f.scrollY,0);
});
