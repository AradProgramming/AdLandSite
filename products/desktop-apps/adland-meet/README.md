# AdLand Studio Meet

**A glassmorphism-first, LAN-friendly meeting app** with real-time rooms, group chat, WebRTC peer-to-peer audio/video, screen sharing, reactions, raise-hand status, device selection, gallery/spotlight layouts, and responsive motion design.

> AdLand Meet is a functional starter app, not a promise of zero latency. Network quality, device power, browser support, Wi-Fi congestion, and group size affect call quality. The current architecture is a small-room WebRTC mesh, intended first for people on the same Wi-Fi.

## 1. Run it on the host computer

Requirements: **Node.js 20 or newer**.

1. Extract this folder.
2. Open PowerShell/Terminal inside `AdLand-Meet`.
3. Run:

   ```powershell
   npm install
   npm start
   ```

4. On the host computer, open `http://localhost:4173`.
5. To let others on the same Wi-Fi connect, find the host computer's local IPv4 address with `ipconfig` (usually something like `192.168.1.23`). Share `http://192.168.1.23:4173` with them. Allow Node.js through the host computer's **Private network** firewall prompt if Windows asks.
6. Everyone chooses a display name and the same room. Create additional rooms with **Create a group**; a group can have a passcode.

You can also double-click `launch-windows.bat` after Node.js is installed. **No npm packages need to be downloaded.**

### Camera/microphone on other devices: HTTPS matters

Browsers normally allow camera and microphone access on secure origins (`https://`) and local development origins such as `http://localhost`, but not arbitrary LAN HTTP addresses. Therefore, the app can load over local HTTP on the Wi-Fi, while a phone/laptop opening the host's LAN IP may be unable to use its camera until you configure trusted HTTPS.

For local-only testing, install [mkcert](https://github.com/FiloSottile/mkcert), run `mkcert -install`, then create a certificate containing `localhost`, `127.0.0.1`, and **the host's current LAN IP**. The included `start-https-windows.ps1` automates certificate creation for Windows when mkcert is installed. For browser trust, each client device needs to trust the generated local CA certificate; see mkcert's documentation. Do **not** share the CA private key. If you do not want to manage trusted certificates on every device, deploy behind a real HTTPS domain and use an appropriately configured WebRTC TURN service.

Example manual setup after creating trusted certificate files in `certs/`:

```powershell
$env:TLS_CERT = "certs/lan-cert.pem"
$env:TLS_KEY = "certs/lan-key.pem"
npm start
```

Open `https://<host-lan-ip>:4173` on each device after installing/trusting the certificate. Browser trust behavior varies by platform.

## 2. What's working in this starter

- Local host server with a live Socket.IO connection and room list.
- Four starter rooms and user-created groups with optional passcodes.
- Real-time room text chat and presence updates.
- WebRTC audio/video, device switching, local camera/mic controls, screen sharing, and peer-to-peer ICE signaling.
- Reactions, raised hands, participant list, room invite link/code, gallery/spotlight layouts, fullscreen stage, responsive UI, glass effects, motion graphics, and reduced-motion preference.
- A small health endpoint at `/api/health`.

Room/chat history and custom groups are kept **in server memory** for this starter; restarting the host clears them. There is no account system, durable database, recording, or server-side media relay yet.

## 3. Quality and scale notes

- **No network path guarantees zero delay.** WebRTC is designed for real-time media, but end-to-end latency depends on hardware and network conditions.
- The current call topology connects each participant to every other participant. That's simple and works well for small rooms on a local network, but CPU and bandwidth usage grow quickly with more people. For larger calls, replace the mesh with an SFU such as LiveKit, mediasoup, or Janus.
- STUN is configured for ICE discovery. **STUN alone is not a connectivity guarantee** on restrictive networks; public internet deployments normally need TURN.
- Media streams travel peer-to-peer with WebRTC's transport encryption. For a trusted production service, also use HTTPS/WSS for signaling, authentication, authorization, abuse protection, secure room invitations, persistence, monitoring, and privacy controls.
- The host has to keep the server running and connected to the Wi-Fi. This package is not publicly hosted from this download.

## 4. Useful commands

```powershell
npm run check
npm test
npm start
```

Default port: `4173`. Override with `PORT`, and bind address with `HOST`. `HOST=0.0.0.0` is the default to make the service reachable over the local network. The server uses Node built-ins only; no `npm install` is required.

## 5. Next production milestones

1. Add trusted HTTPS deployment and configurable TURN.
2. Add persistent accounts, room ownership, permissions, and moderated invite links.
3. Move larger meetings to an SFU architecture with adaptive bitrate and simulcast.
4. Add automated end-to-end tests using two browser contexts and test media devices.
5. Add persistence, rate limiting, host moderation, logs/metrics, and reliable reconnect state.

See [`IDEAS.md`](./IDEAS.md) for 125 potential feature ideas.
