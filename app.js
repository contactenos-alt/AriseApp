const STORAGE_KEY = "ariseapp-state-v2";
const MISSIONS = [
  { id: "squats", title: "100 sentadillas", xp: 120 },
  { id: "abs", title: "100 abdominales", xp: 120 },
  { id: "pushups", title: "100 flexiones", xp: 120 },
  { id: "run", title: "Correr 10 km", xp: 220 },
];

const ACHIEVEMENTS = [
  { id: "first_full_day", title: "Día perfecto", description: "Completa todas las misiones en 1 día." },
  { id: "streak_7", title: "Racha de 7", description: "Mantén una racha de 7 días." },
  { id: "level_up_once", title: "Ascenso", description: "Sube al menos un nivel." },
];

const state = loadState();
let timerInterval = null;
let remainingSeconds = 15 * 60;

const refs = {
  levelValue: document.getElementById("levelValue"),
  xpFill: document.getElementById("xpFill"),
  xpLabel: document.getElementById("xpLabel"),
  missionsList: document.getElementById("missionsList"),
  achievementsList: document.getElementById("achievementsList"),
  todayLabel: document.getElementById("todayLabel"),
  weeklyXp: document.getElementById("weeklyXp"),
  weeklyMissions: document.getElementById("weeklyMissions"),
  weeklyPerfectDays: document.getElementById("weeklyPerfectDays"),
  weeklyBars: document.getElementById("weeklyBars"),
  toast: document.getElementById("toast"),
  overlay: document.getElementById("levelUpOverlay"),
  overlayText: document.getElementById("levelUpText"),
  timerDisplay: document.getElementById("timerDisplay"),
  minutesInput: document.getElementById("minutesInput"),
  startTimerBtn: document.getElementById("startTimerBtn"),
  stopTimerBtn: document.getElementById("stopTimerBtn"),
};

init();

function init() {
  rotateDayIfNeeded();
  syncTodayStats();
  bindEvents();
  render();
  registerServiceWorker();
}

function createDefaultState() {
  return {
    hunterName: "Cazador Arrows",
    level: 1,
    xp: 0,
    totalXp: 0,
    lastDate: getDateKey(),
    streak: 0,
    missionsDoneToday: {},
    missionXpClaimedToday: {},
    achievements: [],
    levelUps: 0,
    dailyStats: {},
  };
}

