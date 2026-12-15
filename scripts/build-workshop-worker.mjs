import {build} from 'vite';
import {resolve} from 'node:path';
await build({configFile:false,publicDir:false,build:{outDir:resolve('public/preview/gui-workshop'),emptyOutDir:false,lib:{entry:resolve('src/workshop-material-worker.ts'),formats:['es'],fileName:()=> 'material-worker.js'},minify:true}});

await build({configFile:false,publicDir:false,build:{outDir:resolve('public/preview/library-workshop'),emptyOutDir:false,lib:{entry:resolve('src/workshop-speech-worker.ts'),formats:['es'],fileName:()=> 'speech-worker.js'},minify:true}});
