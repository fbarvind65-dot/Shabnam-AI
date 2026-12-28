# Shabnam AI

Shabnam AI is a mobile-friendly personal assistant with a Three.js avatar, an Android WebView shell, voice input, chat history, and an optional on-device Gemma 3 1B model.

## Independent coded brain (development branch)

The `shabnam-independent-brain-v1` branch adds a deterministic JavaScript rule engine in `api/brain.js`. The `api/chat.js` route uses this engine and does not call Gemini. Its health endpoint identifies the service as `shabnam-independent-brain` and reports `geminiConnected: false`.

This coded engine currently handles selected intents such as greetings, basic arithmetic, identity/capability questions, and limited saved-memory lookup. For an unsupported question, the API marks `needsModel: true`; the Android app then hands the question to the already-installed on-device Gemma 3 1B LiteRT-LM model. If that model is not imported/loaded, the app reports that it is unavailable instead of pretending the coded rules answered. The coded engine itself is **not** a trained language model and cannot reliably understand or answer arbitrary questions.

The change is under Pull Request #2 and has not been merged or deployed to the production app. Until the PR is merged and a deployment is verified, the live Vercel app may still use its existing backend.

## Online route (Vercel)

The server-side endpoint is `api/chat.js`. In the independent-brain development branch, it runs the local coded rule engine and does not require a Gemini API key for its replies. Do not remove production environment variables or change the live deployment until the replacement is reviewed, merged, and verified.

To check the development branch after deployment, open `/api/chat` on the deployment URL. The independent engine health response should report:

- `service: "shabnam-independent-brain"`
- `engine: "shabnam-coded-brain-v1"`
- `provider: "local-rules"`
- `geminiConnected: false`

GitHub Pages is static hosting and cannot run the `/api/chat` serverless endpoint. Use Vercel for the online route.

## Offline AI setup (Android)

The Android app uses the LiteRT-LM runtime. Model weights are not bundled in the APK; import a compatible Gemma 3 1B `.litertlm` file through the Brain panel. The app stores and loads the model locally, so offline inference can work without an internet connection after import.

The model is distributed under Gemma terms. Review the model terms before downloading. Keep enough free phone storage for the model, its import copy, and runtime cache.

The on-device Gemma model is separate from the Vercel coded rule engine. The coded engine does not automatically turn the online route into a general-purpose language model.

## Android build

The Android project is in `app/`. Check the repository's GitHub Actions workflows for the current APK build workflow and its artifact. A successful Node.js brain test does not itself produce an APK.

## Privacy and account setup

Chat history and saved memories may be stored in Firebase for a signed-in user. Keep API keys and other credentials private. Ask a parent or guardian to help with any account, model-license, or billing setup that may be required.
