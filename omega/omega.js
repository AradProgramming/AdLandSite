(()=> {
  'use strict';
  const root=document.documentElement;
  const body=document.body;
  const languageKey='adland-omega-site-language';
  const readLanguage=()=>{
    try{return localStorage.getItem(languageKey)||''}catch(_){return ''}
  };
  const writeLanguage=value=>{
    try{localStorage.setItem(languageKey,value)}catch(_){}
  };
  const languageButton=document.getElementById('omegaLangToggle');
  const menuButton=document.getElementById('omegaMenuToggle');
  const nav=document.getElementById('omegaNav');
  const navLinks=document.getElementById('omegaNavLinks');

  function setLanguage(next,save=true){
    const lang=next==='fa'?'fa':'en';
    root.lang=lang;
    root.dir=lang==='fa'?'rtl':'ltr';
    if(languageButton){
      languageButton.setAttribute('aria-label',lang==='fa'?'Switch language to English':'تغییر زبان به فارسی');
      languageButton.setAttribute('aria-pressed',String(lang==='fa'));
      languageButton.innerHTML=lang==='fa'?'FA <span aria-hidden="true">↔</span> EN':'EN <span aria-hidden="true">↔</span> FA';
    }
    document.querySelectorAll('[data-omega-placeholder-en],[data-omega-placeholder-fa]').forEach(element=>{
      const value=lang==='fa'?element.dataset.omegaPlaceholderFa:element.dataset.omegaPlaceholderEn;
      if(typeof value==='string')element.placeholder=value;
    });
    document.querySelectorAll('option[data-omega-en-label][data-omega-fa-label]').forEach(option=>{
      option.textContent=lang==='fa'?option.dataset.omegaFaLabel:option.dataset.omegaEnLabel;
    });
    if(save)writeLanguage(lang);
  }

  setLanguage(readLanguage()||((navigator.language||'en').toLowerCase().startsWith('fa')?'fa':'en'),false);
  languageButton?.addEventListener('click',()=>setLanguage(root.lang==='fa'?'en':'fa'));
  window.addEventListener('storage',event=>{
    if(event.key===languageKey&&event.newValue)setLanguage(event.newValue,false);
  });

  function closeMenu(){
    if(!nav||!menuButton)return;
    nav.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded','false');
    menuButton.setAttribute('aria-label',root.lang==='fa'?'باز کردن منو':'Open navigation menu');
  }
  menuButton?.addEventListener('click',()=>{
    const open=!nav.classList.contains('is-open');
    nav.classList.toggle('is-open',open);
    menuButton.setAttribute('aria-expanded',String(open));
    menuButton.setAttribute('aria-label',open?(root.lang==='fa'?'بستن منو':'Close navigation menu'):(root.lang==='fa'?'باز کردن منو':'Open navigation menu'));
  });
  navLinks?.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeMenu));
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu()});
  document.addEventListener('click',event=>{
    if(nav?.classList.contains('is-open')&&!nav.contains(event.target))closeMenu();
  });

  const stage=document.getElementById('omegaCoreStage');
  const previewStatus=document.getElementById('omegaPreviewStatus');
  const previewTabs=[...document.querySelectorAll('[data-omega-state]')];
  const states={
    idle:['IDLE / INTERFACE PREVIEW','آماده / پیش‌نمایش رابط'],
    listening:['LISTENING / VISUAL PREVIEW','در حال شنیدن / پیش‌نمایش بصری'],
    thinking:['THINKING / VISUAL PREVIEW','در حال پردازش / پیش‌نمایش بصری']
  };
  function setPreviewState(state){
    if(!stage||!states[state])return;
    stage.dataset.state=state;
    previewTabs.forEach(button=>{
      const active=button.dataset.omegaState===state;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    if(previewStatus)previewStatus.textContent=states[state][root.lang==='fa'?1:0];
  }
  previewTabs.forEach(button=>button.addEventListener('click',()=>setPreviewState(button.dataset.omegaState)));
  setPreviewState('idle');

  const form=document.getElementById('omegaCollabForm');
  const note=document.getElementById('omegaFormNote');
  form?.addEventListener('submit',event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const name=document.getElementById('omegaContactName')?.value.trim()||'';
    const email=document.getElementById('omegaContactEmail')?.value.trim()||'';
    const topic=document.getElementById('omegaContactTopic')?.value||'Project inquiry';
    const message=document.getElementById('omegaContactMessage')?.value.trim()||'';
    const subject='OMEGA project — '+topic;
    const bodyText=[
      'Name: '+name,
      'Email: '+email,
      'Topic: '+topic,
      '',
      message,
      '',
      'Sent via the OMEGA project page on AdLand Studio.'
    ].join('\n');
    const href='mailto:aradprogramming@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(bodyText);
    if(note){
      note.classList.add('is-ready');
      note.textContent=root.lang==='fa'?'برنامه ایمیل شما باید باز شود. هیچ پیامی از طریق این وب‌سایت ارسال یا ذخیره نمی‌شود.':'Your email application should open. This website does not send or store your message.';
    }
    window.location.href=href;
  });

  const revealItems=document.querySelectorAll('.omega-reveal');
  if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver'in window){
    root.classList.add('omega-motion-ready');
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },{threshold:.08,rootMargin:'0px 0px -24px 0px'});
    revealItems.forEach(element=>observer.observe(element));
  }else{
    revealItems.forEach(element=>element.classList.add('is-visible'));
  }

  const updateNav=()=>nav?.classList.toggle('is-scrolled',window.scrollY>14);
  window.addEventListener('scroll',updateNav,{passive:true});
  updateNav();
})();