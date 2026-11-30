import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
const changes=JSON.parse(fs.readFileSync('.unification/changes.json','utf8'));
for(const [file,content]of Object.entries(changes)){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,content)}
const games=[['main','App','Memory','memory'],['Sorting','Sorting','Sorting','sorting'],['Matching','Matching','Matching','matching'],['Conveyor','Conveyor','Conveyor','conveyor'],['Transformations','Transformations','Transformations','transformations']];
const parse=(file,text)=>ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
function names(binding){return ts.isIdentifier(binding)?[binding.text]:binding.elements.flatMap(e=>ts.isOmittedExpression(e)?[]:names(e.name))}
function bindings(statements){return statements.flatMap(s=>ts.isVariableStatement(s)?s.declarationList.declarations.flatMap(d=>names(d.name)):ts.isFunctionDeclaration(s)&&s.name?[s.name.text]:[])}
function imports(source,body,up){
 const identifiers=new Set();const walk=n=>{if(ts.isIdentifier(n))identifiers.add(n.text);ts.forEachChild(n,walk)};walk(parse('body.tsx',body));
 const printer=ts.createPrinter();
 return source.statements.filter(ts.isImportDeclaration).flatMap(imp=>{
  if(!imp.importClause)return !up?[imp.getText(source)]:[];
  const clause=imp.importClause,defaultName=clause.name&&identifiers.has(clause.name.text)?clause.name:undefined;
  let named=clause.namedBindings;
  if(named&&ts.isNamedImports(named)){const es=named.elements.filter(e=>identifiers.has(e.name.text));named=es.length?ts.factory.updateNamedImports(named,es):undefined}
  else if(named&&!identifiers.has(named.name.text))named=undefined;
  if(!defaultName&&!named)return [];
  let spec=imp.moduleSpecifier.text;
  if(up&&spec.startsWith('./'))spec='../'+spec.slice(2);
  const updated=ts.factory.updateImportDeclaration(imp,imp.modifiers,ts.factory.updateImportClause(clause,clause.isTypeOnly,defaultName,named),ts.factory.createStringLiteral(spec),imp.attributes);
  return [printer.printNode(ts.EmitHint.Unspecified,updated,source)];
 }).join('\n');
}
fs.mkdirSync('src/game-controllers',{recursive:true});fs.mkdirSync('src/settings',{recursive:true});
for(const [file,fnName,name,id]of games){
 const filename='src/'+file+'.tsx',text=fs.readFileSync(filename,'utf8'),source=parse(filename,text);
 const fn=source.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name?.text===fnName);
 if(!fn?.body)throw Error('Missing game '+file);
 const returns=fn.body.statements.filter(ts.isReturnStatement);
 if(returns.length!==1)throw Error('Expected one game view '+file);
 const ret=returns[0];let settings;
 function visit(n){if(ts.isJsxSelfClosingElement(n)&&n.tagName.getText(source)==='SettingsWindow'){if(settings)throw Error('Duplicate settings');settings=n}ts.forEachChild(n,visit)}visit(ret);
 if(!settings)throw Error('Missing settings '+file);
 const setup=settings.getText(source),controllerName='use'+name+'Controller';
 const helpers=fn.body.statements.filter(s=>ts.isFunctionDeclaration(s)&&['card','artwork'].includes(s.name?.text));
 const logic=fn.body.statements.filter(s=>s!==ret&&!helpers.includes(s));
 const globals=source.statements.filter(ts.isVariableStatement);
 const types=source.statements.filter(s=>ts.isTypeAliasDeclaration(s)||ts.isInterfaceDeclaration(s));
 const allNames=[...new Set(bindings([...globals,...logic]))];
 const controllerBody=[...globals,...types].map(s=>s.getText(source)).join('\n')+'\nexport function '+controllerName+'(){\n'+logic.map(s=>s.getText(source)).join('\n')+'\nreturn {'+allNames.join(',')+'};\n}\n';
 fs.writeFileSync('src/game-controllers/'+name+'Controller.tsx',imports(source,controllerBody,true)+'\n'+controllerBody);
 const setupBody='import type {'+controllerName+"} from '../game-controllers/"+name+"Controller.tsx';\n"+
 'export default function '+name+'Settings({context}:{context:ReturnType<typeof '+controllerName+'>}){\n const {'+allNames.join(',')+'}=context;\n return '+setup+';\n}\n';
 fs.writeFileSync('src/settings/'+name+'Settings.tsx',imports(source,setupBody,true)+'\n'+setupBody);
 const render=ret.getText(source).replace(setup,'<GameSettings game="'+id+'" context={controller}/>');
 const viewBody=(fn.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)?'export ':'')+'function '+fnName+'(){\nconst controller='+controllerName+'();\nconst {'+allNames.join(',')+'}=controller;\n'+helpers.map(s=>s.getText(source)).join('\n')+'\n'+render+'\n}\n';
 const trailing=source.statements.filter(s=>s!==fn&&!ts.isImportDeclaration(s)&&!globals.includes(s)&&!types.includes(s)).map(s=>s.getText(source)).join('\n');
 fs.writeFileSync(filename,imports(source,viewBody+trailing,false)+'\nimport {'+controllerName+"} from './game-controllers/"+name+"Controller.tsx';\nimport {GameSettings} from './settings/GameSettings.tsx';\n"+viewBody+trailing+'\n');
}
const registryImports=games.map(([_f,_fn,n])=>"import type {use"+n+"Controller} from '../game-controllers/"+n+"Controller.tsx';\nconst "+n+"=lazy(()=>import('./"+n+"Settings.tsx'));").join('\n');
const union=games.map(([_f,_fn,n,id])=>"{game:'"+id+"';context:ReturnType<typeof use"+n+"Controller>}").join('|');
const cases=games.map(([_f,_fn,n,id])=>"case '"+id+"':return <"+n+" context={props.context}/>;").join('\n');
fs.writeFileSync('src/settings/GameSettings.tsx',"import {lazy,Suspense} from 'react';\n"+registryImports+"\ntype Props="+union+";\nfunction SelectedSettings(props:Props){switch(props.game){"+cases+"}}\n/** Load only the requested settings; session state stays in the controller. */\nexport function GameSettings(props:Props){return <Suspense fallback={<div role=\"status\" className=\"v-settings-loading\">Загружаем настройки…</div>}><SelectedSettings {...props}/></Suspense>}\n");
const arch='scripts/check-architecture.cjs';let s=fs.readFileSync(arch,'utf8');
s=s.replace('code.includes("from \\'./design-system/SettingsWindow.tsx\\'")','code.includes("from \\'./settings/GameSettings.tsx\\'")').replace("code.includes('<SettingsWindow')","code.includes('<GameSettings')");
fs.writeFileSync(arch,s);
const ds='scripts/check-design-system.cjs';s=fs.readFileSync(ds,'utf8').replace("assert(source.includes('useTheme()')","assert((source+read('src/game-controllers/'+(file.endsWith('main.tsx')?'Memory':file.split('/').pop().replace('.tsx',''))+'Controller.tsx')).includes('useTheme()')");
fs.writeFileSync(ds,s);
const p='tests/ui-cleanup.test.ts';s=fs.readFileSync(p,'utf8');
s=s.replace("const read=(file:string)=>readFileSync(file,'utf8');","const read=(file:string)=>{const text=readFileSync(file,'utf8');const m=file.match(/^src\\/(main|Sorting|Matching|Conveyor|Transformations)\\.tsx$/);if(!m)return text;const n=m[1]==='main'?'Memory':m[1];return text+readFileSync('src/game-controllers/'+n+'Controller.tsx','utf8')+readFileSync('src/settings/'+n+'Settings.tsx','utf8')};");
s=s.replace("assert.match(fit,/for\\(let size=18;size>=12;size--\\)/)","assert.match(fit,/TYPE_POLICY.previewMax/)");
fs.writeFileSync(p,s);
console.log('Extracted typed controllers and lazy settings for five games');
