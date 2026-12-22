# Shabnam AI

Shabnam AI is a mobile-friendly personal assistant with a Three.js avatar, Android WebView shell, voice input, chat history, Gemini online chat, and an optional on-device Gemma 3 1B brain.

## Online AI setup (Vercel)

The server-side endpoint is `api/chat.js`. In the Vercel project settings, add:

- `GEMINI_API_KEY` — your Gemini API key, stored only as a server-side environment variable.
- `GEMINI_MODEL` — optional model override. The default is `gemini-3.5-flash-lite`.

After changing environment variables, redeploy the Vercel project. Never put the API key in `index.html`, `app.js`, Android code, or any public repository file.

To check whether the serverless route is deployed, open `/api/chat` on the deployed Shabnam domain. It should return a small JSON health response with `ok: true`. The `configured` field reports whether the server-side key exists; it never returns the key itself.

GitHub Pages is static hosting and cannot run the `/api/chat` serverless endpoint. Use the Vercel deployment for online chat.

## Offline AI setup (Android)

The Android app uses Google's LiteRT-LM runtime. Model weights are not bundled in the APK; import the Gemma 3 1B `.litertlm` file once through the Brain panel. The app copies it into private app storage and loads it locally, so offline chat does not require an internet connection after the model has been imported.

The expected Gemma 3 1B int4 file is approximately 584 MB. The model is distributed under the Gemma terms; review and accept those terms before downloading. Keep enough free phone storage for the download, import copy, and runtime cache.

The offline brain keeps one in-memory conversation while the app process remains active. Restarting the app creates a fresh conversation.

## Android build

The Android project is in `app/`. GitHub Actions builds a debug APK when Android source files change and uploads it as the `Shabnam-AI-debug-apk` workflow artifact.

## Privacy and account setup

Chat history and saved memories may be stored in Firebase for a signed-in user. Keep API keys and other credentials private. Ask a parent or guardian to help with any account, terms, or billing setup that may be required.