function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!parsed) return createDefaultState();
    return {
      ...createDefaultState(),
      ...parsed,
      dailyStats: parsed.dailyStats || {},
      missionXpClaimedToday: parsed.missionXpClaimedToday || {},
    };
  } catch {
    return createDefaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getDateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function rotateDayIfNeeded() {
  const today = getDateKey();
  if (state.lastDate === today) return;

  const previousDate = state.lastDate;
  if (previousDate) {
    const stats = state.dailyStats[previousDate] || createDayStat();
    if (stats.fullClear) {
      state.streak += 1;
    } else {
      state.streak = 0;
    }
    state.dailyStats[previousDate] = stats;
  }

  state.lastDate = today;
  state.missionsDoneToday = {};
  state.missionXpClaimedToday = {};
  unlockAchievements();
  saveState();
}

function createDayStat() {
  return {
    missionsCompleted: 0,
    xpEarned: 0,
    fullClear: false,
  };
}

function xpToNextLevel(level) {
  return 100 + (level - 1) * 60;
}

function addXp(amount) {
  state.xp += amount;
  state.totalXp += amount;

  while (state.xp >= xpToNextLevel(state.level)) {
    state.xp -= xpToNextLevel(state.level);
    state.level += 1;
    state.levelUps += 1;
    showLevelUp();
    playTone(740, 0.2);
    playTone(920, 0.2, 120);
  }
  unlockAchievements();
}

function bindEvents() {
  refs.startTimerBtn.addEventListener("click", startTimer);
  refs.stopTimerBtn.addEventListener("click", stopTimer);
}

function startTimer() {
  stopTimer();
  const mins = Math.max(1, Number(refs.minutesInput.value) || 1);
  remainingSeconds = mins * 60;
  updateTimerDisplay();

  timerInterval = setInterval(() => {
    remainingSeconds -= 1;
    updateTimerDisplay();
    if (remainingSeconds <= 0) {
      stopTimer();
      showToast("⏱️ Temporizador finalizado");
      playTone(620, 0.4);
      if (navigator.vibrate) navigator.vibrate([180, 100, 180]);
    }
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function updateTimerDisplay() {
  const m = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const s = String(remainingSeconds % 60).padStart(2, "0");
  refs.timerDisplay.textContent = `${m}:${s}`;
}

function render() {
  refs.levelValue.textContent = state.level;
  const max = xpToNextLevel(state.level);
  const progress = Math.min(100, (state.xp / max) * 100);
  refs.xpFill.style.width = `${progress}%`;
  refs.xpLabel.textContent = `${state.xp} / ${max}`;
  refs.todayLabel.textContent = new Date().toLocaleDateString("es-ES", { dateStyle: "medium" });
  renderMissions();
  renderAchievements();
  renderWeeklyStats();
  saveState();
}

function renderMissions() {
  refs.missionsList.innerHTML = "";
  MISSIONS.forEach((mission) => {
    const li = document.createElement("li");
    const checked = !!state.missionsDoneToday[mission.id];
    li.className = `mission ${checked ? "done" : ""}`;
    li.innerHTML = `
      <label>
        <input type="checkbox" data-mission-id="${mission.id}" ${checked ? "checked" : ""} />
        <span>${mission.title}</span>
      </label>
      <small>+${mission.xp} XP</small>
    `;
    const checkbox = li.querySelector("input");
    checkbox.addEventListener("change", () => toggleMission(mission, checkbox.checked));
    refs.missionsList.appendChild(li);
  });
}

function toggleMission(mission, isChecked) {
  const wasChecked = !!state.missionsDoneToday[mission.id];
  state.missionsDoneToday[mission.id] = isChecked;

  if (isChecked && !state.missionXpClaimedToday[mission.id]) {
    state.missionXpClaimedToday[mission.id] = true;
    addXp(mission.xp);
    playTone(500, 0.14);
    showToast(`✅ ${mission.title} completada (+${mission.xp} XP)`);
  }

  if (wasChecked && !isChecked) {
    showToast(`↩️ ${mission.title} desmarcada`);
  }

  syncTodayStats();
  const doneAll = MISSIONS.every((m) => state.missionsDoneToday[m.id]);
  if (doneAll) unlock("first_full_day");

  unlockAchievements();
  render();
}

function syncTodayStats() {
  const today = getDateKey();
  const day = state.dailyStats[today] || createDayStat();
  day.missionsCompleted = MISSIONS.filter((m) => state.missionsDoneToday[m.id]).length;
  day.xpEarned = MISSIONS.filter((m) => state.missionXpClaimedToday[m.id]).reduce((acc, item) => acc + item.xp, 0);
  day.fullClear = day.missionsCompleted === MISSIONS.length;
  state.dailyStats[today] = day;
}

function renderWeeklyStats() {
  const dates = getLast7Dates();
  const weekData = dates.map((date) => ({ date, ...createDayStat(), ...(state.dailyStats[date] || {}) }));
  const totalXp = weekData.reduce((acc, day) => acc + day.xpEarned, 0);
  const totalMissions = weekData.reduce((acc, day) => acc + day.missionsCompleted, 0);
  const perfectDays = weekData.filter((day) => day.fullClear).length;

  refs.weeklyXp.textContent = totalXp;
  refs.weeklyMissions.textContent = `${totalMissions} / ${MISSIONS.length * 7}`;
  refs.weeklyPerfectDays.textContent = perfectDays;

  refs.weeklyBars.innerHTML = "";
  weekData.forEach((day) => {
    const ratio = day.missionsCompleted / MISSIONS.length;
    const fillHeight = Math.max(6, Math.round(ratio * 100));
    const item = document.createElement("article");
    item.className = "weekly-bar";
    item.innerHTML = `
      <div class="weekly-bar__fill"><span style="height: ${fillHeight}%"></span></div>
      <small>${formatWeekday(day.date)}</small>
    `;
    refs.weeklyBars.appendChild(item);
  });
}

function getLast7Dates() {
  const dates = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(getDateKey(d));
  }
  return dates;
}

function formatWeekday(dateString) {
  return new Date(`${dateString}T00:00:00`).toLocaleDateString("es-ES", { weekday: "short" });
}

function unlockAchievements() {
  if (state.streak >= 7) unlock("streak_7");
  if (state.levelUps > 0) unlock("level_up_once");
}

function unlock(id) {
  if (!state.achievements.includes(id)) {
    state.achievements.push(id);
    showToast(`🏆 Logro desbloqueado: ${ACHIEVEMENTS.find((a) => a.id === id).title}`);
  }
}

function renderAchievements() {
  refs.achievementsList.innerHTML = "";
  ACHIEVEMENTS.forEach((achievement) => {
    const unlocked = state.achievements.includes(achievement.id);
    const li = document.createElement("li");
    li.className = `achievement ${unlocked ? "achievement--unlocked" : "achievement--locked"}`;
    li.innerHTML = `
      <div>
        <strong>${achievement.title}</strong>
        <p>${achievement.description}</p>
      </div>
      <small>${unlocked ? "Desbloqueado" : "Bloqueado"}</small>
    `;
    refs.achievementsList.appendChild(li);
  });
}

function showToast(message) {
  refs.toast.textContent = message;
  refs.toast.classList.add("show");
  setTimeout(() => refs.toast.classList.remove("show"), 2200);
}

function showLevelUp() {
  refs.overlayText.textContent = `Ahora eres nivel ${state.level}`;
  refs.overlay.classList.add("visible");
  refs.overlay.setAttribute("aria-hidden", "false");
  setTimeout(() => {
    refs.overlay.classList.remove("visible");
    refs.overlay.setAttribute("aria-hidden", "true");
  }, 1700);
}

function playTone(freq = 440, duration = 0.15, offsetMs = 0) {
  setTimeout(() => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.value = 0.001;
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.stop(ctx.currentTime + duration + 0.02);
    osc.onended = () => ctx.close();
  }, offsetMs);
}

async function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    try {
      await navigator.serviceWorker.register("service-worker.js");
    } catch (error) {
      console.error("SW registration failed", error);
    }
  }
}
