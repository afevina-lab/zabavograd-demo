import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const games=['memory','sorting','matching','conveyor','transformations','maze'];
const themes=['neutral','space','children-room','winter','spring','summer','autumn'];
const roots={memory:'src/main.tsx',sorting:'src/Sorting.tsx',matching:'src/Matching.tsx',conveyor:'src/Conveyor.tsx',maze:'src/Maze.tsx',transformations:'src/Transformations.tsx'};
const walk=dir=>fs.existsSync(dir)?fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(dir+'/'+e.name):[dir+'/'+e.name]):[];
const documentation=p=>/\.md$|^docs\//.test(p);
function dependencies(file,seen=new Set(),game){
 if(file==='src/settings/GameSettings.tsx'&&game){seen.add(file);return dependencies('src/settings/'+({memory:'Memory',sorting:'Sorting',matching:'Matching',conveyor:'Conveyor',maze:'Maze',transformations:'Transformations'}[game])+'Settings.tsx',seen,game)}
 if(seen.has(file)||!fs.existsSync(file))return seen;seen.add(file);
 for(const m of fs.readFileSync(file,'utf8').matchAll(/(?:from\s*|import\s*|@import\s*)['"]([^'"]+)['"]/g)){
  if(!m[1].startsWith('.'))continue;
  const next=path.posix.normalize(path.posix.join(path.posix.dirname(file),m[1]));
  if(file===roots.memory&&Object.entries(roots).some(([g,p])=>g!=='memory'&&p===next))continue;
  dependencies(next,seen,game);
 }
 return seen;
}
export function planChecks(paths,requested='AUTO'){
 if(!['AUTO','FAST','TARGETED','FULL'].includes(requested))throw Error('Unknown check mode');
 const changed=[...new Set(paths.map(p=>p.replaceAll('\\','/')))],active=changed.filter(p=>!documentation(p));
 const infra=active.some(p=>/^\.github\/workflows\/visual-publish\.yml$|^scripts\/(ci-plan|verify-critical-browser|browser-probe|browser-game-setup)|^package(?:-lock)?\.json$|^vite\.config|^tsconfig/.test(p));
 const library=active.some(p=>/^outputs\/library-modules\/|^schemas\/library|^editorial\/|^scripts\/(library-|semantic-|grammar-|export-library|validate-library|analyze-pending|extend-morphology)/.test(p));
 const runtime=active.filter(p=>/^src\//.test(p)),staticFiles=active.filter(p=>/^public\//.test(p));
 const unknown=active.filter(p=>!/^src\/|^public\/|^scripts\/|^editorial\/|^outputs\/|^schemas\/|^tests\/|^\.github\/|^package|^vite\.|^tsconfig|^editor-service\//.test(p));
 const broad=infra||runtime.length>12||Object.values(roots).filter(r=>runtime.includes(r)).length>=3||unknown.length>0||!changed.length;
 let mode=requested==='FULL'||broad?'FULL':active.length?'TARGETED':'DOCS';

 const kind=mode==='DOCS'?'docs':runtime.length||infra||unknown.length||!changed.length||requested==='FULL'?'ui':staticFiles.length?'static':library?'data':'none';
 const affected=new Set(),skins=new Set(),consumers=runtime.length?Object.fromEntries(games.map(g=>[g,dependencies(roots[g],new Set(),g)])):{};
 for(const p of active){
  if(/^src\/visual\/games\/.*\.css$/.test(p))for(const g of games)if(path.basename(p).includes(g))affected.add(g);
  const skin=p.match(/^public\/assets\/(?:themes\/|locations\/)?(neutral|summer|space|children-room)(?:\/|-)/);if(skin)skins.add(skin[1]);const season=p.match(/^public\/assets\/themes\/seasonal\/(winter|spring|summer|autumn)\//);if(season)skins.add(season[1]);
  if(p==='src/design-system/themes.ts')themes.forEach(t=>skins.add(t));
  if(p==='src/main.tsx'){affected.add('memory');continue;}
  if(/^src\//.test(p))for(const g of games)if(consumers[g].has(p))affected.add(g);
 }
 if(mode==='FULL'){games.forEach(g=>affected.add(g));themes.forEach(t=>skins.add(t));}
 else if(library&&!runtime.length)affected.add('memory');
 else if(staticFiles.some(p=>!p.startsWith('public/editor/'))&&!affected.size)games.forEach(g=>affected.add(g));
 if(runtime.length&&!affected.size)games.forEach(g=>affected.add(g));

 const editor=active.some(p=>/^editor-service\/|^public\/editor\//.test(p));
 const allTests=walk('tests').filter(p=>/\.test\.(ts|mjs)$/.test(p));let tests=[];
 if(mode==='FULL')tests=allTests;
 else{
  const needles=active.map(p=>path.basename(p));
  tests=allTests.filter(p=>active.includes(p)||needles.some(n=>fs.readFileSync(p,'utf8').includes(n)));
  const pattern=library?/library-|semantic-|grammar-|editorial-|roadmap-exercises|quantity-observations/:affected.size?new RegExp([...affected].map(g=>g==='memory'?'model|board-layout|memory':g).join('|')):null;
  if(pattern)tests.push(...allTests.filter(p=>pattern.test(path.basename(p))));
  if(runtime.some(p=>/learning|reading|material|exercise/.test(p)))tests.push(...allTests.filter(p=>/learning|reading|material|exercise|sorting|transformations|matching|conveyor/.test(p)));
 }
 if(active.some(p=>/ci-plan|visual-publish/.test(p)))tests.push('tests/ci-plan.test.mjs');
 if(editor)tests.push(...walk('editor-service').filter(p=>/\.test\.mjs$/.test(p)));
 return {schema:2,mode,kind,requested,paths:changed,games:[...affected].sort(),themes:affected.size?(skins.size?[...skins]:['neutral']):[],
  sizes:affected.size?[[1440,900],[390,844]]:[],tests:[...new Set(tests)].sort(),library:library||mode==='FULL',
  libraryChanged:active.some(p=>p.startsWith('outputs/library-modules/')),architecture:mode==='FULL',design:runtime.some(p=>/visual\/|design-system\//.test(p))||mode==='FULL',
  typescript:runtime.length>0||kind==='ui'||tests.some(p=>/from\\s+['\"]react(?:-dom\\/server)?['\"]/.test(fs.readFileSync(p,'utf8'))),build:kind==='ui',publish:!['docs','none'].includes(kind),editor,
  exercises:mode==='FULL'||library||active.some(p=>/exercise|task-registry|counting|quantity|phonetic/.test(p)),
  phonetics:active.some(p=>/phonetic|sound|reading/.test(p)),search:active.some(p=>/TaskSearch|task-presets|MaterialSettings/.test(p)),
  reasons:mode==='FULL'?['Broad change or explicit full validation']:mode==='DOCS'?['Documentation only: no install, build or publication']:['Only affected consumers and tests'],deploymentEnabled:true};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const paths=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
 console.log(JSON.stringify(planChecks(paths,process.argv[3]||'AUTO'),null,2));
}
