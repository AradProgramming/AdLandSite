(()=>{'use strict';
const cfg=window.ADLAND_SUPABASE||{};
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={
 fa:{search:'\u062c\u0633\u062a\u200c\u0648\u062c\u0648 \u062f\u0631 \u0645\u0642\u0627\u0644\u0647\u200c\u0647\u0627\u2026',count:'\u0645\u0642\u0627\u0644\u0647',empty:'\u0645\u0642\u0627\u0644\u0647\u200c\u0627\u06cc \u0628\u0627 \u0627\u06cc\u0646 \u062c\u0633\u062a\u200c\u0648\u062c\u0648 \u067e\u06cc\u062f\u0627 \u0646\u0634\u062f. \u0639\u0628\u0627\u0631\u062a \u06cc\u0627 \u062f\u0633\u062a\u0647 \u0631\u0627 \u062a\u063a\u06cc\u06cc\u0631 \u0628\u062f\u0647.',read:'\u0645\u0637\u0627\u0644\u0639\u0647 \u0645\u0642\u0627\u0644\u0647 \u2190',journal:'\u0628\u0627\u0632\u06af\u0634\u062a \u0628\u0647 \u0698\u0648\u0631\u0646\u0627\u0644',notFound:'\u0627\u06cc\u0646 \u0645\u0642\u0627\u0644\u0647 \u0645\u0645\u06a9\u0646 \u0627\u0633\u062a \u062d\u0630\u0641 \u0634\u062f\u0647 \u06cc\u0627 \u0647\u0646\u0648\u0632 \u0645\u0646\u062a\u0634\u0631 \u0646\u0634\u062f\u0647 \u0628\u0627\u0634\u062f.'},
 en:{search:'Search articles\u2026',count:'articles',empty:'No matching articles. Try another phrase or category.',read:'READ ARTICLE \u2192',journal:'Back to Journal',notFound:'This article may have been removed or is not published yet.'}
};
let lang=(()=>{try{return localStorage.getItem('adland-journal-language')||document.documentElement.lang||'fa'}catch(_){return document.documentElement.lang||'fa'}})();
let filter='all',term='';
function setLang(value){
 lang=value==='en'?'en':'fa';
 document.documentElement.lang=lang;
 document.documentElement.dir=lang==='fa'?'rtl':'ltr';
 try{localStorage.setItem('adland-journal-language',lang)}catch(_){}
 $$('[data-fa][data-en]').forEach(el=>{el.textContent=el.dataset[lang]??el.textContent;});
 const button=$('#jrLanguage');if(button)button.textContent=lang==='fa'?'EN':'\u0641\u0627';
 const search=$('#jrSearch');if(search)search.placeholder=labels[lang].search;
 $$('.jr-language-text').forEach(el=>{el.hidden=el.dataset.language!==lang;});
 filterCards();
}
function filterCards(){
 let shown=0;
 $$('.jr-card').forEach(card=>{
  const cat=filter==='all'||card.dataset.category===filter;
  const search=(card.dataset.search||card.textContent).toLocaleLowerCase().includes(term);
  const show=cat&&search;card.hidden=!show;if(show)shown++;
 });
 const count=$('#jrCount');if(count)count.textContent=shown+' '+labels[lang].count;
 const empty=$('#jrEmpty');if(empty){empty.hidden=shown>0;empty.textContent=labels[lang].empty;}
}
function safeCategory(value){
 const category=String(value||'craft').trim().toLowerCase();
 return ['craft','privacy','ai','trust'].includes(category)?category:'craft';
}
let supabasePromise=null;
function ensureSupabase(){
 if(window.supabase?.createClient)return Promise.resolve(window.supabase);
 if(supabasePromise)return supabasePromise;
 supabasePromise=new Promise(resolve=>{
  const script=document.createElement('script');
  let settled=false;
  const finish=value=>{if(settled)return;settled=true;clearTimeout(timer);resolve(value||null)};
  const timer=setTimeout(()=>finish(null),10000);
  script.async=true;
  script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0';
  script.addEventListener('load',()=>finish(window.supabase?.createClient?window.supabase:null),{once:true});
  script.addEventListener('error',()=>finish(null),{once:true});
  document.head.appendChild(script);
 });
 return supabasePromise;
}
async function loadPublished(){
 const target=$('#jrLiveArticles');
 if(!target||!cfg.configured||!cfg.url||!cfg.publishableKey)return;
 try{
  const sdk=await ensureSupabase();if(!sdk)return;
  const client=sdk.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await client.from('brand_content').select('title_fa,title_en,slug,category,excerpt_fa,excerpt_en,publish_at,tags').eq('status','published').order('publish_at',{ascending:false}).limit(100);
  if(error)throw error;
  const posts=(data||[]).filter(p=>!p.publish_at||new Date(p.publish_at)<=new Date());
  target.innerHTML=posts.map(p=>{
   const title=p.title_fa||p.title_en||'AdLand Story';
   const summary=p.excerpt_fa||p.excerpt_en||'';
   const titleEn=p.title_en||p.title_fa||'AdLand Story';
   const summaryEn=p.excerpt_en||p.excerpt_fa||'';
   const category=safeCategory(p.category);
   const searchText=esc([title,titleEn,summary,summaryEn,...(p.tags||[])].join(' ').toLowerCase());
   return '<a class="jr-card jr-live" data-category="'+category+'" data-search="'+searchText+'" href="article.html?slug='+encodeURIComponent(p.slug)+'"><div class="jr-meta"><span>ADLAND JOURNAL</span><span>'+esc(p.category||'STUDIO')+'</span></div><h2><span class="jr-language-text" data-language="fa">'+esc(title)+'</span><span class="jr-language-text" data-language="en" hidden>'+esc(titleEn)+'</span></h2><p><span class="jr-language-text" data-language="fa">'+esc(summary)+'</span><span class="jr-language-text" data-language="en" hidden>'+esc(summaryEn)+'</span></p><span class="jr-read"><span class="jr-language-text" data-language="fa">'+labels.fa.read+'</span><span class="jr-language-text" data-language="en" hidden>'+labels.en.read+'</span></span></a>';
  }).join('');
  target.hidden=posts.length===0;
  setLang(lang);
 }catch(error){console.warn('[AdLand Journal] Published posts are unavailable:',error.message);}
}
async function loadDynamicArticle(){
 const host=$('#jrDynamicArticle');if(!host||!cfg.configured||!cfg.url||!cfg.publishableKey)return;
 const slug=new URLSearchParams(location.search).get('slug');if(!slug)return;
 try{
  const sdk=await ensureSupabase();if(!sdk)return;
  const client=sdk.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await client.from('brand_content').select('title_fa,title_en,excerpt_fa,excerpt_en,body_fa,body_en,category,publish_at').eq('slug',slug).eq('status','published').maybeSingle();
  if(error||!data)return;
  host.innerHTML='<a class="jr-back" href="./">\u2190 <span class="jr-language-text" data-language="fa">'+labels.fa.journal+'</span><span class="jr-language-text" data-language="en" hidden>'+labels.en.journal+'</span></a><div class="jr-eyebrow">ADLAND / JOURNAL</div><h1><span class="jr-language-text" data-language="fa">'+esc(data.title_fa||data.title_en)+'</span><span class="jr-language-text" data-language="en" hidden>'+esc(data.title_en||data.title_fa)+'</span></h1><p class="jr-article-lead"><span class="jr-language-text" data-language="fa">'+esc(data.excerpt_fa||'')+'</span><span class="jr-language-text" data-language="en" hidden>'+esc(data.excerpt_en||'')+'</span></p><div class="jr-article-meta">'+esc(data.category||'ADLAND STUDIO')+' \u00b7 '+esc(data.publish_at?new Date(data.publish_at).toLocaleDateString():'')+'</div><div class="jr-article-body jr-dynamic-body"><div class="jr-language-text" data-language="fa">'+esc(data.body_fa||data.body_en||'')+'</div><div class="jr-language-text" data-language="en" hidden>'+esc(data.body_en||data.body_fa||'')+'</div></div>';
  host.hidden=false;
  const missing=$('#jrArticleMissing');if(missing)missing.hidden=true;
  setLang(lang);
 }catch(error){console.warn('[AdLand Journal] Article unavailable:',error.message);}
}
function init(){
 $('#jrLanguage')?.addEventListener('click',()=>setLang(lang==='fa'?'en':'fa'));
 $('#jrSearch')?.addEventListener('input',e=>{term=e.target.value.trim().toLocaleLowerCase();filterCards();});
 $$('.jr-filter button').forEach(btn=>btn.addEventListener('click',()=>{filter=btn.dataset.filter;$$('.jr-filter button').forEach(x=>x.classList.toggle('active',x===btn));filterCards();}));
 setLang(lang);filterCards();loadPublished();loadDynamicArticle();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();