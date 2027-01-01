import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer,type ViteDevServer} from 'vite';
import {
  displayDescriptor,
  formats,
  materialFaceAttributes,
  type DisplayDescriptor
} from '../src/settings/format-registry.ts';
import type {Display} from '../src/material-types.ts';

const cases: Array<{display:Display;expected:DisplayDescriptor}> = [
  {display:{kind:'text',text:'А',unit:'letter'},expected:{unit:'letter',format:'word',variant:'plain'}},
  {display:{kind:'text',text:'красный мяч',unit:'phrase'},expected:{unit:'phrase',format:'word',variant:'plain'}},
  {display:{kind:'text',text:'Мяч лежит.',unit:'sentence'},expected:{unit:'sentence',format:'word',variant:'plain'}},
  {display:{kind:'text',text:'лес',unit:'word'},expected:{unit:'word',format:'word',variant:'plain'}},
  {display:{kind:'text',text:'12',unit:'number'},expected:{unit:'number',format:'number',variant:'numeral'}},
  {display:{kind:'text',text:'7 + 5 = ?',unit:'expression'},expected:{unit:'expression',format:'number',variant:'expression'}},
  {display:{kind:'image',src:'/cat.webp',label:'кот'},expected:{unit:'word',format:'image',variant:'image'}},
  {display:{kind:'sounds',tokens:['м','а'],level:'school'},expected:{unit:'word',format:'sounds',variant:'school'}},
  {display:{kind:'syllables',count:2,variant:'stress',stress:1},expected:{unit:'word',format:'syllables',variant:'stress'}},
  {display:{kind:'quantity',count:2,srcs:['/cat.webp'],seed:1},expected:{unit:'number',format:'quantity',variant:'quantity'}},
  {display:{kind:'composition',whole:7,parts:[3,4]},expected:{unit:'expression',format:'number',variant:'composition'}},
  {display:{kind:'comparison',left:3,right:4,operator:'<',seed:1},expected:{unit:'expression',format:'number',variant:'comparison'}},
  {display:{kind:'comparison',left:3,right:4,operator:'<',srcs:['/cat.webp'],seed:1},expected:{unit:'expression',format:'quantity',variant:'comparison'}},
  {display:{kind:'shape',shape:'triangle'},expected:{unit:'figure',format:'image',variant:'shape'}}
];

let server:ViteDevServer|undefined;
after(async()=>{await server?.close()});

test('the nine-format registry remains separate from material unit and display variant',()=>{
  assert.deepEqual(Object.keys(formats),['image','word','outline','silhouette','noise','sounds','syllables','number','quantity']);
  assert(Object.values(formats).every(format=>format.implemented));
  for(const {display,expected} of cases)assert.deepEqual(displayDescriptor(display),expected);
});

test('the shared exercise renderer handles every concrete Display branch',async()=>{
  server=await createServer({configFile:false,server:{middlewareMode:true},appType:'custom'});
  const {TaskDisplay}=await server.ssrLoadModule('/src/ExerciseFace.tsx');
  const rendered=cases.map(({display})=>renderToStaticMarkup(createElement(TaskDisplay,{display})));
  assert(rendered.every(markup=>markup.length>0));
  assert.match(rendered[0],/А/);
  assert.match(rendered[6],/<img/);
  assert.match(rendered[7],/<svg/);
  assert.match(rendered[8],/<svg/);
  assert.match(rendered[9],/2 предметов/);
  assert.match(rendered[10],/<svg/);
  assert.match(rendered[11],/3/);
  assert.match(rendered[13],/<svg/);
});

test('material descriptor attributes expose all three independent dimensions',()=>{
  const attrs=materialFaceAttributes({unit:'sentence',format:'word',variant:'plain'});
  assert.deepEqual(attrs,{
    'data-material-unit':'sentence',
    'data-material-format':'word',
    'data-material-variant':'plain'
  });
});
