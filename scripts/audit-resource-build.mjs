import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {resolve,relative} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {build} from 'vite';
import {verifyResourceBindings} from './verify-resource-propagation-browser.mjs';

const require=createRequire(import.meta.url),postcss=require('postcss');
const json=(path,value)=>writeFileSync(path,JSON.stringify(value,null,2)+'\n');
const walk=path=>existsSync(path)?readdirSync(path,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(resolve(path,entry.name)):[resolve(path,entry.name)]):[];

// These are the task-dependent outputs of sync-runtime; library data itself is unchanged.
function generatedFiles(root){return [...walk(resolve(root,'public/task-catalogs')),resolve(root,'public/preview/gui-workshop/material-worker.js'),resolve(root,'public/preview/library-workshop/speech-worker.js')].filter(existsSync)}
async function withGeneratedOutputs(root,run){
 const originals=new Map(generatedFiles(root).map(path=>[path,readFileSync(path)]));
 try{return await run()}finally{
  for(const path of generatedFiles(root))if(!originals.has(path))rmSync(path);
  for(const [path,bytes] of originals){writeFileSync(path,bytes);assert(readFileSync(path).equals(bytes),'Generated output restoration failed: '+path)}
 }
}

/** Restore every byte, including when a replacement or build fails. Never mutate dist/. */
export async function withSourceMutations(root,probes,run){
 const originals=new Map();
 try{
  for(const probe of probes){
   const path=resolve(root,probe.file);
   if(!originals.has(path))originals.set(path,readFileSync(path));
   const source=readFileSync(path,'utf8');
   assert.equal(source.split(probe.before).length-1,1,'Mutation must have exactly one target: '+probe.id);
   writeFileSync(path,source.replace(probe.before,probe.after));
  }
  return await run();
 }finally{for(const [path,bytes] of originals){writeFileSync(path,bytes);assert(readFileSync(path).equals(bytes),'Source restoration failed: '+path)}}
}

export function verifyMarkers(probes,baseline,candidate){
 return probes.map(probe=>{
  assert(!baseline.some(file=>file.text.includes(probe.marker)),'Marker already exists before mutation: '+probe.id);
  const files=candidate.filter(file=>file.text.includes(probe.marker)).map(file=>file.file);
  assert(files.length,'Resource did not reach the compiled output: '+probe.id);
  return {id:probe.id,source:probe.file,marker:probe.marker,files};
 });
}

/** Inspect emitted CSS, so a source import or a dead token cannot satisfy the contract. */
export function verifyCssBindings(source){
 const ast=postcss.parse(source),links=[['.v-settings','width','--v-settings-width'],['.v-settings','font','--v-font-display'],['.v-control-button','min-height','--v-control']];
 const results=[];
 for(const [selector,property,token] of links){
  const values=[];
  ast.walkRules(rule=>{if(rule.selectors.includes(selector))for(const d of rule.nodes)if(d.type==='decl'&&d.prop===property)values.push(d.value)});
  assert(values.length&&values.every(value=>value.includes('var('+token)),`${selector} ${property} bypasses ${token}`);
  results.push({selector,property,token,values});
 }
 ast.walkDecls(decl=>{
  if(decl.prop==='--v-settings-width')assert(decl.parent.selectors?.includes('.v-root'),'Settings width redefined outside foundation');
  if((decl.prop==='font'||decl.prop==='font-family')&&decl.parent.type==='rule')assert(!/\b(?:Nunito|Akt|Londrina)\b/.test(decl.value),'Local font bypasses shared typography: '+decl.parent.selector);
 });
 return results;
}

function compilationGraph(root,target){
 return {name:'audit-emitted-resource-graph',generateBundle(_options,bundle){
  for(const item of Object.values(bundle))if(item.type==='chunk'){
   target.chunks.push({file:item.fileName,entry:item.isEntry,imports:item.imports,dynamicImports:item.dynamicImports,modules:Object.entries(item.modules).map(([id,info])=>({id:relative(root,id),renderedLength:info.renderedLength}))});
  }
  for(const id of this.getModuleIds()){
   if(!id.startsWith(root+'/src/'))continue;
   const info=this.getModuleInfo(id);
   target.modules[relative(root,id)]=[...info.importedIds,...info.dynamicallyImportedIds].filter(dep=>dep.startsWith(root+'/src/')).map(dep=>relative(root,dep));
  }
 }};
}

