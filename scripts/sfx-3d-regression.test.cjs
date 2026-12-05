#!/usr/bin/env node
'use strict';

// Regression checks for the shared AdLand sound preference and 3D hero system.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const errors = [];
let checks = 0;
function check(name, fn) {
  checks++;
  try { fn(); }
  catch (error) { errors.push({name, message:error.message}); }
}
function contains(source, fragment, name) {
  check(name, () => assert.ok(source.includes(fragment), 'Missing: ' + fragment));
}
function excludes(source, fragment, name) {
  check(name, () => assert.ok(!source.includes(fragment), 'Unexpected legacy code: ' + fragment));
}

const globalSfx = read('assets/adland-ecosystem.js');
const learningSfx = read('assets/learning-site.js');
const system = read('assets/adland-system.js');
const orbCss = read('assets/adland-studio-3d.css');
const brandCss = read('assets/adland-brand-system-2026.css');
const home = read('index.html');
const orbitPage = read('orbit/index.html');
const journal = read('journal/journal.js');

contains(globalSfx, "const SFX_KEY='adland-sfx'", 'Global SFX preference key is canonical');
contains(read('journal/index.html'), "button.id='jrSfxToggle'", 'Journal has a dedicated SFX control');
contains(journal, "function ensureSupabase()", 'Journal lazy-loads its optional backend SDK');
contains(journal, "script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0'", 'Journal uses a pinned SDK release on demand');
contains(journal, "const sdk=await ensureSupabase();if(!sdk)return;", 'Journal content fetch handles unavailable SDK safely');
excludes(read('journal/index.html'), 'supabase-js@2.120.0', 'Journal UI is not blocked by a third-party deferred script');
contains(read('journal/index.html'), "const key='adland-sfx'", 'Journal uses the shared SFX preference');
contains(read('journal/index.html'), "setAttribute('aria-pressed',String(on))", 'Journal SFX control exposes its state');
contains(read('journal/index.html'), 'className=\'al-signature-sfx\'', 'Journal SFX control uses the shared branded style');
contains(globalSfx, "catch(_){return false;}", 'Global SFX storage access is guarded');
contains(globalSfx, "if(hasLocalSfxControl())return;", 'No duplicate global/local SFX event handlers');
contains(globalSfx, "b.setAttribute('aria-pressed',String(on))", 'Global SFX toggle exposes its state');
contains(globalSfx, "b.setAttribute('aria-label'", 'Global SFX toggle has an accessible name');
contains(globalSfx, 'new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:[\'lang\']})', 'Global sound label tracks page language changes');
contains(globalSfx, '#sound[aria-pressed="true"]', 'Microsite SFX state has an active visual state');
contains(globalSfx, '#sound[aria-pressed="false"]', 'Microsite SFX state has an inactive visual state');
excludes(globalSfx.slice(globalSfx.indexOf('function sfxTone'), globalSfx.indexOf('function hasLocalSfxControl')), 'prefers-reduced-motion', 'Audio is not muted by reduced-motion preference');
contains(learningSfx, "sfxButton.id = 'learnSfxToggle'", 'Learning routes have a dedicated sound control');
contains(learningSfx, "const soundKey = 'adland-sfx'", 'Learning routes use canonical sound preference');
contains(learningSfx, "sfxButton.className = 'al-signature-sfx'", 'Learning sound control uses the shared signature style');
contains(learningSfx, "sfxButton.setAttribute('aria-pressed', String(soundOn))", 'Learning sound control exposes its state');
contains(learningSfx, "if (context.state === 'suspended') context.resume().catch(() => {})", 'Learning sound safely resumes suspended audio contexts');
contains(learningSfx, 'paintSound();', 'Learning sound label refreshes with language changes');
excludes(learningSfx, "bottom:72px", 'Learning sound control no longer uses a conflicting bottom-fixed position');
contains(read('assets/adland-signature.css'), '.al-signature-sfx{left:10px;top:82px', 'Shared sound toggle uses the aligned mobile position');
contains(globalSfx, '#al-keyhelp{left:10px!important;top:124px!important}#al-share{left:10px;top:166px}', 'Mobile floating controls use a non-overlapping stack');

