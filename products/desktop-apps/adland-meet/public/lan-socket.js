/* Minimal browser-side event/ack adapter for AdLand Meet's LAN WebSocket server. */
(() => {
  'use strict';
  window.io = function createLanSocket() {
    const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${scheme}//${location.host}/ws`);
    const handlers = new Map();
    const acknowledgements = new Map();
    const pending = [];
    let nextAck = 1;
    let hasConnected = false;
    const socket = {
      id: null,
      connected: false,
      on(event, callback) {
        if (!handlers.has(event)) handlers.set(event, []);
        handlers.get(event).push(callback);
        return socket;
      },
      emit(event, data, callback) {
        const packet = { type: 'event', event, data };
        if (typeof callback === 'function') {
          packet.ackId = nextAck++;
          acknowledgements.set(packet.ackId, callback);
        }
        if (ws.readyState === WebSocket.OPEN && socket.connected) ws.send(JSON.stringify(packet));
        else if (ws.readyState === WebSocket.CONNECTING) pending.push(packet);
        else if (typeof callback === 'function') {
          acknowledgements.delete(packet.ackId);
          callback({ ok: false, error: 'Disconnected from the host.' });
        }
        return socket;
      },
      disconnect() { ws.close(1000, 'Client left'); }
    };
    const fire = (event, data) => {
      for (const callback of handlers.get(event) || []) {
        try { callback(data); } catch (error) { console.error(`AdLand Meet ${event} callback failed:`, error); }
      }
    };
    ws.addEventListener('message', (event) => {
      let packet;
      try { packet = JSON.parse(event.data); } catch { return; }
      if (packet.type === 'hello') {
        socket.id = packet.id; socket.connected = true;
        if (!hasConnected) { hasConnected = true; fire('connect'); }
        while (pending.length && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(pending.shift()));
        return;
      }
      if (packet.type === 'ack') {
        const callback = acknowledgements.get(packet.ackId);
        if (callback) { acknowledgements.delete(packet.ackId); callback(packet.data); }
        return;
      }
      if (packet.type === 'event' && typeof packet.event === 'string') fire(packet.event, packet.data);
    });
    ws.addEventListener('close', () => {
      socket.connected = false;
      fire('disconnect');
      if (!hasConnected) fire('connect_error', new Error('Could not connect to AdLand Meet host.'));
      for (const [id, callback] of acknowledgements) callback({ ok: false, error: 'Disconnected from the host.' });
      acknowledgements.clear();
    });
    ws.addEventListener('error', () => { if (!hasConnected) fire('connect_error', new Error('Could not connect to AdLand Meet host.')); });
    return socket;
  };
})();
