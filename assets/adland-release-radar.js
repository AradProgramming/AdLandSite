(() => {
  'use strict';
  const $ = (s, scope=document) => scope.querySelector(s);
  const $$ = (s, scope=document) => [...scope.querySelectorAll(s)];
  const scriptUrl = document.currentScript?.src || new URL('assets/adland-release-radar.js', location.href).href;
  const manifestUrl = new URL('../app-manifest.json', scriptUrl);
  const lang = () => (document.documentElement.lang || 'fa').toLowerCase().startsWith('en') ? 'en' : 'fa';
  const t = (fa,en) => lang()==='fa' ? fa : en;
  const words = {
    kicker:['ECOSYSTEM / RELEASE RADAR','ECOSYSTEM / RELEASE RADAR'],
    title:['نبض اکوسیستم','The ecosystem pulse'],
    intro:['وضعیت نسخه‌ها از manifest رسمی خوانده می‌شود؛ بدون ارسال اطلاعات بازدیدکننده.','Release states come from the official manifest; no visitor data is sent.'],
    tracked:['محصول ثبت‌شده','Products tracked'], available:['پلتفرم آماده انتشار','Available platforms'],
    pending:['در انتظار انتشار','Release pending'], building:['در حال ساخت / راهنما','Building / guide'],
    updated:['آخرین به‌روزرسانی داده‌ها','Manifest updated'],
    refresh:['به‌روزرسانی وضعیت','Refresh status'], loading:['در حال خواندن manifest…','Reading manifest…'],
    loaded:['اطلاعات از manifest رسمی خوانده شد.','Loaded from the official manifest.'],
    offline:['آفلاین؛ در صورت وجود نسخه کش‌شده استفاده می‌شود.','Offline; a cached manifest is used when available.'],
    failed:['دریافت manifest ممکن نشد؛ فهرست ثابت محصولات همچنان در دسترس است.','Could not load the manifest; the static catalogue remains available.'],
    availableTag:['در دسترس','Available'], mixedTag:['وضعیت ترکیبی','Mixed availability'],
    pendingTag:['در انتظار انتشار','Release pending'], guideTag:['راهنمای ساخت موجود','Build guide available'],
    buildTag:['در حال ساخت','In development'],
    platforms:{windows:['ویندوز','Windows'],macos:['مک','macOS'],android:['اندروید','Android'],ios:['iOS','iOS'],web:['وب','Web']}
  };
  const pick = pair => pair[lang()==='fa'?0:1];

  function styles(){
    if($('#al-release-radar-style')) return;
    const s=document.createElement('style'); s.id='al-release-radar-style';
    s.textContent=[
      '.al-release-radar{margin:16px 0 18px;padding:18px;border:1px solid #8eb8ff25;border-radius:20px;background:radial-gradient(circle at 8% 10%,#7bf6df0c,transparent 32%),radial-gradient(circle at 92% 0%,#8eb8ff10,transparent 35%),linear-gradient(145deg,#ffffff08,#ffffff02);box-shadow:0 20px 70px #0005}',
      '.al-radar-head{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap}',
      '.al-radar-kicker{color:#8eb8ff;font:900 9px/1.4 Manrope,Vazirmatn,sans-serif;letter-spacing:.16em}',
      '.al-radar-head h3{margin:5px 0 4px;color:#eef4f7;font-size:clamp(18px,2.4vw,24px);line-height:1.35}',
      '.al-radar-head p{margin:0;max-width:760px;color:#8998a3;font-size:11px;line-height:1.8}',
      '.al-radar-refresh{min-height:38px;padding:0 12px;border:1px solid #8eb8ff35;border-radius:11px;background:#8eb8ff0b;color:#b9d4ff;font:800 11px Manrope,Vazirmatn,sans-serif;cursor:pointer;transition:.2s}',
      '.al-radar-refresh:hover{transform:translateY(-2px);background:#8eb8ff16}.al-radar-refresh:disabled{opacity:.55;cursor:wait;transform:none}',
      '.al-radar-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:14px}',
      '.al-radar-stat{min-width:0;padding:12px;border:1px solid #ffffff0d;border-radius:14px;background:#05080c75}',
      '.al-radar-stat b{display:block;color:#e8f0f4;font:800 22px/1.2 Manrope,Vazirmatn,sans-serif;font-variant-numeric:tabular-nums}',
      '.al-radar-stat span{display:block;margin-top:4px;color:#82919a;font-size:10px;line-height:1.55}',
      '.al-radar-foot{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:11px;padding-top:10px;border-top:1px solid #ffffff0b;color:#71818a;font-size:10px;line-height:1.7}',
      '.al-radar-state{display:inline-flex;align-items:center;gap:7px}.al-radar-state:before{content:\"\";width:6px;height:6px;border-radius:50%;background:#7bf6df;box-shadow:0 0 10px #7bf6df88}',
      '.al-radar-state[data-state=\"offline\"]:before{background:#e8bd70;box-shadow:0 0 10px #e8bd7088}.al-radar-state[data-state=\"error\"]:before{background:#f08b8b;box-shadow:0 0 10px #f08b8b88}',
      '.al-app-release{display:inline-flex;align-items:center;max-width:100%;margin-inline-start:7px;padding:4px 7px;border:1px solid #ffffff12;border-radius:999px;color:#9eb0bb;background:#ffffff05;font:700 9px/1.3 Manrope,Vazirmatn,sans-serif;vertical-align:middle}',
      '.al-app-release[data-state=\"available\"]{border-color:#7bf6df2a;color:#8cebd7;background:#7bf6df08}.al-app-release[data-state=\"mixed\"]{border-color:#8eb8ff2b;color:#a9c8ff;background:#8eb8ff08}',
      '.al-app-release[data-state=\"pending\"]{border-color:#e8bd7030;color:#e8bd70;background:#e8bd7008}.al-app-release[data-state=\"build\"]{border-color:#ffffff18;color:#8997a0}',
      '@media(max-width:720px){.al-radar-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.al-release-radar{padding:14px}}',
      '@media(prefers-reduced-motion:reduce){.al-radar-refresh{transition:none}}'
    ].join('');
    document.head.appendChild(s);
  }

  function make(tag, cls, value){
    const node=document.createElement(tag);
    if(cls) node.className=cls;
    if(value!==undefined) node.textContent=value;
    return node;
  }

  function ensurePanel(){
    let panel=$('#alReleaseRadar'); if(panel) return panel;
    const catalogue=$('.al-catalog-shell'), anchor=$('.al-catalog-top',catalogue);
    if(!catalogue||!anchor) return null;
    styles();
    panel=make('section','al-release-radar'); panel.id='alReleaseRadar';
    panel.setAttribute('aria-label',t('وضعیت اکوسیستم','Ecosystem status'));
    const head=make('div','al-radar-head'), intro=make('div');
    intro.append(make('div','al-radar-kicker',pick(words.kicker)),make('h3','',pick(words.title)),make('p','',pick(words.intro)));
    const refresh=make('button','al-radar-refresh',pick(words.refresh)); refresh.id='alRadarRefresh'; refresh.type='button';
    const center=make('a','al-radar-refresh',t('مرکز کامل انتشار ↗','Full release center ↗')); center.href='updates/'; center.style.textDecoration='none'; center.style.display='inline-flex'; center.style.alignItems='center';
    const actions=make('div'); actions.style.display='flex'; actions.style.gap='8px'; actions.style.flexWrap='wrap'; actions.append(center,refresh); head.append(intro,actions);
    const stats=make('div','al-radar-stats'); stats.id='alRadarStats'; stats.setAttribute('aria-live','polite');
    const foot=make('div','al-radar-foot'), state=make('span','al-radar-state',pick(words.loading)), updated=make('span');
    state.id='alRadarState'; state.dataset.state='loading'; updated.id='alRadarUpdated'; foot.append(state,updated);
    panel.append(head,stats,foot); anchor.insertAdjacentElement('afterend',panel);
    refresh.addEventListener('click',()=>loadManifest(true));
    renderStats([['—',words.tracked],['—',words.available],['—',words.pending],['—',words.building]]);
    return panel;
  }

  function slugFromApp(app){
    return String(app.site||'').replace(/^\/+|\/+$/g,'').split('/').pop().toLowerCase();
  }

  function statusFor(app){
    const values=Object.entries(app.platforms||{});
    const available=values.filter(([,v])=>v?.status==='available');
    const pending=values.filter(([,v])=>v?.status==='release-pending'||v?.status==='unsigned-build');
    const guide=values.filter(([,v])=>v?.status==='build-guide-available');
    const building=values.filter(([,v])=>v?.status==='build');
    if(available.length&&(pending.length||guide.length||building.length)) return {state:'mixed',label:words.mixedTag};
    if(available.length) return {state:'available',label:words.availableTag};
    if(pending.length) return {state:'pending',label:words.pendingTag};
    if(guide.length) return {state:'pending',label:words.guideTag};
    return {state:'build',label:words.buildTag};
  }

  function renderStats(stats){
    const root=$('#alRadarStats'); if(!root) return;
    root.replaceChildren();
    stats.forEach(([value,label])=>{
      const item=make('div','al-radar-stat');
      item.append(make('b','',String(value)),make('span','',pick(label)));
      root.append(item);
    });
  }

  let appsBySlug=new Map(), busy=false, manifestDate='—', lastMessage='';
  function applyManifest(manifest){
    if(!manifest||!Array.isArray(manifest.apps)) throw new Error('Invalid app manifest');
    const apps=manifest.apps, bySlug=new Map(apps.map(app=>[slugFromApp(app),app]));
    appsBySlug=bySlug;
    manifestDate=manifest.generatedAt||'—';
    let matched=0;
    $$('.al-app-card[data-app-slug]').forEach(card=>{
      const app=bySlug.get((card.dataset.appSlug||'').toLowerCase());
      if(!app){card.dataset.releaseState='missing';return;}
      matched++;
      const version=$('.al-app-version',card);
      if(version&&app.version) version.textContent='v'+app.version;
      const status=statusFor(app); card.dataset.releaseState=status.state;
      let chip=$('.al-app-release',card);
      if(!chip){chip=make('span','al-app-release');const head=$('.appHead',card);if(head)head.append(chip);}
      chip.dataset.state=status.state; chip.textContent=pick(status.label);
      chip.title=Object.entries(app.platforms||{}).map(([platform,value])=>{
        const name=words.platforms[platform]?pick(words.platforms[platform]):platform;
        return name+': '+(value?.status||'unknown');
      }).join(' · ');
    });
    const statuses=apps.flatMap(app=>Object.values(app.platforms||{}).map(v=>v?.status||'unknown'));
    renderStats([
      [apps.length,words.tracked],
      [statuses.filter(v=>v==='available').length,words.available],
      [statuses.filter(v=>v==='release-pending'||v==='unsigned-build').length,words.pending],
      [statuses.filter(v=>v==='build'||v==='build-guide-available').length,words.building]
    ]);
    const state=$('#alRadarState');
    state.dataset.state=navigator.onLine?'ok':'offline';
    state.textContent=navigator.onLine?pick(words.loaded):pick(words.offline);
    const updated=$('#alRadarUpdated');
    updated.textContent=pick(words.updated)+': '+manifestDate;
    const missing=Math.max(0,apps.length-matched);
    if(missing){state.dataset.state='error';state.textContent+=' · '+(lang()==='fa'?missing+' کارت محصول در صفحه پیدا نشد.':missing+' product card(s) missing from this page.');}
  }

  async function loadManifest(force){
    const panel=ensurePanel(); if(!panel||busy) return;
    const button=$('#alRadarRefresh'), state=$('#alRadarState'); busy=true;
    if(button){button.disabled=true;button.textContent=t('در حال بررسی…','Checking…');}
    if(state){state.dataset.state='loading';state.textContent=pick(words.loading);}
    try{
      const url=new URL(manifestUrl.href);
      if(force) url.searchParams.set('check',String(Date.now()));
      const response=await fetch(url.href,{cache:force?'reload':'default',credentials:'same-origin'});
      if(!response.ok) throw new Error('Manifest request failed: '+response.status);
      applyManifest(await response.json());
    }catch(error){
      if(state){state.dataset.state='error';state.textContent=pick(words.failed);}
    }finally{
      busy=false;
      if(button){button.disabled=false;button.textContent=pick(words.refresh);}
    }
  }

  function relocalize(){
    const panel=$('#alReleaseRadar'); if(!panel) return;
    panel.setAttribute('aria-label',t('وضعیت اکوسیستم','Ecosystem status'));
    $('.al-radar-kicker',panel).textContent=pick(words.kicker);
    $('.al-radar-head h3',panel).textContent=pick(words.title);
    $('.al-radar-head p',panel).textContent=pick(words.intro);
    $('#alRadarUpdated').textContent=pick(words.updated)+': '+manifestDate;
    const state=$('#alRadarState');
    if(state){
      if(state.dataset.state==='offline')state.textContent=pick(words.offline);
      else if(state.dataset.state==='error')state.textContent=pick(words.failed);
      else if(appsBySlug.size)state.textContent=pick(words.loaded);
    }
    const button=$('#alRadarRefresh',panel); if(button&&!busy)button.textContent=pick(words.refresh);
    $$('.al-app-release').forEach(chip=>{
      const slug=chip.closest('[data-app-slug]')?.dataset.appSlug?.toLowerCase();
      const app=appsBySlug.get(slug); if(app)chip.textContent=pick(statusFor(app).label);
    });
    if(appsBySlug.size) renderStats([
      [appsBySlug.size,words.tracked],
      [[...appsBySlug.values()].flatMap(a=>Object.values(a.platforms||{})).filter(v=>v?.status==='available').length,words.available],
      [[...appsBySlug.values()].flatMap(a=>Object.values(a.platforms||{})).filter(v=>v?.status==='release-pending'||v?.status==='unsigned-build').length,words.pending],
      [[...appsBySlug.values()].flatMap(a=>Object.values(a.platforms||{})).filter(v=>v?.status==='build'||v?.status==='build-guide-available').length,words.building]
    ]);
  }

  document.addEventListener('adland:language',relocalize);
  window.addEventListener('online',()=>{const s=$('#alRadarState');if(s&&s.dataset.state==='offline')loadManifest(true);});
  window.addEventListener('offline',()=>{const s=$('#alRadarState');if(s){s.dataset.state='offline';s.textContent=pick(words.offline);}});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>loadManifest(false),{once:true});
  else loadManifest(false);
})();