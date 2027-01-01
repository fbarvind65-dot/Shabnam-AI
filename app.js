import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  getDownloadURL,
  ref as storageRef,
  uploadBytes
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseServices = window.shabnamFirebase || null;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
let pendingMedia = null;
if (firebaseServices) {
  console.info("Shabnam AI Firebase connected:", firebaseServices.app.options.projectId);
} else {
  console.error("Shabnam AI Firebase initialization was not available.");
}


const authForm = document.getElementById("authForm");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authTitle = document.getElementById("authTitle");
const authSubmit = document.getElementById("authSubmit");
const authModeButton = document.getElementById("authModeButton");
const authLogoutButton = document.getElementById("authLogoutButton");
const authState = document.getElementById("authState");
const authMessage = document.getElementById("authMessage");
const ownerSetupKeyInput = document.getElementById("ownerSetupKey");
let isRegisterMode = false;
let signedInUser = null;
let ownerVerified = false;
let ownerSetupRequired = false;
let ownerModeActive = false;
let ownerBootstrapInProgress = false;

function setAuthMessage(message, isError = false) {
  authMessage.textContent = message;
  authMessage.classList.toggle("error", isError);
}
async function ownerRequest(method, user = null, payload = null, setupKey = "") {
  const headers = { "Content-Type": "application/json" };
  if (user) headers.Authorization = "Bearer " + await user.getIdToken();
  if (setupKey) headers["X-Owner-Setup-Key"] = setupKey;
  const response = await fetch("/api/owner", {
    method,
    headers,
    cache: "no-store",
    body: payload ? JSON.stringify(payload) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Owner service available nahi hai.");
  return data;
}
function updateAuthUI(user) {
  signedInUser = user || null;
  if (user && ownerVerified) {
    authTitle.textContent = "Shabnam Owner Account";
    authState.textContent = "OWNER · " + user.email;
    authForm.hidden = true;
    authModeButton.hidden = true;
    authLogoutButton.hidden = false;
    setAuthMessage("Owner authentication verified. Private Owner Mode ready.");
  } else {
    authTitle.textContent = ownerSetupRequired ? "Pehla Owner Account banao" : "Owner account mein login karo";
    authState.textContent = ownerSetupRequired ? "First Owner Setup" : "Owner access only";
    authForm.hidden = false;
    authSubmit.textContent = isRegisterMode ? "Create Owner Account" : "Owner Login";
    authPassword.autocomplete = isRegisterMode ? "new-password" : "current-password";
    ownerSetupKeyInput.hidden = !isRegisterMode;
    document.getElementById("ownerSetupKeyLabel").hidden = !isRegisterMode;
    ownerSetupKeyInput.required = isRegisterMode;
    authModeButton.hidden = !ownerSetupRequired;
    authModeButton.textContent = isRegisterMode ? "Owner Login" : "First Owner Setup";
    authLogoutButton.hidden = true;
  }
}
async function refreshOwnerSetupStatus() {
  try {
    const status = await ownerRequest("GET");
    ownerSetupRequired = status.setupRequired === true;
    if (!ownerSetupRequired) isRegisterMode = false;
    updateAuthUI(null);
    if (status.configured === false) {
      setAuthMessage("Owner backend configure nahi hai. Deployment secrets set karne honge.", true);
    } else if (ownerSetupRequired) {
      setAuthMessage("Pehla Owner account setup karne ke liye email, password aur setup key bharo.");
    } else {
      setAuthMessage("Owner account se login karo. Naya registration band hai.");
    }
  } catch (error) {
    ownerSetupRequired = false;
    isRegisterMode = false;
    updateAuthUI(null);
    setAuthMessage(error.message, true);
  }
}
if (firebaseServices?.auth) {
  onAuthStateChanged(firebaseServices.auth, async (user) => {
    if (user && ownerBootstrapInProgress) return;
    if (user) {
      try {
        const status = await ownerRequest("GET", user);
        if (!status.isOwner) {
          ownerVerified = false;
          await signOut(firebaseServices.auth);
          setAuthMessage("Yeh account Owner nahi hai. Sirf registered Owner login kar sakta hai.", true);
          return;
        }
        ownerVerified = true;
        ownerSetupRequired = false;
        isRegisterMode = false;
        updateAuthUI(user);
        await loadCloudHistory(user);
        await loadCloudMemories(user);
      } catch (error) {
        ownerVerified = false;
        await signOut(firebaseServices.auth);
        await refreshOwnerSetupStatus();
        setAuthMessage(error.message, true);
      }
    } else {
      ownerVerified = false;
      updateAuthUI(null);
      await refreshOwnerSetupStatus();
      await loadCloudHistory(null);
      await loadCloudMemories(null);
    }
  }, (error) => {
    ownerVerified = false;
    setAuthMessage("Authentication status error: " + error.message, true);
  });
} else {
  setAuthMessage("Firebase connect nahi hua. Page reload karke check karo.", true);
}
authModeButton.addEventListener("click", () => {
  if (!ownerSetupRequired) return;
  isRegisterMode = !isRegisterMode;
  updateAuthUI(signedInUser);
  setAuthMessage(isRegisterMode ? "First Owner setup: setup key bhi bharna zaroori hai." : "Owner Login");
});
authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!firebaseServices?.auth) {
    setAuthMessage("Firebase abhi available nahi hai. Page reload karke try karo.", true);
    return;
  }
  const email = authEmail.value.trim();
  const password = authPassword.value;
  const setupKey = ownerSetupKeyInput.value.trim();
  if (isRegisterMode && !ownerSetupRequired) {
    setAuthMessage("Owner registration pehle hi lock ho chuka hai.", true);
    return;
  }
  if (isRegisterMode && !setupKey) {
    setAuthMessage("Vercel mein set ki hui Owner Setup Key dalo.", true);
    return;
  }
  authSubmit.disabled = true;
  ownerBootstrapInProgress = isRegisterMode;
  setAuthMessage(isRegisterMode ? "First Owner account secure ho raha hai…" : "Owner login verify ho raha hai…");
  try {
    let credential;
    if (isRegisterMode) {
      try {
        credential = await createUserWithEmailAndPassword(firebaseServices.auth, email, password);
      } catch (error) {
        if (error.code !== "auth/email-already-in-use") throw error;
        credential = await signInWithEmailAndPassword(firebaseServices.auth, email, password);
      }
      await ownerRequest("POST", credential.user, { action: "claim-owner" }, setupKey);
      await credential.user.getIdToken(true);
      ownerVerified = true;
      ownerSetupRequired = false;
      isRegisterMode = false;
      ownerSetupKeyInput.value = "";
    } else {
      credential = await signInWithEmailAndPassword(firebaseServices.auth, email, password);
      const status = await ownerRequest("GET", credential.user);
      if (!status.isOwner) {
        await signOut(firebaseServices.auth);
        throw new Error("Yeh account Owner nahi hai. Owner account se login karo.");
      }
      ownerVerified = true;
    }
    authPassword.value = "";
    updateAuthUI(firebaseServices.auth.currentUser);
    await loadCloudHistory(firebaseServices.auth.currentUser);
    await loadCloudMemories(firebaseServices.auth.currentUser);
  } catch (error) {
    const messages = {
      "auth/email-already-in-use": "Is email par account hai. Owner setup ke liye usi account se login karke setup key do.",
      "auth/invalid-email": "Email address sahi nahi lag raha.",
      "auth/weak-password": "Password kam se kam 6 characters ka rakho.",
      "auth/invalid-credential": "Email ya password sahi nahi hai.",
      "auth/network-request-failed": "Internet connection check karke dobara try karo.",
      "auth/too-many-requests": "Bahut attempts hue. Thodi der baad try karo."
    };
    setAuthMessage(messages[error.code] || error.message || "Owner authentication fail hui.", true);
    if (firebaseServices.auth.currentUser && !ownerVerified) await signOut(firebaseServices.auth);
  } finally {
    ownerBootstrapInProgress = false;
    authSubmit.disabled = false;
  }
});
authLogoutButton.addEventListener("click", async () => {
  try {
    ownerVerified = false;
    ownerModeActive = false;
    await signOut(firebaseServices.auth);
  } catch (error) {
    setAuthMessage("Logout error: " + error.message, true);
  }
});

