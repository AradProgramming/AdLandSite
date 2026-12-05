(()=> {
  'use strict';
  const root = document.documentElement;
  const readStorage = key => { try { return localStorage.getItem(key); } catch (_) { return null; } };
  const writeStorage = (key, value) => { try { localStorage.setItem(key, value); return true; } catch (_) { return false; } };
  const languageKey = 'adland-language-v2';
  const soundKey = 'adland-sfx';
  const storedLanguage = readStorage(languageKey);
  let lang = String(storedLanguage || navigator.language || 'fa').toLowerCase().startsWith('en') ? 'en' : 'fa';
  let soundOn = (() => { try { return localStorage.getItem(soundKey) !== 'off'; } catch (_) { return false; } })();
  let audioContext = null;
  let pointerFrame = 0;
  let pointerX = 0;
  let pointerY = 0;

  const soundText = on => lang === 'fa'
    ? (on ? 'صدا روشن' : 'صدا خاموش')
    : (on ? 'SOUND ON' : 'SOUND OFF');

  function paintSound() {
    if (!sfxButton) return;
    sfxButton.textContent = soundText(soundOn);
    sfxButton.setAttribute('aria-pressed', String(soundOn));
    sfxButton.setAttribute('aria-label', lang === 'fa'
      ? (soundOn ? 'خاموش کردن صداهای رابط' : 'روشن کردن صداهای رابط')
      : (soundOn ? 'Turn interface sounds off' : 'Turn interface sounds on'));
    sfxButton.title = sfxButton.getAttribute('aria-label');
  }

  function applyLanguage() {
    root.lang = lang;
    root.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-fa]').forEach(element => {
      const value = lang === 'fa' ? element.dataset.fa : element.dataset.en;
      if (typeof value !== 'string') return;
      if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') element.placeholder = value;
      else element.innerHTML = value;
    });
    const languageButton = document.querySelector('#langToggle');
    if (languageButton) languageButton.textContent = lang === 'fa' ? 'FA → EN' : 'EN → FA';
    const backTop = document.querySelector('#learnBackTop');
    if (backTop) backTop.setAttribute('aria-label', lang === 'fa' ? 'بازگشت به بالا' : 'Back to top');
    paintSound();
  }

  function playTone(kind = 'tap') {
    if (!soundOn) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      const context = audioContext || (audioContext = new Audio());
      if (context.state === 'suspended') context.resume().catch(() => {});
      const now = context.currentTime;
      const tones = {
        tap: [390, 560, .055, .009, 'sine'],
        open: [420, 780, .12, .014, 'sine'],
        close: [300, 210, .09, .012, 'sine'],
        nav: [480, 700, .065, .007, 'triangle'],
        success: [460, 920, .18, .014, 'triangle'],
        toggle: [330, 520, .07, .008, 'square'],
        error: [210, 120, .16, .012, 'sawtooth']
      };
      const tone = tones[kind] || tones.tap;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const filter = context.createBiquadFilter();
      oscillator.type = tone[4];
      oscillator.frequency.setValueAtTime(tone[0], now);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(70, tone[1]), now + tone[2] * .72);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2600, now);
      gain.gain.setValueAtTime(.0001, now);
      gain.gain.exponentialRampToValueAtTime(tone[3], now + .008);
      gain.gain.exponentialRampToValueAtTime(.0001, now + tone[2]);
      oscillator.connect(filter).connect(gain).connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + tone[2] + .015);
    } catch (_) {
      // Audio is an enhancement; it must never block the page interaction.
    }
  }

  function soundKind(control) {
    const label = ((control.id || '') + ' ' + (control.textContent || '')).toLowerCase();
    if (/close|cancel|back|بستن|لغو|بازگشت/.test(label)) return 'close';
    if (/delete|remove|error|حذف|خطا/.test(label)) return 'error';
    if (/save|success|done|copy|ذخیره|کپی|انجام/.test(label)) return 'success';
    if (/open|start|download|شروع|دانلود|ورود/.test(label)) return 'open';
    if (control.closest('.top,.nav')) return 'nav';
    return 'tap';
  }

  const style = document.createElement('style');
  style.textContent = `
    #learnProgress{position:fixed;inset:0 auto auto 0;width:0;height:3px;background:linear-gradient(90deg,#d9b55d,#f6df9a,#8ff9dc);z-index:100001;box-shadow:0 0 16px #d9b55d66}
    #learnBackTop{position:fixed;left:18px;bottom:18px;width:43px;height:43px;border:1px solid #ffffff14;border-radius:13px;background:#091016e8;color:#d9b55d;opacity:0;visibility:hidden;transform:translateY(10px);transition:opacity .25s,transform .25s,border-color .25s;z-index:9998;cursor:pointer;font-size:17px;font-weight:900;backdrop-filter:blur(18px)}
    #learnBackTop.show{opacity:1;visibility:visible;transform:none}
    #learnBackTop:hover{transform:translateY(-3px);border-color:#d9b55d44}
    @media(max-width:650px){#learnBackTop{left:10px;bottom:10px;width:40px;height:40px}}
    @media(prefers-reduced-motion:reduce){#learnBackTop{transition:none}}
  `;
  document.head.appendChild(style);

  const progress = document.createElement('div');
  progress.id = 'learnProgress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progress);

  const sfxButton = document.createElement('button');
  sfxButton.id = 'learnSfxToggle';
  sfxButton.type = 'button';
  sfxButton.className = 'al-signature-sfx';
  document.body.appendChild(sfxButton);
  paintSound();

  const backTop = document.createElement('button');
  backTop.id = 'learnBackTop';
  backTop.type = 'button';
  backTop.textContent = '↑';
  backTop.setAttribute('aria-label', lang === 'fa' ? 'بازگشت به بالا' : 'Back to top');
  document.body.appendChild(backTop);
  backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));

  document.querySelector('#langToggle')?.addEventListener('click', () => {
    lang = lang === 'fa' ? 'en' : 'fa';
    writeStorage(languageKey, lang);
    applyLanguage();
  });

  sfxButton.addEventListener('click', () => {
    soundOn = !soundOn;
    writeStorage(soundKey, soundOn ? 'on' : 'off');
    paintSound();
    if (soundOn) playTone('success');
  });

  window.addEventListener('storage', event => {
    if (event.key === soundKey) {
      soundOn = event.newValue !== 'off';
      paintSound();
    } else if (event.key === languageKey && event.newValue) {
      lang = String(event.newValue).toLowerCase().startsWith('en') ? 'en' : 'fa';
      applyLanguage();
    }
  });

  document.addEventListener('pointerdown', event => {
    const control = event.target.closest('a,button,[role="button"],summary,input[type="button"],input[type="submit"]');
    if (!control || control === sfxButton || control.dataset.sfxIgnore === '1') return;
    playTone(soundKind(control));
  }, { passive: true });

  if (window.matchMedia?.('(pointer:fine)').matches) {
    document.addEventListener('pointermove', event => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (pointerFrame) return;
      pointerFrame = requestAnimationFrame(() => {
        root.style.setProperty('--mx', pointerX + 'px');
        root.style.setProperty('--my', pointerY + 'px');
        pointerFrame = 0;
      });
    }, { passive: true });
  }

  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('show');
        observer.unobserve(entry.target);
      }
    }), { threshold: .08 });
    revealItems.forEach(element => observer.observe(element));
  } else {
    revealItems.forEach(element => element.classList.add('show'));
  }

  const updateScrollUI = () => {
    const maximum = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    progress.style.width = (maximum > 0 ? Math.min(100, window.scrollY / maximum * 100) : 0) + '%';
    backTop.classList.toggle('show', window.scrollY > 520);
  };
  window.addEventListener('scroll', updateScrollUI, { passive: true });
  window.addEventListener('resize', updateScrollUI, { passive: true });
  updateScrollUI();
  applyLanguage();
})();