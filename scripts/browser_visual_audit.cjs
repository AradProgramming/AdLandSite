#!/usr/bin/env node
'use strict';

/**
 * Headless browser regression sweep for AdLand public pages.
 * Checks desktop/mobile horizontal overflow, broken images, unlabeled controls,
 * and uncaught JavaScript exceptions with a real Chromium engine.
 */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const { spawn } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const CHROME = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
].find(p => fs.existsSync(p));
if (!CHROME) throw new Error('Chrome/Edge was not found in the standard installation paths.');

const HOST = '127.0.0.1';
const HTTP_PORT = Number(process.env.AUDIT_PORT || 18773);
const CDP_PORT = Number(process.env.AUDIT_CDP_PORT || 9223);
const PROFILE = path.join(os.tmpdir(), 'adland-visual-audit-' + process.pid);
const OUT = path.resolve(ROOT, '..', '..', '05_Documentation', 'QA', process.env.AUDIT_OUTPUT || 'interactive-visual-audit-2026-12-05.json');
const SCREENSHOT_ENV = process.env.AUDIT_SCREENSHOT_DIR;
const SCREENSHOT_DIR = SCREENSHOT_ENV && SCREENSHOT_ENV !== '0' && SCREENSHOT_ENV.toLowerCase() !== 'false' ? path.resolve(SCREENSHOT_ENV) : null;

const MIME = {
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg',
  '.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2','.woff':'font/woff',
  '.webmanifest':'application/manifest+json'
};

function listPages(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || ['node_modules','release','products'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listPages(full, out);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) {
      const rel = path.relative(ROOT, full).split(path.sep).join('/');
      const parts = rel.toLowerCase().split('/');
      if (!parts.some(p => ['admin','brand-engine','private','desktop-renderer'].includes(p)) && !rel.toLowerCase().startsWith('anidiary-app/renderer/')) out.push(rel);
    }
  }
  return out.sort();
}
function routeFor(rel) {
  if (path.posix.basename(rel).toLowerCase() !== 'index.html') return '/' + rel;
  const parent = path.posix.dirname(rel);
  return parent === '.' ? '/' : '/' + parent + '/';
}
function wait(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
function safeSend(res, status, body, type) {
  res.writeHead(status, {'content-type': type || 'text/plain; charset=utf-8','cache-control':'no-store'});
  res.end(body);
}
const server = http.createServer((req, res) => {
  let target;
  try {
    let pathname = decodeURIComponent(new URL(req.url, 'http://' + HOST).pathname);
    // GitHub Pages serves this project below /AdLandSite/; mirror that base path locally.
    if (pathname === '/AdLandSite') pathname = '/';
    else if (pathname.startsWith('/AdLandSite/')) pathname = pathname.slice('/AdLandSite'.length);
    target = path.resolve(ROOT, '.' + pathname);
    if (target !== ROOT && !target.startsWith(ROOT + path.sep)) return safeSend(res,403,'Forbidden');
    if (fs.existsSync(target) && fs.statSync(target).isDirectory()) target = path.join(target,'index.html');
    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) return safeSend(res,404,'Not found');
    const ext = path.extname(target).toLowerCase();
    safeSend(res,200,fs.readFileSync(target),MIME[ext] || 'application/octet-stream');
  } catch (e) { safeSend(res,400,'Bad request'); }
});

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.next = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.ready = new Promise((resolve,reject) => {
      const timer = setTimeout(()=>reject(new Error('CDP WebSocket connection timeout')),8000);
      this.ws.addEventListener('open',()=>{clearTimeout(timer);resolve();},{once:true});
      this.ws.addEventListener('error',()=>{clearTimeout(timer);reject(new Error('CDP WebSocket connection failed'));},{once:true});
    });
    this.ws.addEventListener('message',event=>{
      let msg; try { msg=JSON.parse(event.data); } catch(_) { return; }
      if (msg.id && this.pending.has(msg.id)) {
        const p=this.pending.get(msg.id); this.pending.delete(msg.id);
        clearTimeout(p.timer);
        if (msg.error) p.reject(new Error(msg.error.message || 'CDP error'));
        else p.resolve(msg.result);
      } else if (msg.method) {
        for (const fn of (this.listeners.get(msg.method)||[])) fn(msg.params||{});
      }
    });
  }
  on(method, fn) {
    const arr=this.listeners.get(method)||[]; arr.push(fn); this.listeners.set(method,arr);
  }
  off(method, fn) {
    const arr=this.listeners.get(method)||[]; const index=arr.indexOf(fn);
    if(index>=0)arr.splice(index,1);
  }
  async send(method, params={}) {
    await this.ready;
    const id=++this.next;
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{this.pending.delete(id);reject(new Error('CDP timeout: '+method));},7000);
      this.pending.set(id,{resolve,reject,timer});
      this.ws.send(JSON.stringify({id,method,params}));
    });
  }
  close() { try { this.ws.close(); } catch(_) {} }
}