const $ = (id) => document.getElementById(id);
const canvas = $("avatarCanvas");
const stage = $("avatarStage");
const loadingState = $("loadingState");
const avatarError = $("avatarError");
const connectionLabel = $("connectionLabel");
const moodText = $("moodText");
const stageCaption = $("stageCaption");

let scene, camera, renderer, controls, avatar, mixer, clock;
let autoRotate = true;

function init3D() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x111d30);
  camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 1.35, 4.7);
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene.add(new THREE.HemisphereLight(0xe1edff, 0x344054, 2.0));
  const key = new THREE.DirectionalLight(0xffe8d5, 2.4);
  key.position.set(3, 5, 4);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x8bb8ff, 1.25);
  fill.position.set(-4, 2, -3);
  scene.add(fill);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.7, 64), new THREE.MeshStandardMaterial({color:0x1b2b42, roughness:.85}));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  scene.add(floor);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = .07;
  controls.enablePan = false;
  controls.minDistance = 2.2;
  controls.maxDistance = 7;
  controls.target.set(0, 1, 0);
  controls.autoRotate = autoRotate;
  controls.autoRotateSpeed = 1.0;
  clock = new THREE.Clock();
  resize();
  window.addEventListener("resize", resize);
  const modelUrl = location.hostname.endsWith("github.io")
    ? new URL("./public/models/realistic-woman.glb", import.meta.url).href
    : "/models/realistic-woman.glb";
  new GLTFLoader().load(modelUrl, (gltf) => {
    avatar = gltf.scene;
    const box = new THREE.Box3().setFromObject(avatar);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    avatar.position.x -= center.x;
    avatar.position.z -= center.z;
    avatar.position.y -= box.min.y;
    const height = Math.max(size.y, 0.01);
    const scale = 2.65 / height;
    avatar.scale.setScalar(scale);
    avatar.position.y = 0;
    scene.add(avatar);
    if (gltf.animations?.length) {
      mixer = new THREE.AnimationMixer(avatar);
      gltf.animations.forEach((clip) => mixer.clipAction(clip).play());
    }
    loadingState.hidden = true;
    connectionLabel.textContent = "3D avatar loaded";
    stageCaption.textContent = gltf.animations?.length ? "Avatar animation ready" : "3D avatar ready";
  }, undefined, (error) => {
    console.error("Shabnam model load error:", error);
    loadingState.hidden = true;
    avatarError.hidden = false;
    connectionLabel.textContent = "Model load error";
  });
  renderer.setAnimationLoop(() => {
    const delta = clock.getDelta();
    if (mixer) mixer.update(delta);
    controls.update();
    renderer.render(scene, camera);
  });
}
function resize() {
  if (!renderer || !camera) return;
  const width = stage.clientWidth || 1;
  const height = stage.clientHeight || 1;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
try { init3D(); } catch (error) {
  console.error(error);
  loadingState.hidden = true;
  avatarError.hidden = false;
  connectionLabel.textContent = "3D unsupported";
}

$("rotateButton").addEventListener("click", () => {
  autoRotate = !autoRotate;
  if (controls) controls.autoRotate = autoRotate;
  $("rotateButton").style.color = autoRotate ? "#6be2dc" : "";
});
$("resetViewButton").addEventListener("click", () => {
  if (!camera || !controls) return;
  camera.position.set(0, 1.35, 4.7);
  controls.target.set(0, 1, 0);
  controls.update();
});
$("fullscreenButton").addEventListener("click", async () => {
  try {
    if (!document.fullscreenElement) await stage.requestFullscreen();
    else await document.exitFullscreen();
  } catch { stageCaption.textContent = "Fullscreen is not available in this browser"; }
});


const menuButton = $("menuButton");
const menuPanel = $("menuPanel");
$("closeMenuButton").addEventListener("click", () => { menuPanel.hidden = true; menuButton.setAttribute("aria-expanded", "false"); });
menuButton.addEventListener("click", () => { menuPanel.hidden = !menuPanel.hidden; menuButton.setAttribute("aria-expanded", String(!menuPanel.hidden)); });
document.querySelectorAll(".menu-item").forEach((button) => button.addEventListener("click", () => {
  $("settingsPanel").hidden = button.dataset.panel !== "settings";
  $("historyPanel").hidden = button.dataset.panel !== "history";
}));
const wakePhraseInput = $("wakePhrase");
const wakeEnabledInput = $("wakeEnabled");
try {
  wakePhraseInput.value = localStorage.getItem("shabnam-wake-phrase") || "Hello Shabnam";
  wakeEnabledInput.checked = localStorage.getItem("shabnam-wake-enabled") === "true";
} catch {}
wakePhraseInput.addEventListener("change", () => { try { localStorage.setItem("shabnam-wake-phrase", wakePhraseInput.value.trim() || "Hello Shabnam"); } catch {} });
let wakeRecognition = null;
let wakeListening = false;
const wakeStartButton = $("wakeStartButton");
const wakeStopButton = $("wakeStopButton");
function setWakeUI(active, message) {
  wakeListening = active;
  wakeStartButton.disabled = active;
  wakeStopButton.disabled = !active;
  $("voiceStatus").textContent = message;
}
function stopWakeListening() {
  if (wakeRecognition && wakeListening) {
    try { wakeRecognition.stop(); } catch {}
  }
  setWakeUI(false, "Wake phrase listening band hai.");
}
function startWakeListening() {
  if (!wakeEnabledInput.checked) {
    $("voiceStatus").textContent = "Pehle Wake phrase activation ON karo.";
    return;
  }
  if (!SpeechRecognition) {
    $("voiceStatus").textContent = "Is browser mein wake phrase speech recognition supported nahi hai.";
    return;
  }
  if (!wakeRecognition) {
    wakeRecognition = new SpeechRecognition();
    wakeRecognition.lang = "hi-IN";
    wakeRecognition.continuous = true;
    wakeRecognition.interimResults = false;
    wakeRecognition.maxAlternatives = 1;
    wakeRecognition.onstart = () => setWakeUI(true, "Wake phrase sun rahi hoon. Page khula rakho.");
    wakeRecognition.onresult = (event) => {
      const phrase = (wakePhraseInput.value.trim() || "Hello Shabnam").toLocaleLowerCase();
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const heard = event.results[i][0].transcript.trim();
        const normalized = heard.toLocaleLowerCase();
        const position = normalized.indexOf(phrase);
        if (position !== -1) {
          const command = heard.slice(position + phrase.length).replace(/^[\\s,.:;-]+/, "").trim();
          stopWakeListening();
          document.querySelector('.mode-button[data-mode="voice"]').click();
          if (command) {
            void sendMessage(command);
          } else {
            $("voiceStatus").textContent = "Shabnam activate ho gayi. Ab mic dabakar apni baat bolo.";
          }
          return;
        }
      }
    };
    wakeRecognition.onerror = (event) => {
      setWakeUI(false, "Wake listening error: " + event.error + ". Start button se dobara try karo.");
    };
    wakeRecognition.onend = () => {
      if (wakeListening) {
        setWakeUI(false, "Wake listening ruk gayi. Start button dabakar dobara chalu karo.");
      }
    };
  }
  try { wakeRecognition.start(); } catch {
    $("voiceStatus").textContent = "Wake listener pehle se start ho raha hai. Ek pal rukkar try karo.";
  }
}
wakeStartButton.addEventListener("click", startWakeListening);
wakeStopButton.addEventListener("click", stopWakeListening);
wakeEnabledInput.addEventListener("change", () => {
  try { localStorage.setItem("shabnam-wake-enabled", String(wakeEnabledInput.checked)); } catch {}
  if (!wakeEnabledInput.checked) stopWakeListening();
  else $("voiceStatus").textContent = "Wake phrase ON hai. Start Wake Listening dabakar mic permission do.";
});

