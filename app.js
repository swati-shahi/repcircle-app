const WINDOWS = {
  morning: { mins: "15 min", note: "Light mobility + 1 short strength set.", steps: ["3m joint wake-up", "8m squats & push-ups", "4m stretch"] },
  slump: { mins: "10 min", note: "Afternoon reset — zero heavy lifting.", steps: ["5m brisk walk", "5m posture & neck release"] },
  night: { mins: "8 min", note: "Low-stimulus wind-down for tomorrow.", steps: ["4m hip & calf unwind", "4m slow breathing"] }
};

const KEY = "repcircle_v1_state";
const state = JSON.parse(localStorage.getItem(KEY) || "null") || {
  window: "morning",
  reps: 2,
  passesLeft: 2,
  plate: "2 rotis, dal, paneer",
  circle: [
    { name: "Rohan", state: "Proof dropped today", covered: false },
    { name: "Ananya", state: "Quiet day — eligible for cover", covered: false },
    { name: "Kabir", state: "2-day rhythm", covered: false }
  ]
};

let deferredPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  document.getElementById("install-btn").classList.remove("hidden");
});

const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
if (isStandalone) document.getElementById("install-btn").classList.add("hidden");
window.addEventListener("appinstalled", () => document.getElementById("install-btn").classList.add("hidden"));

document.getElementById("install-btn").addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  deferredPrompt = null;
});

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(window._tt);
  window._tt = setTimeout(() => el.classList.add("hidden"), 2000);
}

function save() { localStorage.setItem(KEY, JSON.stringify(state)); render(); }

function render() {
  const w = WINDOWS[state.window];
  document.getElementById("window-title").textContent = w.mins;
  document.getElementById("window-note").textContent = w.note;
  document.getElementById("block-list").innerHTML = w.steps
    .map((s, i) => `<div class="row"><span>${s}</span><span class="app-sub">0${i + 1}</span></div>`).join("");

  document.getElementById("window-chips").innerHTML = Object.keys(WINDOWS)
    .map((k) => `<button class="chip ${k === state.window ? "active" : ""}" data-win="${k}">${k}</button>`).join("");

  document.getElementById("my-reps").textContent = `${state.reps} reps`;
  document.getElementById("my-bar").style.width = `${Math.min(100, state.reps * 20)}%`;

  document.getElementById("pool-count").textContent = `${state.passesLeft} / 3 passes`;
  document.getElementById("pool-bar").style.width = `${(state.passesLeft / 3) * 100}%`;

  document.getElementById("circle-list").innerHTML = state.circle.map((m, i) => `
    <div class="row">
      <div><strong>${m.name}</strong><div class="app-sub">${m.covered ? "Covered by circle ✓" : m.state}</div></div>
      <button class="pill-btn" data-cover="${i}" ${m.covered || state.passesLeft <= 0 ? "disabled" : ""}>
        ${m.covered ? "Covered" : "Cover"}
      </button>
    </div>`).join("");

  document.getElementById("meal-summary").textContent = `Logged: ${state.plate} (general habit check-in only).`;
}

document.querySelectorAll(".dock button").forEach((b) => b.addEventListener("click", () => {
  const tab = b.dataset.tab;
  document.querySelectorAll(".dock button").forEach((x) => x.classList.toggle("active", x === b));
  ["window", "circle", "plate"].forEach((v) => document.getElementById(`view-${v}`).classList.toggle("hidden", v !== tab));
}));

document.getElementById("window-chips").addEventListener("click", (e) => {
  const win = e.target.dataset.win;
  if (win) { state.window = win; save(); }
});

document.getElementById("log-btn").addEventListener("click", () => { state.reps += 1; save(); toast("Silent proof logged"); });
document.getElementById("pass-btn").addEventListener("click", () => { state.window = "night"; save(); toast("Switched to 8-min reset"); });

document.getElementById("circle-list").addEventListener("click", (e) => {
  const idx = e.target.dataset.cover;
  if (idx !== undefined && state.passesLeft > 0 && !state.circle[idx].covered) {
    state.circle[idx].covered = true;
    state.passesLeft -= 1;
    save();
    toast(`Covered ${state.circle[idx].name}`);
  }
});

document.querySelectorAll(".preset").forEach((p) => p.addEventListener("click", () => {
  document.getElementById("meal-input").value = p.dataset.meal;
}));
document.getElementById("save-meal").addEventListener("click", () => {
  const val = document.getElementById("meal-input").value.trim();
  if (val) { state.plate = val; save(); toast("Plate note saved"); }
});

if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");
render();