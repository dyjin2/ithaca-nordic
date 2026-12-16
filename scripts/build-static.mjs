import { mkdir, cp, readdir, readFile, writeFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { places } from '../web/core.mjs';
const root = new URL('../', import.meta.url), dist = new URL('dist/',root);
// Only remove the known generated build directory within this project.
await rm(dist,{recursive:true,force:true});
await mkdir(dist,{recursive:true});
const version = content => createHash('sha256').update(content).digest('hex').slice(0,12);
const core = await readFile(new URL('web/core.mjs',root),'utf8');
const style = await readFile(new URL('web/style.css',root),'utf8');
const app = (await readFile(new URL('web/app.mjs',root),'utf8')).replace("'./core.mjs'", "'./core.mjs?v="+version(core)+"'");
const html = (await readFile(new URL('web/index.html',root),'utf8')).replace('./app.mjs', './app.mjs?v='+version(app)).replace('./style.css','./style.css?v='+version(style));
for (const [file,content] of Object.entries({'core.mjs':core,'app.mjs':app,'style.css':style,'index.html':html})) await writeFile(new URL(file,dist),content);
await mkdir(new URL('data/',dist),{recursive:true});
await cp(new URL('data/conditions.json',root),new URL('data/conditions.json',dist));
const visits=[];
for (const file of (await readdir(new URL('content/visits/',root))).filter(f=>f.endsWith('.json'))) {
  const v=JSON.parse(await readFile(new URL('content/visits/'+file,root),'utf8'));
  if (typeof v.id!=='string' || !v.id || !/^\d{4}-\d{2}-\d{2}$/.test(v.date) || new Date(v.date).toISOString().slice(0,10)!==v.date || !places.some(p=>p.id===v.place) || typeof v.text!=='string' || !v.text.trim() || v.text.length>6000 || (v.photo && (typeof v.photo!=='string' || v.photo.length>6*1024*1024 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v.photo)))) throw new Error(`Invalid visit: ${file}`);
  if (visits.some(other=>other.id===v.id)) throw new Error(`Duplicate visit id: ${file}`);
  visits.push(v);
}
visits.sort((a,b)=>b.date.localeCompare(a.date));
await writeFile(new URL('data/visits.json',dist),JSON.stringify(visits));
await writeFile(new URL('.nojekyll',dist),'');
console.log(`Static site built: ${visits.length} visits; all assets use relative URLs for /ithaca-nordic/.`);