document.querySelectorAll(".mode-button").forEach((button) => button.addEventListener("click", () => {
  document.querySelectorAll(".mode-button").forEach((item) => item.classList.toggle("active", item === button));
  const mode = button.dataset.mode;
  document.querySelector(".avatar-panel").classList.toggle("mode-hidden", mode !== "3d");
  $("micButton").hidden = mode === "text";
  input.placeholder = mode === "voice" ? "Voice chat ke liye mic dabao…" : "Shabnam ko message likho…";
  $("voiceStatus").textContent = mode === "voice" ? "Voice Chat: mic dabakar bolna shuru karo." : mode === "3d" ? "3D Chat active." : "Text Chat active.";
}));

const messagesEl = $("messages");
const input = $("messageInput");
const historyKey = "shabnam-ai-chat-v1";
let history = [];
let cloudHistoryLoading = false;
try {
  history = firebaseServices?.auth?.currentUser
    ? JSON.parse(localStorage.getItem(historyKey) || "[]")
    : [];
} catch { history = []; }

async function loadCloudHistory(user) {
  if (!messagesEl) return;
  if (!user || !firebaseServices?.db) {
    history = [];
    try { localStorage.removeItem(historyKey); } catch {}
    messagesEl.replaceChildren();
    return;
  }
  cloudHistoryLoading = true;
  messagesEl.replaceChildren();
  try {
    const messagesRef = collection(firebaseServices.db, "users", user.uid, "messages");
    const recentMessages = query(messagesRef, orderBy("createdAt", "desc"), limit(80));
    const snapshot = await getDocs(recentMessages);
    history = snapshot.docs.map((item) => {
      const data = item.data();
      return { role: data.role, text: data.text, at: data.createdAt?.toMillis?.() || Date.now() };
    }).filter((item) => (item.role === "user" || item.role === "assistant") && typeof item.text === "string").reverse();
    localStorage.setItem(historyKey, JSON.stringify(history));
    history.forEach((item) => addMessage(item.text, item.role, false));
    if (!history.length) {
      addMessage("Namaste! Main Shabnam hoon. 😊 Aaj main tumhari kis kaam mein madad kar sakti hoon?", "assistant", false);
    }
    $("voiceStatus").textContent = "Cloud Memory connected. Chat account mein save hoti hai.";
  } catch (error) {
    console.error("Cloud history load failed:", error);
    setAuthMessage("Login ho gaya, lekin Cloud Memory load nahi hui. Firestore Rules check karne honge.", true);
    $("voiceStatus").textContent = "Cloud Memory access nahi mila. Firestore Rules check karo.";
  } finally {
    cloudHistoryLoading = false;
  }
}

