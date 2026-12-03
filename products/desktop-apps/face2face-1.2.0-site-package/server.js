'use strict';

// Zero-dependency LAN host: Node HTTP(S) + a small WebSocket signaling transport.
// Media itself uses browser WebRTC; it does not pass through this server.
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const path = require('node:path');
const crypto = require('node:crypto');
const os = require('node:os');

const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '0.0.0.0';
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const CERT_PATH = process.env.TLS_CERT;
const KEY_PATH = process.env.TLS_KEY;
const MAX_MESSAGE_BYTES = 1024 * 1024;
const MAX_SHARED_FILE_BYTES = 64 * 1024 * 1024;
const MAX_UPLOAD_BODY_BYTES = Math.ceil(MAX_SHARED_FILE_BYTES * 1.42);
const SHARE_DIR = path.join(os.tmpdir(), 'face2face-shared-files');
const sharedFiles = new Map();
fs.mkdirSync(SHARE_DIR, { recursive: true });

const rooms = new Map();
const roomMessages = new Map();
const usersBySocket = new Map();
const roomMembers = new Map();
const defaultRooms = [
  { id: 'lounge', name: 'Studio Lounge', description: 'Drop in, say hello', category: 'Social', tint: 'violet', visibility: 'public', owner: 'AdLand Studio' },
  { id: 'creative-lab', name: 'Creative Lab', description: 'Design, ideas, and feedback', category: 'Creative', tint: 'pink', visibility: 'public', owner: 'AdLand Studio' },
  { id: 'dev-room', name: 'Dev Room', description: 'Build things together', category: 'Work', tint: 'blue', visibility: 'public', owner: 'AdLand Studio' },
  { id: 'game-night', name: 'Game Night', description: 'Games and friendly chaos', category: 'Social', tint: 'green', visibility: 'public', owner: 'AdLand Studio' }
];
for (const room of defaultRooms) rooms.set(room.id, { ...room, passcode: null, createdAt: Date.now() });

