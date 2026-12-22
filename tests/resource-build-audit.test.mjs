import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {withSourceMutations,verifyMarkers,verifyCssBindings} from '../scripts/audit-resource-build.mjs';

const css='.v-root{--v-settings-width:1580px}.v-settings{width:min(var(--v-settings-width),100%);font:650 15px/1.35 var(--v-font-display)}.v-control-button{min-height:var(--v-button-height,var(--v-control))}';
test('compiled bindings reject a token that exists but has no consumer',()=>{
 assert.throws(()=>verifyCssBindings(css.replace('width:min(var(--v-settings-width),100%)','width:min(1580px,100%)')),/bypasses --v-settings-width/);
 assert.throws(()=>verifyCssBindings(css.replace('var(--v-font-display)','Nunito,sans-serif')),/bypasses --v-font-display/);
 assert.throws(()=>verifyCssBindings(css+'.v-caption{font:700 14px Nunito}'),/Local font/);
 assert.throws(()=>verifyCssBindings(css+'.v-settings{--v-settings-width:1600px}'),/redefined outside foundation/);
 assert.equal(verifyCssBindings(css).length,3);
});
test('a successful build without the changed resource is a failure',()=>{
 const probes=[{id:'format',file:'registry.ts',marker:'MARKER'}];
 assert.throws(()=>verifyMarkers(probes,[],[{file:'app.js',text:'old label'}]),/did not reach/);
 assert.throws(()=>verifyMarkers(probes,[{file:'app.js',text:'MARKER'}],[{file:'app.js',text:'MARKER'}]),/already exists/);
 assert.deepEqual(verifyMarkers(probes,[],[{file:'app.js',text:'MARKER'}])[0].files,['app.js']);
});
test('source mutations are restored byte for byte when a build fails',async()=>{
 const root=mkdtempSync(join(tmpdir(),'zg-mutation-test-')),path=join(root,'source.ts'),original=Buffer.from('\uFEFFfirst\r\nsecond\r\n');
 writeFileSync(path,original);
 try{
  const probes=[{id:'first',file:'source.ts',before:'first',after:'ONE'},{id:'second',file:'source.ts',before:'second',after:'TWO'}];
  await assert.rejects(withSourceMutations(root,probes,async()=>{assert.match(readFileSync(path,'utf8'),/ONE\r\nTWO/);throw Error('Build failure')}),/Build failure/);
  assert(readFileSync(path).equals(original));
  await assert.rejects(withSourceMutations(root,[...probes,{id:'missing',file:'source.ts',before:'missing',after:'THREE'}],async()=>assert.fail('Must not build')),/exactly one target/);
  assert(readFileSync(path).equals(original));
 }finally{rmSync(root,{recursive:true,force:true})}
});
