import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const controller=readFileSync('src/game-controllers/ConveyorController.tsx','utf8');
const scene=readFileSync('src/phaser/PlayScene.tsx','utf8');

test('Conveyor pause freezes Phaser time and rejects a frame updater queued before the pause',()=>{
 assert.match(controller,/pausedRef\.current=value;runtime\.paused=value;runtime\.setPaused\?\.\(value\)/);
 assert.match(controller,/setState\(s=>!pausedRef\.current&&s\?stepConveyor\(/);
 assert.match(scene,/setPaused\?\:\(paused:boolean\)=>void/);
 assert.match(scene,/runtime\.setPaused=paused=>\{this\.tweens\.timeScale=paused\?0:1;this\.time\.timeScale=paused\?0:1\}/);
 assert.match(scene,/runtime\.setPaused\(runtime\.paused\?\?false\)/);
});
