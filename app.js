const STORAGE_KEY = "hush-state";
const RING_RADIUS = 104;
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

let totalSeconds = 25 * 60;
let remainingSeconds = totalSeconds;
let intervalId = null;
let running = false;

const els = {
  display: document.getElementById("time-display"),
  label: document.getElementById("phase-label"),
  ring: document.getElementById("ring-progress"),
  startBtn: document.getElementById("start-btn"),
  resetBtn: document.getElementById("reset-btn"),
  presets: document.querySelectorAll(".preset"),
};

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}

function updateRing() {
  const fraction = totalSeconds > 0 ? remainingSeconds / totalSeconds : 1;
  const offset = CIRCUMFERENCE * (1 - fraction);
  els.ring.style.strokeDasharray = CIRCUMFERENCE;
  els.ring.style.strokeDashoffset = offset;
}

function render() {
  els.display.textContent = formatTime(remainingSeconds);
  els.label.textContent = running ? "focus" : (remainingSeconds === totalSeconds ? "ready" : "paused");
  els.startBtn.textContent = running ? "Pause" : (remainingSeconds === totalSeconds ? "Start" : "Resume");
  updateRing();
  saveState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      totalSeconds, remainingSeconds, running: false,
    }));
  } catch (e) { /* ignore */ }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (typeof data.totalSeconds === "number" && data.totalSeconds > 0) {
      totalSeconds = data.totalSeconds;
      remainingSeconds = Math.min(data.remainingSeconds, totalSeconds);
      document.querySelectorAll(".preset").forEach(p => {
        p.classList.toggle("active", Number(p.dataset.minutes) * 60 === totalSeconds);
      });
    }
  } catch (e) { /* ignore */ }
}

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 660;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.65);
  } catch (e) { /* ignore */ }
}

function tick() {
  if (remainingSeconds <= 0) {
    stop();
    beep();
    return;
  }
  remainingSeconds--;
  render();
}

function start() {
  if (running) return;
  if (remainingSeconds <= 0) remainingSeconds = totalSeconds;
  running = true;
  intervalId = setInterval(tick, 1000);
  render();
}

function stop() {
  if (!running) return;
  running = false;
  clearInterval(intervalId);
  intervalId = null;
  render();
}

function reset() {
  stop();
  remainingSeconds = totalSeconds;
  render();
}

els.startBtn.addEventListener("click", () => {
  if (running) stop();
  else start();
});

els.resetBtn.addEventListener("click", reset);

els.presets.forEach(p => {
  p.addEventListener("click", () => {
    if (running) stop();
    els.presets.forEach(x => x.classList.remove("active"));
    p.classList.add("active");
    totalSeconds = Number(p.dataset.minutes) * 60;
    remainingSeconds = totalSeconds;
    render();
  });
});

document.getElementById("year").textContent = new Date().getFullYear();
loadState();
render();
