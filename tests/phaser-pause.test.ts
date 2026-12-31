import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const controller=readFileSync('src/game-controllers/ConveyorController.tsx','utf8');
const sortingController=readFileSync('src/game-controllers/SortingController.tsx','utf8');
const scene=readFileSync('src/phaser/PlayScene.tsx','utf8');

test('scene round clock reads the latest active state instead of a stale Phaser closure',()=>{
 assert.match(scene,/const activeRef=useRef\(active\);\s*activeRef\.current=active;/);
 assert.match(scene,/function advance\(ms:number\)\{\s*\/\/ The Phaser frame callback can retain an older render closure\.[\s\S]*?if\(!activeRef\.current\)return;/);
});

test('Sorting closes the Phaser round-clock gate synchronously before React renders pause state',()=>{
 assert.match(scene,/function setActive\(next:boolean\)\{activeRef\.current=next;\}/);
 assert.match(scene,/return \{\.\.\.seconds,advance,reset,setRemaining,addTime,setActive\}/);
 assert.match(sortingController,/function changePaused\(value:boolean\)\{clock\.setActive\(running&&!result&&!checking&&!value\);setPaused\(value\)\}/);
 assert.match(sortingController,/paused,setPaused:changePaused,result,setResult/);
});

test('Conveyor pause freezes Phaser time and rejects a frame updater queued before the pause',()=>{
 assert.match(controller,/pausedRef\.current=value;runtime\.paused=value;runtime\.setPaused\?\.\(value\)/);
 assert.match(controller,/setState\(s=>!pausedRef\.current&&s\?stepConveyor\(/);
 assert.match(scene,/setPaused\?\:\(paused:boolean\)=>void/);
 assert.match(scene,/runtime\.setPaused=paused=>\{\s*runtime\.paused=paused;\s*runtime\.refreshCardLayout\?\.setPaused\(paused\);\s*this\.tweens\.timeScale=paused\?0:1;\s*this\.time\.timeScale=paused\?0:1;\s*\}/);
 assert.match(scene,/runtime\.setPaused\(runtime\.paused\?\?false\)/);
 assert.match(scene,/runtime\.placePalette=\(element,faces,panels=\[\]\)=>\{[\s\S]*?const align=\(\)=>\{[\s\S]*?if\(!active\|\|disposed\|\|runtime\.paused\)return;/);
});