function reach(graph,start){
 const seen=new Set(),pending=[start];
 while(pending.length){const id=pending.pop();if(seen.has(id))continue;seen.add(id);pending.push(...(graph[id]||[]))}
 return seen;
}

const probes=[
 {id:'format',file:'src/settings/format-registry.ts',before:"label:'Картинка'",after:"label:'AUDIT_FORMAT_MARKER'",marker:'AUDIT_FORMAT_MARKER'},
 {id:'task',file:'src/task-registry.ts',before:'Чётные и нечётные',after:'AUDIT_TASK_MARKER',marker:'AUDIT_TASK_MARKER'},
 {id:'condition',file:'src/settings/condition-vocabulary.ts',before:"'без стечения'",after:"'AUDIT_CONDITION_MARKER'",marker:'AUDIT_CONDITION_MARKER'},
 {id:'font',file:'src/visual/foundation/tokens.css',before:'--v-font-display:Nunito,Akt,system-ui,sans-serif',after:'--v-font-display:AUDIT_FONT_MARKER,Nunito,Akt,system-ui,sans-serif',marker:'AUDIT_FONT_MARKER'},
 {id:'window-width',file:'src/visual/foundation/tokens.css',before:'--v-settings-width:1580px',after:'--v-settings-width:1597px',marker:'1597px'},
 {id:'control-size',file:'src/visual/foundation/tokens.css',before:'--v-control:52px',after:'--v-control:523px',marker:'523px'},
 {id:'button-surface',file:'src/visual/primitives/buttons.css',before:'background:var(--v-key-color,var(--ui-control-face))',after:'background:var(--AUDIT_BUTTON_MARKER,var(--v-key-color,var(--ui-control-face)))',marker:'--AUDIT_BUTTON_MARKER'},
 {id:'theme-color',file:'src/design-system/themes.ts',before:"text:'#334559'",after:"text:'#1234ab'",marker:'#1234ab'},
 {id:'board-geometry',file:'src/visual/foundation/geometry.ts',before:'bankMinimum:96',after:'bankMinimum:96.125',marker:'96.125'}
];

