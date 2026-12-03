# AdLand Intelligence — Local Setup

Status: the local Ollama model store and authenticated gateway have been verified on ARADPC. The private website console still requires the separate AdLand Supabase project before its sign-in flow can be activated.

## Product rule

AdLand Intelligence is an AdLand-only, chat-first assistant embedded in the Brand Engine at brand-engine/. It is not a general Windows assistant and has no separate desktop user interface. A small local gateway runs in the background only to connect the website chat to the local model.

## Verified local architecture

- Canonical workspace: D:\AdLand
- Website repository: D:\AdLand\01_Website\AdLandSite
- Models: D:\AdLand\03_Models\Ollama
- OLLAMA_MODELS: D:\AdLand\03_Models\Ollama
- Ollama API: 127.0.0.1:11434
- AdLand gateway: 127.0.0.1:8765
- Private pairing token: D:\AdLand\00_Admin\Private\AI-Command-Center\gateway-token.txt
- User-facing chat: Brand Engine > AdLand Intelligence

The gateway listens on loopback only. The local pairing token is not in the repository, public website configuration, chat history or source documentation. The website stores the paired token in the current browser tab's sessionStorage.

## Model lock

- qwen3:4b — primary tool selection and project reasoning.
- qwen2.5:3b — concise user-facing final response.
- qwen3:8b — optional deeper model for later controlled evaluation; not the default because a previous short test took approximately 70 seconds.

The selected two-model pipeline uses local inference and does not require a paid model API. All three model tags were present in the local Ollama store at the latest inventory. The model directory contained 9,652,585,644 bytes. GPU acceleration has not been verified; do not claim it is enabled.

A short Persian response test with qwen2.5:3b took approximately 9.9 seconds. This is a single local test, not a general latency guarantee.

## Start and stop

Open PowerShell on ARADPC and run:

    & 'D:\AdLand\01_Website\AdLandSite\brand-engine\start-adland-ai.ps1'

The launcher:
1. sets the approved model names and the canonical model directory;
2. checks the Ollama API and confirms both required models are installed;
3. verifies the private pairing token exists;
4. checks the process already bound to port 8765 and refuses to stop a non-AdLand process;
5. starts or reuses the AdLand gateway only when the authenticated health response reports the expected model pair.

To stop only the AdLand gateway:

    & 'D:\AdLand\01_Website\AdLandSite\brand-engine\stop-adland-ai.ps1'

Ollama is deliberately left running.

## Current capabilities and boundaries

The gateway can inspect safe workspace status and text files, search project text, read approved files, create private article drafts, maintain the explicitly approved AdLand memory, and prepare code/file proposals. Applying a change requires explicit owner approval in the current conversation and the proposal workflow's preflight checks. Existing-file changes are backed up before application.

The assistant must not automatically publish articles, delete project data, change member roles, deploy the site, commit or push Git changes, or perform external account actions. Those require separate authorization and post-action verification.

The assistant can only inspect local AdLand files available under D:\AdLand. It must not read the Private admin folder, backup archives, credentials, signing files, tokens, or environment secrets.

## Website and access limitations

- The Brand Engine chat is only available after the dedicated AdLand Supabase project, verified owner account, RLS policies and Auth configuration are provisioned.
- The currently existing Supabase project is unrelated and must not be linked, migrated or used for AdLand.
- The local gateway is available only on the owner's ARADPC. A different user's browser/device has its own localhost and cannot reach this gateway. Secure team-wide remote AI access needs a separate authenticated service/tunnel design and owner approval; it is not implemented here.
- Social account APIs, live website analytics, campaign APIs and live product repositories are not yet connected to the assistant. It must label manual data as manual and never invent live metrics.

## Troubleshooting

1. Confirm the Ollama models with ollama list.
2. Confirm OLLAMA_MODELS points to D:\AdLand\03_Models\Ollama.
3. Run the guarded launcher script rather than starting ai-gateway.py manually.
4. The /health endpoint requires both the private Bearer token and an allowed Origin header. A 403 without these is an expected access denial, not a health result.
5. Confirm the health response reports qwen3:4b as model and qwen2.5:3b as response_model.
6. If the browser says OFFLINE, check that the user is on ARADPC, the gateway process is listening on 127.0.0.1:8765, and the website origin is in the gateway allowlist.

## Acceptance gates still pending

- Create the separate AdLand Supabase project after the owner confirms the organization and reviews the quoted cost.
- Provision the verified owner account and redirect URLs.
- Apply migrations to that dedicated project only.
- Deploy and test the owner-only member-management function.
- Test RLS for anonymous visitors, owner, each member role, and inactive/revoked members.
- Connect the public-page owner console to the configured project.
- Perform browser-level Persian/English, mobile, session-expiry and local-gateway tests.
