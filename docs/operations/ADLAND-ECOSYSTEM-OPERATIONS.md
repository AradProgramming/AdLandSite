# AdLand Ecosystem Operations

This document describes the public project architecture. Internal owner records, credentials, local AI memory and private operational exports remain outside this public repository.

## Canonical sources

- Website source: this repository, AradProgramming/AdLandSite.
- Local canonical workspace on the owner's ARADPC: D:/AdLand.
- Product metadata: app-manifest.json.
- Public product pages: one directory per product.
- Site quality automation: scripts/site_quality.py and .github/workflows/.
- Brand Engine schema and migrations: supabase/.
- Local AdLand Intelligence gateway: brand-engine/ai-gateway.py; it runs only on the owner's computer and is not a public hosted AI service.

## Product source completeness

A product landing page or installer does not prove that the authoritative application source is present. Product source and release status must be inventoried independently. The KeepKit Android landing page exists, but its authoritative Gradle project is not included in this repository at the time of this document. Do not mark KeepKit as release-ready until its real source, signed build and QA evidence are imported and validated.

## Brand Engine backend

The Brand Engine UI and SQL/Edge Function implementation are prepared in this repository. A dedicated Supabase project was selected by the owner, but project creation, schema migration, Auth setup, Edge Function deployment and live RLS tests remain pending organization selection and cost review. Do not reuse unrelated production databases.

## Public repository warning

This repository is public. Every pushed commit and file is publicly readable. Never commit secrets, local AI memory, private customer data, database exports, signing keys, internal backups or private release material. A GitHub Pages site backed by a public repository does not hide its source. Use a separate private source repository and a static hosting provider if source confidentiality is required.

## Release and backup discipline

- Keep source, installers, APK/AAB files and release notes in separate folders in the canonical workspace.
- Record SHA-256, source commit, version, signing state and test evidence for each artifact.
- Never commit large binaries into normal Git history.
- Keep a complete local workspace archive and a separate protected backup for authentication secrets.
- Verify archive integrity and restore instructions before deleting or moving any original.

## Local AI setup

See ADLAND-INTELLIGENCE-SETUP.md and model-lock.json for the local model pipeline, storage location, launcher and safety gates.
