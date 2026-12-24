# OfficeAI

Personal AI office for Linux — an isometric workspace for writing, research, content creation, data analysis, and software development.

## Principles
- Local-first: the desktop app and its bridge listen only on 127.0.0.1.
- Existing accounts first: detect installed AI CLIs; never silently switch to paid API billing.
- Honest status: demo data is labeled; a provider is only marked ready after an executable is detected.
- Safe execution: no shell interpolation, bounded prompts, explicit user confirmation for file access, and cancellable jobs.
- Thai-first interface.

## Current status
Initial scaffold. The visual office and local provider detection are implemented as an MVP. Provider execution adapters and real end-to-end tests are the next milestone. Antigravity desktop availability and account-backed automation must be verified on the user's machine; it is not assumed to expose a supported CLI.

## Requirements
- Linux
- Node.js 22+

## Run
```bash
npm install
npm start
```
Open http://127.0.0.1:4173

The app is local-only. Do not expose the bridge to the public internet.