const memoriesEl = $("memoriesList");
const memoryInput = $("memoryInput");
const memoryCategory = $("memoryCategory");
let savedMemories = [];

async function loadCloudMemories(user) {
  savedMemories = [];
  if (!memoriesEl) return;
  memoriesEl.replaceChildren();
  if (!user || !firebaseServices?.db) {
    memoriesEl.textContent = "Memories dekhne ke liye login karo.";
    return;
  }
  try {
    const ref = collection(firebaseServices.db, "users", user.uid, "memories");
    const snapshot = await getDocs(query(ref, orderBy("createdAt", "desc"), limit(50)));
    savedMemories = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
      .filter((item) => typeof item.text === "string" && ["personal", "conversation", "knowledge"].includes(item.category));
    renderMemories();
  } catch (error) {
    console.error("Memory load failed:", error);
    memoriesEl.textContent = "Memory load nahi hui. Firestore Rules check karo.";
  }
}
function renderMemories() {
  if (!memoriesEl) return;
  memoriesEl.replaceChildren();
  if (!savedMemories.length) {
    memoriesEl.textContent = "Abhi koi saved memory nahi hai.";
    return;
  }
  savedMemories.forEach((memory) => {
    const item = document.createElement("div");
    item.className = "memory-item";
    const content = document.createElement("span");
    content.textContent = "[" + memory.category + "] " + memory.text;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "memory-delete";
    remove.textContent = "Delete";
    remove.addEventListener("click", async () => {
      const user = firebaseServices?.auth?.currentUser;
      if (!user) return;
      remove.disabled = true;
      try {
        await deleteDoc(doc(firebaseServices.db, "users", user.uid, "memories", memory.id));
        savedMemories = savedMemories.filter((entry) => entry.id !== memory.id);
        renderMemories();
        $("voiceStatus").textContent = "Memory delete ho gayi.";
      } catch (error) {
        console.error("Memory delete failed:", error);
        remove.disabled = false;
        $("voiceStatus").textContent = "Memory delete nahi hui.";
      }
    });
    item.append(content, remove);
    memoriesEl.append(item);
  });
}
$("saveMemoryButton").addEventListener("click", async () => {
  const user = firebaseServices?.auth?.currentUser;
  const text = memoryInput.value.trim();
  if (!user || !firebaseServices?.db) {
    $("voiceStatus").textContent = "Memory save karne ke liye pehle login karo.";
    return;
  }
  if (!text) {
    $("voiceStatus").textContent = "Pehle memory likho.";
    return;
  }
  if (text.length > 500) {
    $("voiceStatus").textContent = "Memory 500 characters se chhoti rakho.";
    return;
  }
  const button = $("saveMemoryButton");
  button.disabled = true;
  try {
    await addDoc(collection(firebaseServices.db, "users", user.uid, "memories"), {
      category: memoryCategory.value,
      text,
      createdAt: serverTimestamp()
    });
    memoryInput.value = "";
    await loadCloudMemories(user);
    $("voiceStatus").textContent = "Memory save ho gayi.";
  } catch (error) {
    console.error("Memory save failed:", error);
    $("voiceStatus").textContent = "Memory save nahi hui. Firestore Rules update karne honge.";
  } finally {
    button.disabled = false;
  }
});