function safeText(value, max = 80) {
  return String(value ?? '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, max);
}
function roomSummary(room) {
  return {
    id: room.id, name: room.name, description: room.description || '',
    category: room.category || 'Group', tint: room.tint || 'violet',
    visibility: room.visibility || 'public', hasPasscode: Boolean(room.passcode),
    owner: room.owner || 'Community',
    count: [...usersBySocket.values()].filter((u) => u.roomId === room.id).length
  };
}
function listRooms() {
  return [...rooms.values()].map(roomSummary).sort((a, b) => {
    const indexA = defaultRooms.findIndex((r) => r.id === a.id);
    const indexB = defaultRooms.findIndex((r) => r.id === b.id);
    if (indexA >= 0 && indexB >= 0) return indexA - indexB;
    if (indexA >= 0) return -1;
    if (indexB >= 0) return 1;
    return a.name.localeCompare(b.name);
  });
}
function participantList(roomId) {
  return [...usersBySocket.entries()].filter(([, user]) => user.roomId === roomId).map(([id, user]) => ({
    id, name: user.name, avatar: user.avatar, color: user.color,
    micOn: user.micOn, cameraOn: user.cameraOn, handRaised: user.handRaised,
    sharing: user.sharing, joinedAt: user.joinedAt
  }));
}
function ensureRoomSet(roomId) {
  if (!roomMembers.has(roomId)) roomMembers.set(roomId, new Set());
  return roomMembers.get(roomId);
}

function encodeFrame(data, opcode = 1) {
  const payload = Buffer.isBuffer(data) ? data : Buffer.from(data);
  let header;
  if (payload.length < 126) {
    header = Buffer.alloc(2); header[1] = payload.length;
  } else if (payload.length <= 0xffff) {
    header = Buffer.alloc(4); header[1] = 126; header.writeUInt16BE(payload.length, 2);
  } else {
    header = Buffer.alloc(10); header[1] = 127; header.writeBigUInt64BE(BigInt(payload.length), 2);
  }
  header[0] = 0x80 | opcode;
  return Buffer.concat([header, payload]);
}

class LanSocket {
  constructor(server, raw, head) {
    this.server = server;
    this.raw = raw;
    this.id = crypto.randomBytes(9).toString('base64url');
    this.connected = true;
    this.handlers = new Map();
    this.buffer = Buffer.alloc(0);
    this.fragmentOpcode = 0;
    this.fragmentChunks = [];
    this.fragmentLength = 0;
    this.lastPong = Date.now();
    this._closed = false;
    this._dataHandler = (chunk) => this._consume(chunk);
    raw.on('data', this._dataHandler);
    raw.on('close', () => this._close('transport closed'));
    raw.on('error', () => this._close('transport error'));
    if (head?.length) this._consume(head);
    this.sendPacket({ type: 'hello', id: this.id });
  }
  on(event, handler) {
    if (!this.handlers.has(event)) this.handlers.set(event, []);
    this.handlers.get(event).push(handler);
    return this;
  }
  _fire(event, ...args) {
    for (const handler of this.handlers.get(event) || []) {
      try { handler(...args); } catch (error) { console.error(`Handler ${event} failed:`, error); }
    }
  }
  emit(event, data) { this.sendPacket({ type: 'event', event, data }); return this; }
  sendPacket(packet) {
    if (this._closed || this.raw.destroyed || !this.raw.writable) return;
    try { this.raw.write(encodeFrame(Buffer.from(JSON.stringify(packet)), 1)); }
    catch { this._close('write failed'); }
  }
  acknowledge(ackId, data) { if (ackId != null) this.sendPacket({ type: 'ack', ackId, data }); }
  join(roomId) { ensureRoomSet(roomId).add(this); }
  leave(roomId) { roomMembers.get(roomId)?.delete(this); }
  to(roomId) { return { emit: (event, data) => this.server.to(roomId, this.id).emit(event, data) }; }
  _consume(chunk) {
    this.buffer = this.buffer.length ? Buffer.concat([this.buffer, chunk]) : chunk;
    while (!this._closed && this.buffer.length >= 2) {
      const b0 = this.buffer[0]; const b1 = this.buffer[1];
      const fin = Boolean(b0 & 0x80); const opcode = b0 & 0x0f; const masked = Boolean(b1 & 0x80);
      let length = b1 & 0x7f; let offset = 2;
      if (length === 126) { if (this.buffer.length < offset + 2) return; length = this.buffer.readUInt16BE(offset); offset += 2; }
      else if (length === 127) {
        if (this.buffer.length < offset + 8) return;
        const longLength = this.buffer.readBigUInt64BE(offset); offset += 8;
        if (longLength > BigInt(MAX_MESSAGE_BYTES)) return this._protocolClose(1009, 'Message too big');
        length = Number(longLength);
      }
      if (length > MAX_MESSAGE_BYTES) return this._protocolClose(1009, 'Message too big');
      let mask;
      if (masked) { if (this.buffer.length < offset + 4) return; mask = this.buffer.subarray(offset, offset + 4); offset += 4; }
      if (this.buffer.length < offset + length) return;
      let payload = this.buffer.subarray(offset, offset + length);
      this.buffer = this.buffer.subarray(offset + length);
      if (masked) { payload = Buffer.from(payload); for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3]; }
      if (opcode === 8) { this._protocolClose(1000, 'Closed'); return; }
      if (opcode === 9) { this.raw.write(encodeFrame(payload, 10)); continue; }
      if (opcode === 10) { this.lastPong = Date.now(); continue; }
      if (opcode === 0) {
        if (!this.fragmentOpcode) return this._protocolClose(1002, 'Unexpected continuation');
        this.fragmentChunks.push(payload); this.fragmentLength += payload.length;
        if (this.fragmentLength > MAX_MESSAGE_BYTES) return this._protocolClose(1009, 'Message too big');
        if (fin) {
          const complete = Buffer.concat(this.fragmentChunks, this.fragmentLength);
          const originalOpcode = this.fragmentOpcode; this.fragmentOpcode = 0; this.fragmentChunks = []; this.fragmentLength = 0;
          if (originalOpcode === 1) this._handleText(complete);
        }
        continue;
      }
      if (opcode !== 1 && opcode !== 2) return this._protocolClose(1002, 'Unsupported data opcode');
      if (!fin) { this.fragmentOpcode = opcode; this.fragmentChunks = [payload]; this.fragmentLength = payload.length; continue; }
      if (opcode === 1) this._handleText(payload);
    }
  }
  _handleText(payload) {
    let packet;
    try { packet = JSON.parse(payload.toString('utf8')); } catch { return; }
    if (!packet || packet.type !== 'event' || typeof packet.event !== 'string' || packet.event.length > 80) return;
    const ack = packet.ackId == null ? undefined : (data) => this.acknowledge(packet.ackId, data);
    this._fire(packet.event, packet.data, ack);
  }
  _protocolClose(code, reason) {
    if (!this._closed) {
      const msg = Buffer.alloc(2 + Buffer.byteLength(reason)); msg.writeUInt16BE(code, 0); msg.write(reason, 2);
      try { this.raw.write(encodeFrame(msg, 8)); } catch {}
      this.raw.end(); this._close(reason);
    }
  }
  _close(reason) {
    if (this._closed) return;
    this._closed = true; this.connected = false;
    this.raw.off('data', this._dataHandler);
    this.server._drop(this);
    this._fire('disconnect', reason);
  }
}

