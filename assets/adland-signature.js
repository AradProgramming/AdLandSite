/* AdLand Signal — a consistent orbital monogram across the ecosystem. */
(()=>{'use strict';
const source=document.currentScript;
const assetsBase=source?new URL('.',source.src):new URL('./assets/',document.baseURI);
const mark=new URL('brand/adland-signal.svg',assetsBase).href;
const stylesheet=new URL('adland-signature.css',assetsBase).href;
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
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',addSeal,{once:true});else addSeal();
})();