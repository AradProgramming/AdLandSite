/* AdLand Studio offline shell — public static content only. */
'use strict';
const CACHE_NAME='adland-studio-shell-v34';
const BASE='/AdLandSite/';
const SHELL=[
  BASE,BASE+'index.html',BASE+'offline.html',BASE+'404.html',BASE+'manifest.json',
  BASE+'nexus/',BASE+'canvas/',BASE+'pulse/',BASE+'frame/',BASE+'atlas/',BASE+'forge/',BASE+'prism/',BASE+'chrono/',BASE+'echo/',BASE+'relay/',BASE+'orbit/',BASE+'anidiary/',BASE+'roshd/',BASE+'ai-tools/',BASE+'face2face/',BASE+'keepkit/',BASE+'omega/',BASE+'updates/',BASE+'promo/',BASE+'journal/',BASE+'journal/articles/local-first.html',BASE+'journal/articles/building-reliable-software.html',BASE+'journal/articles/working-with-ai.html',BASE+'journal/articles/release-trust.html',BASE+'compatibility/',BASE+'support/',
  BASE+'learning/app-inventor/',BASE+'learning/html-css/',BASE+'learning/python/',BASE+'learning/scratch/',BASE+'learning/tkinter/',
  BASE+'assets/adland-system.css',BASE+'assets/adland-system.js?v=20261205-sys5',BASE+'assets/adland-ui.css',BASE+'assets/adland-brand-system-2026.css?v=20261205-brand20',
  BASE+'assets/adland-signature.css?v=20261205-sfx3',BASE+'assets/adland-signature.js?v=20261205-sfx3',BASE+'assets/adland-omega-project.css?v=20261205-omega1',BASE+'omega/omega.css?v=20261205-omega1',BASE+'omega/omega.js?v=20261205-omega1',
  BASE+'assets/adland-studio-3d.css?v=20261205-3d2',BASE+'assets/adland-brand-refinement.css',BASE+'assets/adland-studio-3d.js',
  BASE+'assets/adland-ecosystem.js?v=20261205-eco8',BASE+'assets/adland-language.js',BASE+'assets/adland-admin.js',BASE+'assets/adland-face2face.js',BASE+'assets/adland-release-radar.js',
  BASE+'assets/adland-universal-glass.css',BASE+'assets/adland-universal-motion.js',
  BASE+'assets/learning.css',BASE+'assets/learning-site.js?v=20261205-learn3',BASE+'app-manifest.json',BASE+'sitemap.xml',
  BASE+'assets/logo/adland-logo.svg',BASE+'assets/logo/adland-logo-transparent.svg',
  BASE+'assets/icons/projects/KeepKit_icon.svg'
];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE_NAME).then(async cache=>{
    await Promise.all(SHELL.map(async path=>{
      try{
        const response=await fetch(path,{cache:'reload'});
        if(response.ok&&response.type==='basic')await cache.put(path,response);
      }catch(_){}
    }));
  }).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('adland-studio-shell-')&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin||!url.pathname.startsWith(BASE))return;
  // Keep the private management console out of the public offline cache.
  if(url.pathname.startsWith(BASE+'brand-engine/')){event.respondWith(fetch(request));return;}
  if(url.pathname===BASE+'app-manifest.json'){
    event.respondWith(fetch(request).then(response=>{
      if(response.ok&&response.type==='basic'){const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));}
      return response;
    }).catch(async()=>{
      const cache=await caches.open(CACHE_NAME);
      return (await cache.match(request,{ignoreSearch:true}))||Response.error();
    }));
    return;
  }
  if(request.mode==='navigate'){
    event.respondWith(fetch(request).then(response=>{
      if(response.ok){const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));}
      return response;
    }).catch(async()=>{
      const cache=await caches.open(CACHE_NAME);
      return (await cache.match(request,{ignoreSearch:true}))||(await cache.match(BASE+'offline.html'))||Response.error();
    }));
    return;
  }
  event.respondWith(caches.match(request,{ignoreSearch:true}).then(cached=>{
    if(cached)return cached;
    return fetch(request).then(response=>{
      if(response.ok&&response.type==='basic'){const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));}
      return response;
    });
  }));
});
