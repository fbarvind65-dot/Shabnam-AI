# Shabnam AI

A mobile-friendly personal assistant interface with a Three.js GLB avatar.

## Current features
- Loads the avatar from `public/models/realistic-woman.glb`
- Drag-to-rotate and pinch-to-zoom 3D viewer
- Browser speech recognition (where supported) and Hindi speech synthesis
- Chat history stored locally in the current browser

## Important
This first version is a frontend prototype. Chat replies are local/basic; a real AI model and coding assistant are **not connected yet**. Do not put private API keys in this public repository. A secure backend is required for the AI connection.

## Deploy
The GitHub Actions workflow in `.github/workflows/deploy.yml` publishes the static site to GitHub Pages. In the repository, open **Settings → Pages** and select **GitHub Actions** as the build and deployment source if it is not already selected.

The GLB model is served from `public/models/realistic-woman.glb`.