async function saveCloudMessage(text, role) {
  const user = firebaseServices?.auth?.currentUser;
  if (!user || !firebaseServices?.db || cloudHistoryLoading) return;
  try {
    await addDoc(collection(firebaseServices.db, "users", user.uid, "messages"), {
      role,
      text,
      createdAt: serverTimestamp()
    });
  } catch (error) {
    console.error("Cloud message save failed:", error);
    $("voiceStatus").textContent = "Message is device par hai, Cloud Memory save nahi hui. Firestore Rules check karo.";
  }
}
function addMessage(text, role, save = true) {
  const article = document.createElement("article");
  article.className = "message " + (role === "user" ? "user-message" : "assistant-message");
  const avatarEl = document.createElement("div");
  avatarEl.className = "message-avatar";
  avatarEl.textContent = role === "user" ? "Y" : "S";
  const wrap = document.createElement("div");
  wrap.className = "bubble-wrap";
  const sender = document.createElement("span");
  sender.className = "sender";
  sender.textContent = role === "user" ? "YOU" : "SHABNAM";
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;
  const mediaMatch = text.match(/(Photo|Video) attached: (https:[/]{2}firebasestorage[.]googleapis[.]com[/][^\\s]+)/i);
  if (mediaMatch) {
    const media = document.createElement(mediaMatch[1].toLowerCase() === "video" ? "video" : "img");
    media.className = "chat-media";
    media.src = mediaMatch[2];
    if (media.tagName === "VIDEO") {
      media.controls = true;
      media.preload = "metadata";
    } else {
      media.alt = "Owner shared photo";
      media.loading = "lazy";
    }
    bubble.append(document.createElement("br"), media);
  }
  const time = document.createElement("time");
  time.textContent = new Date().toLocaleTimeString("hi-IN", {hour:"2-digit",minute:"2-digit"});
  wrap.append(sender, bubble, time);
  article.append(avatarEl, wrap);
  messagesEl.append(article);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  if (save) {
    history.push({role, text, at:Date.now()});
    history = history.slice(-80);
    try { localStorage.setItem(historyKey, JSON.stringify(history)); } catch {}
    if (signedInUser && !cloudHistoryLoading) void saveCloudMessage(text, role);
  }
}
history.forEach((item) => addMessage(item.text, item.role, false));

