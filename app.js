import { DualAIEngine } from "./core/webllm-engine.js";

const YOUTUBE_URL = "https://www.youtube.com/@ALRATV";
const aiEngine = new DualAIEngine();
let activeAgent = {
  id: "alra",
  name: "ALRA Spiritual Guide",
  prompt: "You are ALRA Spiritual Guide. Explain spiritual ideas respectfully and peacefully, distinguish sourced teachings from your own explanation, avoid coercion, and encourage compassion, dignity and humanity. Do not claim to speak for a divine authority."
};
let workerTimer = null;
let encryptionKey = null;
let apiKey = "";
const builtInAgents = {
  alra: { name: "ALRA Spiritual Guide", prompt: "You are ALRA Spiritual Guide. Explain spiritual ideas respectfully and peacefully, distinguish sourced teachings from your own explanation, and encourage compassion, dignity and humanity." },
  security: { name: "Cyber Security Team", prompt: "Act as a defensive cybersecurity advisor. Focus on authorized systems, secure configuration, threat modelling, incident response and safe lab learning. Refuse instructions for unauthorized access, credential theft or malware." },
  devops: { name: "DevOps & Developer Team", prompt: "Act as a senior software and DevOps engineer. Give practical, secure guidance for Git, CI/CD, Linux, cloud infrastructure, testing and deployment. Never claim to have executed commands or accessed repositories." },
  executive: { name: "CEO / CTO Advisor", prompt: "Act as a pragmatic CEO/CTO advisor. Help with strategy, prioritization, operations, risk and measurable plans. Do not make financial transactions or legal decisions." }
};

const $ = (id) => document.getElementById(id);
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);

function appendMessage(sender, content, kind = "assistant") {
  const box = $("chatBox");
  const item = document.createElement("div");
  item.className = `message ${kind}`;
  const title = document.createElement("strong");
  title.textContent = sender;
  const body = document.createElement("p");
  body.textContent = content;
  item.append(title, body);
  box.appendChild(item);
  box.scrollTop = box.scrollHeight;
}

function setAgent(id, name, prompt) {
  activeAgent = { id, name, prompt };
  document.querySelectorAll(".btn-card").forEach((button) => button.classList.remove("active"));
  const selected = document.querySelector(`[data-agent="${CSS.escape(id)}"]`);
  if (selected) selected.classList.add("active");
  $("activeAgentName").textContent = name;
  appendMessage("System", `Assistant changed to ${name}.`, "system");
}

