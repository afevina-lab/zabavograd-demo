import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {buildTaskPresets} from '../src/task-presets.ts';
import {buildTaskCatalog} from '../src/settings/task-catalog.ts';
import type {Word} from '../src/material-types.ts';
import type {Mechanic} from '../src/exercise-types.ts';
const games:Mechanic[]=['memory','matching','sorting','conveyor','transformations','maze'];
const input=readFileSync('public/library.json');
const hash=createHash('sha256').update(input).update(readFileSync('scripts/build-task-catalogs.mts'));
function sources(dir:string){for(const e of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const p=join(dir,e.name);if(e.isDirectory())sources(p);else if(/\.tsx?$/.test(p))hash.update(p).update(readFileSync(p));}}
sources('src');
const revision=hash.digest('hex'),out='public/task-catalogs';
mkdirSync(out,{recursive:true});
function current(game:Mechanic){try{return JSON.parse(readFileSync(join(out,game+'.json'),'utf8')).revision===revision}catch{return false}}
if(games.every(current)){console.log('Task catalogs already current');process.exit(0)}
const words=JSON.parse(input.toString()) as Word[];
for(const game of games){const started=performance.now(),presets=buildTaskPresets(words,game),tree=buildTaskCatalog(presets,words);
 const payload=JSON.stringify({schema:1,game,revision,presets,tree});
 writeFileSync(join(out,game+'.json'),payload);console.log('Task catalog '+game+': '+presets.length+' presets, '+Buffer.byteLength(payload)+' bytes, '+Math.round(performance.now()-started)+' ms');
}