function setMood(mood, caption) {
  moodText.textContent = caption;
  stageCaption.textContent = mood + " mood";
}
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "hi-IN";
  utterance.rate = 0.96;
  utterance.pitch = 1.03;
  utterance.onstart = () => { stageCaption.textContent = "Shabnam bol rahi hai…"; };
  utterance.onend = () => { stageCaption.textContent = "Ready to chat"; };
  window.speechSynthesis.speak(utterance);
}
let offlineRequestCounter = 0;
const offlineRequests = new Map();
window.__shabnamOfflineResult = (requestId, success, message) => {
  const pending = offlineRequests.get(requestId);
  if (!pending) return;
  offlineRequests.delete(requestId);
  if (success) pending.resolve(String(message || ""));
  else pending.reject(new Error(String(message || "Offline Brain reply failed.")));
};
function askNativeOffline(message) {
  if (!window.ShabnamNative) return Promise.reject(new Error("Android offline brain bridge unavailable."));
  const requestId = String(++offlineRequestCounter);
  return new Promise((resolve, reject) => {
    offlineRequests.set(requestId, { resolve, reject });
    try {
      window.ShabnamNative.askOffline(message, requestId);
    } catch (error) {
      offlineRequests.delete(requestId);
      reject(error);
    }
  });
}

