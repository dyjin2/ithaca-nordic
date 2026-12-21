import { mkdir, readdir, readFile, writeFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { validateVisit, visitRegion, regions } from '../web/core.mjs';
const root=new URL('../',import.meta.url),dist=new URL('dist/',root);
await rm(dist,{recursive:true,force:true});
await mkdir(dist,{recursive:true});
const version=s=>createHash('sha256').update(s).digest('hex').slice(0,12);
const core=await readFile(new URL('web/core.mjs',root),'utf8');
const style=await readFile(new URL('web/style.css',root),'utf8');
const app=(await readFile(new URL('web/app.mjs',root),'utf8')).replace("'./core.mjs'","'./core.mjs?v="+version(core)+"'");
const template=await readFile(new URL('web/index.html',root),'utf8');
const repository=process.env.GITHUB_REPOSITORY || 'dyjin2/nordic-dj';
if(!/^dyjin2\/(?:ithaca-nordic|nordic-dj)$/.test(repository)) throw Error('Configure the field-note repository before publishing');
const visits=[];
for(const file of (await readdir(new URL('content/visits/',root))).filter(f=>f.endsWith('.json'))) {
  const v=JSON.parse(await readFile(new URL('content/visits/'+file,root),'utf8'));
  try {validateVisit(v);} catch(e) {throw Error(`Invalid visit: ${file}: ${e.message}`);}
  if(visits.some(other=>other.id===v.id)) throw Error(`Duplicate visit id: ${file}`);
  visits.push(v);
}
visits.sort((a,b)=>b.date.localeCompare(a.date));
for(const [path,id] of [['','ithaca'],['ithaca/','ithaca'],['tahoe/','tahoe']]) {
  const region=regions[id],dest=new URL(path,dist),prefix=path?'../':'./';
  await mkdir(dest,{recursive:true});
  let html=template.replace('<body>','<body data-region="'+id+'">');
  html=html.replace('<span class="region">Ithaca & Central New York</span>',()=>`<nav class="region-switch" aria-label="Region"><a href="${prefix}ithaca/"${id==='ithaca'?' aria-current="page"':''}>__ITHACA_LABEL__</a><a href="${prefix}tahoe/"${id==='tahoe'?' aria-current="page"':''}>Tahoe</a></nav>`);
  if(id==='tahoe') {
    html=html.replace(/Ithaca/g,'Tahoe').replace('Loading Tahoe weather','Loading Truckee weather').replace('Four day Tahoe forecast','Four day Truckee forecast').replace(/AROUND ITHACA/g,'AROUND TAHOE').replace(/Eastern Time/g,'Pacific Time').replace('8 PM ET','8 PM PT');
    html=html.replace(/<br>Trail directory:.*?<\/a>/,'');
  }
  html=html.replace('__ITHACA_LABEL__','Ithaca');
  html=html.replace('https://github.com/dyjin2/nordic-dj/issues/new?template=field-note.yml',()=>`https://github.com/${repository}/issues/new?template=${id==='tahoe'?'field-note-tahoe.yml':'field-note.yml'}`);
  html=html.replace('./app.mjs','./app.mjs?v='+version(app)).replace('./style.css','./style.css?v='+version(style));
  for(const [file,content] of Object.entries({'core.mjs':core,'app.mjs':app,'style.css':style,'index.html':html})) await writeFile(new URL(file,dest),content);
  await mkdir(new URL('data/',dest),{recursive:true});
  let snapshot;
  try {snapshot=await readFile(new URL('data/'+(id==='ithaca'?'conditions.json':'tahoe.json'),root),'utf8');}
  catch(e) {if(e.code!=='ENOENT') throw e;snapshot=JSON.stringify({schema:1,region:id,reports:{},weather:{},stations:{}});}
  await writeFile(new URL('data/conditions.json',dest),snapshot);
  await writeFile(new URL('data/visits.json',dest),JSON.stringify(visits.filter(v=>visitRegion(v)===id)));
}
await writeFile(new URL('.nojekyll',dist),'');
console.log(`Built Ithaca and Tahoe pages; ${visits.length} published notes.`);
