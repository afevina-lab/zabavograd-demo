#!/usr/bin/env node
'use strict';
// Historical editorial examples belong in regression tests, not permanent write locks.
function checkLibrary(db,options={}){
 const counts=require('./validate-library-contract.cjs').validateLibrary(db,options);
 if(options.archiveRequired||db.provenance?.legacy_entry_count)require('./library-archive-guard.cjs').verifyArchive(db,require('../editorial/library-archive-baseline.json'));
 require('./semantic-review.cjs').validateExport(db);
 require('./grammar-review.cjs').validateFrames(db);
 return counts;
}
module.exports={checkLibrary};
if(require.main===module){
 const a=process.argv.slice(2);
 if(a.length&&a[0]!=='--candidate-dir')throw Error('Usage: check-library-v2.cjs [--candidate-dir DIR [--candidate-media DIR]]');
 const db=a.length?require('./library-store.cjs').load(a[1]).db:require('./library-source.cjs').readSource().db;
 const path=require('node:path');
 console.log(JSON.stringify({ok:true,...checkLibrary(db,{assetDir:a[2]==='--candidate-media'?path.join(path.resolve(a[3]),'public'):undefined})}));
}
