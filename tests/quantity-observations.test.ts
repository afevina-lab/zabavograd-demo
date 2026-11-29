import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const {depictedCount}=createRequire(import.meta.url)('../scripts/library-quantity-observations.cjs');
test('count observations are local to the exact illustration and never inferred from its noun',()=>{
 const dir=mkdtempSync(join(tmpdir(),'quantity-observation-')),file=join(dir,'asset');
 try{
  writeFileSync(file,'single-object-image');
  const v={src:'/image.webp',quantity_observation:{count:1,status:'verified',review_method:'visual_single_object',human_reviewed:false,asset_sha256:createHash('sha256').update('single-object-image').digest('hex')}};
  assert.equal(depictedCount(v,{assetPath:()=>file}),1);
  assert.equal(depictedCount({src:v.src}),undefined);
  assert.equal(depictedCount({...v,quantity_observation:{...v.quantity_observation,status:'disputed'}}),undefined);
  writeFileSync(file,'changed-image');assert.throws(()=>depictedCount(v,{assetPath:()=>file}),/different image/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