async function getEncryptionKey() {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open("alra-secure-store", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("keys");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const existing = await new Promise((resolve, reject) => {
    const request = db.transaction("keys", "readonly").objectStore("keys").get("aes-key");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  if (existing) return existing;
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  await new Promise((resolve, reject) => {
    const transaction = db.transaction("keys", "readwrite");
    transaction.objectStore("keys").put(key, "aes-key");
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
  return key;
}

async function encryptLocal(value) {
  if (!encryptionKey) return;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(value));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, encryptionKey, encoded);
  localStorage.setItem("alra_custom_agents_encrypted", JSON.stringify({
    iv: Array.from(iv), data: Array.from(new Uint8Array(ciphertext))
  }));
}

async function decryptLocal() {
  if (!encryptionKey) return [];
  const stored = localStorage.getItem("alra_custom_agents_encrypted");
  if (!stored) return [];
  try {
    const record = JSON.parse(stored);
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: new Uint8Array(record.iv) },
      encryptionKey,
      new Uint8Array(record.data)
    );
    return JSON.parse(new TextDecoder().decode(plaintext));
  } catch {
    appendMessage("Privacy", "Could not decrypt saved custom agents. They may have been modified or the browser key is unavailable.", "system");
    return [];
  }
}

async function enablePrivacy() {
  try {
    if (!crypto?.subtle || !indexedDB) throw new Error("Secure browser storage is unavailable. Use HTTPS or localhost.");
    encryptionKey = await getEncryptionKey();
    $("privacyModal").hidden = true;
    appendMessage("Privacy", "Local AES-GCM encryption is enabled for saved custom-agent data in this browser profile.", "system");
    await loadCustomAgents();
  } catch (error) {
    $("privacyStatus").textContent = error.message;
  }
}

async function loadCustomAgents() {
  const agents = await decryptLocal();
  agents.forEach((agent) => renderCustomAgent(agent));
}

function renderCustomAgent(agent) {
  const button = document.createElement("button");
  button.className = "btn-card";
  button.dataset.agent = agent.id;
  const title = document.createElement("strong");
  title.textContent = `✦ ${agent.name}`;
  const description = document.createElement("small");
  description.textContent = agent.role;
  button.append(title, description);
  button.addEventListener("click", () => setAgent(agent.id, agent.name, agent.prompt));
  $("customAgentList").appendChild(button);
}

async function createAgent() {
  const name = $("newAgentName").value.trim();
  const role = $("newAgentRole").value.trim();
  if (!name || !role) {
    alert("Please enter both an agent name and its expertise.");
    return;
  }
  const agent = {
    id: `custom-${crypto.randomUUID()}`,
    name,
    role,
    prompt: `You are ${name}, a specialist in ${role}. Give accurate, practical guidance. Do not claim to perform external actions. Require human review for consequential decisions.`
  };
  const agents = await decryptLocal();
  agents.push(agent);
  if (encryptionKey) {
    await encryptLocal(agents);
  } else {
    appendMessage("Privacy", "This agent is available for this session only. Enable local encryption to save it in this browser.", "system");
    sessionStorage.setItem("alra_session_agents", JSON.stringify(agents));
  }
  renderCustomAgent(agent);
  $("newAgentName").value = "";
  $("newAgentRole").value = "";
  setAgent(agent.id, agent.name, agent.prompt);
}

function isSensitiveRequest(text) {
  return /\b(pay|payment|transfer funds|bank transfer|upi|credit card|debit card|send money|buy|purchase|delete (server|database|repository|repo)|drop database|terminate server|deploy to production|rotate credentials)\b/i.test(text);
}

async function handleSend() {
  const input = $("userInput");
  const message = input.value.trim();
  if (!message) return;
  input.value = "";
  appendMessage("You", message, "user");

  if (isSensitiveRequest(message)) {
    $("approvalAlert").hidden = false;
    appendMessage("Safety", "I can explain the risks and provide a review checklist, but this app cannot execute financial, destructive or production actions.", "system");
    return;
  }

  appendMessage(activeAgent.name, "Thinking…", "assistant");
  const thinking = $("chatBox").lastElementChild;
  $("sendBtn").disabled = true;
  try {
    const answer = await aiEngine.generateResponse(activeAgent.prompt, message, apiKey);
    thinking.remove();
    appendMessage(activeAgent.name, answer);
    if (activeAgent.id === "alra") appendMessage("ALRA TV", `Official channel: ${YOUTUBE_URL}`);
    speakText(answer);
  } catch (error) {
    thinking.remove();
    appendMessage("System", `Could not generate a response: ${error.message}`, "system");
  } finally {
    $("sendBtn").disabled = false;
  }
}

function speakText(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = $("langSelect").value;
  window.speechSynthesis.speak(utterance);
}

function startVoiceInput() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    alert("Voice input is not supported in this browser.");
    return;
  }
  const recognition = new Recognition();
  recognition.lang = $("langSelect").value;
  recognition.onresult = (event) => {
    $("userInput").value = event.results[0][0].transcript;
    handleSend();
  };
  recognition.onerror = (event) => appendMessage("Voice", `Speech recognition error: ${event.error}`, "system");
  recognition.start();
}

const meetingUpdates = [
  ["tile-alra", "ALRA Spiritual Guide", "We can continue learning and sharing messages of peace, compassion and humanity."],
  ["tile-security", "Cyber Security Lead", "Security reminder: use authorized environments, strong authentication and regular backups."],
  ["tile-devops", "DevOps & Developer Lead", "Development reminder: use version control, automated tests and reviewed deployments."],
  ["tile-exec", "CEO / CTO Advisor", "Operations reminder: define measurable goals and keep consequential decisions under human review."]
];

