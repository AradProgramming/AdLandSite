
(() => {
  'use strict';

  const $ = (selector, scope=document) => scope.querySelector(selector);
  const $$ = (selector, scope=document) => [...scope.querySelectorAll(selector)];
  const STORAGE = {
    favorites: 'adland-app-favorites-v1',
    recent: 'adland-app-recent-v1',
    motion: 'adland-motion'
  };
  const diagnostics = { startedAt: Date.now(), errors: [], checks: [] };

  function readJSON(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || 'null');
      return value ?? fallback;
    } catch (_) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (_) { return false; }
  }
  function rememberError(message) {
    const text = String(message || 'Unknown browser error').slice(0, 240);
    diagnostics.errors.push({ message: text, at: Date.now() });
    if (diagnostics.errors.length > 20) diagnostics.errors.shift();
    updateHealth();
  }

  // The brand mark has local SVG fallbacks and a final inline mark, so it never
  // depends on one raster file or on the page's current nested URL.
  const inlineLogo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f6df9a"/><stop offset=".55" stop-color="#d9b55d"/><stop offset="1" stop-color="#8f641e"/></linearGradient></defs><circle cx="256" cy="256" r="235" fill="#090d13" stroke="#d9b55d" stroke-opacity=".55" stroke-width="8"/><path d="M98 390 218 116q15-34 38-34t38 34l120 274h-78l-27-69H203l-28 69zm132-133h52l-26-68z" fill="url(#g)"/><path d="M268 177h45q107 0 107 91t-107 91h-45z" fill="#e8e2d5" opacity=".8"/><text x="256" y="458" text-anchor="middle" fill="#d9b55d" font-family="Arial,sans-serif" font-size="36" font-weight="800" letter-spacing="9">ADLAND</text></svg>';
  const inlineLogoUrl = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(inlineLogo);
  function protectLogo(img) {
    if (!img || img.dataset.adlandLogoGuard === '1') return;
    img.dataset.adlandLogoGuard = '1';
    img.alt = img.alt || 'AdLand Studio logo';
    img.loading = 'eager';
    img.decoding = 'async';
    img.fetchPriority = 'high';
    const base = new URL('/AdLandSite/', location.origin);
    const candidates = [
      new URL('assets/logo/adland-logo-transparent.svg?v=20261110', base).href,
      new URL('assets/logo/adland-logo.svg?v=20261110', base).href,
      inlineLogoUrl
    ];
    const current = new URL(img.getAttribute('src') || '', document.baseURI).href;
    let index = candidates.indexOf(current);
    if (index < 0) index = -1;
    const advanceFallback = () => {
      const next = index + 1;
      if (next < candidates.length) {
        index = next;
        img.dataset.adlandLogoState = 'fallback';
        img.src = candidates[index];
        return;
      }
      // Do not reassign the same failed URL: stop cleanly after the inline fallback.
      img.dataset.adlandLogoState = 'unavailable';
      img.alt = 'AdLand Studio';
      img.classList.add('adland-logo-unavailable');
    };
    img.addEventListener('load', () => {
      if (img.naturalWidth > 0) img.dataset.adlandLogoState = 'ready';
    });
    img.addEventListener('error', advanceFallback);
    // The initial request may fail before deferred scripts run.
    if (img.complete && img.naturalWidth === 0) advanceFallback();
  }

  $$('[data-adland-brand-logo]').forEach(protectLogo);
  // Lazy-decode non-brand artwork while keeping the logo and first hero media eager.
  $$('img:not([data-adland-brand-logo])').forEach(img => {
    if (!img.hasAttribute('loading')) img.loading = 'lazy';
    if (!img.hasAttribute('decoding')) img.decoding = 'async';
    if (!img.alt && img.closest('.project')) {
      const heading = $('.projectCopy h3', img.closest('.project'));
      img.alt = heading ? heading.textContent.trim() : '';
    }
  });

  window.addEventListener('error', event => {
    if (event.target instanceof HTMLImageElement) {
      rememberError('Image failed: ' + (event.target.currentSrc || event.target.src));
    } else if (event.message) {
      const location = event.filename ? ' @ ' + event.filename + ':' + event.lineno + ':' + event.colno : '';
      rememberError(event.message + location);
    }
  }, true);
  window.addEventListener('unhandledrejection', event => {
    rememberError(event.reason?.message || event.reason || 'Unhandled promise rejection');
  });

  // Make the existing motion control actually affect page motion and background FX.
  function applyMotionSetting() {
    const reducedByOS = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let low = false;
    try { low = localStorage.getItem(STORAGE.motion) === 'low'; } catch (_) {}
    document.body.classList.toggle('al-motion-low', Boolean(low || reducedByOS));
    const button = $('#motionBtn');
    if (button) {
      button.textContent = 'MOTION: ' + (low || reducedByOS ? 'LOW' : 'HIGH');
      button.setAttribute('aria-pressed', String(!(low || reducedByOS)));
      button.title = reducedByOS ? 'Reduced motion is enforced by your device settings' : 'Toggle interface motion';
      button.disabled = Boolean(reducedByOS);
    }
  }
  applyMotionSetting();
  // The 3D interaction engine owns the single toggle and emits this event.
  // Listen for the state change instead of binding a second click handler.
  window.addEventListener('adland:motionchange', applyMotionSetting);
  window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change', applyMotionSetting);

  // Product catalogue: search, complete category coverage, favorites and recent apps.
  const cards = $$('.appsGrid .app');
  const favorites = new Set(readJSON(STORAGE.favorites, []).filter(x => typeof x === 'string'));
  let recent = readJSON(STORAGE.recent, []).filter(x => typeof x === 'string');
  const compared = new Set();
  let activeFilter = 'all';
  let searchTerm = '';
  const categoryMap = {
    focus: ['nexus', 'roshd'],
    creative: ['canvas', 'frame', 'prism', 'echo', 'anidiary'],
    developer: ['forge', 'ai-tools', 'face2face'],
    system: ['pulse', 'atlas', 'orbit', 'chrono'],
    utility: ['relay', 'keepkit']
  };
  function getSlug(card) {
    if (card.dataset.appSlug) return card.dataset.appSlug.toLowerCase();
    const href = $('.appIcon[href]', card)?.getAttribute('href') || '';
    return href.split('/').filter(Boolean).pop()?.toLowerCase() || '';
  }
  cards.forEach(card => {
    const slug = getSlug(card);
    if (slug) card.dataset.appSlug = slug;
    const head = $('.appHead', card);
    if (head && !$('.al-favorite', head)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'al-favorite';
      button.setAttribute('aria-pressed', String(favorites.has(slug)));
      button.innerHTML = '<span aria-hidden="true">' + (favorites.has(slug) ? '★' : '☆') + '</span>';
      button.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        if (favorites.has(slug)) favorites.delete(slug); else favorites.add(slug);
        writeJSON(STORAGE.favorites, [...favorites]);
        renderCatalog();
        showToast(favorites.has(slug) ? text('به علاقه‌مندی‌ها اضافه شد','Added to favorites') : text('از علاقه‌مندی‌ها حذف شد','Removed from favorites'));
      });
      head.insertBefore(button, $('.appTag', head) || null);
    }
    if (head && !$('.al-compare', head)) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'al-compare';
      button.setAttribute('aria-pressed', 'false');
      button.textContent = '＋';
      button.title = text('افزودن به مقایسه', 'Add to comparison');
      button.setAttribute('aria-label', button.title);
      button.addEventListener('click', event => {
        event.preventDefault(); event.stopPropagation();
        if (compared.has(slug)) compared.delete(slug);
        else if (compared.size >= 3) { showToast(text('حداکثر ۳ محصول را می‌توان مقایسه کرد.','You can compare up to 3 products.')); return; }
        else compared.add(slug);
        renderCompareControls();
      });
      head.insertBefore(button, $('.appTag', head) || null);
    }
    if (head && !$('.al-share', head)) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'al-share';
      button.textContent = '↗'; button.title = text('اشتراک‌گذاری محصول','Share product');
      button.setAttribute('aria-label', button.title);
      button.addEventListener('click', async event => {
        event.preventDefault(); event.stopPropagation();
        const href = $('.appIcon[href]', card)?.href || location.href;
        const title = $('.appCopy h3', card)?.textContent.trim() || slug;
        const payload = {title, text: text('محصولی از AdLand Studio','A product from AdLand Studio'), url: href};
        try {
          if (navigator.share) await navigator.share(payload);
          else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(href); showToast(text('لینک محصول کپی شد.','Product link copied.')); }
          else showToast(text('اشتراک‌گذاری در این مرورگر پشتیبانی نمی‌شود.','Sharing is not supported in this browser.'));
        } catch (error) { if (error?.name !== 'AbortError') showToast(text('اشتراک‌گذاری انجام نشد.','Could not share this product.')); }
      });
      head.insertBefore(button, $('.appTag', head) || null);
    }
    $$('a[href]', card).forEach(link => {
      link.addEventListener('click', () => {
        if (!slug || !link.href || link.origin !== location.origin) return;
        recent = [slug, ...recent.filter(item => item !== slug)].slice(0, 12);
        writeJSON(STORAGE.recent, recent);
      });
    });
  });

  function text(fa, en) { return document.documentElement.lang === 'en' ? en : fa; }
  const toolbar = $('.al-app-toolbar');
  const search = $('#adlandAppSearch');
  const count = $('#alAppCount');
  const empty = $('#alAppEmpty');
  const filterButtons = $$('.productFilter');
  function updateFavoriteButtons() {
    cards.forEach(card => {
      const slug = getSlug(card);
      const button = $('.al-favorite', card);
      if (!button) return;
      const saved = favorites.has(slug);
      button.setAttribute('aria-pressed', String(saved));
      button.innerHTML = '<span aria-hidden="true">' + (saved ? '★' : '☆') + '</span>';
      button.setAttribute('aria-label', saved ? text('حذف از علاقه‌مندی‌ها','Remove from favorites') : text('افزودن به علاقه‌مندی‌ها','Add to favorites'));
      button.title = saved ? text('ذخیره‌شده','Saved') : text('ذخیره در علاقه‌مندی‌ها','Save to favorites');
    });
  }
  function renderCatalog() {
    const totalBadge = $('#alProductTotal');
    if (totalBadge) totalBadge.textContent = String(cards.length);
    let visible = 0;
    cards.forEach(card => {
      const slug = getSlug(card);
      const category = activeFilter === 'all' || activeFilter === 'favorites' || activeFilter === 'recent'
        ? true : (categoryMap[activeFilter] || []).includes(slug);
      const saved = activeFilter !== 'favorites' || favorites.has(slug);
      const viewed = activeFilter !== 'recent' || recent.includes(slug);
      const searchable = (card.textContent + ' ' + slug).toLocaleLowerCase();
      const matched = !searchTerm || searchable.includes(searchTerm);
      const show = category && saved && viewed && matched;
      card.setAttribute('data-hidden-filter', show ? '0' : '1');
      card.setAttribute('aria-hidden', String(!show));
      if (show) visible++;
    });
    filterButtons.forEach(button => button.classList.toggle('active', button.dataset.filter === activeFilter));
    if (count) count.textContent = text(visible + ' محصول از ' + cards.length, visible + ' of ' + cards.length + ' products');
    if (empty) {
      empty.hidden = visible > 0;
      empty.textContent = activeFilter === 'favorites' && favorites.size === 0
        ? text('هنوز محصولی را ذخیره نکرده‌ای. روی ستاره‌ی کارت‌ها بزن.','No saved apps yet. Use the star on any product card.')
        : activeFilter === 'recent' && recent.length === 0
          ? text('هنوز محصولی باز نکرده‌ای. بعد از ورود به یک محصول، اینجا ظاهر می‌شود.','No recently opened apps yet. Open a product and it will appear here.')
          : text('محصولی با این جست‌وجو پیدا نشد. عبارت یا دسته را تغییر بده.','No matching products. Try another search or category.');
    }
    updateFavoriteButtons();
  }
  filterButtons.forEach(button => button.addEventListener('click', () => {
    activeFilter = button.dataset.filter || 'all';
    renderCatalog();
  }));
  search?.addEventListener('input', () => {
    searchTerm = search.value.trim().toLocaleLowerCase();
    renderCatalog();
  });
  $('#alAppReset')?.addEventListener('click', () => {
    activeFilter = 'all'; searchTerm = '';
    if (search) search.value = '';
    renderCatalog();
    search?.focus();
  });
  document.addEventListener('adland:language', renderCatalog);
  renderCatalog();

  // Product comparison: local-only selection, limited to three products.
  const compareDialog = document.createElement('dialog');
  compareDialog.id = 'alCompareDialog'; compareDialog.className = 'al-dialog al-compare-dialog';
  compareDialog.innerHTML = '<div class="al-dialog-inner"><div class="al-dialog-top"><div><small class="al-dialog-kicker">ADLAND / PRODUCT LAB</small><h2></h2><p></p></div><button class="al-dialog-close" type="button" aria-label="Close">×</button></div><div class="al-compare-content"></div><div class="al-dialog-foot"><span></span><button class="al-dialog-run al-compare-clear" type="button"></button></div></div>';
  document.body.appendChild(compareDialog);
  const compareContent = $('.al-compare-content', compareDialog);
  const compareTitle = $('h2', compareDialog);
  const compareSummary = $('.al-dialog-top p', compareDialog);
  const compareFoot = $('.al-dialog-foot span', compareDialog);
  const compareClear = $('.al-compare-clear', compareDialog);
  compareClear.textContent = text('پاک‌کردن انتخاب‌ها','Clear selection');
  compareClear.setAttribute('aria-label', compareClear.textContent);
  compareClear.title = compareClear.textContent;
  function renderCompareControls() {
    cards.forEach(card => {
      const slug = getSlug(card), button = $('.al-compare', card);
      if (!button) return;
      const selected = compared.has(slug);
      button.setAttribute('aria-pressed', String(selected));
      button.textContent = selected ? '✓' : '＋';
      button.title = selected ? text('حذف از مقایسه','Remove from comparison') : text('افزودن به مقایسه','Add to comparison');
      button.setAttribute('aria-label', button.title);
    });
    const countNode = $('#alCompareCount');
    if (countNode) countNode.textContent = String(compared.size);
  }
  function showComparison() {
    compareTitle.textContent = text('مقایسه محصولات','Compare products');
    compareSummary.textContent = compared.size < 2
      ? text('برای مقایسه، حداقل دو محصول را با دکمه ＋ انتخاب کن.','Select at least two products using the ＋ buttons to compare them.')
      : text('ویژگی‌های اصلی محصولات انتخاب‌شده را کنار هم ببین.','Review the selected products side by side.');
    compareContent.replaceChildren();
    if (compared.size >= 2) {
      const selectedCards = cards.filter(card => compared.has(getSlug(card)));
      const table = document.createElement('table'); table.className = 'al-compare-table';
      const rows = [
        [text('محصول','Product'), card => $('.appCopy h3', card)?.textContent.trim() || getSlug(card)],
        [text('دسته','Category'), card => { const key=Object.entries(categoryMap).find(([, slugs]) => slugs.includes(getSlug(card)))?.[0]; const labels={focus:text('تمرکز','Focus'),creative:text('خلاقیت','Creative'),developer:text('توسعه‌دهنده','Developer'),system:text('سیستم','System'),utility:text('کاربردی','Utility')}; return labels[key] || '—'; }],
        [text('نسخه','Version'), card => $('.al-app-version', card)?.textContent.trim() || '—'],
        [text('پلتفرم','Platform'), card => $('.al-app-platform', card)?.textContent.trim() || $('.appTag', card)?.textContent.trim() || '—'],
        [text('توضیحات','Description'), card => $('.appCopy p', card)?.textContent.trim() || '—']
      ];
      const thead = document.createElement('thead'), headRow = document.createElement('tr');
      const blank = document.createElement('th'); blank.textContent = text('ویژگی','Feature'); headRow.append(blank);
      selectedCards.forEach(card => { const th = document.createElement('th'); th.textContent = $('.appCopy h3', card)?.textContent.trim() || getSlug(card); headRow.append(th); });
      thead.append(headRow); table.append(thead);
      const tbody = document.createElement('tbody');
      rows.forEach(([label, getter]) => {
        const tr = document.createElement('tr'), th = document.createElement('th'); th.scope='row'; th.textContent=label; tr.append(th);
        selectedCards.forEach(card => { const td=document.createElement('td'); td.textContent=getter(card); tr.append(td); });
        tbody.append(tr);
      });
      table.append(tbody); compareContent.append(table);
    }
    compareFoot.textContent = text(compared.size+' محصول انتخاب شده',''+compared.size+' products selected');
    compareClear.textContent = text('پاک‌کردن انتخاب‌ها','Clear selection');
    if (typeof compareDialog.showModal === 'function' && !compareDialog.open) compareDialog.showModal();
  }
  $('.al-dialog-close', compareDialog)?.addEventListener('click', () => compareDialog.close());
  compareDialog.addEventListener('click', event => { if (event.target === compareDialog) compareDialog.close(); });
  compareClear.addEventListener('click', () => { compared.clear(); renderCompareControls(); showComparison(); });
  $('#alCompareOpen')?.addEventListener('click', showComparison);
  renderCompareControls();

  // Export/import favorites as a portable JSON file; all data stays in this browser.
  const favoritesFile = $('#alFavoritesFile');
  $('#alExportFavorites')?.addEventListener('click', () => {
    const payload = {schemaVersion:1, exportedAt:new Date().toISOString(), favorites:[...favorites], recent};
    const blob = new Blob([JSON.stringify(payload,null,2)], {type:'application/json'});
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href=url; link.download='adland-preferences.json'; link.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
    showToast(text('فایل تنظیمات دانلود شد.','Preferences file exported.'));
  });
  $('#alImportFavorites')?.addEventListener('click', () => favoritesFile?.click());
  favoritesFile?.addEventListener('change', async () => {
    const file = favoritesFile.files?.[0]; if (!file) return;
    try {
      if (file.size > 256000) throw new Error('File too large');
      const data = JSON.parse(await file.text());
      if (!data || data.schemaVersion !== 1 || !Array.isArray(data.favorites)) throw new Error('Invalid format');
      const valid = new Set(cards.map(getSlug));
      const imported = data.favorites.filter(slug => typeof slug === 'string' && valid.has(slug)).slice(0, cards.length);
      favorites.clear(); imported.forEach(slug => favorites.add(slug));
      if (Array.isArray(data.recent)) recent = data.recent.filter(slug => typeof slug === 'string' && valid.has(slug)).slice(0, 12);
      writeJSON(STORAGE.favorites,[...favorites]); writeJSON(STORAGE.recent,recent); renderCatalog();
      showToast(text(imported.length+' علاقه‌مندی و تاریخچه بازیابی شد.','Restored '+imported.length+' favorites and recent history.'));
    } catch (_) { showToast(text('فایل تنظیمات معتبر نیست.','This preferences file is not valid.')); }
    finally { favoritesFile.value=''; }
  });

  // Keyboard command palette: fast navigation to products and page sections.
  const commandDialog = document.createElement('dialog');
  commandDialog.id='alCommandPalette'; commandDialog.className='al-dialog al-command-dialog';
  commandDialog.innerHTML='<div class="al-dialog-inner"><div class="al-dialog-top"><div><small class="al-dialog-kicker">ADLAND / QUICK COMMANDS</small><h2></h2><p></p></div><button class="al-dialog-close" type="button" aria-label="Close">×</button></div><input class="al-command-input" type="search" autocomplete="off" spellcheck="false"><div class="al-command-results" role="listbox"></div><div class="al-dialog-foot"><span></span><span>ESC · CTRL/⌘ K</span></div></div>';
  document.body.appendChild(commandDialog);
  const commandInput=$('.al-command-input',commandDialog), commandResults=$('.al-command-results',commandDialog);
  const commandTitle=$('h2',commandDialog), commandSummary=$('.al-dialog-top p',commandDialog);
  const commandSections=[
    {labelFa:'خانه',labelEn:'Home',href:'#home'},
    {labelFa:'درباره استودیو',labelEn:'Studio',href:'#studio'},
    {labelFa:'پروژه OMEGA',labelEn:'OMEGA project',href:'#omega-project'},
    {labelFa:'همه محصولات',labelEn:'All products',href:'#apps'},
    {labelFa:'جهان‌های منتخب',labelEn:'Featured worlds',href:'#worlds'},
    {labelFa:'مسیر یادگیری',labelEn:'Learning',href:'#learn'},
    {labelFa:'ارتباط با استودیو',labelEn:'Contact',href:'#command'}
  ];
  function renderCommands(){
    const term=commandInput.value.trim().toLocaleLowerCase();
    commandResults.replaceChildren();
    const entries=[
      ...commandSections.map(item=>({label:text(item.labelFa,item.labelEn),href:item.href,kind:text('بخش سایت','Page section')})),
      ...cards.map(card=>({label:$('.appCopy h3',card)?.textContent.trim()||getSlug(card),href:$('.appIcon[href]',card)?.getAttribute('href')||'#apps',kind:text('محصول','Product'),search:card.textContent}))
    ].filter(item=>!term||(item.label+' '+item.kind+' '+(item.search||'')).toLocaleLowerCase().includes(term));
    entries.slice(0,12).forEach(item=>{
      const button=document.createElement('button'); button.type='button'; button.className='al-command-item'; button.setAttribute('role','option');
      const title=document.createElement('strong'), meta=document.createElement('small');
      title.textContent=item.label; meta.textContent=item.kind; button.append(title,meta);
      button.addEventListener('click',()=>{commandDialog.close();if(item.href.startsWith('#'))document.querySelector(item.href)?.scrollIntoView({behavior:document.body.classList.contains('al-motion-low')?'auto':'smooth'});else location.href=item.href;});
      commandResults.append(button);
    });
    if(!entries.length){const emptyNode=document.createElement('p');emptyNode.className='al-command-empty';emptyNode.textContent=text('نتیجه‌ای پیدا نشد.','No matching commands.');commandResults.append(emptyNode);}
  }
  function openCommands(){commandTitle.textContent=text('چه کاری انجام دهیم؟','What would you like to do?');commandSummary.textContent=text('محصول یا بخش موردنظرت را جست‌وجو کن.','Search for a product or jump to a section.');commandInput.placeholder=text('نام محصول، ابزار یا بخش…','Search products, tools or sections…');commandInput.value='';renderCommands();if(typeof commandDialog.showModal==='function'&&!commandDialog.open)commandDialog.showModal();commandInput.focus();}
  $('#alCommandOpen')?.addEventListener('click',openCommands);
  $('#alCommandOpenMenu')?.addEventListener('click',()=>{$('#menuToggle')?.click();openCommands();});
  $('.al-dialog-close',commandDialog)?.addEventListener('click',()=>commandDialog.close());
  commandDialog.addEventListener('click',event=>{if(event.target===commandDialog)commandDialog.close();});
  commandInput.addEventListener('input',renderCommands);
  commandInput.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();commandResults.querySelector('button')?.click();}});
  document.addEventListener('keydown',event=>{
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();openCommands();}
    if(event.key==='Escape'){if(commandDialog.open)commandDialog.close();if(compareDialog.open)compareDialog.close();}
  });

  // A quiet diagnostics panel reports real DOM, asset and runtime checks without
  // transmitting any information or collecting personal data.
  const dialog = document.createElement('dialog');
  dialog.id = 'alDiagnostics';
  dialog.className = 'al-dialog';
  dialog.innerHTML = '<div class="al-dialog-inner"><div class="al-dialog-top"><div><small class="al-dialog-kicker">ADLAND / SELF TEST</small><h2></h2><p></p></div><button class="al-dialog-close" type="button" aria-label="Close">×</button></div><div class="al-checks" aria-live="polite"></div><div class="al-dialog-foot"><span></span><button class="al-dialog-run" type="button"></button></div></div>';
  document.body.appendChild(dialog);
  const checksNode = $('.al-checks', dialog);
  const dialogTitle = $('h2', dialog);
  const dialogSummary = $('.al-dialog-top p', dialog);
  const dialogFoot = $('.al-dialog-foot span', dialog);
  const runButton = $('.al-dialog-run', dialog);
  runButton.textContent = text('اجرای دوباره','Run again');
  runButton.setAttribute('aria-label', runButton.textContent);
  runButton.title = runButton.textContent;
  function runSelfCheck(openDialog = true) {
    const allImages = $$('img');
    const loadedImages = allImages.filter(img => img.complete);
    const failedImages = loadedImages.filter(img => img.naturalWidth === 0);
    const brandImages = $$('[data-adland-brand-logo]');
    const brandOk = brandImages.length > 0 && brandImages.some(img => img.complete && img.naturalWidth > 0);
    const required = ['#nav', '#home', '#apps', '#command'];
    const missing = required.filter(selector => !$(selector));
    const scripts = ['adland-language.js', 'adland-ecosystem.js', 'adland-face2face.js', 'adland-system.js'];
    const missingScripts = scripts.filter(name => !$$('script[src]').some(script => script.src.includes(name)));
    const checks = [
      {name:text('ساختار اصلی صفحه','Core page structure'),ok:missing.length===0,detail:missing.length?text('بخش‌های مفقود: ','Missing sections: ')+missing.join(', '):text('بخش‌های اصلی صفحه موجودند.','All required page sections are present.')},
      {name:text('نمایش لوگوی AdLand','AdLand brand logo'),ok:brandOk,detail:brandOk?text('حداقل یک نسخه‌ی لوگو با موفقیت بارگذاری شده.','At least one brand logo rendered successfully.'):text('هیچ‌یک از نسخه‌های لوگو هنوز با موفقیت نمایش داده نشده‌اند.','No brand logo has rendered successfully yet.')},
      {name:text('اسکریپت‌های اصلی','Core scripts'),ok:missingScripts.length===0,detail:missingScripts.length?text('فایل‌های مفقود: ','Missing files: ')+missingScripts.join(', '):text('اسکریپت‌های اصلی به HTML متصل‌اند.','All core scripts are linked in the page.')},
      {name:text('فهرست محصولات','Product catalogue'),ok:cards.length>=10,detail:text(cards.length+' کارت محصول شناسایی شد.','Detected '+cards.length+' product cards.')},
      {name:text('دارایی‌های تصویری بارگذاری‌شده','Loaded image assets'),ok:failedImages.length===0,detail:text(loadedImages.length+' تصویر بررسی شد؛ '+failedImages.length+' خطای بارگذاری.','Checked '+loadedImages.length+' images; '+failedImages.length+' failed to load.')},
      {name:text('دسترسی شبکه مرورگر','Browser network reachability'),ok:navigator.onLine,warning:!navigator.onLine,detail:navigator.onLine?text('مرورگر شبکه را در دسترس گزارش می‌دهد؛ این بررسی سلامت سرویس‌های AdLand را تأیید نمی‌کند.','The browser reports network access; this does not verify AdLand service health.'):text('مرورگر آفلاین است؛ برخی قابلیت‌های آنلاین در دسترس نیستند.','The browser is offline; some online features may not be available.')},
      {name:text('خطاهای ثبت‌شده در نشست','Runtime errors in this session'),ok:diagnostics.errors.length===0,warning:diagnostics.errors.length>0,detail:diagnostics.errors.length?diagnostics.errors.length+' '+text('خطا ثبت شده است.','errors recorded.') : text('خطای جاوااسکریپت ثبت نشده است.','No JavaScript errors have been recorded.')}
    ];
    diagnostics.checks = checks;
    const passing = checks.filter(item => item.ok).length;
    dialogTitle.textContent = text('گزارش سلامت AdLand','AdLand system report');
    dialogSummary.textContent = text(passing+' از '+checks.length+' بررسی با موفقیت انجام شد.',''+passing+' of '+checks.length+' checks passed.');
    checksNode.replaceChildren();
    checks.forEach(item => {
      const row = document.createElement('div');
      row.className = 'al-check';
      row.dataset.state = item.ok ? 'ok' : item.warning ? 'warn' : 'fail';
      const icon = document.createElement('span');
      icon.className = 'al-check-icon';
      icon.textContent = item.ok ? '✓' : item.warning ? '!' : '×';
      const copy = document.createElement('div');
      const heading = document.createElement('strong');
      const detail = document.createElement('small');
      heading.textContent = item.name; detail.textContent = item.detail;
      copy.append(heading, detail); row.append(icon, copy); checksNode.append(row);
    });
    dialogFoot.textContent = text('این بررسی فقط در مرورگر اجرا می‌شود و داده‌ای ارسال نمی‌کند.','This check runs in your browser and sends no data.');
    runButton.textContent = text('اجرای دوباره','Run again');
    updateHealth();
    if (openDialog && typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal();
    return checks;
  }
  function updateHealth() {
    const button = $('#alHealthBtn');
    if (!button) return;
    const state = diagnostics.errors.length ? 'warning' : navigator.onLine ? 'network' : 'offline';
    button.dataset.state = state;
    const label = state === 'warning'
      ? text('خطای مرورگر','Browser error')
      : state === 'offline'
        ? text('آفلاین','Offline')
        : text('شبکه در دسترس','Network available');
    const explanation = state === 'network'
      ? text('مرورگر به شبکه دسترسی دارد؛ سلامت سرویس‌ها و APIهای AdLand از این نشان بررسی نمی‌شود.',
             'The browser reports network access; this indicator does not verify AdLand services or APIs.')
      : state === 'offline'
        ? text('مرورگر آفلاین گزارش می‌دهد.','The browser reports that it is offline.')
        : text('در این نشست خطای اجرایی مرورگر ثبت شده است.','A browser runtime error was recorded in this session.');
    button.textContent = label;
    button.title = explanation;
    button.setAttribute('aria-label', explanation);
  }
  function showToast(message) {
    let toast = $('#alToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'alToast'; toast.className = 'al-toast'; toast.setAttribute('role','status'); toast.setAttribute('aria-live','polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove('show'), 2300);
  }
  window.AdLandSystem = Object.freeze({ version:'2026.12', runSelfCheck, getSnapshot:() => ({errors:diagnostics.errors.length, products:cards.length, favorites:favorites.size, recent:recent.length}) });
  $('#adlandSelfTest')?.addEventListener('click', () => runSelfCheck(true));
  $('#alHealthBtn')?.addEventListener('click', () => runSelfCheck(true));
  $('.al-dialog-close', dialog)?.addEventListener('click', () => dialog.close());
  runButton.addEventListener('click', () => runSelfCheck(false));
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  window.addEventListener('online', updateHealth);
  window.addEventListener('offline', updateHealth);
  updateHealth();

  // Small quality-of-life additions: keyboard search, top button and skip navigation.
  if (!$('.skip-link')) {
    const skip = document.createElement('a');
    skip.className = 'skip-link'; skip.href = '#apps'; skip.textContent = text('رفتن به محتوای اصلی','Skip to main content');
    document.body.prepend(skip);
  }
  const top = document.createElement('button');
  top.type = 'button'; top.className = 'al-top'; top.id = 'alBackToTop';
  top.setAttribute('aria-label', text('رفتن به بالای صفحه','Back to top')); top.textContent = '↑';
  document.body.appendChild(top);
  top.addEventListener('click', () => window.scrollTo({top:0,behavior:document.body.classList.contains('al-motion-low')?'auto':'smooth'}));
  const onScroll = () => top.classList.toggle('show', window.scrollY > 520);
  window.addEventListener('scroll', onScroll, {passive:true}); onScroll();
  document.addEventListener('keydown', event => {
    const active = document.activeElement;
    const typing = active && (['INPUT','TEXTAREA','SELECT'].includes(active.tagName) || active.isContentEditable);
    if (event.key === '/' && !typing && search) { event.preventDefault(); search.focus(); }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f' && search) {
      event.preventDefault(); search.focus();
    }
    if (event.altKey && event.shiftKey && event.key.toLowerCase() === 'd') runSelfCheck(true);
  });
  document.addEventListener('adland:language', () => {
    if ($('.skip-link')) $('.skip-link').textContent = text('رفتن به محتوای اصلی','Skip to main content');
    top.setAttribute('aria-label', text('رفتن به بالای صفحه','Back to top'));
    updateHealth();
  });
  // Installable, offline-ready studio shell. The service worker caches only public static assets.
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('/AdLandSite/sw.js', {scope:'/AdLandSite/'})
      .catch(error => rememberError('Offline shell registration failed: ' + (error?.message || error)));
  }
  let deferredInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); deferredInstallPrompt = event;
    const actions = $('.al-nav-actions');
    if (!actions || $('#alInstallApp')) return;
    const button = document.createElement('button');
    button.type='button'; button.id='alInstallApp'; button.className='al-icon-button al-install-button';
    button.textContent=text('نصب سایت','Install'); button.title=text('نصب AdLand روی دستگاه','Install AdLand on this device');
    button.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt=null; button.remove();
    });
    actions.insertBefore(button, actions.firstChild);
  });
  window.addEventListener('appinstalled', () => { deferredInstallPrompt=null; $('#alInstallApp')?.remove(); showToast(text('AdLand نصب شد.','AdLand was installed.')); });

  setTimeout(() => runSelfCheck(false), 1200);
})();
