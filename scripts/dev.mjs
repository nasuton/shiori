import {createServer} from 'node:http';
import {readFileSync,existsSync} from 'node:fs';
import {configJs} from './config.mjs';
const root=new URL('../',import.meta.url);
if(existsSync(new URL('.env',root)))process.loadEnvFile(new URL('.env',root));
const clientConfig=configJs(process.env);
const pi=process.argv.indexOf('--port');const port=Number(process.env.PORT||(pi>=0?process.argv[pi+1]:5173));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml'};
const files={'/index.html':'web/index.html','/style.css':'web/style.css','/app.js':'web/app.js','/auth.js':'web/auth.js','/favicon.svg':'web/favicon.svg'};
createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
 if(path==='/config.js'){res.writeHead(200,{...headers,'Content-Type':types['.js']});res.end(clientConfig);return;}
 const file=files[path==='/'?'/index.html':path];
 if(!file){res.writeHead(404,headers);res.end('Not found');return;}
 res.writeHead(200,{...headers,'Content-Type':types[file.slice(file.lastIndexOf('.'))]});
 res.end(readFileSync(new URL(file,root)));
}).listen(port,'0.0.0.0',()=>console.log('Reading room preview\n  http://localhost:'+port+'/\n  API: '+(process.env.API_BASE_URL||'(same origin)')));