class LanSocketServer {
  constructor(server) {
    this.server = server; this.handlers = new Map(); this.clients = new Map();
    this._upgrade = (req, raw, head) => {
      const pathname = new URL(req.url, 'http://localhost').pathname;
      const key = req.headers['sec-websocket-key'];
      if (pathname !== '/ws' || !key || req.headers.upgrade?.toLowerCase() !== 'websocket') {
        raw.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n'); raw.destroy(); return;
      }
      const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
      raw.write(['HTTP/1.1 101 Switching Protocols', 'Upgrade: websocket', 'Connection: Upgrade', `Sec-WebSocket-Accept: ${accept}`, '\r\n'].join('\r\n'));
      const socket = new LanSocket(this, raw, head); this.clients.set(socket.id, socket);
      for (const handler of this.handlers.get('connection') || []) handler(socket);
    };
    server.on('upgrade', this._upgrade);
    this.heartbeat = setInterval(() => {
      for (const socket of this.clients.values()) {
        if (!socket.connected) continue;
        if (Date.now() - socket.lastPong > 60000) { socket._protocolClose(1001, 'Heartbeat timeout'); continue; }
        try { socket.raw.write(encodeFrame(Buffer.alloc(0), 9)); } catch { socket._close('heartbeat failed'); }
      }
    }, 25000);
    this.heartbeat.unref();
  }
  on(event, handler) { if (!this.handlers.has(event)) this.handlers.set(event, []); this.handlers.get(event).push(handler); return this; }
  emit(event, data) { for (const socket of this.clients.values()) socket.emit(event, data); }
  to(roomId, exceptId = null) {
    return { emit: (event, data) => {
      for (const socket of roomMembers.get(roomId) || []) if (socket.id !== exceptId && socket.connected) socket.emit(event, data);
    } };
  }
  _drop(socket) {
    this.clients.delete(socket.id);
    for (const members of roomMembers.values()) members.delete(socket);
  }
  close(callback) {
    clearInterval(this.heartbeat); this.server.off('upgrade', this._upgrade);
    for (const socket of this.clients.values()) { try { socket.raw.end(encodeFrame(Buffer.from([0x03, 0xe8]), 8)); } catch {} socket._close('server closed'); }
    callback?.();
  }
}

