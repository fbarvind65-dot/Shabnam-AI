# Shabnam AI

Shabnam is a personal assistant with a mobile web interface, Android WebView app, 3D avatar, voice input, chat history, and a first independent coded brain.

## Independent brain architecture

Shabnam's current brain has two matching code-based parts:

- `api/brain.js`: server-side JavaScript Core used by the chat endpoint.
- `app/src/main/java/com/shabnam/ai/OfflineBrain.kt`: on-device Kotlin Core used when the chat server cannot be reached.

Both cores work without Gemini, Cloudflare Workers AI, or a downloaded third-party language model. The Android app no longer needs a `.litertlm` model file to provide basic offline replies.

Current built-in capabilities include:
- Hindi, Hinglish, and English greetings and identity/capability intents.
- Basic arithmetic, including addition, subtraction, multiplication, division, and remainder.
- A small factual knowledge base covering India, science, computers, AI, nature, and common questions.
- Short follow-up handling using the recent conversation.
- Saved-memory retrieval on the server route when the user has saved memories.
- Honest fallback when a question is outside the built-in knowledge.

## Important capability limit

This is an independent, deterministic coded assistant—not a trained large language model. It cannot understand or answer arbitrary questions with ChatGPT-level breadth. A true language model requires a large training corpus, substantial compute, model evaluation, and ongoing safety work. Do not describe the current Core as ChatGPT-equivalent.

## Chat routing

The web app first calls its own `/api/chat` endpoint on the Shabnam deployment. If the endpoint cannot be reached and the app is running inside the Android shell, it falls back to the Kotlin local Core. The app does not route questions to an external AI provider.

The Android APK must be rebuilt after changes under `app/`. GitHub Actions workflow `.github/workflows/android.yml` builds a debug APK and uploads it as the `Shabnam-AI-debug-apk` artifact.

## Tests

Run the brain tests with:

```sh
node --test api/brain.test.js
```

GitHub Actions workflow `.github/workflows/brain-tests.yml` runs these tests when brain files change.

## Existing app services

Account authentication and cloud-saved chat/memories are separate from the brain and still use the app's existing Firebase setup. The online chat route is hosted with the existing Shabnam deployment. The brain itself does not call an external AI provider.
