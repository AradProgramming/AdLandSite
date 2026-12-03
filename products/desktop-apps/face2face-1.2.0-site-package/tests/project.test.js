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
  assert.match(html, /id="audio-input-select"/);
  assert.match(html, /id="video-input-select"/);
  assert.match(html, /id="audio-output-select"/);
  assert.match(html, /id="code-share-form"/);
  assert.match(js, /uploadShareFile/);
  assert.match(js, /testMicrophone/);
  assert.match(js, /testSpeaker/);
  assert.match(js, /share-clipboard-action/);
  assert.match(js, /chatDropZone/);
  assert.match(html, /SOUND EFFECT VOLUME/);
  assert.match(html, /64 MB each/);
});

test('idea roadmap contains more than 100 feature ideas', () => {
  const ideas = fs.readFileSync(path.join(root, 'IDEAS.md'), 'utf8');
  const matches = ideas.match(/^\d+\. /gm) || [];
  assert.ok(matches.length >= 325, `Expected 325 roadmap ideas, found ${matches.length}`);
  assert.match(ideas, /abilities \(226–325\)/);
});


test('Windows desktop build metadata and secure renderer config exist', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const main = fs.readFileSync(path.join(root, 'electron', 'main.js'), 'utf8');
  assert.equal(pkg.build.productName, 'Face2Face');
  assert.ok(pkg.devDependencies.electron);
  assert.ok(pkg.devDependencies['electron-builder']);
  assert.match(main, /contextIsolation: true/);
  assert.match(main, /nodeIntegration: false/);
  assert.match(main, /sandbox: true/);
});

test('LAN host serves health, rooms, and secure download-style shared files', async (t) => {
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
  assert.match(await page.text(), /Face2Face/);
  const fileBytes = Buffer.from('const answer = 42;\n');
  const anonymousUpload = await fetch(`http://127.0.0.1:${freePort}/api/files`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ roomId: 'lounge', name: 'snippet.js', type: 'text/plain', data: fileBytes.toString('base64') })
  });
  assert.equal(anonymousUpload.status, 403);

  const ws = new WebSocket(`ws://127.0.0.1:${freePort}/ws`);
  const packets = [];
  const packetWaiters = [];
  ws.addEventListener('message', (event) => {
    let packet; try { packet = JSON.parse(String(event.data)); } catch { return; }
    const index = packetWaiters.findIndex((waiter) => waiter.predicate(packet));
    if (index >= 0) packetWaiters.splice(index, 1)[0].resolve(packet);
    else packets.push(packet);
  });
  const waitPacket = (predicate, timeout = 3000) => {
    const existing = packets.findIndex(predicate);
    if (existing >= 0) return Promise.resolve(packets.splice(existing, 1)[0]);
    return new Promise((resolve, reject) => {
      const waiter = { resolve: (packet) => { clearTimeout(timer); resolve(packet); }, predicate };
      packetWaiters.push(waiter);
      const timer = setTimeout(() => { const index = packetWaiters.indexOf(waiter); if (index >= 0) packetWaiters.splice(index, 1); reject(new Error('Timed out waiting for WebSocket packet')); }, timeout);
    });
  };
  await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }); });
  const hello = await waitPacket((packet) => packet.type === 'hello');
  const selfId = hello.id;
  const joinAck = waitPacket((packet) => packet.type === 'ack' && packet.ackId === 41);
  ws.send(JSON.stringify({ type: 'event', event: 'join-room', ackId: 41, data: { roomId: 'lounge', name: 'Upload Tester' } }));
  assert.equal((await joinAck).data.ok, true);
  const upload = await fetch(`http://127.0.0.1:${freePort}/api/files`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ roomId: 'lounge', socketId: selfId, name: 'snippet.js', type: 'text/plain', data: fileBytes.toString('base64') })
  });
  assert.equal(upload.status, 201);
  const uploaded = await upload.json();
  assert.equal(uploaded.ok, true);
  assert.equal(uploaded.file.name, 'snippet.js');
  const fileBroadcast = waitPacket((packet) => packet.type === 'event' && packet.event === 'chat-message' && packet.data?.kind === 'file');
  ws.send(JSON.stringify({ type: 'event', event: 'file-share', data: { id: uploaded.file.id } }));
  const sharedMessage = await fileBroadcast;
  assert.equal(sharedMessage.data.file.name, 'snippet.js');
  const download = await fetch(`http://127.0.0.1:${freePort}${uploaded.file.url}`);
  assert.equal(download.status, 200);
  assert.match(download.headers.get('content-disposition'), /attachment/);
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), fileBytes);
  const missingRoom = await fetch(`http://127.0.0.1:${freePort}/api/files`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ roomId: 'not-a-room', name: 'bad.txt', type: 'text/plain', data: fileBytes.toString('base64') })
  });
  assert.equal(missingRoom.status, 404);
  ws.close();
});
