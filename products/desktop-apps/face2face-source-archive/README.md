# Face2Face

*By AdLand Studio*

**A Windows-first desktop meeting app** with a glassmorphism interface, motion graphics, optional synthesized sound effects, live chat, rooms and groups, WebRTC audio/video, screen sharing, reactions, hand raise, camera/microphone/speaker selection, quality presets, microphone metering, speaker testing, and room file/code sharing.

> The app is designed for small meetings and local Wi-Fi use. It does not promise zero latency: hardware, Wi-Fi conditions, codecs, and meeting size affect real-world quality.

## Windows desktop app

### Launch Face2Face from source

Requirements: **Windows 10/11 and Node.js 20 or newer**.

1. Extract the Face2Face project folder.
2. Double-click `launch-windows.bat`. On first run it installs the Electron desktop runtime using `npm install` (internet is required for this one-time setup).
3. Face2Face opens in its own Windows application window and starts a local host on port `4173`.
4. To invite others on the Wi-Fi, run `ipconfig` and share the host's LAN address. Allow Face2Face/Node through Windows Defender Firewall on **Private networks** when prompted.

The app uses its own native Windows window, icon, app identity, Start Menu/desktop shortcut support, and a secure Electron context configuration.

### Build a Windows installer and portable EXE

Run `build-windows.bat`, or run these commands from PowerShell in the project folder:

```powershell
npm install
npm run dist
```

The installer (`NSIS`) and portable EXE are written to `release/`. To build only the installer, use `npm run dist:installer`. A prebuilt executable is not included in this source ZIP; build the installer and portable EXE on Windows with `build-windows.bat`.

## Invite people on the same Wi-Fi

The Face2Face desktop app starts a host server on `0.0.0.0:4173`. On the host PC, run `ipconfig` and share a URL shaped like `http://192.168.1.23:4173` with people on the same Wi-Fi. Users can open the host URL in a browser, or use the workspace menu in Face2Face to connect to a host URL.

**Important camera/microphone security detail:** browsers normally restrict camera and microphone access on other computers when they open a plain `http://192.168.x.x` address. Real A/V requires a trusted HTTPS origin on those guest devices. The included `start-https-windows.ps1` describes a local certificate setup using `mkcert`; each client must trust the issuing CA. Never share the CA's private key. For an internet-facing deployment, use a real HTTPS domain and configure TURN. Text chat and file sharing can work over local HTTP even when a remote browser cannot enable its camera.

## Share files, code, links, screen and media

- Use the **＋** button inside room chat to share one or more files (up to 64 MB each), a source-code snippet, a link, or text copied to your clipboard. Drag files onto the chat panel to share them, too.
- Files are capped at **64 MB per file** in this version. Attachments are served as downloads with a random, hard-to-guess identifier. Uploads are associated with a room; the actual bytes stay on the host machine's temporary directory and are cleaned up when the host process exits.
- Use **Share screen** for a desktop/window share. Audio from a shared screen depends on platform capture support.
- Copy the room invite and code, post text/links in chat, and use reactions and raised hands during the call.
- The application does not transmit other people's files or desktop contents automatically: the user must choose a file or explicitly start screen sharing.

## Devices and call quality

Open the settings gear to select the **microphone input**, **camera input**, and **speaker/output device** where the runtime exposes it. You can choose resolution presets from 480p through 4K, a maximum frame rate from 24 to 60 FPS, echo cancellation, noise suppression, and automatic mic gain. The microphone test meters audio locally and does not record it; the speaker test plays a brief generated tone. Device names can remain generic until the operating system grants media permission. High resolutions or 60 FPS may be reduced by a device, codec, or network.

Sound effects are synthesized locally, can be disabled in settings, and do not require external audio assets. The animation system respects reduced-motion settings.

## Included functionality

- Windows Electron desktop shell configured with context isolation, sandbox, and no renderer Node integration.
- Zero-dependency Node HTTP/WebSocket host for local signaling, rooms, participant presence, and live room chat.
- Starter rooms and user-created groups with optional passcodes.
- WebRTC mesh audio/video, local mute/camera controls, device switching, ICE signaling, and screen sharing.
- File/code/link-sharing workflow with chat attachment cards and downloads.
- Selectable mic/camera/speaker where supported; resolution/FPS profiles and audio-processing preferences.
- Optional generated sound effects, animated transitions, gallery/spotlight layouts, responsive glassmorphism, and reduced-motion preference.
- Local health endpoint at `/api/health`.

Room/chat state and file-token metadata live in host memory. The host is intended for trusted private networks, not as a hardened public production service. Use unique passcodes for private rooms, don't share the machine's private keys, and do not expose the host port directly to the internet.

## Quality and scale notes

- No network path guarantees zero delay.
- Current media is peer-to-peer WebRTC mesh, suitable for small meetings. Bandwidth and CPU demand grow rapidly with participant count; larger rooms should use an SFU such as LiveKit, mediasoup, or Janus.
- STUN is configured for ICE discovery. Public deployments need TURN to make calls work behind restrictive NATs and firewalls.
- A production release should add host-authenticated file uploads, reliable resumable transfers, robust rate limits, waiting-room/host moderation, durable persistence, dependency scanning, and code-signed Windows releases.

## Useful commands

```powershell
npm run check
npm test
npm start          # Run only the LAN server in a terminal
npm run desktop    # Run the Windows Electron desktop shell from source
npm run dist       # Build installer and portable EXE
```

See [`IDEAS.md`](./IDEAS.md) for 325 feature ideas (including 200 new additions) and the suggested development order.
