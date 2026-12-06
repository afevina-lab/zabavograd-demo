import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const [url,expected]=process.argv.slice(2);assert(url&&/^[a-f0-9]{40}$/.test(expected||''),'SITE_URL and source SHA required');
const base=new URL('.',url),get=async file=>{const target=new URL(file,base);target.searchParams.set('verify',expected);const r=await fetch(target,{signal:AbortSignal.timeout(12000),headers:{'Cache-Control':'no-cache'}});assert(r.ok,'Published HTTP '+r.status);return r;};
const release=await(await get('release.json')).json();assert.equal(release.source_commit,expected,'Published release differs');
if(release.kind==='ui'){const html=await(await get('index.html')).text();assert.equal(html.match(/name="zabavograd-ui-release" content="([^"]+)"/)?.[1],expected);}
for(const [file,hash]of Object.entries(release.data_sha256)){const body=Buffer.from(await(await get(file)).arrayBuffer());assert.equal(createHash('sha256').update(body).digest('hex'),hash,'Stale published '+file);}
const images=Object.entries(release.image_sha256||{});
if(images.length){
 const library=await(await get('library.json')).json();
 const linked=new Set(library.flatMap(w=>(w.variants||[]).map(v=>v.src.replace(/^\//,''))));
 for(let i=0;i<images.length;i+=6)await Promise.all(images.slice(i,i+6).map(async([file,hash])=>{
  assert(linked.has(file),'Published image has no word binding: '+file);
  const body=Buffer.from(await(await get(file)).arrayBuffer());
  assert.equal(createHash('sha256').update(body).digest('hex'),hash,'Stale published image '+file);
 }));
}
console.log('Verified published source '+expected+', data hashes and '+images.length+' changed word images with live bindings');