async function sendMessage(text) {
  const clean = text.trim();
  if (!clean && !pendingMedia) return;
  if (!ownerVerified) {
    addMessage("Pehle Owner Account se login karo.", "assistant");
    return;
  }
  if (clean.toUpperCase() === "AS63AS") {
    ownerModeActive = true;
    addMessage("Shabnam Owner Mode active hai. Owner authentication verified.", "assistant");
    $("voiceStatus").textContent = "OWNER MODE · Private session active.";
    authState.textContent = "OWNER MODE · " + (signedInUser?.email || "OWNER");
    return;
  }
  if (pendingMedia) {
    await sendMediaMessage(clean);
    return;
  }
  addMessage(clean, "user");
  input.value = "";
  input.disabled = true;
  $("micButton").disabled = true;
  setMood("Listening", "Tumhari baat sun rahi hoon.");
  stageCaption.textContent = "Shabnam soch rahi hai…";
  $("voiceStatus").textContent = "Shabnam soch rahi hai…";
  const conversation = history.slice(-13).map((item) => ({
    role: item.role,
    content: item.text
  })).filter((item) => item.role === "user" || item.role === "assistant");
  try {
    if (location.hostname.endsWith("github.io")) {
      throw new Error("AI chat GitHub Pages par nahi chal sakti. Shabnam AI ko Vercel par deploy karna baaki hai.");
    }
    const apiUrl = new URL("/api/chat", window.location.origin);
    const response = await fetch(apiUrl.toString(), {
      method: "POST",
      mode: "same-origin",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + await firebaseServices.auth.currentUser.getIdToken() },
      body: JSON.stringify({ messages: conversation, memories: savedMemories.map(({ category, text }) => ({ category, text })).slice(0, 50) })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "AI server se jawab nahi mila.");
    if (typeof data.reply !== "string" || !data.reply.trim()) {
      throw new Error("AI ka jawab khaali aaya. Dobara try karo.");
    }
    addMessage(data.reply.trim(), "assistant");
    setMood("Friendly", "Yahin hoon, baat karte hain.");
    speak(data.reply.trim());
  } catch (error) {
    const onlineError = error && error.message ? error.message : "Connection error.";
    if (window.ShabnamNative) {
      $("voiceStatus").textContent = "Internet unavailable. Shabnam ke local Core se jawab aa raha hai…";
      try {
        const offlineReply = await askNativeOffline(clean);
        addMessage(offlineReply.trim(), "assistant");
        setMood("Friendly", "Local mode · Yahin hoon.");
        $("voiceStatus").textContent = "Shabnam ke local Core se jawab mila.";
        speak(offlineReply.trim());
      } catch (offlineError) {
        addMessage("Online AI: " + onlineError + " | Offline AI: " + (offlineError.message || "not ready"), "assistant");
        setMood("Waiting", "AI connection ka intezar hai.");
        $("voiceStatus").textContent = "Shabnam ka local Core abhi jawab nahi de paaya.";
      }
    } else {
      addMessage("Abhi AI connect nahi ho paayi: " + onlineError, "assistant");
      setMood("Waiting", "AI connection ka intezar hai.");
      $("voiceStatus").textContent = onlineError;
    }
  } finally {
    input.disabled = false;
    $("micButton").disabled = !recognition;
    input.focus();
  }
}
const photoInput = $("photoInput");
const videoInput = $("videoInput");
const photoButton = $("photoButton");
const videoButton = $("videoButton");
const mediaPreview = $("mediaPreview");
const mediaPreviewName = $("mediaPreviewName");
function clearPendingMedia() {
  pendingMedia = null;
  photoInput.value = "";
  videoInput.value = "";
  mediaPreview.hidden = true;
  mediaPreviewName.textContent = "";
}
function selectMedia(file, kind) {
  if (!file) return;
  const limit = kind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
  if (file.size > limit) {
    $("voiceStatus").textContent = kind === "image" ? "Photo 15 MB se chhoti honi chahiye." : "Video 50 MB se chhoti honi chahiye.";
    return;
  }
  const allowed = kind === "image"
    ? ["image/jpeg", "image/png", "image/webp", "image/gif"]
    : ["video/mp4", "video/webm", "video/quicktime"];
  if (!allowed.includes(file.type)) {
    $("voiceStatus").textContent = "Yeh file format supported nahi hai.";
    return;
  }
  pendingMedia = { file, kind };
  mediaPreviewName.textContent = (kind === "image" ? "Photo: " : "Video: ") + file.name + " · " + (file.size / (1024 * 1024)).toFixed(1) + " MB";
  mediaPreview.hidden = false;
  $("voiceStatus").textContent = "Attachment ready. Send dabakar upload karo.";
}
photoInput.addEventListener("change", () => selectMedia(photoInput.files?.[0], "image"));
videoInput.addEventListener("change", () => selectMedia(videoInput.files?.[0], "video"));
$("removeMediaButton").addEventListener("click", clearPendingMedia);
async function sendMediaMessage(caption) {
  if (!ownerVerified || !firebaseServices?.storage || !firebaseServices?.auth?.currentUser) {
    $("voiceStatus").textContent = "Media upload ke liye Owner login aur Firebase Storage setup zaroori hai.";
    return;
  }
  const attachment = pendingMedia;
  if (!attachment) return;
  const safeCaption = caption.slice(0, 700);
  const user = firebaseServices.auth.currentUser;
  const sendButton = document.querySelector("#chatForm .send-button");
  const status = $("voiceStatus");
  sendButton.disabled = true;
  photoButton.disabled = true;
  videoButton.disabled = true;
  input.disabled = true;
  status.textContent = "Media secure storage par upload ho rahi hai…";
  try {
    const safeName = attachment.file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-90) || "attachment";
    const objectPath = "owners/" + user.uid + "/" + Date.now() + "-" + safeName;
    const objectRef = storageRef(firebaseServices.storage, objectPath);
    await uploadBytes(objectRef, attachment.file, {
      contentType: attachment.file.type,
      customMetadata: { ownerUid: user.uid, mediaKind: attachment.kind }
    });
    const url = await getDownloadURL(objectRef);
    const label = attachment.kind === "image" ? "Photo" : "Video";
    const messageText = (caption ? caption + "\n" : "") + label + " attached: " + url;
    addMessage(messageText, "user");
    clearPendingMedia();
    input.value = "";
    status.textContent = label + " upload ho gayi. Link chat history mein save hai.";
    addMessage(label + " receive ho gayi. Abhi Shabnam media ko store aur link ke roop mein share kar sakti hai; image/video ko dekhkar samajhne ki capability abhi Model Engine mein nahi hai.", "assistant");
  } catch (error) {
    console.error("Shabnam media upload failed:", error);
    status.textContent = "Upload fail hui. Firebase Storage Rules aur bucket setup check karo.";
  } finally {
    sendButton.disabled = false;
    photoButton.disabled = false;
    videoButton.disabled = false;
    input.disabled = false;
    input.focus();
  }
}
$("chatForm").addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(input.value);
});
$("clearChatButton").addEventListener("click", async () => {
  history = [];
  localStorage.removeItem(historyKey);
  messagesEl.replaceChildren();
  const user = firebaseServices?.auth?.currentUser;
  if (user && firebaseServices?.db) {
    try {
      const snapshot = await getDocs(collection(firebaseServices.db, "users", user.uid, "messages"));
      await Promise.all(snapshot.docs.map((item) => deleteDoc(item.ref)));
    } catch (error) {
      console.error("Cloud chat clear failed:", error);
      $("voiceStatus").textContent = "Device chat clear hui, lekin Cloud Memory clear nahi hui.";
    }
  }
  addMessage("Chat clear ho gayi. Saved memories safe hain.", "assistant", false);
});
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "hi-IN";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onstart = () => {
    $("micButton").classList.add("listening");
    $("voiceStatus").textContent = "Sun rahi hoon… ab bolo.";
    setMood("Listening", "Tumhari awaaz sun rahi hoon.");
  };
  recognition.onresult = (event) => {
    const spoken = event.results[0][0].transcript;
    input.value = spoken;
    $("voiceStatus").textContent = "Awaaz samajh aa gayi.";
    sendMessage(spoken);
  };
  recognition.onerror = (event) => {
    $("voiceStatus").textContent = "Voice error: " + event.error + ". Typing bhi kar sakte ho.";
  };
  recognition.onend = () => $("micButton").classList.remove("listening");
} else {
  $("voiceStatus").textContent = "Is browser mein speech recognition support nahi hai. Message type karo.";
  $("micButton").disabled = true;
  $("micButton").style.opacity = ".45";
}
$("micButton").addEventListener("click", () => {
  if (!recognition) return;
  try { recognition.start(); } catch { $("voiceStatus").textContent = "Mic pehle se active hai."; }
});


