'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),source=path.join(root,'src');
const domain=new Set(['material-types.ts','material-policy.ts','material-selection.ts','model.ts','learning.ts','reading.ts','sorting.ts','transformations.ts','counting.ts']);
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):/\.tsx?$/.test(e.name)?[path.join(dir,e.name)]:[]);
const graph=new Map();
// These adapters render Phaser scenes or bind them to the DOM. Board geometry and the other
// plain TypeScript modules in phaser/ still follow the domain rules.
const sceneAdapters=new Set(['phaser/sceneCardDrag.ts','phaser/sceneCardMotion.ts','phaser/mountScenePalette.ts','phaser/spaceScenery.ts','phaser/locationScenery.ts']);
// Browser-facing adapters (including saved material sets in localStorage) are not pure domain modules.
// New plain TypeScript modules are domain code unless explicitly assigned to an adapter layer.
for(const file of walk(source)){
 const rel=path.relative(source,file).replaceAll('\\','/');
 if(rel.endsWith('.ts')&&!rel.endsWith('.d.ts')&&!rel.startsWith('design-system/')&&!rel.startsWith('visual/')&&!sceneAdapters.has(rel)&&!['library-loader.ts','useLibrary.ts','useCardMotion.ts','saved-material-sets.ts','board-layout.ts'].includes(rel))domain.add(rel);
}
for(const file of walk(source)){
 const rel=path.relative(source,file).replaceAll('\\','/'),text=fs.readFileSync(file,'utf8');
 const edges=[];
 // Scan the project's explicit static import/export convention; tsc verifies syntax.
 const clean=text.replace(/\/\*[\s\S]*?\*\//g,'').replace(/^[ \t]*\/\/.*$/gm,'');
 if(rel.endsWith('.tsx'))assert(!/\bfetch\s*\(/.test(clean),rel+': use the shared library adapter instead of component fetch');
 const imports=clean.matchAll(/\b(import|export)\s+(type\s+)?([^;]*?)\s+from\s+['"]([^'"]+)['"]/g);
 for(const match of imports){
  const name=match[4],typeOnly=Boolean(match[2]);
  if(domain.has(rel))assert(name.startsWith('.')&&!/design-system|\.tsx$/.test(name),rel+': domain depends on UI or packages: '+name);
  if(name.startsWith('.')){
   const target=path.resolve(path.dirname(file),name);
   assert(target.startsWith(source+path.sep),rel+': import outside src');
   assert(fs.existsSync(target),rel+': unresolved import '+name);
   const targetRel=path.relative(source,target).replaceAll('\\','/');
   if(domain.has(rel))assert(!sceneAdapters.has(targetRel),rel+': domain depends on a Phaser scene adapter: '+name);
   if(!typeOnly&&!/\.css$/.test(target))edges.push(target);
  }
 }
 if(domain.has(rel)){
  assert(!/\b(document|window|localStorage|fetch)\b/.test(clean),rel+': browser access in domain');
  assert(!/\b(import\s*\(|require\s*\()/.test(clean),rel+': dynamic dependencies forbidden in domain');
 }
 graph.set(file,edges);
}
const visiting=new Set(),done=new Set();
function check(file,trail=[]){if(done.has(file))return;assert(!visiting.has(file),'Runtime dependency cycle: '+[...trail,file].map(p=>path.relative(source,p)).join(' -> '));visiting.add(file);for(const target of graph.get(file)||[])check(target,[...trail,file]);visiting.delete(file);done.add(file);}
for(const file of graph.keys())check(file);
assert(!/\bimport\b/.test(fs.readFileSync(path.join(source,'material-types.ts'),'utf8')),'Material types must remain dependency-free');
const workflows=path.join(root,'.github/workflows');
for(const file of fs.readdirSync(workflows)){
 const text=fs.readFileSync(path.join(workflows,file),'utf8');
 if(file!=='visual-publish.yml'&&/HEAD:gh-pages|push[^\n]*gh-pages/.test(text))assert(/if:\s*\$\{\{\s*false\s*\}\}/.test(text),`Competing publication workflow: ${file}`);
}
// One working implementation of settings and one publishing source.
const settingsShell=fs.readFileSync(path.join(source,'design-system/SettingsWindow.tsx'),'utf8');
assert(/export function SettingsWindow\b/.test(settingsShell),'Missing canonical settings shell');
for(const file of ['main.tsx','Matching.tsx','Sorting.tsx','Conveyor.tsx','Transformations.tsx','Maze.tsx']){
 const code=fs.readFileSync(path.join(source,file),'utf8');
 assert(code.includes("from './settings/GameSettings.tsx'"),file+': use canonical SettingsWindow');
 assert(code.includes('<GameSettings'),file+': missing canonical settings shell');
}
const visualPublish=fs.readFileSync(path.join(workflows,'visual-publish.yml'),'utf8');
assert(/  publish:\n[\s\S]*?    if:.*github.ref == 'refs\/heads\/main'/.test(visualPublish),'Publishing job must be restricted to canonical main');
console.log(`Architecture verified: ${graph.size} modules, pure domain, no runtime cycles, one active publisher`);

