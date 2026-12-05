#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function walk(dir){
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  if(entry.name.startsWith('.')||['node_modules','release','products'].includes(entry.name))continue;
  const full=path.join(dir,entry.name);
  if(entry.isDirectory()){
   if(full.toLowerCase().includes(path.join('anidiary-app','renderer').toLowerCase()))continue;
   walk(full);
  }else if(entry.isFile()&&entry.name.toLowerCase().endsWith('.html')){
   let html=fs.readFileSync(full,'utf8');
   if(/<link\b[^>]*\brel\s*=\s*["'](?:icon|shortcut icon)["']/i.test(html))continue;
   const icon=path.relative(path.dirname(full),path.join(root,'assets','brand','adland-signal.svg')).split(path.sep).join('/');
   const tag='<link rel="icon" type="image/svg+xml" href="'+icon+'">';
   const next=html.replace(/(<meta\s+charset=[^>]+>)/i,'$1'+tag);
   if(next!==html){fs.writeFileSync(full,next,'utf8');console.log(path.relative(root,full));}
  }
 }
}
walk(root);
