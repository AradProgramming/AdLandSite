#!/usr/bin/env node
'use strict';

// Bump only the first-party files changed by the interaction/visual QA pass.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const skip=new Set(['.git','node_modules','release','products']);
const replacements=[
  [/((?:\.\.\/)*assets\/adland-brand-system-2026\.css)(?:\?[^"'\s>]*)?/g,'$1?v=20261205-brand20'],
  [/((?:\.\.\/)*assets\/adland-signature\.css)(?:\?[^"'\s>]*)?/g,'$1?v=20261205-sfx3'],
  [/((?:\.\.\/)*assets\/adland-signature\.js)(?:\?[^"'\s>]*)?/g,'$1?v=20261205-sfx3'],
  [/((?:\.\.\/)*assets\/adland-studio-3d\.css)(?:\?[^"'\s>]*)?/g,'$1?v=20261205-3d2'],
  [/((?:\.\.\/)*assets\/adland-ecosystem\.js)(?:\?[^"'\s>]*)?/g,'$1?v=20261205-eco8'],
  [/((?:\.\.\/)*assets\/adland-system\.js)(?:\?[^"'\s>]*)?/g,'$1?v=20261205-sys5'],
  [/((?:\.\.\/)*assets\/learning-site\.js)(?:\?[^"'\s>]*)?/g,'$1?v=20261205-learn3'],
  [/((?:\.\.\/)*journal\/journal\.js)(?:\?[^"'\s>]*)?/g,'$1?v=20261205-journal2']
];
const allowed=new Set(['.html','.js','.css','.json','.xml','.webmanifest']);
const changed=[];
function walk(dir){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    if(entry.name.startsWith('.')||skip.has(entry.name))continue;
    const full=path.join(dir,entry.name);
    if(entry.isDirectory()){
      if(full.toLowerCase().includes(path.join('anidiary-app','renderer').toLowerCase()))continue;
      walk(full);
    }else if(entry.isFile()&&allowed.has(path.extname(entry.name).toLowerCase())){
      const before=fs.readFileSync(full,'utf8');
      let after=before;
      for(const [regex,replacement] of replacements)after=after.replace(regex,replacement);
      if(after!==before){fs.writeFileSync(full,after,'utf8');changed.push(path.relative(root,full));}
    }
  }
}
walk(root);
console.log(JSON.stringify({changedFiles:changed.length,versions:replacements.map(([,replacement])=>replacement),files:changed},null,2));
