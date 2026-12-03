# AdLand — Files, Products and Data Inventory
Verification date: 2026-12-02
Canonical root: D:\AdLand
Local repo: D:\AdLand\01_Website\AdLandSite
GitHub repo: https://github.com/AradProgramming/AdLandSite (PUBLIC)

## Top-level inventory
The following counts and byte totals were measured from local files, excluding the 07_Backups folder:
| Folder | Files | Bytes | Contents |
|---|---:|---:|---|
| 00_Admin | 5 | 10,064 | Admin records and protected private data |
| 01_Website | 298 | 10,015,879 | Website repository, source, assets and local Git history |
| 02_Products | 4 | 4,002 | Product-source intake records; most independent app sources are not yet present |
| 03_Brand | 11 | 7,591,636 | Brand identity, logo and official assets |
| 03_Models | 18 | 9,652,587,531 | Ollama manifests and model blobs |
| 04_Releases | 102 | 12,747,713,931 | 96 mirrored GitHub Release assets plus local installer/release records |
| 05_Documentation | 11 | 47,933 | Initial documentation; this inventory and setup records expand it |
| 06_Research-and-Ideas | 0 | 0 | Empty at inventory time; populate from approved project research |
| 08_Inbox | 3 | 3,707 | Intake and temporary source records |

Counts reflect the state before adding the current documentation updates. The 07_Backups directory is intentionally excluded from its own recursive inventory.

## Releases
- Manifest: D:\AdLand\04_Releases\github-release-assets-manifest.json
- Progress: D:\AdLand\04_Releases\github-release-mirror-progress.jsonl
- Summary: D:\AdLand\04_Releases\GitHub-Assets\MIRROR-SUMMARY.json
- Asset mirror: D:\AdLand\04_Releases\GitHub-Assets
- Expected assets: 96
- Expected bytes: 12,512,106,408
- Latest verified counts: 95 existing and hash-verified; 1 freshly downloaded and hash-verified; 0 failed.
- Completion flag: true.
The script verifies both expected size and SHA-256. Do not move or rename mirror files without updating the manifest and restore instructions.

## Local AI models
- Directory: D:\AdLand\03_Models\Ollama
- Total model store size: 9,652,585,644 bytes
- Model tags present: qwen3:4b, qwen2.5:3b, qwen3:8b
- OLLAMA_MODELS points to the D: directory.
No model weights are committed to the public GitHub repository.

## Product catalogue and actual source
The manifest lists 16 products: Nexus 1.4.4; Canvas 1.1.1; Pulse 1.0.3; Frame 1.1.3; Atlas 1.0.1; Forge 1.0.1; Prism 1.0.1; Chrono 1.0.0; Echo 1.0.0; Relay 1.0.0; Orbit 1.0.2; AniDiary 1.0.0; Roshd 1.0.1; AdLand AI Tools 0.1.0; Face2Face 1.2.0; KeepKit 1.0.0.

Observed local source directories include anidiary-app (5 files), roshd-app (4 files) and macos (3 files). The other product folders in the website repository are product pages, not proof of complete independent application source.
KeepKit has only a source-intake README, an archive recovery record and a SHA-256 sidecar; its named ZIP and authoritative Android Gradle project were not found on D:. Face2Face source archives and AdLand-Meet.zip are listed in the ChatGPT Library, but have not yet been transferred into D:\AdLand. Preserve these source gaps as open intake items.

## Brand Engine data
There is no dedicated AdLand Supabase project connected yet. No live AdLand database, user records, reports or analytics export exists to include in a backup. The current UI and migrations are preparation only. Social channel and website traffic metrics are manual inputs until a real API connector is configured and verified.

## GitHub and privacy
The site repository is public. Commit only source code, public docs and non-sensitive assets. Never commit database dumps, internal reports, user data, local model weights, gateway tokens, service-role keys or signing material. Large release binaries stay in GitHub Releases and their local D: mirror, not normal Git history.

## Backup state
A verified Git Bundle and working-tree checkpoint exists at:
D:\AdLand\07_Backups\Checkpoints\20261202-212922-before-release-repair
The bundle verification file says the bundle is okay and lists 52 refs.
The earlier 1.1 GB complete-workspace archive predates the 96-file Release Mirror and complete model inventory; it is not a full snapshot of the current root.
A current full workspace mirror still needs to be generated. Any unencrypted backup must exclude the plaintext gateway token. Store a same-user DPAPI-encrypted recovery copy separately or regenerate the token during recovery.

## Restore order
1. Restore the complete D:\AdLand folder structure and validate file counts and hashes.
2. Restore the Git repository from its working-tree snapshot and verified bundle.
3. Restore the 96 release assets using the manifest and SHA-256.
4. Restore Ollama model blobs under 03_Models\Ollama and confirm ollama list.
5. Restore local private configuration securely; never copy a plaintext token into the public repo.
6. Provision a NEW dedicated AdLand Supabase project; never link the unrelated project.
7. Apply migrations, configure Auth/Storage secrets and deploy the owner-only Edge Function.
8. Verify Brand Engine access, local AI gateway, website release workflows, backup and restore.
