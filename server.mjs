import http from 'node:http';
import {readFileSync,readdirSync} from 'node:fs';
import {extname} from 'node:path';
import {POST} from './api.mjs';
const root = new URL('./public/',import.meta.url);
const assets = new Map(readdirSync(root).map(file=>['/'+file,readFileSync(new URL(file,root))]));
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
http.createServer(async(req,res)=>{
  try {
    const url = new URL(req.url,'http://'+req.headers.host);
    if(url.pathname==='/api/game' && req.method==='POST'){
      let size=0;const chunks=[];
      for await(const chunk of req){
        size+=chunk.length;
        if(size>8192){res.writeHead(413).end();return;}
        chunks.push(chunk);
      }
      const response=await POST(new Request(url,{method:'POST',headers:req.headers,body:Buffer.concat(chunks)}));
      res.writeHead(response.status,Object.fromEntries(response.headers)).end(await response.text());
      return;
    }
    const path=url.pathname==='/'?'/index.html':url.pathname;
    if(!assets.has(path)||!['GET','HEAD'].includes(req.method)){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','X-Content-Type-Options':'nosniff'}).end(req.method==='HEAD'?undefined:assets.get(path));
  }catch{res.writeHead(400).end('Invalid request');}
}).listen(Number(process.env.PORT||3000),'0.0.0.0');
