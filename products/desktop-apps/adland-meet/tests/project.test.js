'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');

test('server exposes health and room-list routes', () => {
  const source = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  assert.match(source, /pathname === '\/api\/health'/);
  assert.match(source, /pathname === '\/api\/rooms'/);
  assert.match(source, /socket\.on\('join-room'/);
  assert.match(source, /socket\.on\('signal'/);
  assert.match(source, /socket\.on\('chat-message'/);
});

test('front end includes camera, chat, screen sharing, and room controls', () => {
  const html = fs.readFileSync(path.join(root, 'public', 'index.html'), 'utf8');
  const js = fs.readFileSync(path.join(root, 'public', 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public', 'styles.css'), 'utf8');
  assert.match(html, /id="camera-toggle"/);
  assert.match(html, /src="\/lan-socket.js"/);
  assert.match(html, /id="chat-form"/);
  assert.match(html, /id="new-room-button"/);
  assert.match(js, /getUserMedia/);
  assert.match(js, /getDisplayMedia/);
  assert.match(js, /RTCPeerConnection/);
  assert.match(css, /backdrop-filter:blur/);
  assert.match(css, /prefers-reduced-motion/);
});

test('idea roadmap contains more than 100 feature ideas', () => {
  const ideas = fs.readFileSync(path.join(root, 'IDEAS.md'), 'utf8');
  const matches = ideas.match(/^\d+\. /gm) || [];
  assert.ok(matches.length >= 100, `Expected 100+ ideas, found ${matches.length}`);
});

test('LAN host serves real health and room endpoints without npm dependencies', async (t) => {
  const { spawn } = require('node:child_process');
  const net = require('node:net');
  const freePort = await new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => { const port = probe.address().port; probe.close(() => resolve(port)); });
  });
  const child = spawn(process.execPath, [path.join(root, 'server.js')], {
    cwd: root, env: { ...process.env, PORT: String(freePort), HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let logs = '';
  child.stdout.on('data', (chunk) => { logs += chunk.toString(); });
  child.stderr.on('data', (chunk) => { logs += chunk.toString(); });
  t.after(() => { if (!child.killed) child.kill(); });
  let response;
  for (let attempt = 0; attempt < 50; attempt++) {
    try { response = await fetch(`http://127.0.0.1:${freePort}/api/health`); if (response.ok) break; }
    catch { /* The server is still starting. */ }
    await new Promise((resolve) => setTimeout(resolve, 80));
  }
  assert.ok(response?.ok, `LAN host did not start. Log output: ${logs}`);
  const health = await response.json();
  assert.equal(health.ok, true);
  assert.equal(health.rooms, 4);
  const roomsResponse = await fetch(`http://127.0.0.1:${freePort}/api/rooms`);
  assert.equal(roomsResponse.status, 200);
  const rooms = await roomsResponse.json();
  assert.equal(rooms.length, 4);
  assert.equal(rooms[0].id, 'lounge');
  const page = await fetch(`http://127.0.0.1:${freePort}/`);
  assert.match(await page.text(), /AdLand Studio Meet/);
});
