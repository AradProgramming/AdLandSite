/* AdLand Signal — a consistent orbital monogram across the ecosystem. */
(()=>{'use strict';
const source=document.currentScript;
const assetsBase=source?new URL('.',source.src):new URL('./assets/',document.baseURI);
const mark=new URL('brand/adland-signal.svg',assetsBase).href;
const stylesheet=new URL('adland-signature.css?v=20261205-sfx3',assetsBase).href;
if(![...document.querySelectorAll('link[rel=stylesheet]')].some(x=>x.href.includes('adland-signature.css'))){
 const link=document.createElement('link');
 link.rel='stylesheet';link.href=stylesheet;link.dataset.adlandSignature='true';
 document.head.append(link);
}
function addSeal(){
 const footer=document.querySelector('footer');
 if(!footer||footer.querySelector('.al-signature-seal'))return;
 const brand=footer.querySelector('.al-footer-brand,.footer-brand,.brand-footer,[data-adland-footer-brand]')
  ||footer.querySelector('a[href="../"],a[href="../../"],a[href="/"],a[href="./"]')
  ||footer.querySelector('b')
  ||footer.querySelector('span:first-child');
 if(!brand)return;
 const seal=document.createElement('span');
 seal.className='al-signature-seal al-signal-pulse';
 seal.setAttribute('aria-hidden','true');
 const img=document.createElement('img');
 img.src=mark;img.alt='';img.width=34;img.height=34;img.decoding='async';
 seal.append(img);brand.prepend(seal);
}
function addSiteSfx(){
 const route=location.pathname.toLowerCase();
 if(route.includes('/brand-engine/')||route.includes('/anidiary-app/renderer/'))return;
 const ownsSfx=!!document.querySelector('#sound,#sfx,#orbitSfx,#al-sfx-toggle,#learnSfxToggle,#jrSfxToggle');
 const hasLearningController=[...document.scripts].some(script=>script.src.includes('learning-site.js'));
 const usesEcosystem=[...document.scripts].some(script=>script.src.includes('adland-ecosystem.js'));
 if(ownsSfx||hasLearningController||usesEcosystem||!document.body)return;
 const key='adland-sfx';
 const read=()=>{try{return localStorage.getItem(key)!=='off'}catch(_){return false}};
 const write=on=>{try{localStorage.setItem(key,on?'on':'off')}catch(_){}};
 const fa=()=>String(document.documentElement.lang||'fa').toLowerCase().startsWith('fa');
 const copy=(faText,enText)=>fa()?faText:enText;
 const button=document.createElement('button');
 button.id='al-sfx-toggle';button.type='button';
 button.className='al-signature-sfx';
 const paint=()=>{
  const on=read();
  button.textContent=copy(on?'صدا روشن':'صدا خاموش',on?'SOUND ON':'SOUND OFF');
  button.setAttribute('aria-pressed',String(on));
  button.setAttribute('aria-label',copy(on?'خاموش کردن صداهای رابط':'روشن کردن صداهای رابط',on?'Turn interface sounds off':'Turn interface sounds on'));
  button.title=copy(on?'صداهای رابط فعال هستند':'صداهای رابط غیرفعال هستند',on?'Interface sounds are enabled':'Interface sounds are disabled');
 };
 const audio={context:null,lastAt:-Infinity};
 const tone=kind=>{
  if(!read())return;
  try{
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio)return;
   const ctx=audio.context||(audio.context=new Audio());
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   const now=ctx.currentTime;
   if(now-audio.lastAt<.025)return;
   audio.lastAt=now;
   const notes={tap:[420,610,.055,.008],nav:[500,740,.065,.007],open:[440,820,.11,.012],close:[330,220,.08,.01],success:[500,930,.16,.012],error:[220,135,.13,.01]};
   const n=notes[kind]||notes.tap;
   const oscillator=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
   oscillator.type='sine';oscillator.frequency.setValueAtTime(n[0],now);oscillator.frequency.exponentialRampToValueAtTime(n[1],now+n[2]*.7);
   filter.type='lowpass';filter.frequency.setValueAtTime(2800,now);
   gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(n[3],now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+n[2]);
   oscillator.connect(filter).connect(gain).connect(ctx.destination);oscillator.start(now);oscillator.stop(now+n[2]+.012);
  }catch(_){}
 };
 button.addEventListener('click',()=>{
  const on=!read();write(on);paint();if(on)tone('success');
 });
 window.addEventListener('storage',event=>{if(event.key===key)paint()});
 new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 document.addEventListener('pointerdown',event=>{
  const control=event.target.closest('a,button,[role="button"],summary,input[type="button"],input[type="submit"]');
  if(!control||control===button||control.dataset.sfxIgnore==='1')return;
  const label=((control.id||'')+' '+(control.textContent||'')).toLowerCase();
  const kind=/close|cancel|بستن|لغو/.test(label)?'close':/delete|remove|error|حذف|خطا/.test(label)?'error':/save|success|done|copy|ذخیره|کپی/.test(label)?'success':/open|download|start|launch|شروع|دانلود|ورود/.test(label)?'open':control.closest('nav,header')?'nav':'tap';
  tone(kind);
 },{passive:true});
 document.body.appendChild(button);paint();
}
function init(){addSeal();addSiteSfx()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();