async function navigateAndWait(cdp,url,maxWait=8000) {
  let timer;
  const loaded=new Promise(resolve=>{
    const finish=()=>{clearTimeout(timer);cdp.off('Page.loadEventFired',finish);resolve(true)};
    cdp.on('Page.loadEventFired',finish);
    timer=setTimeout(()=>{cdp.off('Page.loadEventFired',finish);resolve(false)},maxWait);
  });
  const navigation=await cdp.send('Page.navigate',{url});
  const didLoad=await loaded;
  await wait(250);
  return {didLoad,error:navigation.errorText||null};
}

async function waitForCdp() {
  for (let i=0;i<80;i++) {
    try {
      const r=await fetch('http://'+HOST+':'+CDP_PORT+'/json/version');
      if (r.ok) return await r.json();
    } catch(_) {}
    await wait(150);
  }
  throw new Error('Chrome DevTools endpoint did not become ready.');
}

(async()=>{
  let browser, cdp, exitCode=0;
  try {
    await new Promise((resolve,reject)=>server.listen(HTTP_PORT,HOST,resolve).once('error',reject));
    browser=spawn(CHROME,[
      '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
      '--disable-background-networking','--disable-extensions','--remote-allow-origins=*',
      '--remote-debugging-port='+CDP_PORT,'--user-data-dir='+PROFILE,
      'about:blank'
    ],{stdio:'ignore',windowsHide:true});
    const version=await waitForCdp();
    const targetRes=await fetch('http://'+HOST+':'+CDP_PORT+'/json/new?about:blank',{method:'PUT'});
    if(!targetRes.ok) throw new Error('Unable to create Chrome tab: '+targetRes.status);
    const target=await targetRes.json();
    cdp=new CDP(target.webSocketDebuggerUrl);
    const errors=[];
    const httpFailures=[];
    const requests=new Map();
    const localOrigin='http://'+HOST+':'+HTTP_PORT;
    cdp.on('Network.requestWillBeSent',p=>requests.set(p.requestId,p.request?.url||''));
    cdp.on('Network.responseReceived',p=>{const url=p.response?.url||'';if(url.startsWith(localOrigin)&&p.response.status>=400)httpFailures.push({url,status:p.response.status});});
    cdp.on('Network.loadingFailed',p=>{const url=requests.get(p.requestId)||'';if(url.startsWith(localOrigin))httpFailures.push({url,error:p.errorText||'request failed'});});
    cdp.on('Runtime.exceptionThrown',p=>{
      const d=p.exceptionDetails||{};
      errors.push({kind:'exception',text:d.exception?.description||d.text||'Uncaught exception',url:d.url||'',line:d.lineNumber});
    });
    cdp.on('Runtime.consoleAPICalled',p=>{
      if(p.type==='error') errors.push({kind:'console',text:(p.args||[]).map(a=>a.value||a.description||'').join(' ').slice(0,240)});
    });
    cdp.on('Log.entryAdded',p=>{
      const e=p.entry||{};
      if(e.level==='error' && String(e.url||'').startsWith(localOrigin)) errors.push({kind:'log',text:String(e.text||'').slice(0,240),url:e.url||''});
    });
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride',{width:1440,height:960,deviceScaleFactor:1,mobile:false});
    const allPages=listPages(ROOT);
    const routeFilters=(process.env.AUDIT_ROUTES||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
    const pages=routeFilters.length?allPages.filter(rel=>routeFilters.some(token=>token==='home'?routeFor(rel)==='/':routeFor(rel).toLowerCase().includes(token))):allPages;
    const allViewports=[
      {name:'mobile-360',width:360,height:800,mobile:true},
      {name:'mobile-390',width:390,height:844,mobile:true},
      {name:'tablet-768',width:768,height:1024,mobile:true},
      {name:'laptop-1024',width:1024,height:768,mobile:false},
      {name:'desktop',width:1440,height:960,mobile:false},
      {name:'wide-1920',width:1920,height:1080,mobile:false}
    ];
    const viewportFilters=(process.env.AUDIT_VIEWPORTS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
    const viewports=viewportFilters.length?allViewports.filter(v=>viewportFilters.includes(v.name)):allViewports;
    const results=[];
    const interactionResults=[];
    const screenshotFailures=[];
    for (const viewport of viewports) {
      await cdp.send('Emulation.setDeviceMetricsOverride',{
        width:viewport.width,height:viewport.height,deviceScaleFactor:1,mobile:viewport.mobile
      });
      for (const rel of pages) {
        errors.length=0;
        httpFailures.length=0;
        const route=routeFor(rel);
        await navigateAndWait(cdp,'http://'+HOST+':'+HTTP_PORT+route);
        if(SCREENSHOT_DIR) await wait(route === '/' ? 1200 : 850); // allow route-specific reveal transitions to settle before visual capture
        if(SCREENSHOT_DIR){
          try{
            const shot=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,fromSurface:true});
            fs.mkdirSync(SCREENSHOT_DIR,{recursive:true});
            const routeKey=route.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')||'home';
            fs.writeFileSync(path.join(SCREENSHOT_DIR,viewport.name+'-'+routeKey+'.png'),Buffer.from(shot.data,'base64'));
          }catch(error){
            screenshotFailures.push({route,viewport:viewport.name,error:error.message});
          }
        }
        let metrics={};
        try {
          const value=await cdp.send('Runtime.evaluate',{
            expression:`(()=>{const root=document.documentElement,body=document.body;const visible=el=>{const s=getComputedStyle(el);return s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity||1)>.05};const buttons=[...document.querySelectorAll('button,[role="button"],input[type="button"],input[type="submit"]')];const controls=buttons.filter(b=>visible(b)&&!(b.getAttribute('aria-label')||b.getAttribute('title')||b.innerText.trim()||b.value||b.querySelector('img[alt]'))).map(b=>({id:b.id,tag:b.tagName,className:String(b.className||'').slice(0,80),html:b.outerHTML.slice(0,180)})).slice(0,10);const scrollNodes=[...document.querySelectorAll('body *')].filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+3).map(el=>({tag:el.tagName,id:el.id,className:String(el.className||'').slice(0,80),clientWidth:el.clientWidth,scrollWidth:el.scrollWidth,overflowX:getComputedStyle(el).overflowX})).slice(0,15);const imgs=[...document.images].filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.getAttribute('src')||i.currentSrc).slice(0,10);const overflowEls=[...document.querySelectorAll('body *')].filter(el=>{if(['SCRIPT','STYLE','META','LINK'].includes(el.tagName)||!visible(el))return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&(r.left < -2||r.right>innerWidth+2)}).map(el=>{const r=el.getBoundingClientRect();return{tag:el.tagName,id:el.id,className:String(el.className||'').slice(0,90),text:(el.innerText||'').trim().slice(0,70),left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),position:getComputedStyle(el).position}}).slice(0,12);const sfx=[...document.querySelectorAll('#sound,#sfx,#orbitSfx,#al-sfx-toggle,#learnSfxToggle,#jrSfxToggle')].map(b=>({id:b.id,text:b.innerText,pressed:b.getAttribute('aria-pressed'),label:b.getAttribute('aria-label')}));const navDebug=(()=>{const ids=['#primaryNav','#alCommandOpen','#alCommandOpenMenu','#lang','#motionBtn','#menuToggle','.al-nav-cta'];return ids.map(sel=>{const el=document.querySelector(sel);if(!el)return{selector:sel,missing:true};const r=el.getBoundingClientRect(),s=getComputedStyle(el);return{selector:sel,display:s.display,visibility:s.visibility,position:s.position,left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),height:Math.round(r.height),parentClass:el.parentElement?.className||''}})})();const navRoot=document.querySelector('.al-nav');const navParts=navRoot?[...navRoot.children].filter(visible).map(el=>{const r=el.getBoundingClientRect();return{id:el.id||el.className,left:r.left,right:r.right,top:r.top,bottom:r.bottom}}):[];const navigationOverlaps=[];for(let i=0;i<navParts.length;i++)for(let j=i+1;j<navParts.length;j++){const a=navParts[i],b=navParts[j],w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(w>2&&h>2)navigationOverlaps.push({a:a.id,b:b.id,width:Math.round(w),height:Math.round(h)})}const floatingNodes=[...document.querySelectorAll('#al-sfx-toggle,#al-keyhelp,#al-share,#learnSfxToggle,#jrSfxToggle,#learnBackTop,#al-backtop,#orbitSfx')].filter(visible);const floating=floatingNodes.map(el=>{const r=el.getBoundingClientRect();return{id:el.id||el.className,left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height,opacity:Number(getComputedStyle(el).opacity||1)}});const floatingOverlaps=[];for(let i=0;i<floating.length;i++)for(let j=i+1;j<floating.length;j++){const a=floating[i],b=floating[j],w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(w>2&&h>2)floatingOverlaps.push({a:a.id,b:b.id,width:Math.round(w),height:Math.round(h)})}const rings=[...document.querySelectorAll('.al-ring-three,.al-orb-axis,.al-orb-scene')].map(el=>({className:el.className,display:getComputedStyle(el).display,rect:(()=>{const r=el.getBoundingClientRect();return{left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),height:Math.round(r.height)}})()}));return{route:location.pathname,title:document.title,ready:document.readyState,viewport:innerWidth,documentWidth:root?root.scrollWidth:0,bodyWidth:body?body.scrollWidth:0,overflow:!!root&&(root.scrollWidth>innerWidth+1||(body&&body.scrollWidth>innerWidth+1&&getComputedStyle(body).overflowX==='visible')),htmlOverflowX:root?getComputedStyle(root).overflowX:'',bodyOverflowX:body?getComputedStyle(body).overflowX:'',scrollOverflowNodes:scrollNodes,overflowElements:overflowEls,h1:!!document.querySelector('h1'),visibleButtons:buttons.filter(visible).length,unlabelledButtons:controls.length,unlabelledButtonDetails:controls,brokenImages:imgs,orbitElements:rings,sfxControls:sfx,navigationDebug:navDebug,navigationParts:navParts,navigationOverlaps,floatingControls:floating,floatingControlOverlaps:floatingOverlaps,scrollHeight:root?root.scrollHeight:0}})()`,
            returnByValue:true,awaitPromise:true
          });
          metrics=value.result?.value||{};
          const sfxResult=await cdp.send('Runtime.evaluate',{expression:`(()=>{const button=document.querySelector('#sound,#sfx,#orbitSfx,#al-sfx-toggle,#learnSfxToggle,#jrSfxToggle');if(!button)return{present:false};let saved=null,hadValue=false;try{saved=localStorage.getItem('adland-sfx');hadValue=saved!==null}catch(_){}const before=button.getAttribute('aria-pressed');button.click();const toggled=button.getAttribute('aria-pressed');button.click();const restored=button.getAttribute('aria-pressed');try{if(hadValue)localStorage.setItem('adland-sfx',saved);else localStorage.removeItem('adland-sfx')}catch(_){}return{present:true,before,toggled,restored,works:before!==null&&before!==toggled&&before===restored}})()`,returnByValue:true});
          metrics.sfxToggleTest=sfxResult.result?.value||null;
          const langResult=await cdp.send('Runtime.evaluate',{expression:`(()=>{const isJournal=location.pathname.startsWith('/journal/');const candidates=isJournal?['#jrLanguage']:['#lang','#language-toggle','#offlineLanguage','#langBtn','#languageToggle','#omegaLangToggle','.lang-toggle'];const button=candidates.map(selector=>document.querySelector(selector)).find(Boolean);if(!button)return{present:false,works:true};const before=document.documentElement.lang,beforeDir=document.documentElement.dir;let auditClickCount=0,stateAtAuditClick=null;button.addEventListener('click',()=>{auditClickCount++;stateAtAuditClick=document.documentElement.lang},{once:true});button.click();const changed=document.documentElement.lang,changedDir=document.documentElement.dir;let clicks=1;while(document.documentElement.lang!==before&&clicks<5){button.click();clicks++}const restored=document.documentElement.lang,restoredDir=document.documentElement.dir;const listeners=typeof getEventListeners==='function'?getEventListeners(button):null;return{present:true,button:button.id||button.className,disabled:button.disabled,textBefore:button.textContent,clickListeners:listeners?.click?.length??null,auditClickCount,stateAtAuditClick,documentReadyState:document.readyState,scriptResources:performance.getEntriesByType('resource').filter(r=>r.name.includes('journal.js')).map(r=>({name:r.name,duration:Math.round(r.duration),transferSize:r.transferSize})),scripts:[...document.scripts].map(s=>s.getAttribute('src')).filter(Boolean),before,changed,restored,beforeDir,changedDir,restoredDir,clicks,works:before!==changed&&before===restored&&beforeDir!==changedDir&&beforeDir===restoredDir}})()`,returnByValue:true,includeCommandLineAPI:true});
          metrics.languageToggleTest=langResult.result?.value||null;
          if(route==='/'&&viewport.width<=560){
            const menuResult=await cdp.send('Runtime.evaluate',{expression:`(()=>{const nav=document.querySelector('#nav'),menu=document.querySelector('#menuToggle'),quick=document.querySelector('#alCommandOpenMenu'),dialog=document.querySelector('#alCommandPalette');if(!nav||!menu||!quick||!dialog)return{present:false,works:false};if(!nav.classList.contains('is-open'))menu.click();const opened=nav.classList.contains('is-open')&&menu.getAttribute('aria-expanded')==='true';quick.click();const closed=!nav.classList.contains('is-open')&&menu.getAttribute('aria-expanded')==='false';const commandOpen=!!dialog.open;if(commandOpen)dialog.close();return{present:true,opened,closed,commandOpen,works:opened&&closed&&commandOpen}})()`,returnByValue:true});
            metrics.mobileQuickCommandTest=menuResult.result?.value||null;
          }
        } catch(e) { metrics={route,evalError:e.message}; }
        results.push({
          viewportName:viewport.name, ...metrics,
          jsErrors:errors.slice(0,8), jsErrorCount:errors.length,
          httpFailures:httpFailures.slice(0,12), httpFailureCount:httpFailures.length
        });
        if(results.length % 25 === 0) console.log('Audited '+results.length+' / '+(pages.length*viewports.length)+' route/viewport checks.');
      }
      if(viewport.name==='desktop'){
        errors.length=0;
        httpFailures.length=0;
        await navigateAndWait(cdp,'http://'+HOST+':'+HTTP_PORT+'/');
        const run=await cdp.send('Runtime.evaluate',{
          expression:`(()=>{const result={};const cards=[...document.querySelectorAll('.appsGrid .app')];result.catalogueCount=cards.length;
const visible=()=>cards.filter(card=>card.dataset.hiddenFilter!=='1'&&card.getAttribute('aria-hidden')!=='true').length;
const focus=document.querySelector('.productFilter[data-filter="focus"]');focus?.click();const focused=visible();result.focusFilter={found:!!focus,visible:focused,works:!!focus&&focused>0&&focused<cards.length};
document.querySelector('.productFilter[data-filter="all"]')?.click();
const search=document.querySelector('#adlandAppSearch');if(search){search.value='KeepKit';search.dispatchEvent(new Event('input',{bubbles:true}));}const matching=visible();result.search={found:!!search,visible:matching,works:!!search&&matching>0&&matching<cards.length};document.querySelector('#alAppReset')?.click();result.reset={visible:visible(),works:visible()===cards.length};
const compareButtons=[...document.querySelectorAll('.al-compare')].slice(0,2);compareButtons.forEach(b=>b.click());document.querySelector('#alCompareOpen')?.click();const compareDialog=document.querySelector('#alCompareDialog');result.compare={buttons:compareButtons.length,open:!!compareDialog?.open,rows:compareDialog?.querySelectorAll('tbody tr').length||0,works:compareButtons.length===2&&!!compareDialog?.open&&(compareDialog?.querySelectorAll('tbody tr').length||0)>=3};compareDialog?.close();compareButtons.forEach(b=>b.click());
const commandButton=document.querySelector('#alCommandOpen');commandButton?.click();const command=document.querySelector('#alCommandPalette');const commandInput=command?.querySelector('.al-command-input');if(commandInput){commandInput.value='KeepKit';commandInput.dispatchEvent(new Event('input',{bubbles:true}));}const commandRows=command?.querySelectorAll('.al-command-item').length||0;result.commandPalette={open:!!command?.open,results:commandRows,works:!!commandButton&&!!command?.open&&commandRows>0};command?.close();
const selfTest=document.querySelector('#adlandSelfTest');selfTest?.click();const diagnostics=document.querySelector('#alDiagnostics');const diagnosticRows=diagnostics?.querySelectorAll('.al-check').length||0;result.diagnostics={open:!!diagnostics?.open,checks:diagnosticRows,works:!!selfTest&&!!diagnostics?.open&&diagnosticRows>=6};diagnostics?.close();
const motion=document.querySelector('#motionBtn');if(motion&&!motion.disabled){const before=motion.getAttribute('aria-pressed');motion.click();const changed=motion.getAttribute('aria-pressed')!==before;motion.click();result.motion={found:true,changed,restored:motion.getAttribute('aria-pressed')===before,works:changed&&motion.getAttribute('aria-pressed')===before}}else result.motion={found:!!motion,disabled:!!motion?.disabled,works:!!motion&&motion.disabled};
const ringSelectors=['.al-ring-one','.al-ring-two','.al-ring-three'];const ringStyles=ringSelectors.map(selector=>{const el=document.querySelector(selector);return el?getComputedStyle(el).transform:'missing'});result.orbit3D={found:ringStyles.every(x=>x!=='missing'),distinctTransforms:new Set(ringStyles).size,transforms:ringStyles,works:ringStyles.every(x=>x!=='missing')&&new Set(ringStyles).size===3};
return result})()`,
          returnByValue:true,awaitPromise:true
        });
        interactionResults.push(run.result?.value||{error:'Could not read interaction test results'});
      }
    }
    const report={
      generatedAt:new Date().toISOString(),
      browser:version.Browser,
      chromePath:CHROME,
      pageCount:pages.length,
      viewportCount:viewports.length,
      results,
      interactions:interactionResults,
      screenshotFailures,
      summary:{
        totalChecks:results.length,
        overflow:results.filter(x=>x.overflow).map(x=>({route:x.route,viewport:x.viewportName,viewportWidth:x.viewport,documentWidth:x.documentWidth,bodyWidth:x.bodyWidth,elements:x.overflowElements})),
        jsExceptions:results.filter(x=>x.jsErrorCount).map(x=>({route:x.route,viewport:x.viewportName,count:x.jsErrorCount,first:x.jsErrors[0]})),
        httpFailures:results.filter(x=>x.httpFailureCount).map(x=>({route:x.route,viewport:x.viewportName,failures:x.httpFailures})),
        brokenImages:results.filter(x=>(x.brokenImages||[]).length).map(x=>({route:x.route,viewport:x.viewportName,images:x.brokenImages})),
        unlabelledControls:results.filter(x=>x.unlabelledButtons).map(x=>({route:x.route,viewport:x.viewportName,count:x.unlabelledButtons,details:x.unlabelledButtonDetails})),
        sfxFailures:results.filter(x=>x.sfxToggleTest?.present&&!x.sfxToggleTest.works).map(x=>({route:x.route,viewport:x.viewportName,test:x.sfxToggleTest})),
        missingSfxControls:[...new Set(results.filter(x=>x.sfxToggleTest?.present===false).map(x=>x.route))],
        floatingControlOverlaps:results.filter(x=>(x.floatingControlOverlaps||[]).length).map(x=>({route:x.route,viewport:x.viewportName,overlaps:x.floatingControlOverlaps,controls:x.floatingControls})),
        mobileQuickCommandFailures:results.filter(x=>x.mobileQuickCommandTest?.present&&!x.mobileQuickCommandTest.works).map(x=>({route:x.route,viewport:x.viewportName,test:x.mobileQuickCommandTest})),
        navigationOverlaps:results.filter(x=>(x.navigationOverlaps||[]).length).map(x=>({route:x.route,viewport:x.viewportName,overlaps:x.navigationOverlaps,parts:x.navigationParts})),
        languageFailures:results.filter(x=>x.languageToggleTest?.present&&!x.languageToggleTest.works).map(x=>({route:x.route,viewport:x.viewportName,test:x.languageToggleTest})),
        interactionFailures:interactionResults.flatMap(x=>Object.entries(x).filter(([key,value])=>value&&typeof value==='object'&&value.works===false).map(([key,value])=>({feature:key,details:value})))
      }
    };
    fs.mkdirSync(path.dirname(OUT),{recursive:true});
    fs.writeFileSync(OUT,JSON.stringify(report,null,2));
    console.log(JSON.stringify({report:OUT,browser:report.browser,pageCount:pages.length,totalChecks:results.length,summary:report.summary},null,2));
    if (report.summary.overflow.length || report.summary.jsExceptions.length || report.summary.httpFailures.length || report.summary.brokenImages.length || report.summary.unlabelledControls.length || report.summary.sfxFailures.length || report.summary.languageFailures.length || report.summary.missingSfxControls.length || report.summary.floatingControlOverlaps.length || report.summary.navigationOverlaps.length || report.summary.mobileQuickCommandFailures.length || report.summary.interactionFailures.length) exitCode=1;
  } catch(e) {
    console.error('BROWSER AUDIT FAILED:',e.stack||e);
    exitCode=2;
  } finally {
    try { cdp?.close(); } catch(_) {}
    try { browser?.kill(); } catch(_) {}
    try { server.close(); } catch(_) {}
    try { fs.rmSync(PROFILE,{recursive:true,force:true}); } catch(_) {}
  }
  process.exitCode=exitCode;
})();
