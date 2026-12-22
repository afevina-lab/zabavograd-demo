import {validateVisualStyles} from './visual-style-contract.mjs';
import {readFileSync,readdirSync} from 'node:fs';
const violations=[];
const assert=(ok,message)=>{if(!ok)violations.push(message)};
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(dir+'/'+e.name):[dir+'/'+e.name]);
const files=walk('src/visual');
for(const file of files){const source=readFileSync(file,'utf8');
 if(file.endsWith('.css')){
  assert(!/!important/.test(source),'New visual CSS cannot accumulate priority patches: '+file);
  assert(!/\.app\b|\.settings-block\b|\.shared-toolbar\b/.test(source),'Legacy selector leaked into standalone CSS: '+file);
  assert(!/\[data-theme\s*=/.test(source),'Theme branching belongs to the registry: '+file);
 }
 if(/\.tsx?$/.test(file)&&!file.endsWith('/lab.tsx')){
  // Measuring text/geometry and managing focus through refs belong to presentation.
  // Rewriting the React children tree to discover or arrange slots does not.
  assert(!/\bChildren\b|\bcloneElement\b/.test(source),'Visual composition must use explicit slots: '+file);
  assert(!/from ['"][^'"]*GameUI\.tsx['"]/.test(source),'Visual primitive imports the legacy component hub: '+file);
  assert(!/from ['"][^'"]*(?:learning|model|material-policy|library-loader|sorting|counting)\./.test(source),'Visual components must not own gameplay: '+file);
 }
 assert(!/import[^;]*['"][^'"]*(?:style\.css|design-system\/(?:theme|controls|motion)\.css)['"]/.test(source),'Legacy stylesheet import: '+file);
}
const realShell=readFileSync('src/design-system/SettingsWindow.tsx','utf8');
assert(!/\bChildren\b|cloneElement|\barrange\b|game===/.test(realShell),'Real settings shell must use explicit slots');
const realToolbar=readFileSync('src/GameToolbar.tsx','utf8');
assert(!/\bChildren\b|cloneElement|isValidElement|\bcollect\b/.test(realToolbar),'Real toolbar must use explicit action slots');
const entry=readFileSync('src/visual/index.css','utf8');assert(entry.includes('@layer reset, foundation, primitives, compositions, games, motion;'),'Missing declared cascade order');
const mainEntry=readFileSync('src/main.tsx','utf8');
assert(mainEntry.includes("import './visual/index.css'"),'Real games must use the replacement stylesheet entry');
assert(!mainEntry.includes("import './style.css'"),'Real games must not mix old and new stylesheet entries');
const styles=validateVisualStyles(files.filter(file=>file.endsWith('.css')).map(file=>({file,source:readFileSync(file,'utf8'),layer:file.endsWith('/reset.css')?'reset':file.split('/')[2]})),{onViolation:message=>violations.push(message)});
console.log(JSON.stringify(styles));
if(violations.length){
 console.error('Visual architecture violations: '+violations.length);
 violations.forEach(message=>console.error('- '+message));
 process.exitCode=1;
}else console.log('Standalone visual architecture: '+files.length+' files; explicit slots, no legacy CSS, no priority patches, replacement CSS used by real games without legacy imports');

