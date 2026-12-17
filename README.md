# Shabnam AI

A mobile-friendly personal assistant interface with a Three.js GLB avatar and a server-side AI chat endpoint.

## Features
- Loads the avatar from `public/models/realistic-woman.glb`
- Drag-to-rotate and pinch-to-zoom 3D viewer
- Browser speech recognition (where supported) and Hindi speech synthesis
- Chat history stored locally in the current browser
- Server-side AI chat endpoint at `/api/chat`

## AI backend setup
This repository needs a Node.js serverless host such as Vercel for `api/chat.js`. GitHub Pages is static hosting and cannot run this API route.

Configure these environment variables in the hosting provider:
- `OPENAI_API_KEY` — secret server-side key; never put it in browser code or commit it.
- `OPENAI_MODEL` — optional model override; defaults to `gpt-6-luna`.

The API key is private and API usage may incur separate charges. Have a parent or guardian handle any account, billing, and secret setup. Never paste the key into chat, GitHub files, or a public repository.

## Deploy
Import this repository into Vercel and keep the project root at the repository root. Add the environment variables above in the Vercel project settings, then redeploy. The GLB file is loaded from `public/models/realistic-woman.glb`.

The GitHub Pages workflow only publishes the static frontend; it does not run the AI endpoint.