export async function auditResourceBuild({root=process.cwd(),output=resolve(root,'audit-stage2'),browser=false}={}){
 mkdirSync(output,{recursive:true});
 const temporary=mkdtempSync(resolve(tmpdir(),'zg-resource-build-'));
 const sourceCommit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 async function compile(name){
  const graph={chunks:[],modules:{}};
  const materialize=browser&&name==='baseline';
  const result=await build({root,base:'/zabavograd-demo/',publicDir:materialize?resolve(root,'public'):false,logLevel:'error',plugins:[compilationGraph(root,graph)],worker:{plugins:()=>[compilationGraph(root,graph)]},build:{outDir:resolve(temporary,name),emptyOutDir:true,write:materialize}});
  const outputs=(Array.isArray(result)?result:[result]).flatMap(result=>result.output).filter(item=>item.type==='chunk'||/\.(?:css|html)$/.test(item.fileName)).map(item=>({file:item.fileName,text:item.type==='chunk'?item.code:String(item.source)}));
  outputs.push(...generatedFiles(root).filter(file=>/\.(js|json)$/.test(file)).map(file=>({file:relative(root,file),text:readFileSync(file,'utf8')})));
  return {outputs,graph};
 }
 try{
  const baseline=await compile('baseline');
  const css=baseline.outputs.filter(item=>item.file.endsWith('.css')).map(item=>item.text).join('\n');
  const bindings=verifyCssBindings(css);
  json(resolve(output,'compiled-dependencies.json'),baseline.graph);
  const candidate=await withGeneratedOutputs(root,()=>withSourceMutations(root,probes,async()=>{
   // Match the release's task generators as well as Vite. Public workers/catalogues are
   // otherwise stale even when the changed label is present in the application's JS.
   for(const args of [['--experimental-strip-types','scripts/build-task-catalogs.mts'],['scripts/build-workshop-worker.mjs']])execFileSync(process.execPath,args,{cwd:root,stdio:'inherit'});
   return compile('mutated');
  }));
  writeFileSync(resolve(output,'mutated.css'),candidate.outputs.filter(item=>item.file.endsWith('.css')).map(item=>item.text).join('\n'));
  const results=verifyMarkers(probes,baseline.outputs,candidate.outputs);
  verifyCssBindings(candidate.outputs.filter(item=>item.file.endsWith('.css')).map(item=>item.text).join('\n'));
  const taskResult=results.find(probe=>probe.id==='task');
  for(const file of ['public/task-catalogs/sorting.json','public/preview/gui-workshop/material-worker.js'])assert(taskResult.files.includes(file),'Task change missing from generated consumer: '+file);
  const resources=[...new Set([...probes.map(p=>p.file),...walk(resolve(root,'src')).filter(file=>/(?:registry|compatibility)\.ts$/.test(file)).map(file=>relative(root,file))])];
  const emitted=new Set(baseline.graph.chunks.flatMap(chunk=>chunk.modules.filter(module=>module.renderedLength>0).map(module=>module.id)));
  const sharedCss=results.filter(probe=>probe.source.endsWith('.css')).map(probe=>probe.source);
  sharedCss.forEach(file=>emitted.add(file)); // CSS is inlined by Vite rather than a JS module.
  const consumers=Object.keys(baseline.graph.modules).filter(id=>/^src\/(?:settings\/.*Settings|game-controllers\/.*Controller|phaser\/.*|TaskSearch|MaterialSettings|ExerciseSettings|main|Matching|Sorting|Conveyor|Transformations|Maze|Sudoku)\.tsx$/.test(id));
  assert(emitted.has('src/settings/format-compatibility.ts'),'Shared format compatibility is missing from emitted code');
  const matrix=Object.fromEntries(consumers.sort().map(consumer=>{const dependencies=reach(baseline.graph.modules,consumer);return [consumer,resources.filter(resource=>dependencies.has(resource)&&emitted.has(resource))]}));
  const report={source_commit:sourceCommit,source_files_sha256:Object.fromEntries(resources.map(file=>[file,createHash('sha256').update(readFileSync(resolve(root,file))).digest('hex')])),base:'/zabavograd-demo/',scope:'Emitted module graph, generated task catalogues/workers and compiled CSS/JS propagation. Does not prove every runtime option or screen is connected.',probes:results,css_bindings:bindings,shared_application_css:[...new Set(sharedCss)],consumer_resources:matrix,resources_not_emitted:resources.filter(resource=>!emitted.has(resource))};
  json(resolve(output,'mutation-results.json'),report);
  const lines=['# Проверка ресурсов в сборке','',`Исходник: ${sourceCommit}`,`Проверено замен: ${results.length}. Все маркеры дошли до собранных файлов.`, '',report.scope,'','## Ресурсы, отсутствующие в исполняемых модулях',...report.resources_not_emitted.map(file=>'- '+file),'','## Потребители и ресурсы',...Object.entries(matrix).map(([consumer,resources])=>'- '+consumer+': '+(resources.join(', ')||'нет проверяемых ресурсов'))];
  writeFileSync(resolve(output,'report.md'),lines.join('\n')+'\n');
  console.log(JSON.stringify({sourceCommit,probes:results.length,consumers:consumers.length,resourcesNotEmitted:report.resources_not_emitted},null,2));
  if(browser){
   execFileSync('python3',['scripts/prepare-card-skins.py',resolve(temporary,'baseline')],{cwd:root,stdio:'inherit'});
   await verifyResourceBindings(resolve(temporary,'baseline'),resolve(output,'browser'));
  }
  return report;
 }finally{rmSync(temporary,{recursive:true,force:true})}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 auditResourceBuild({browser:process.argv.includes('--browser')}).catch(error=>{console.error(error);process.exitCode=1});
}