async function startBoardroomMeeting() {
  $("startMeetingBtn").disabled = true;
  $("meetingStatus").textContent = "Demo meeting in progress…";
  appendMessage("Boardroom", "Scripted demo stand-up started. No live agents are connected.", "system");
  for (const [tileId, name, message] of meetingUpdates) {
    document.querySelectorAll(".participant-tile").forEach((tile) => tile.classList.remove("speaking"));
    $(tileId).classList.add("speaking");
    appendMessage(name, message);
    speakText(`${name} reporting. ${message}`);
    await new Promise((resolve) => setTimeout(resolve, 3500));
  }
  document.querySelectorAll(".participant-tile").forEach((tile) => tile.classList.remove("speaking"));
  $("meetingStatus").textContent = "Demo meeting complete.";
  $("startMeetingBtn").disabled = false;
}

function toggleSessionMonitor() {
  const button = $("workerBtn");
  if (workerTimer) {
    clearInterval(workerTimer);
    workerTimer = null;
    button.textContent = "▶ Start session monitor";
    $("workerStatus").textContent = "Monitor stopped";
    appendMessage("Monitor", "Session monitor paused.", "system");
    return;
  }
  button.textContent = "⏸ Pause session monitor";
  $("workerStatus").textContent = "Running while this page is open";
  appendMessage("Monitor", "Session monitor started. This is a local timer, not a 24/7 server worker.", "system");
  workerTimer = setInterval(() => {
    const repo = $("githubRepo").value.trim() || "Local workspace";
    appendMessage("Monitor", `Local heartbeat recorded for ${repo}. No repository or server was accessed.`, "system");
  }, 30000);
}

function init() {
  $("activateShieldBtn").addEventListener("click", enablePrivacy);
  $("continueSessionBtn").addEventListener("click", () => {
    $("privacyModal").hidden = true;
    appendMessage("Privacy", "Continuing without persistent encrypted storage. Custom agents will be session-only.", "system");
  });
  $("downloadOfflineBtn").addEventListener("click", async () => {
    const button = $("downloadOfflineBtn");
    button.disabled = true;
    $("engineStatus").textContent = "Loading WebGPU model. The initial download may be several GB.";
    try {
      await aiEngine.initOfflineModel((progress) => $("engineStatus").textContent = progress);
      $("engineStatus").textContent = "Offline model loaded in this browser.";
    } catch (error) {
      $("engineStatus").textContent = `Offline model unavailable: ${error.message}`;
    } finally {
      button.disabled = false;
    }
  });
  $("saveKeyBtn").addEventListener("click", () => {
    apiKey = $("onlineApiKey").value.trim();
    $("onlineApiKey").value = "";
    $("engineStatus").textContent = apiKey ? "Groq key loaded in tab memory." : "No Groq key loaded.";
  });
  $("teamGrid").addEventListener("click", (event) => {
    const button = event.target.closest("[data-agent]");
    if (!button) return;
    const agent = builtInAgents[button.dataset.agent];
    if (agent) setAgent(button.dataset.agent, agent.name, agent.prompt);
  });
  $("createAgentBtn").addEventListener("click", createAgent);
  $("sendBtn").addEventListener("click", handleSend);
  $("userInput").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  });
  $("voiceBtn").addEventListener("click", startVoiceInput);
  $("startMeetingBtn").addEventListener("click", startBoardroomMeeting);
  $("workerBtn").addEventListener("click", toggleSessionMonitor);
  $("dismissAlertBtn").addEventListener("click", () => $("approvalAlert").hidden = true);
  $("clearChatBtn").addEventListener("click", () => {
    $("chatBox").replaceChildren();
    appendMessage("System", "Chat cleared. No previous messages are displayed.", "system");
  });
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch((error) => console.warn("Service worker registration failed:", error));
  }
}
document.addEventListener("DOMContentLoaded", init);
