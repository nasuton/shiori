import {mkdirSync,writeFileSync,cpSync,existsSync,rmSync} from 'node:fs';
import {configJs} from './config.mjs';
const root=new URL('../',import.meta.url);
if(existsSync(new URL('.env',root)))process.loadEnvFile(new URL('.env',root));
// Static site for GitHub Pages: web/ assets + config.js generated from API_BASE_URL / API_TOKEN.
const out=new URL('dist/',root);
rmSync(out,{recursive:true,force:true});
mkdirSync(out,{recursive:true});
cpSync(new URL('web/',root),out,{recursive:true});
writeFileSync(new URL('config.js',out),configJs(process.env));
writeFileSync(new URL('.nojekyll',out),'');
console.log('Built static site into dist/ (API: '+(process.env.API_BASE_URL||'same origin')+')');