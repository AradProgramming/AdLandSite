'use strict';

(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const storage = {
    get(key, fallback = '') { try { return localStorage.getItem(`adland-meet:${key}`) ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(`adland-meet:${key}`, value); } catch {} }
  };
  const state = {
    socket: null,
    room: null,
    roomId: null,
    rooms: [],
    participants: [],
    messages: [],
    name: storage.get('name', ''),
    selfId: null,
    joined: false,
    joining: false,
    localStream: null,
    screenStream: null,
    peers: new Map(),
    peerTransceivers: new Map(),
    remoteStreams: new Map(),
    passcodes: new Map(),
    micOn: false,
    cameraOn: false,
    handRaised: false,
    sharing: false,
    panel: 'chat',
    layout: 'grid',
    unseenMessages: 0,
    unread: false,
    reducedMotion: false,
    compactChat: false,
    audioInputId: '',
    videoInputId: '',
    audioOutputId: '',
    ignoredOffers: new Set()
  };
  const COLORS = ['violet', 'pink', 'blue', 'green', 'orange'];
  const ROOM_ICONS = { lounge: '✧', 'creative-lab': '✿', 'dev-room': '⌘', 'game-night': '✷', Creative: '✿', Work: '⌘', Study: '⌁', Gaming: '✷', Social: '✧', Family: '♡' };
  const ROOM_COLORS = { violet: '#cbb2ff', pink: '#ffb0df', blue: '#9fc8ff', green: '#96ecc8', orange: '#ffd0a4' };

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }
  function initials(name) {
    const words = String(name || 'Guest').trim().split(/\s+/).filter(Boolean);
    return (words.length > 1 ? words[0][0] + words[1][0] : words[0]?.slice(0, 1) || 'G').toUpperCase();
  }
  function colorFor(participant) {
    return participant?.color || (participant?.id === state.selfId ? 'violet' : 'blue');
  }
  function timeLabel(iso) {
    const date = new Date(iso || Date.now());
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  function toast(message, type = 'success') {
    const stack = $('#toast-stack');
    const element = document.createElement('div');
    element.className = `toast ${type === 'error' ? 'error' : ''}`;
    element.innerHTML = `<span class="toast-symbol">${type === 'error' ? '!' : '✦'}</span><span>${escapeHTML(message)}</span>`;
    stack.append(element);
    window.setTimeout(() => {
      element.style.opacity = '0'; element.style.transform = 'translateY(6px)';
      window.setTimeout(() => element.remove(), 240);
    }, 3400);
  }
  function serverEmit(event, payload, timeoutMs = 4500) {
    return new Promise((resolve) => {
      if (!state.socket?.connected) return resolve({ ok: false, error: 'Not connected to the host yet.' });
      let finished = false;
      const timer = window.setTimeout(() => { if (!finished) { finished = true; resolve({ ok: false, error: 'The host did not respond. Try again.' }); } }, timeoutMs);
      state.socket.emit(event, payload, (response) => {
        if (finished) return;
        finished = true; window.clearTimeout(timer); resolve(response || { ok: false, error: 'No response from host.' });
      });
    });
  }
  function updateConnection(label, online = false) {
    $('#connection-label').textContent = label;
    const pulse = $('.topbar-center .live-pulse');
    if (pulse) {
      pulse.style.background = online ? '#75e8b4' : '#f2bd78';
      pulse.style.boxShadow = online ? '0 0 0 4px rgba(117,232,180,.1),0 0 12px #75e8b4' : '0 0 0 4px rgba(242,189,120,.1),0 0 12px #f2bd78';
    }
  }
  function showModal(id) { const el = document.getElementById(id); if (el) el.hidden = false; }
  function hideModal(id) { const el = document.getElementById(id); if (el) el.hidden = true; }
  function activeParticipant() { return state.participants.find((p) => p.id === state.selfId); }
  function isPrivateRoom(room) { return Boolean(room?.hasPasscode || room?.visibility === 'private'); }

  function initSocket() {
    if (typeof io !== 'function') {
      updateConnection('Socket.IO failed to load', false);
      toast('The live-call library did not load. Refresh while connected to the host.', 'error');
      return;
    }
    state.socket = io({ transports: ['websocket', 'polling'], reconnection: true, reconnectionAttempts: Infinity, timeout: 8000 });
    state.socket.on('connect', () => {
      updateConnection('Connected to host', true);
      state.socket.emit('profile-update', { micOn: state.micOn, cameraOn: state.cameraOn, handRaised: state.handRaised, sharing: state.sharing });
      fetchRooms();
    });
    state.socket.on('disconnect', () => updateConnection('Reconnecting to host…', false));
    state.socket.on('connect_error', () => updateConnection('Host connection interrupted', false));
    state.socket.on('server-status', (status) => {
      $('#quality-label').textContent = status.secure ? 'SECURE LAN' : 'LAN OPTIMIZED';
      $('#media-hint').textContent = status.secure ? 'Your media stays peer-to-peer when you choose to share.' : 'Camera on other devices usually needs trusted HTTPS; see the setup guide.';
    });
    state.socket.on('room-list', (rooms) => {
      state.rooms = Array.isArray(rooms) ? rooms : [];
      renderRoomList(); populateJoinSelect();
      if (state.roomId) updateRoomCountFromList();
    });
    state.socket.on('participant-joined', (participant) => {
      if (!participant || participant.id === state.selfId) return;
      if (!state.participants.some((p) => p.id === participant.id)) state.participants.push(participant);
      if (state.joined) setupPeer(participant.id);
      renderParticipants(); renderVideoGrid(); renderRoomList();
    });
    state.socket.on('participant-left', ({ id }) => {
      closePeer(id);
      state.participants = state.participants.filter((p) => p.id !== id);
      renderParticipants(); renderVideoGrid(); renderRoomList();
    });
    state.socket.on('participants-updated', (participants) => {
      if (!state.joined || !Array.isArray(participants)) return;
      state.participants = participants;
      renderParticipants(); renderVideoGrid(); renderRoomList();
    });
    state.socket.on('signal', async ({ from, signal }) => {
      if (!from || !signal || !state.joined) return;
      await handleSignal(from, signal);
    });
    state.socket.on('chat-message', (message) => {
      if (!message || message.roomId !== state.roomId) return;
      state.messages.push(message);
      state.messages = state.messages.slice(-100);
      renderChat(true);
      if (message.fromId !== state.selfId && state.panel !== 'chat') {
        state.unread = true; $('#unread-dot').hidden = false;
      }
    });
    state.socket.on('system-message', (message) => {
      if (message?.roomId === state.roomId) {
        state.messages.push({ ...message, kind: 'system', id: `system-${Date.now()}-${Math.random()}` });
        state.messages = state.messages.slice(-100); renderChat(true);
      }
    });
    state.socket.on('reaction', ({ id, name, emoji }) => {
      if (state.roomId && emoji) {
        const person = state.participants.find((p) => p.id === id);
        showFloatingReaction(emoji, person?.id === state.selfId ? '50%' : `${25 + Math.random() * 50}%`);
        if (person?.id !== state.selfId) toast(`${name || 'Someone'} reacted ${emoji}`);
      }
    });
  }

  async function fetchRooms() {
    try {
      const response = await fetch('/api/rooms', { cache: 'no-store' });
      if (response.ok) { state.rooms = await response.json(); renderRoomList(); populateJoinSelect(); }
    } catch { /* Socket event will populate rooms once connected. */ }
  }
  function populateJoinSelect() {
    const select = $('#join-room-select');
    const current = select.value || new URLSearchParams(location.search).get('room') || state.roomId || 'lounge';
    select.innerHTML = state.rooms.map((room) => `<option value="${escapeHTML(room.id)}">${escapeHTML(room.name)}${isPrivateRoom(room) ? ' · Private' : ''}</option>`).join('');
    if (state.rooms.some((room) => room.id === current)) select.value = current;
    updatePasscodeField();
  }
  function updatePasscodeField() {
    const room = state.rooms.find((item) => item.id === $('#join-room-select').value);
    const privateRoom = isPrivateRoom(room);
    $('#join-passcode-label').hidden = !privateRoom;
    $('#join-passcode').hidden = !privateRoom;
    $('#join-passcode').required = privateRoom;
  }
  function renderRoomList() {
    const root = $('#room-list');
    if (!state.rooms.length) { root.innerHTML = '<div class="skeleton-row"></div>'; return; }
    root.innerHTML = state.rooms.map((room) => {
      const active = room.id === state.roomId ? ' active' : '';
      const icon = ROOM_ICONS[room.id] || ROOM_ICONS[room.category] || '✧';
      return `<button class="room-item${active}" data-room-id="${escapeHTML(room.id)}" data-tint="${escapeHTML(room.tint || 'violet')}" title="${escapeHTML(room.description || room.name)}"><span class="room-emoji">${icon}</span><span class="room-name">${escapeHTML(room.name)}</span>${room.hasPasscode ? '<span class="room-lock" title="Passcode required">⌑</span>' : ''}<span class="room-member-count">${Number(room.count) || 0}</span></button>`;
    }).join('');
    $$('.room-item', root).forEach((button) => button.addEventListener('click', () => {
      const id = button.dataset.roomId;
      if (id === state.roomId && state.joined) return;
      if (!state.name) { $('#join-room-select').value = id; updatePasscodeField(); showModal('join-modal'); return; }
      const room = state.rooms.find((item) => item.id === id);
      const passcode = state.passcodes.get(id) || '';
      if (isPrivateRoom(room) && !passcode) {
        $('#join-room-select').value = id; updatePasscodeField(); showModal('join-modal');
        $('#join-passcode').focus(); return;
      }
      joinRoom(id, passcode);
    }));
  }
  function updateRoomCountFromList() {
    const room = state.rooms.find((item) => item.id === state.roomId);
    if (room) $('#participant-total').textContent = `${room.count || state.participants.length} ${((room.count || state.participants.length) === 1) ? 'participant' : 'participants'}`;
  }

  async function joinRoom(roomId, passcode = '') {
    if (state.joining || !state.socket?.connected) {
      toast(state.socket?.connected ? 'Already joining a room…' : 'Still connecting to the host. Try again in a moment.', 'error'); return;
    }
    state.joining = true;
    const chosenName = ($('#display-name').value || state.name || 'Guest').trim().slice(0, 36) || 'Guest';
    state.name = chosenName; storage.set('name', chosenName);
    $('#profile-name').textContent = chosenName; $('#profile-avatar').textContent = initials(chosenName);
    const result = await serverEmit('join-room', { roomId, name: chosenName, avatar: initials(chosenName), passcode });
    state.joining = false;
    if (!result.ok) { toast(result.error || 'Could not join this room.', 'error'); return; }
    // Switching rooms tears down peer connections, but preserves an already-enabled local stream.
    for (const id of [...state.peers.keys()]) closePeer(id);
    state.room = result.room; state.roomId = result.room.id; state.selfId = result.selfId;
    state.participants = result.participants || []; state.messages = result.messages || [];
    state.joined = true; state.unread = false; $('#unread-dot').hidden = true;
    const roomUrl = new URL(location.href); roomUrl.searchParams.set('room', state.roomId); history.replaceState({}, '', roomUrl);
    hideModal('join-modal');
    renderRoomHeader(); renderRoomList(); renderParticipants(); renderVideoGrid(); renderChat(false);
    for (const participant of state.participants) if (participant.id !== state.selfId) setupPeer(participant.id);
    updateControlButtons();
    toast(`You’re in ${state.room.name}. Welcome in!`);
  }
  function renderRoomHeader() {
    if (!state.room) return;
    const icon = ROOM_ICONS[state.room.id] || ROOM_ICONS[state.room.category] || '✧';
    $('#room-icon').innerHTML = `<span>${icon}</span>`;
    $('#room-title').innerHTML = `${escapeHTML(state.room.name)} <span class="title-sparkle">✦</span>`;
    $('#room-description').textContent = state.room.description || 'A space for good conversations.';
    $('#room-category').textContent = String(state.room.category || 'GROUP').toUpperCase() + ' SPACE';
    $('#room-code-label').textContent = `ROOM / ${state.room.id.toUpperCase().slice(0, 18)}`;
    $('#room-code').textContent = state.room.id.toUpperCase().slice(0, 14);
    $('#chat-room-name').textContent = state.room.name.toUpperCase();
    $('#stage-caption-text').textContent = state.room.category === 'Gaming' ? 'Play nice. Make memories.' : state.room.category === 'Work' ? 'Good work starts with good people.' : state.room.category === 'Creative' ? 'Big ideas need a little space.' : 'A little space for big ideas.';
  }
  function renderParticipants() {
    const participants = state.participants;
    const count = participants.length || (state.joined ? 1 : 0);
    $('#people-count').textContent = String(count);
    $('#panel-people-count').textContent = String(count);
    $('#online-count').textContent = String(count);
    $('#participant-total').textContent = `${count} ${count === 1 ? 'participant' : 'participants'}`;
    $('#people-subtitle').textContent = `${count} ${count === 1 ? 'person is' : 'people are'} sharing this space.`;
    const stack = $('#participant-stack');
    stack.innerHTML = participants.slice(0, 3).map((p) => `<span class="stack-avatar" style="background:linear-gradient(135deg,${ROOM_COLORS[colorFor(p)] || ROOM_COLORS.violet},#5550a6)" title="${escapeHTML(p.name)}">${escapeHTML(initials(p.name))}</span>`).join('') + (participants.length > 3 ? `<span class="stack-avatar stack-more">+${participants.length - 3}</span>` : participants.length ? '' : '<span class="stack-avatar">?</span>');
    const search = ($('#people-search-input').value || '').trim().toLowerCase();
    const filtered = participants.filter((p) => p.name.toLowerCase().includes(search));
    $('#people-list').innerHTML = filtered.map((p) => {
      const isSelf = p.id === state.selfId;
      return `<div class="person-row"><div class="person-row-avatar" data-color="${escapeHTML(colorFor(p))}">${escapeHTML(initials(p.name))}</div><div class="person-row-copy"><strong>${escapeHTML(p.name)}${isSelf ? ' <span style="color:#aca0dd;font-size:8px">(you)</span>' : ''}</strong><span>${p.handRaised ? '✋ Hand raised' : p.sharing ? 'Sharing screen' : p.cameraOn ? 'Video on' : 'In the room'}</span></div><div class="person-row-status"><span title="Microphone ${p.micOn ? 'on' : 'off'}" class="${p.micOn ? 'on' : 'off'}">${p.micOn ? '◖' : '◗̸'}</span><span title="Camera ${p.cameraOn ? 'on' : 'off'}" class="${p.cameraOn ? 'on' : 'off'}">${p.cameraOn ? '▣' : '▧'}</span></div></div>`;
    }).join('') || '<div class="chat-welcome"><div class="chat-welcome-icon">⌕</div><strong>No people found.</strong><p>Try a different name.</p></div>';
  }
  function renderVideoGrid() {
    const grid = $('#video-grid');
    const participants = state.participants;
    if (!state.joined || !participants.length) {
      grid.classList.remove('spotlight');
      grid.innerHTML = `<div class="empty-stage"><div class="empty-orbit"><div class="orbit-ring ring-one"></div><div class="orbit-ring ring-two"></div><div class="orbit-core"><span class="brand-mark big"><span></span><span></span><span></span><span></span></span></div><div class="orbit-spark spark-a">✦</div><div class="orbit-spark spark-b">✧</div><div class="orbit-spark spark-c">✦</div></div><h2>${state.joined ? 'Your room is ready.' : 'Your room is waiting.'}</h2><p>${state.joined ? 'Turn on your camera, then invite your people into the moment.' : 'Choose a room and step into the conversation.'}</p><button class="empty-cta" id="start-camera-empty"><span>◉</span> Turn on camera <span>↗</span></button><span class="empty-footnote"><span class="mini-lock">⌑</span> Your media stays peer-to-peer on the local network</span></div>`;
      $('#start-camera-empty').addEventListener('click', startCamera);
      return;
    }
    grid.classList.toggle('spotlight', state.layout === 'spotlight');
    grid.innerHTML = participants.map((p, index) => {
      const self = p.id === state.selfId;
      const color = colorFor(p);
      const hasVisual = p.cameraOn || p.sharing;
      return `<article class="video-card ${state.layout === 'spotlight' && index === 0 ? 'focused' : ''}" data-participant-id="${escapeHTML(p.id)}" style="--tile-index:${index}">
        <div class="avatar-wallpaper" data-color="${escapeHTML(color)}"><div class="person-orbit"><div class="person-avatar">${escapeHTML(initials(p.name))}</div></div></div>
        <video class="video-feed ${hasVisual ? '' : 'video-feed-hidden'} ${self && !p.sharing ? 'mirror' : ''}" data-video-id="${escapeHTML(p.id)}" autoplay playsinline ${self ? 'muted' : ''}></video>
        ${p.handRaised ? '<span class="hand-indicator" title="Hand raised">✋</span>' : ''}
        <div class="video-nameplate"><span class="nameplate-avatar">${escapeHTML(initials(p.name))}</span><span>${escapeHTML(p.name)}${self ? ' (you)' : ''}${p.sharing ? ' · sharing screen' : ''}</span><span class="nameplate-icons"><span class="${p.micOn ? '' : 'is-off'}" title="Microphone">${p.micOn ? '◖' : '◗̸'}</span><span class="${p.cameraOn || p.sharing ? '' : 'is-off'}" title="Camera">${p.cameraOn || p.sharing ? '▣' : '▧'}</span></span></div>
        <button class="focus-person" data-focus-id="${escapeHTML(p.id)}" title="Focus this person" aria-label="Focus ${escapeHTML(p.name)}">◎</button>
      </article>`;
    }).join('');
    attachVideoStreams();
    $$('[data-focus-id]', grid).forEach((button) => button.addEventListener('click', () => {
      if (state.layout === 'spotlight') {
        $$('.video-card', grid).forEach((card) => card.classList.toggle('focused', card.dataset.participantId === button.dataset.focusId));
      } else {
        const cards = $$('.video-card', grid);
        const selected = cards.find((card) => card.dataset.participantId === button.dataset.focusId);
        if (selected) { cards.forEach((card) => card.classList.remove('focused')); selected.classList.add('focused'); }
      }
    }));
  }
  function attachVideoStreams() {
    $$('.video-feed').forEach((video) => {
      const id = video.dataset.videoId;
      const stream = id === state.selfId ? (state.screenStream || state.localStream) : state.remoteStreams.get(id);
      if (stream && video.srcObject !== stream) video.srcObject = stream;
      if (!stream && video.srcObject) video.srcObject = null;
      video.play().catch(() => {});
    });
  }

  function renderChat(scrollToBottom = false) {
    const root = $('#chat-messages');
    if (!state.messages.length) {
      root.innerHTML = '<div class="chat-welcome"><div class="chat-welcome-icon">✧</div><strong>The conversation starts here.</strong><p>Say hello, share an idea, or drop a little inspiration.</p></div>';
      return;
    }
    root.innerHTML = state.messages.slice(-100).map((m) => {
      if (m.kind === 'system') return `<div class="system-chat"><span>✦</span> ${escapeHTML(m.text)} <span>· ${escapeHTML(timeLabel(m.at))}</span></div>`;
      const own = m.fromId === state.selfId;
      const color = m.color || 'violet';
      return `<div class="chat-message ${own ? 'own' : ''}"><div class="chat-avatar" data-color="${escapeHTML(color)}">${escapeHTML(m.avatar || initials(m.from))}</div><div class="chat-message-content"><div class="chat-message-meta"><strong>${escapeHTML(own ? 'You' : m.from || 'Guest')}</strong><time>${escapeHTML(timeLabel(m.at))}</time></div><div class="chat-bubble">${escapeHTML(m.text)}</div></div></div>`;
    }).join('');
    if (scrollToBottom) root.scrollTop = root.scrollHeight;
  }

  async function createRoom() {
    const name = $('#create-room-name').value.trim();
    const isPrivate = $('#private-room-toggle').checked;
    const passcode = isPrivate ? $('#create-room-passcode').value.trim() : '';
    if (!name) { toast('Give your group a name first.', 'error'); return; }
    if (isPrivate && passcode.length < 3) { toast('Use a passcode with at least 3 characters.', 'error'); return; }
    const result = await serverEmit('create-room', { name, description: $('#create-room-description').value.trim(), category: $('#create-room-category').value, passcode });
    if (!result.ok) { toast(result.error || 'Could not create this group.', 'error'); return; }
    hideModal('create-modal');
    if (passcode) state.passcodes.set(result.room.id, passcode);
    $('#create-room-form').reset(); $('#private-passcode-wrap').hidden = true;
    await joinRoom(result.room.id, passcode);
    toast(`Group created. Invite code: ${result.room.id}`);
  }

  // WebRTC mesh is intentionally tuned for small Wi-Fi groups. Public internet deployments
  // should add a TURN service and rate limits; a STUN server alone cannot guarantee connectivity.
  function setupPeer(peerId) {
    if (!state.socket || !peerId || peerId === state.selfId || state.peers.has(peerId)) return state.peers.get(peerId);
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      bundlePolicy: 'max-bundle',
      rtcpMuxPolicy: 'require'
    });
    const audioTransceiver = pc.addTransceiver('audio', { direction: 'recvonly' });
    const videoTransceiver = pc.addTransceiver('video', { direction: 'recvonly' });
    state.peers.set(peerId, pc);
    state.peerTransceivers.set(peerId, { audio: audioTransceiver, video: videoTransceiver });
    pc.__makingOffer = false; pc.__ignoreOffer = false;
    pc.__polite = String(state.selfId) > String(peerId);
    pc.onicecandidate = (event) => {
      if (event.candidate) state.socket?.emit('signal', { target: peerId, signal: { candidate: event.candidate } });
    };
    pc.ontrack = (event) => {
      let stream = event.streams?.[0];
      if (!stream) {
        stream = state.remoteStreams.get(peerId) || new MediaStream();
        if (!stream.getTracks().some((track) => track.id === event.track.id)) stream.addTrack(event.track);
      }
      state.remoteStreams.set(peerId, stream);
      event.track.onended = () => { if (stream.getTracks().every((track) => track.readyState === 'ended')) state.remoteStreams.delete(peerId); };
      attachVideoStreams();
    };
    pc.onnegotiationneeded = async () => {
      try {
        pc.__makingOffer = true;
        await pc.setLocalDescription();
        state.socket?.emit('signal', { target: peerId, signal: { description: pc.localDescription } });
      } catch (error) {
        console.warn('Negotiation failed:', error);
      } finally { pc.__makingOffer = false; }
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') pc.restartIce?.();
      if (pc.connectionState === 'closed' || pc.connectionState === 'failed') {
        // Keep the person listed until the signaling server confirms they left.
      }
    };
    if (state.localStream) attachTracksToPeer(peerId);
    if (state.screenStream) attachScreenToPeer(peerId);
    return pc;
  }
  async function handleSignal(peerId, signal) {
    const pc = setupPeer(peerId);
    if (!pc) return;
    try {
      if (signal.description) {
        const description = signal.description;
        const offerCollision = description.type === 'offer' && (pc.__makingOffer || pc.signalingState !== 'stable');
        pc.__ignoreOffer = !pc.__polite && offerCollision;
        if (pc.__ignoreOffer) return;
        if (offerCollision && pc.__polite) await pc.setLocalDescription({ type: 'rollback' });
        await pc.setRemoteDescription(description);
        if (description.type === 'offer') {
          await pc.setLocalDescription();
          state.socket?.emit('signal', { target: peerId, signal: { description: pc.localDescription } });
        }
      } else if (signal.candidate && !pc.__ignoreOffer) {
        try { await pc.addIceCandidate(signal.candidate); }
        catch (error) { if (!pc.__ignoreOffer) throw error; }
      }
    } catch (error) {
      console.warn('Could not process WebRTC signal:', error);
    }
  }
  function closePeer(peerId) {
    const pc = state.peers.get(peerId);
    if (pc) { pc.ontrack = null; pc.onicecandidate = null; pc.onnegotiationneeded = null; pc.close(); }
    state.peers.delete(peerId); state.peerTransceivers.delete(peerId); state.remoteStreams.delete(peerId);
  }
  async function attachTracksToPeer(peerId) {
    const pc = state.peers.get(peerId);
    const transceivers = state.peerTransceivers.get(peerId);
    if (!pc || !transceivers || !state.localStream) return;
    for (const kind of ['audio', 'video']) {
      const track = state.localStream.getTracks().find((t) => t.kind === kind);
      const transceiver = transceivers[kind];
      if (!track || !transceiver) continue;
      try {
        await transceiver.sender.replaceTrack(track);
        transceiver.direction = 'sendrecv';
      } catch (error) { console.warn(`Could not attach ${kind} track`, error); }
    }
  }
  async function attachScreenToPeer(peerId) {
    const pc = state.peers.get(peerId); const transceivers = state.peerTransceivers.get(peerId);
    const track = state.screenStream?.getVideoTracks()?.[0];
    if (!pc || !transceivers?.video || !track) return;
    try { await transceivers.video.sender.replaceTrack(track); transceivers.video.direction = 'sendrecv'; } catch (error) { console.warn('Could not attach screen track', error); }
  }
  async function startMedia({ audio = true, video = true } = {}) {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast('Camera and microphone need a supported browser and trusted HTTPS (or localhost).', 'error'); return false;
    }
    const constraints = {
      audio: audio ? (state.audioInputId ? { deviceId: { exact: state.audioInputId }, echoCancellation: true, noiseSuppression: true, autoGainControl: true } : { echoCancellation: true, noiseSuppression: true, autoGainControl: true }) : false,
      video: video ? (state.videoInputId ? { deviceId: { exact: state.videoInputId }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30, max: 60 } } : { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30, max: 60 } }) : false
    };
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (state.localStream) state.localStream.getTracks().forEach((track) => track.stop());
      state.localStream = stream;
      state.micOn = Boolean(stream.getAudioTracks().length && stream.getAudioTracks().some((track) => track.enabled));
      state.cameraOn = Boolean(stream.getVideoTracks().length && stream.getVideoTracks().some((track) => track.enabled));
      for (const peerId of state.peers.keys()) await attachTracksToPeer(peerId);
      state.participants = state.participants.map((p) => p.id === state.selfId ? { ...p, micOn: state.micOn, cameraOn: state.cameraOn } : p);
      sendProfile(); updateControlButtons(); renderParticipants(); renderVideoGrid();
      navigator.mediaDevices.enumerateDevices?.().then(updateDeviceOptions).catch(() => {});
      $('#media-hint').textContent = state.cameraOn ? 'You are live. Your camera and microphone can be switched off anytime.' : 'Microphone is live. Your camera is off.';
      return true;
    } catch (error) {
      const message = error?.name === 'NotAllowedError' ? 'Camera/microphone permission was denied. Allow it in your browser settings.' : error?.name === 'NotFoundError' ? 'No matching camera or microphone was found.' : error?.name === 'NotReadableError' ? 'The camera or microphone may be in use by another app.' : 'Could not access your camera or microphone. Check permissions and HTTPS.';
      toast(message, 'error');
      return false;
    }
  }
  async function startCamera() {
    if (!state.joined) { showModal('join-modal'); toast('Enter a room first, then turn on your camera.'); return; }
    const ok = await startMedia({ audio: true, video: true });
    if (ok) toast('Camera is on. You’re live ✨');
  }
  async function toggleMic() {
    if (!state.joined) { showModal('join-modal'); toast('Enter a room before turning on your microphone.'); return; }
    if (!state.localStream) {
      if (await startMedia({ audio: true, video: false })) toast('Microphone is on.');
      return;
    }
    const tracks = state.localStream.getAudioTracks();
    if (!tracks.length) { if (await startMedia({ audio: true, video: state.cameraOn })) toast('Microphone is on.'); return; }
    state.micOn = !state.micOn; tracks.forEach((track) => { track.enabled = state.micOn; });
    state.participants = state.participants.map((p) => p.id === state.selfId ? { ...p, micOn: state.micOn } : p);
    sendProfile(); updateControlButtons(); renderParticipants(); renderVideoGrid();
  }
  async function toggleCamera() {
    if (!state.joined) { showModal('join-modal'); toast('Enter a room before turning on your camera.'); return; }
    if (!state.localStream?.getVideoTracks().length) {
      const ok = await startMedia({ audio: true, video: true }); if (ok) toast('Camera is on. You’re live ✨'); return;
    }
    state.cameraOn = !state.cameraOn;
    state.localStream.getVideoTracks().forEach((track) => { track.enabled = state.cameraOn; });
    state.participants = state.participants.map((p) => p.id === state.selfId ? { ...p, cameraOn: state.cameraOn } : p);
    sendProfile(); updateControlButtons(); renderParticipants(); renderVideoGrid();
    $('#media-hint').textContent = state.cameraOn ? 'You are live. Your camera and microphone can be switched off anytime.' : 'Your camera is off. You are still in the room.';
  }
  function stopScreenShare() {
    if (state.screenStream) state.screenStream.getTracks().forEach((track) => track.stop());
    state.screenStream = null; state.sharing = false;
    const cameraTrack = state.localStream?.getVideoTracks()?.[0] || null;
    state.peerTransceivers.forEach(async (transceivers, peerId) => {
      try { await transceivers.video.sender.replaceTrack(cameraTrack); transceivers.video.direction = cameraTrack ? 'sendrecv' : 'recvonly'; } catch (error) { console.warn(error); }
    });
    state.participants = state.participants.map((p) => p.id === state.selfId ? { ...p, sharing: false } : p);
    sendProfile(); updateControlButtons(); renderParticipants(); renderVideoGrid();
  }
  async function toggleScreenShare() {
    if (!state.joined) { showModal('join-modal'); toast('Enter a room before sharing your screen.'); return; }
    if (state.sharing) { stopScreenShare(); return; }
    if (!navigator.mediaDevices?.getDisplayMedia) { toast('Screen sharing is not supported in this browser.', 'error'); return; }
    try {
      state.screenStream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 20, max: 30 } }, audio: false });
      state.sharing = true;
      const track = state.screenStream.getVideoTracks()[0];
      if (track) track.onended = stopScreenShare;
      for (const peerId of state.peers.keys()) await attachScreenToPeer(peerId);
      state.participants = state.participants.map((p) => p.id === state.selfId ? { ...p, sharing: true, cameraOn: true } : p);
      sendProfile(); updateControlButtons(); renderParticipants(); renderVideoGrid();
      toast('You’re sharing your screen.');
    } catch (error) {
      if (error?.name !== 'NotAllowedError') toast('Screen sharing could not start.', 'error');
    }
  }
  async function leaveRoom() {
    if (!state.joined) { hideModal('join-modal'); return; }
    state.socket?.emit('leave-room');
    for (const id of [...state.peers.keys()]) closePeer(id);
    if (state.screenStream) state.screenStream.getTracks().forEach((t) => t.stop());
    if (state.localStream) state.localStream.getTracks().forEach((t) => t.stop());
    state.localStream = null; state.screenStream = null; state.remoteStreams.clear();
    state.joined = false; state.room = null; state.roomId = null; state.selfId = null; state.participants = []; state.messages = [];
    state.micOn = false; state.cameraOn = false; state.sharing = false; state.handRaised = false;
    history.replaceState({}, '', location.pathname);
    updateControlButtons(); renderVideoGrid(); renderParticipants(); renderRoomList(); renderChat(false);
    $('#room-title').innerHTML = 'Choose your room <span class="title-sparkle">✦</span>';
    $('#room-description').textContent = 'Pick a group from the sidebar and come on in.';
    $('#room-category').textContent = 'WELCOME BACK'; $('#room-code-label').textContent = 'ROOM / —'; $('#room-code').textContent = 'NO ROOM';
    toast('You left the room. Your camera and microphone are off.');
    showModal('join-modal');
  }
  function sendProfile() {
    state.socket?.emit('profile-update', { micOn: state.micOn, cameraOn: state.cameraOn, handRaised: state.handRaised, sharing: state.sharing });
  }
  function updateControlButtons() {
    const mic = $('#mic-toggle'); const cam = $('#camera-toggle'); const screen = $('#screen-toggle'); const hand = $('#raise-hand');
    mic.classList.toggle('active', state.micOn); mic.classList.toggle('off', state.joined && !state.micOn);
    cam.classList.toggle('active', state.cameraOn); cam.classList.toggle('off', state.joined && !state.cameraOn);
    screen.classList.toggle('active', state.sharing); hand.classList.toggle('active', state.handRaised);
    $('#mic-label').textContent = state.micOn ? 'Mute' : 'Unmute';
    $('#camera-label').textContent = state.cameraOn ? 'Stop video' : 'Start video';
    mic.setAttribute('aria-label', state.micOn ? 'Mute microphone' : 'Turn microphone on');
    cam.setAttribute('aria-label', state.cameraOn ? 'Turn camera off' : 'Turn camera on');
    $('#raise-hand .control-label').textContent = state.handRaised ? 'Lower hand' : 'Raise hand';
    $('#screen-toggle .control-label').textContent = state.sharing ? 'Stop sharing' : 'Share screen';
  }
  function sendChat(text) {
    const clean = String(text || '').trim().slice(0, 1200);
    if (!clean) return;
    if (!state.joined || !state.socket?.connected) { toast('Join a room first to send a message.', 'error'); return; }
    state.socket.emit('chat-message', { text: clean });
  }
  function showFloatingReaction(emoji, left = '50%') {
    const root = $('#floating-reactions'); const el = document.createElement('span');
    el.className = 'floating-reaction'; el.textContent = emoji; el.style.left = left; el.style.bottom = `${22 + Math.random() * 26}%`;
    root.append(el); window.setTimeout(() => el.remove(), 2900);
  }
  function react(emoji) {
    if (!state.joined) { toast('Join a room to react.', 'error'); return; }
    state.socket?.emit('reaction', { emoji });
    showFloatingReaction(emoji, `${30 + Math.random() * 40}%`);
    $('#reaction-picker').hidden = true;
  }
  function togglePanel(panel) {
    state.panel = panel;
    const right = $('#right-panel'); right.classList.remove('hidden-desktop');
    if (window.matchMedia('(max-width: 1000px)').matches) right.classList.add('open');
    $('#chat-panel').hidden = panel !== 'chat'; $('#people-panel').hidden = panel !== 'people';
    $$('.panel-tab').forEach((button) => button.classList.toggle('active', button.dataset.panel === panel));
    if (panel === 'chat') { state.unread = false; $('#unread-dot').hidden = true; }
  }
  function closePanel() {
    if (window.matchMedia('(max-width: 1000px)').matches) $('#right-panel').classList.remove('open');
    else $('#right-panel').classList.add('hidden-desktop');
  }
  async function copyInvite() {
    if (!state.roomId) { toast('Join a room first to create an invite link.', 'error'); return; }
    const url = new URL(location.href); url.searchParams.set('room', state.roomId);
    const message = `Join me in AdLand Studio Meet — ${state.room?.name || 'our room'}\n${url.toString()}\nRoom code: ${state.roomId}`;
    try {
      if (navigator.clipboard?.writeText && window.isSecureContext) await navigator.clipboard.writeText(message);
      else {
        const input = document.createElement('textarea'); input.value = message; input.style.position = 'fixed'; input.style.opacity = '0'; document.body.append(input); input.select();
        const okay = document.execCommand('copy'); input.remove(); if (!okay) throw new Error('Clipboard denied');
      }
      toast('Invite link and room code copied.');
    } catch { toast(`Room code: ${state.roomId}. Copy the address from your browser to share it.`, 'error'); }
  }
  async function loadDevices() {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try { updateDeviceOptions(await navigator.mediaDevices.enumerateDevices()); } catch { /* device labels need permission in some browsers */ }
  }
  function updateDeviceOptions(devices) {
    const defs = [
      ['audio-input-select', 'audioinput', state.audioInputId, 'Microphone'],
      ['video-input-select', 'videoinput', state.videoInputId, 'Camera'],
      ['audio-output-select', 'audiooutput', state.audioOutputId, 'Speaker']
    ];
    for (const [id, kind, selectedId, noun] of defs) {
      const select = document.getElementById(id); const selected = selectedId || select.value;
      const options = devices.filter((d) => d.kind === kind).map((d, i) => `<option value="${escapeHTML(d.deviceId)}">${escapeHTML(d.label || `${noun} ${i + 1}`)}</option>`).join('');
      select.innerHTML = `<option value="">System default</option>${options}`;
      if ([...select.options].some((o) => o.value === selected)) select.value = selected;
    }
  }
  async function applyDeviceChoices() {
    state.audioInputId = $('#audio-input-select').value;
    state.videoInputId = $('#video-input-select').value;
    state.audioOutputId = $('#audio-output-select').value;
    storage.set('audio-input', state.audioInputId); storage.set('video-input', state.videoInputId); storage.set('audio-output', state.audioOutputId);
    const outputs = $$('.video-feed');
    for (const media of outputs) {
      if (state.audioOutputId && typeof media.setSinkId === 'function') {
        try { await media.setSinkId(state.audioOutputId); } catch { /* not supported on every browser/device */ }
      }
    }
    if (state.localStream) {
      const wantsAudio = state.localStream.getAudioTracks().length > 0;
      const wantsVideo = state.localStream.getVideoTracks().length > 0;
      const oldMic = state.micOn; const oldCamera = state.cameraOn;
      const okay = await startMedia({ audio: wantsAudio, video: wantsVideo });
      if (okay) { state.micOn = oldMic; state.cameraOn = oldCamera; state.localStream.getAudioTracks().forEach((t) => t.enabled = state.micOn); state.localStream.getVideoTracks().forEach((t) => t.enabled = state.cameraOn); sendProfile(); updateControlButtons(); renderVideoGrid(); }
    }
    hideModal('settings-modal'); toast('Device settings updated.');
  }

  function bindEvents() {
    $('#join-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const roomId = $('#join-room-select').value || 'lounge';
      const passcode = $('#join-passcode').value.trim();
      if (isPrivateRoom(state.rooms.find((r) => r.id === roomId)) && !passcode) { toast('Enter the private group passcode.', 'error'); return; }
      if (passcode) state.passcodes.set(roomId, passcode);
      await joinRoom(roomId, passcode);
    });
    $('#join-room-select').addEventListener('change', updatePasscodeField);
    $('#join-close').addEventListener('click', () => { if (state.joined) hideModal('join-modal'); else toast('Choose a room and enter the studio to start.'); });
    $('#new-room-button').addEventListener('click', () => showModal('create-modal'));
    $('#create-room-form').addEventListener('submit', (event) => { event.preventDefault(); createRoom(); });
    $('#private-room-toggle').addEventListener('change', (event) => { $('#private-passcode-wrap').hidden = !event.target.checked; $('#create-room-passcode').required = event.target.checked; });
    $$('[data-close]').forEach((button) => button.addEventListener('click', () => hideModal(button.dataset.close)));
    $('#settings-top').addEventListener('click', async () => { await loadDevices(); showModal('settings-modal'); });
    $('#apply-devices').addEventListener('click', applyDeviceChoices);
    $('#profile-button').addEventListener('click', () => { $('#profile-name-input').value = state.name || ''; showModal('profile-modal'); });
    $('#profile-form').addEventListener('submit', async (event) => {
      event.preventDefault(); const name = $('#profile-name-input').value.trim().slice(0, 36);
      if (!name) return;
      state.name = name; storage.set('name', name); $('#profile-name').textContent = name; $('#profile-avatar').textContent = initials(name); hideModal('profile-modal');
      if (state.joined) {
        // Room identity is set by signaling-server on join; update display safely by rejoining the current room.
        const roomId = state.roomId; const passcode = state.passcodes.get(roomId) || '';
        await joinRoom(roomId, passcode);
      }
      toast('Profile saved.');
    });
    $('#mic-toggle').addEventListener('click', toggleMic);
    $('#camera-toggle').addEventListener('click', toggleCamera);
    $('#start-camera-empty')?.addEventListener('click', startCamera);
    $('#screen-toggle').addEventListener('click', toggleScreenShare);
    $('#raise-hand').addEventListener('click', () => {
      if (!state.joined) { showModal('join-modal'); toast('Join a room before raising your hand.'); return; }
      state.handRaised = !state.handRaised;
      state.participants = state.participants.map((p) => p.id === state.selfId ? { ...p, handRaised: state.handRaised } : p);
      sendProfile(); updateControlButtons(); renderParticipants(); renderVideoGrid();
      if (state.handRaised) toast('Hand raised. Go on, you have the floor.');
    });
    $('#react-button').addEventListener('click', () => { $('#reaction-picker').hidden = !$('#reaction-picker').hidden; });
    $$('.reaction-tray [data-emoji], .reaction-picker [data-emoji]').forEach((button) => button.addEventListener('click', () => react(button.dataset.emoji)));
    $('#more-reactions').addEventListener('click', () => { $('#reaction-picker').hidden = !$('#reaction-picker').hidden; });
    document.addEventListener('click', (event) => { if (!event.target.closest('#reaction-picker') && !event.target.closest('#react-button') && !event.target.closest('#more-reactions')) $('#reaction-picker').hidden = true; });
    $('#chat-form').addEventListener('submit', (event) => { event.preventDefault(); const input = $('#chat-input'); sendChat(input.value); input.value = ''; input.focus(); });
    $('#composer-plus').addEventListener('click', () => toast('Tip: use the ✧ React button for quick emoji reactions.'));
    $('#chat-options').addEventListener('click', () => toast('Room chat is temporary and stays in this host’s memory.'));
    $('#room-menu').addEventListener('click', copyInvite);
    $('#workspace-menu').addEventListener('click', () => toast('AdLand Studio · Local network workspace'));
    $('#room-sort').addEventListener('click', fetchRooms);
    $('#invite-top').addEventListener('click', copyInvite);
    $('#copy-code').addEventListener('click', async () => {
      if (!state.roomId) { toast('Join a room first.', 'error'); return; }
      try { await navigator.clipboard.writeText(state.roomId); toast(`Room code ${state.roomId} copied.`); }
      catch { toast(`Room code: ${state.roomId}`); }
    });
    $('#open-people').addEventListener('click', () => togglePanel('people'));
    $('#open-chat').addEventListener('click', () => togglePanel('chat'));
    $('#open-invites').addEventListener('click', copyInvite);
    $('#invite-people').addEventListener('click', copyInvite);
    $('#people-info-invite').addEventListener('click', copyInvite);
    $('#close-right-panel').addEventListener('click', closePanel);
    $$('.panel-tab').forEach((button) => button.addEventListener('click', () => togglePanel(button.dataset.panel)));
    $('#people-search-input').addEventListener('input', renderParticipants);
    $('#layout-toggle').addEventListener('click', () => { state.layout = state.layout === 'grid' ? 'spotlight' : 'grid'; renderVideoGrid(); toast(`${state.layout === 'grid' ? 'Gallery' : 'Spotlight'} layout enabled.`); });
    $('#fullscreen-button').addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await $('#video-stage').requestFullscreen();
      } catch { toast('Fullscreen is not available in this browser.', 'error'); }
    });
    $('#leave-button').addEventListener('click', leaveRoom);
    $('#reduce-motion-toggle').addEventListener('change', (event) => { state.reducedMotion = event.target.checked; document.body.classList.toggle('reduce-motion', state.reducedMotion); storage.set('reduce-motion', String(state.reducedMotion)); });
    $('#compact-chat-toggle').addEventListener('change', (event) => { state.compactChat = event.target.checked; document.body.classList.toggle('compact-chat', state.compactChat); storage.set('compact-chat', String(state.compactChat)); });
    window.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); showModal('create-modal'); }
      if (event.key === 'Escape') { $$('.modal-backdrop').forEach((modal) => { if (!modal.hidden && modal.id !== 'join-modal') modal.hidden = true; }); $('#reaction-picker').hidden = true; }
    });
    window.addEventListener('beforeunload', () => {
      for (const peer of state.peers.values()) peer.close();
      state.localStream?.getTracks().forEach((track) => track.stop());
      state.screenStream?.getTracks().forEach((track) => track.stop());
    });
    window.addEventListener('resize', () => {
      if (window.matchMedia('(min-width: 1001px)').matches) $('#right-panel').classList.remove('open');
    });
  }

  function main() {
    state.audioInputId = storage.get('audio-input', '');
    state.videoInputId = storage.get('video-input', '');
    state.audioOutputId = storage.get('audio-output', '');
    state.reducedMotion = storage.get('reduce-motion', 'false') === 'true';
    state.compactChat = storage.get('compact-chat', 'false') === 'true';
    $('#reduce-motion-toggle').checked = state.reducedMotion; $('#compact-chat-toggle').checked = state.compactChat;
    document.body.classList.toggle('reduce-motion', state.reducedMotion); document.body.classList.toggle('compact-chat', state.compactChat);
    if (state.name) { $('#display-name').value = state.name; $('#profile-name').textContent = state.name; $('#profile-avatar').textContent = initials(state.name); }
    bindEvents(); initSocket();
    const requestedRoom = new URLSearchParams(location.search).get('room');
    if (state.name) $('#join-title').innerHTML = `Welcome back, <span>${escapeHTML(state.name)}.</span>`;
    if (requestedRoom) { window.setTimeout(() => { if (state.rooms.some((r) => r.id === requestedRoom)) $('#join-room-select').value = requestedRoom; updatePasscodeField(); }, 350); }
    updateControlButtons(); renderChat(false);
    if (!navigator.mediaDevices?.getUserMedia) $('#media-hint').textContent = 'Use a browser with camera/microphone support over HTTPS or localhost.';
    if (state.reducedMotion) document.body.classList.add('reduce-motion');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main); else main();
})();
