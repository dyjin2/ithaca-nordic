import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const port=Number(process.env.PORT || 5173);
const root=resolve('dist'), types={'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.json':'application/json'};
createServer(async(req,res)=>{try { let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/(?:ithaca-nordic|nordic-dj)(?=\/|$)/,''); if(p.endsWith('/'))p+='index.html'; const file=resolve(root,'.'+p); if(!file.startsWith(root+sep))throw Error(); const data=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data); }catch{res.writeHead(404);res.end('Not found');}}).listen(port,'127.0.0.1',()=>console.log(`Local: http://127.0.0.1:${port}/nordic-dj/`));