const pluginSearch = $("pluginSearch");
if (pluginSearch) {
  pluginSearch.addEventListener("input", () => {
    const term = pluginSearch.value.trim().toLowerCase();
    document.querySelectorAll("#pluginGrid .plugin-card").forEach((card) => {
      card.hidden = !card.dataset.plugin.toLowerCase().includes(term);
    });
  });
}

const githubConnectButton = $("githubConnectButton");
const githubPluginState = $("githubPluginState");
const githubPluginDetail = $("githubPluginDetail");
async function refreshGitHubPluginStatus() {
  if (!githubConnectButton || !firebaseServices?.auth?.currentUser) return;
  try {
    const response = await fetch("/api/plugins/github/status", {
      headers: { "Authorization": "Bearer " + await firebaseServices.auth.currentUser.getIdToken() },
      cache: "no-store"
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Status unavailable");
    if (data.connected) {
      githubPluginState.textContent = "Connected";
      githubPluginDetail.textContent = "@" + data.login + " · Owner-only";
      githubConnectButton.textContent = "Reconnect";
    } else {
      githubPluginState.textContent = "Not connected";
      githubPluginDetail.textContent = "Account · Secure OAuth";
      githubConnectButton.textContent = "Connect";
    }
  } catch {
    githubPluginState.textContent = "Login required";
  }
}
if (githubConnectButton) {
  githubConnectButton.addEventListener("click", async () => {
    const user = firebaseServices?.auth?.currentUser;
    if (!ownerVerified || !user) {
      githubPluginState.textContent = "Owner login required";
      return;
    }
    githubConnectButton.disabled = true;
    githubPluginState.textContent = "Opening GitHub…";
    try {
      const response = await fetch("/api/plugins/github/start", {
        method: "POST",
        headers: { "Authorization": "Bearer " + await user.getIdToken() },
        cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) {
        githubPluginState.textContent = data.message || "OAuth setup pending";
        if (Array.isArray(data.missing)) githubPluginDetail.textContent = "Vercel config: " + data.missing.join(", ");
        return;
      }
      window.location.assign(data.url);
    } catch {
      githubPluginState.textContent = "Connection could not start";
    } finally {
      githubConnectButton.disabled = false;
    }
  });
}
if (new URLSearchParams(location.search).get("plugin")?.startsWith("github-")) {
  const params = new URLSearchParams(location.search);
  const result = params.get("plugin");
  const reason = params.get("reason");
  if (githubPluginState) githubPluginState.textContent = result === "github-connected" ? "Connected" : result === "github-setup-required" ? "Setup pending" : "Connection failed";
  if (githubPluginDetail && reason) {
    const messages = {
      config: "Vercel OAuth configuration needs checking.",
      "github-denied": "GitHub authorization was cancelled or denied.",
      "state-or-cookie": "OAuth state/cookie did not match; retry from the Connect button.",
      "owner-mismatch": "Owner account does not match the active Shabnam owner record.",
      "token-exchange": "GitHub rejected the OAuth code. Check the OAuth app settings and try again.",
      "token-incorrect_client_credentials": "Client ID or Client Secret in Vercel does not match this GitHub OAuth App.",
      "token-bad_verification_code": "The one-time OAuth code expired or was already used. Start a fresh connection.",
      "token-redirect_uri_mismatch": "The callback URL in GitHub and Vercel do not match.",
      "token-application_suspended": "GitHub has suspended this OAuth application.",
      "github-profile": "GitHub account profile could not be verified.",
      "firebase-admin-config": "Firebase Admin service configuration failed.",
      "callback-server": "Callback could not save the connection; check Vercel function logs."
    };
    githubPluginDetail.textContent = messages[reason] || "GitHub connection failed. Check Vercel function logs.";
  }
  history.replaceState({}, "", location.pathname + location.hash);
}
firebaseServices?.auth?.onAuthStateChanged?.(() => refreshGitHubPluginStatus());
