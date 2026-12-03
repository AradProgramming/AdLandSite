# AdLand product source intake — static review and isolated test report

Date: 2026-12-03
Status: Reviewed in an isolated Linux sandbox; Windows workspace import is still pending.

## Source bundle integrity

- Outer archive: AdLand-Product-Source-Intake-2026-12-02.zip
- SHA-256: 155a3365817601da1cc5e7ff30fc803f99716d48bc8a1cb12229c0be87453fe2
- Outer ZIP integrity test: passed.
- Embedded archives: all three passed ZIP integrity checks and matched the embedded manifest's size and SHA-256 values.
- No project code was executed as part of extraction or static inspection. The project test suites were then run separately in an isolated sandbox.

## Included projects

### AdLand-Meet
- 17 archive entries; zero declared runtime dependencies.
- Node.js 20+; built-in HTTP(S), WebSocket signaling and browser WebRTC.
- Syntax checks passed for server.js, public/app.js and public/lan-socket.js.
- Node test suite: 4 passed, 0 failed.

### Face2Face
- Two source archives both declare version 1.2.0.
- Their relative file contents are identical except public/favicon.ico (5,391 bytes vs 129,655 bytes). Keep both originals for provenance; do not silently overwrite either.
- Node.js 20+; Electron and electron-builder are dev dependencies.
- Syntax checks passed for server.js, public/app.js, public/lan-socket.js, electron/main.js and electron/preload.js.
- Node test suite: 5 passed, 0 failed.

## Security and deployment notes

1. Both LAN servers default to 0.0.0.0:4173. They are LAN-oriented starter applications, not authenticated internet services. Do not expose them directly to the public internet.
2. Public rooms permit joining without a passcode; private rooms use a room passcode. This is not a full user-account or enterprise identity system.
3. Face2Face file sharing requires a current room participant socket ID, limits individual files to 64 MB and stores files temporarily; the app removes temporary files at process exit. Validate behavior and cleanup on Windows before release.
4. Electron renderer configuration enables contextIsolation, disables nodeIntegration, enables sandbox and webSecurity. However, the permission request handler currently treats any HTTPS requesting origin as safe while navigation also permits HTTPS destinations. Tighten media/display-capture permission grants to the app's own loopback origin before shipping.
5. Add rate limits / connection caps and enforce WebSocket protocol requirements before internet-facing deployment.
6. Camera/microphone access from other devices over plain LAN HTTP is restricted by browsers. Trusted HTTPS and a suitable TURN strategy may be needed for reliable cross-network calls.

## Test scope and limitations

- Tests ran with Node.js v22.16.0 in an isolated Linux sandbox, not on ARADPC/Windows.
- No npm packages were installed.
- No Electron build, Windows installer, real camera/microphone call, LAN multi-device test, firewall test, penetration test, or deployed-host test was performed.
- Source archives have not yet been imported into D:\AdLand because the remote Windows device cannot read this chat attachment directly. The import script remains no-clobber and hash-verifying.

## Next actions

1. Transfer the outer ZIP to ARADPC Downloads (open this same conversation on ARADPC and download the attached ZIP).
2. Run D:\AdLand\08_Inbox\Transfers\import-source-intake.ps1.
3. Verify import report, archive hashes and extracted trees; then run Windows-specific checks in a disposable test copy.
4. Review and harden the Electron media permission origin before packaging.
5. Recover the missing KeepKit source archive separately.