const sharedPages = ['atlas','forge','prism','canvas','frame','nexus','pulse','chrono','echo','relay','orbit'];
for (const page of sharedPages) {
  const html = read(page + '/index.html');
  contains(html, 'adland-sfx', page + ' uses canonical SFX preference');
  contains(html, 'aria-pressed', page + ' SFX control exposes its state');
  check(page + ' has no obsolete SFX storage key', () => assert.ok(!html.includes('adland-site-sfx')));
}
for (const page of ['canvas','frame','chrono','echo','relay','nexus','pulse']) {
  const html = read(page + '/index.html');
  excludes(html, 'setManropeval', page + ' uses valid timer API');
  excludes(html, 'clearManropeval', page + ' clears valid timers');
}
excludes(orbitPage, 'ManropesectionObserver', 'Orbit reveal observer uses browser API');
excludes(orbitPage, 'isManropesecting', 'Orbit reveal observer uses correct entry property');
contains(orbitPage, 'entry.isIntersecting', 'Orbit reveals content when it enters viewport');
contains(orbitPage, "e.target.closest('#orbitSfx')", 'Orbit SFX button does not double-trigger pointer sound');
contains(read('face2face/index.html'), 'width:min(375px,calc(100% - 20px),72vw)', 'Face2Face orbit ring respects the tablet visual container width');
contains(read('assets/adland-brand-system-2026.css'), '@media(max-width:380px)', 'Small phones receive a dedicated navigation layout');
contains(read('assets/adland-brand-system-2026.css'), '.al-nav .brand>span{display:none!important}', 'Small-phone navigation prevents wordmark overlap with the command controls');
contains(read('face2face/index.html'), '@media(min-width:761px) and (max-width:950px)', 'Face2Face uses a dedicated tablet hero layout');
contains(read('anidiary/index.html'), '@media(min-width:641px)', 'AniDiary clips animated 3D ornaments inside its hero grid on desktop and laptop');
contains(read('anidiary/index.html'), '@media(min-width:641px) and (max-width:1100px)', 'AniDiary clamps large 3D ornaments at tablet and laptop widths');
contains(read('anidiary/index.html'), '.heroArt{position:relative;min-height:570px;display:grid;place-items:center;overflow:clip;isolation:isolate}', 'AniDiary hero clips rotating 3D ornaments at every desktop breakpoint');

contains(orbCss, '.al-ring-one{', 'Primary orbital ring exists');
contains(orbCss, '.al-ring-two{', 'Second orbital ring exists');
contains(orbCss, '.al-ring-three{', 'Third orbital ring exists');
contains(orbCss, '@keyframes alOrbitOne', 'Primary ring keeps its 3D tilt while orbiting');
contains(orbCss, '@keyframes alOrbitTwo', 'Second ring keeps its 3D tilt while orbiting');
contains(orbCss, '@keyframes alOrbitThree', 'Third ring keeps its 3D tilt while orbiting');
contains(orbCss, '@keyframes alFaceOrbit', 'Product identity orbit preserves its tilt');
contains(orbCss, '.al-icon-button#motionBtn{display:inline-flex!important', 'Motion control remains visible on mobile');
excludes(brandCss, '.al-orb-axis,.al-ring-three{display:none!important}', 'Shared brand layer does not hide 3D elements');
contains(home, 'class="al-orb-ring al-ring-three"', 'Homepage renders all orbital layers');

contains(system, "compareClear.textContent = text('پاک‌کردن انتخاب‌ها','Clear selection')", 'Comparison dialog action is labelled before opening');
contains(system, "runButton.textContent = text('اجرای دوباره','Run again')", 'Diagnostics dialog action is labelled before opening');
contains(system, "compareClear.setAttribute('aria-label'", 'Comparison action exposes accessible name');
contains(system, "runButton.setAttribute('aria-label'", 'Diagnostics action exposes accessible name');

if (errors.length) {
  console.error(JSON.stringify({status:'FAILED',checks,failures:errors}, null, 2));
  process.exitCode = 1;
} else {
  console.log('SFX / 3D REGRESSION CHECK PASSED');
  console.log('Checks: ' + checks);
  console.log('Routes: ' + sharedPages.length + ' microsites + homepage + learning controls');
}