function leaveCurrentRoom(socket) {
  const user = usersBySocket.get(socket.id);
  if (!user || !user.roomId) return;
  const oldRoom = user.roomId;
  socket.leave(oldRoom);
  user.roomId = null;
  socket.to(oldRoom).emit('participant-left', { id: socket.id });
  socket.to(oldRoom).emit('system-message', { roomId: oldRoom, text: `${user.name} left the room.`, at: new Date().toISOString() });
  io.to(oldRoom).emit('participants-updated', participantList(oldRoom));
  io.emit('room-list', listRooms());
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}
function readJsonBody(req, limit = MAX_UPLOAD_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) { reject(Object.assign(new Error('File is too large. The limit is 64 MB per file.'), { statusCode: 413 })); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (size > limit) return;
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(Object.assign(new Error('The upload request was not valid JSON.'), { statusCode: 400 })); }
    });
    req.on('error', reject);
  });
}
function createHttpHandler() {
  const mime = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon'
  };
  return async (req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');
    const pathname = decodeURIComponent(url.pathname);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), display-capture=(self)');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    if (pathname === '/api/health') {
      sendJson(res, 200, { ok: true, app: 'Face2Face', transport: 'Native WebSocket + WebRTC', secure: Boolean(CERT_PATH && KEY_PATH), rooms: rooms.size, uptime: Math.round(process.uptime()) });
      return;
    }
    if (pathname === '/api/rooms') { sendJson(res, 200, listRooms()); return; }
    if (pathname === '/api/files' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const roomId = safeText(body.roomId, 80);
        const room = rooms.get(roomId);
        if (!room) return sendJson(res, 404, { ok: false, error: 'The requested room was not found.' });
        const activeUser = usersBySocket.get(safeText(body.socketId, 80));
        if (!activeUser || activeUser.roomId !== roomId) return sendJson(res, 403, { ok: false, error: 'Join this room before uploading a shared file.' });
        if (sharedFiles.size >= 200) return sendJson(res, 429, { ok: false, error: 'This host has reached its temporary shared-file limit. Ask the host to restart the room server.' });
        const fileName = safeText(String(body.name || 'shared-file').replace(/[\\/]/g, '_'), 140) || 'shared-file';
        const contentType = String(body.type || 'application/octet-stream').slice(0, 120).replace(/[\r\n]/g, '') || 'application/octet-stream';
        const encoded = String(body.data || '');
        if (!encoded || !/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)) return sendJson(res, 400, { ok: false, error: 'No valid file data was received.' });
        const bytes = Buffer.from(encoded, 'base64');
        if (!bytes.length || bytes.length > MAX_SHARED_FILE_BYTES) return sendJson(res, 413, { ok: false, error: 'Files must be between 1 byte and 64 MB.' });
        const id = crypto.randomBytes(24).toString('base64url');
        const filePath = path.join(SHARE_DIR, id);
        fs.writeFileSync(filePath, bytes, { flag: 'wx' });
        sharedFiles.set(id, { id, roomId, name: fileName, type: contentType, size: bytes.length, path: filePath, createdAt: Date.now() });
        return sendJson(res, 201, { ok: true, file: { id, name: fileName, type: contentType, size: bytes.length, url: `/api/files/${id}` } });
      } catch (error) {
        return sendJson(res, error.statusCode || 400, { ok: false, error: error.statusCode === 413 ? error.message : (error.message || 'The file could not be uploaded.') });
      }
    }
    if (pathname.startsWith('/api/files/') && req.method === 'GET') {
      const id = pathname.slice('/api/files/'.length);
      const file = sharedFiles.get(id);
      if (!file || !fs.existsSync(file.path)) return sendJson(res, 404, { ok: false, error: 'This shared file is no longer available.' });
      const fallbackName = file.name.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_');
      res.writeHead(200, {
        'Content-Type': 'application/octet-stream',
        'Content-Length': file.size,
        'Content-Disposition': `attachment; filename="${fallbackName || 'shared-file'}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
        'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'
      });
      fs.createReadStream(file.path).pipe(res); return;
    }
    if (pathname.startsWith('/api/')) { res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify({ error: 'Not found' })); return; }
    let relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    let target = path.resolve(PUBLIC_DIR, relative);
    if (!target.startsWith(PUBLIC_DIR + path.sep) && target !== path.join(PUBLIC_DIR, 'index.html')) {
      res.writeHead(403); res.end('Forbidden'); return;
    }
    if (!path.extname(target)) target = path.join(PUBLIC_DIR, 'index.html');
    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': mime[path.extname(target).toLowerCase()] || 'application/octet-stream', 'Cache-Control': path.basename(target) === 'index.html' ? 'no-cache' : 'public, max-age=3600' });
    fs.createReadStream(target).pipe(res);
  };
}

let server;
if (CERT_PATH && KEY_PATH) {
  server = https.createServer({ cert: fs.readFileSync(path.resolve(CERT_PATH)), key: fs.readFileSync(path.resolve(KEY_PATH)) }, createHttpHandler());
} else {
  server = http.createServer(createHttpHandler());
}
const io = new LanSocketServer(server);
server.on('error', (error) => {
  console.error(`Face2Face host server error: ${error.message}`);
  if (error.code === 'EADDRINUSE') console.error(`Port ${PORT} is already in use. Close the other host or set PORT to another number.`);
});

io.on('connection', (socket) => {
  usersBySocket.set(socket.id, { name: 'Guest', avatar: 'G', color: 'violet', roomId: null, micOn: false, cameraOn: false, handRaised: false, sharing: false, joinedAt: Date.now() });
  socket.emit('room-list', listRooms());
  socket.emit('server-status', { online: true, secure: Boolean(CERT_PATH && KEY_PATH), socketId: socket.id });

  socket.on('create-room', (payload = {}, ack = () => {}) => {
    if (typeof ack !== 'function') ack = () => {};
    const name = safeText(payload.name, 44);
    const description = safeText(payload.description || 'A new AdLand group', 120);
    const category = safeText(payload.category || 'Group', 20);
    const passcode = safeText(payload.passcode, 24) || null;
    if (!name) return ack({ ok: false, error: 'Give your group a name first.' });
    if (rooms.size >= 150) return ack({ ok: false, error: 'This host has reached the 150-room limit.' });
    let id;
    do { id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20) || 'group'}-${Math.random().toString(36).slice(2, 6)}`; } while (rooms.has(id));
    const room = { id, name, description, category, tint: ['violet', 'pink', 'blue', 'green'][Math.floor(Math.random() * 4)], visibility: passcode ? 'private' : 'public', passcode, owner: usersBySocket.get(socket.id)?.name || 'Community', createdAt: Date.now() };
    rooms.set(id, room); roomMessages.set(id, []);
    io.emit('room-list', listRooms());
    ack({ ok: true, room: roomSummary(room), joinCode: id });
  });

  socket.on('join-room', (payload = {}, ack = () => {}) => {
    if (typeof ack !== 'function') ack = () => {};
    const roomId = safeText(payload.roomId, 80);
    const room = rooms.get(roomId);
    if (!room) return ack({ ok: false, error: 'That room does not exist on this host.' });
    const suppliedPasscode = safeText(payload.passcode, 24) || null;
    if (room.passcode && suppliedPasscode !== room.passcode) return ack({ ok: false, error: 'That private group needs the correct passcode.' });
    leaveCurrentRoom(socket);
    const user = usersBySocket.get(socket.id);
    user.name = safeText(payload.name, 36) || `Guest-${socket.id.slice(0, 4)}`;
    user.avatar = safeText(payload.avatar, 2) || user.name.slice(0, 1).toUpperCase();
    user.color = ['violet', 'pink', 'blue', 'green', 'orange'][Math.floor(Math.random() * 5)];
    user.roomId = roomId; user.joinedAt = Date.now();
    socket.join(roomId);
    const participants = participantList(roomId);
    const messages = (roomMessages.get(roomId) || []).slice(-80);
    socket.to(roomId).emit('participant-joined', participants.find((p) => p.id === socket.id));
    socket.to(roomId).emit('system-message', { roomId, text: `${user.name} joined the room.`, at: new Date().toISOString() });
    io.to(roomId).emit('participants-updated', participants);
    io.emit('room-list', listRooms());
    ack({ ok: true, room: roomSummary(room), selfId: socket.id, participants, messages, secure: Boolean(CERT_PATH && KEY_PATH) });
  });

  socket.on('leave-room', () => leaveCurrentRoom(socket));
  socket.on('signal', (payload = {}) => {
    const from = usersBySocket.get(socket.id);
    if (!from?.roomId || !payload.target || !payload.signal) return;
    const target = [...(roomMembers.get(from.roomId) || [])].find((member) => member.id === payload.target);
    if (!target || !target.connected) return;
    target.emit('signal', { from: socket.id, signal: payload.signal });
  });
  socket.on('chat-message', (payload = {}) => {
    const user = usersBySocket.get(socket.id); if (!user?.roomId) return;
    const text = safeText(payload.text, 1200); if (!text) return;
    const message = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, roomId: user.roomId, fromId: socket.id, from: user.name, avatar: user.avatar, color: user.color, text, at: new Date().toISOString(), kind: 'text' };
    const history = roomMessages.get(user.roomId) || []; history.push(message); roomMessages.set(user.roomId, history.slice(-100));
    io.to(user.roomId).emit('chat-message', message);
  });
  socket.on('file-share', (payload = {}) => {
    const user = usersBySocket.get(socket.id); if (!user?.roomId) return;
    const id = safeText(payload.id, 80); const file = sharedFiles.get(id);
    if (!file || file.roomId !== user.roomId) return;
    const attachment = { id: file.id, name: file.name, type: file.type, size: file.size, url: `/api/files/${file.id}` };
    const message = { id: `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`, roomId: user.roomId, fromId: socket.id, from: user.name, avatar: user.avatar, color: user.color, text: file.name, file: attachment, at: new Date().toISOString(), kind: 'file' };
    const history = roomMessages.get(user.roomId) || []; history.push(message); roomMessages.set(user.roomId, history.slice(-100));
    io.to(user.roomId).emit('chat-message', message);
  });
  socket.on('reaction', (payload = {}) => {
    const user = usersBySocket.get(socket.id); if (!user?.roomId) return;
    const allowed = ['👏', '❤️', '😂', '🔥', '✨', '👍', '🎉', '🤔']; if (!allowed.includes(payload.emoji)) return;
    io.to(user.roomId).emit('reaction', { id: socket.id, name: user.name, emoji: payload.emoji, at: Date.now() });
  });
  socket.on('profile-update', (payload = {}) => {
    const user = usersBySocket.get(socket.id); if (!user) return;
    for (const key of ['micOn', 'cameraOn', 'handRaised', 'sharing']) if (typeof payload[key] === 'boolean') user[key] = payload[key];
    if (user.roomId) io.to(user.roomId).emit('participants-updated', participantList(user.roomId));
  });
  socket.on('disconnect', () => {
    leaveCurrentRoom(socket); usersBySocket.delete(socket.id); io.emit('room-list', listRooms());
  });
});

server.listen(PORT, HOST, () => {
  const protocol = CERT_PATH && KEY_PATH ? 'https' : 'http';
  console.log(`\n  ✦ Face2Face by AdLand Studio is live on ${protocol}://${HOST}:${PORT}`);
  console.log(`  Open http://localhost:${PORT} on this computer.`);
  console.log('  Share the host computer LAN address with people on the same Wi-Fi. Files up to 64 MB can be shared inside rooms.');
  if (!(CERT_PATH && KEY_PATH)) console.log('  Camera/mic on other devices usually needs trusted HTTPS. See README.md.');
  console.log('  No npm packages are required. Press Ctrl+C to stop the host.\n');
});

function shutdown() {
  io.close(() => server.close(() => process.exit(0)));
  setTimeout(() => process.exit(0), 1500).unref();
}
if (require.main === module) {
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
process.on('exit', () => { for (const file of sharedFiles.values()) { try { fs.unlinkSync(file.path); } catch {} } });
module.exports = { server, io };
