'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
// An image of several objects is valid vocabulary material, but not a unit for exact counting.
function depictedCount(variant,{assetPath=src=>'public'+src}={}){
 const o=variant.quantity_observation;if(!o||o.status!=='verified')return undefined;
 assert(Number.isInteger(o.count)&&o.count>0&&o.count<=100,'Invalid pictured object count');
 assert.equal(o.review_method,'visual_single_object');
 const hash=crypto.createHash('sha256').update(fs.readFileSync(assetPath(variant.src))).digest('hex');
 assert.equal(o.asset_sha256,hash,'Pictured count belongs to a different image: '+variant.src);
 return o.count;
}
module.exports={depictedCount};
