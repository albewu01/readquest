/* =====================================================================
   4. APP STATE & PERSISTENCE (+ GOOGLE SHEETS CLOUD SYNC)
   ===================================================================== */
const STORAGE_KEY = "readquest_studio_v13_state";

// Paste your deployed Google Apps Script Web App URL between the quotes below:
const CLOUD_SYNC_URL = "https://script.google.com/macros/s/AKfycbxcQx4mEMHwW1DTDBZ23-x5wKEKbMUzk8M4pw0V5MxKtfKggRo9son5l0PnCjE18Mtz/exec";

let cloudSyncStatus = CLOUD_SYNC_URL ? "Cloud Sync Ready" : "Local Mode (Add Sheet URL)";
let cloudSyncTimer = null;

function isCloudSyncEnabled() {
  return typeof CLOUD_SYNC_URL === "string" && CLOUD_SYNC_URL.trim().startsWith("https://");
}

function setCloudSyncStatus(msg) {
  cloudSyncStatus = msg;
  const el = document.getElementById("cloud-sync-status-pill");
  if (el) el.textContent = msg;
}

function buildStudentSyncPayload(stu) {
  if (!stu) return null;
  ensureStudentSafeguardFields(stu);
  return {
    id: stu.id,
    name: stu.name,
    displayName: formatFirstLastName(stu.name),
    classId: stu.classId,
    band: stu.band,
    ealMode: !!stu.ealMode,
    dyslexiaMode: !!stu.dyslexiaMode,
    l1: stu.l1 || "zh",
    completedActivities: stu.completedActivities || [],
    seenPassageTitles: stu.seenPassageTitles || [],
    activityBestScores: stu.activityBestScores || {},
    passedDailyPassage: !!stu.passedDailyPassage,
    qualityHookSubmitted: !!stu.qualityHookSubmitted,
    arcadeUnlocked: !!stu.arcadeUnlocked,
    arcadeSeen: stu.arcadeSeen || { wordle: [], wordsearch: [], hive: [], morpheme: [], connections: [], cloze: [] },
    arcadeIteration: stu.arcadeIteration || { wordle: 1, wordsearch: 1, hive: 1, morpheme: 1, connections: 1, cloze: 1 },
    questionsAnswered: stu.questionsAnswered || 0,
    questionsCorrect: stu.questionsCorrect || 0,
    hintsUsed: stu.hintsUsed || 0,
    hintsByStrategy: stu.hintsByStrategy || {},
    hintedQuestionIds: stu.hintedQuestionIds || [],
    hintlessStreak: stu.hintlessStreak || 0,
    readingMinutes: stu.readingMinutes || 15,
    streak: stu.streak || 4,
    updatedAt: Date.now()
  };
}

async function syncStudentToCloud(stu) {
  if (!isCloudSyncEnabled() || !stu) return;
  try {
    setCloudSyncStatus("☁️ Saving...");
    const payload = { action: "saveStudent", student: buildStudentSyncPayload(stu) };
    // Use text/plain to avoid CORS preflight with Google Apps Script
    await fetch(CLOUD_SYNC_URL.trim(), {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setCloudSyncStatus(`☁️ Synced ${timeStr}`);
  } catch (e) {
    setCloudSyncStatus("⚠️ Offline (Saved Locally)");
  }
}

function queueStudentCloudSync(stu) {
  if (!isCloudSyncEnabled() || !stu) return;
  clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(() => syncStudentToCloud(stu), 600);
}

async function syncWallPostToCloud(post) {
  if (!isCloudSyncEnabled() || !post) return;
  try {
    await fetch(CLOUD_SYNC_URL.trim(), {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "addWallPost", post })
    });
  } catch (e) {}
}

function applyCloudStudentProgress(remoteStu) {
  if (!remoteStu || !remoteStu.id) return;
  const localStu = state.roster.find((s) => s.id === remoteStu.id);
  if (!localStu) return;
  ensureStudentSafeguardFields(localStu);

  // Merge arrays & counters safely so progress from any iPad is preserved
  localStu.band = remoteStu.band || localStu.band;
  if (typeof remoteStu.ealMode === "boolean") localStu.ealMode = remoteStu.ealMode;
  if (typeof remoteStu.dyslexiaMode === "boolean") localStu.dyslexiaMode = remoteStu.dyslexiaMode;
  if (remoteStu.l1) localStu.l1 = remoteStu.l1;

  localStu.completedActivities = [...new Set([...(localStu.completedActivities || []), ...(remoteStu.completedActivities || [])])];
  localStu.seenPassageTitles = [...new Set([...(localStu.seenPassageTitles || []), ...(remoteStu.seenPassageTitles || [])])];
  localStu.hintedQuestionIds = [...new Set([...(localStu.hintedQuestionIds || []), ...(remoteStu.hintedQuestionIds || [])])];

  if (remoteStu.activityBestScores && typeof remoteStu.activityBestScores === "object") {
    Object.entries(remoteStu.activityBestScores).forEach(([k, v]) => {
      localStu.activityBestScores[k] = Math.max(localStu.activityBestScores[k] || 0, Number(v) || 0);
    });
  }

  if (remoteStu.arcadeSeen && typeof remoteStu.arcadeSeen === "object") {
    Object.keys(localStu.arcadeSeen).forEach((k) => {
      const rArr = Array.isArray(remoteStu.arcadeSeen[k]) ? remoteStu.arcadeSeen[k] : [];
      localStu.arcadeSeen[k] = [...new Set([...(localStu.arcadeSeen[k] || []), ...rArr])];
    });
  }

  if (remoteStu.arcadeIteration && typeof remoteStu.arcadeIteration === "object") {
    Object.keys(localStu.arcadeIteration).forEach((k) => {
      localStu.arcadeIteration[k] = Math.max(localStu.arcadeIteration[k] || 1, Number(remoteStu.arcadeIteration[k]) || 1);
    });
  }

  if (remoteStu.hintsByStrategy && typeof remoteStu.hintsByStrategy === "object") {
    localStu.hintsByStrategy = localStu.hintsByStrategy || {};
    Object.entries(remoteStu.hintsByStrategy).forEach(([k, v]) => {
      localStu.hintsByStrategy[k] = Math.max(localStu.hintsByStrategy[k] || 0, Number(v) || 0);
    });
  }

  if ((remoteStu.questionsAnswered || 0) >= (localStu.questionsAnswered || 0)) {
    localStu.questionsAnswered = remoteStu.questionsAnswered || 0;
    localStu.questionsCorrect = remoteStu.questionsCorrect || 0;
    localStu.hintlessStreak = remoteStu.hintlessStreak || 0;
  }
  localStu.hintsUsed = Math.max(localStu.hintsUsed || 0, remoteStu.hintsUsed || 0);
  localStu.readingMinutes = Math.max(localStu.readingMinutes || 15, remoteStu.readingMinutes || 15);
  localStu.passedDailyPassage = !!(localStu.passedDailyPassage || remoteStu.passedDailyPassage);
  localStu.qualityHookSubmitted = !!(localStu.qualityHookSubmitted || remoteStu.qualityHookSubmitted);
  updateStudentArcadeUnlock(localStu);
}

async function pullCloudData(studentId) {
  if (!isCloudSyncEnabled()) return;
  try {
    setCloudSyncStatus("☁️ Syncing...");
    const query = studentId
      ? `?action=pull&id=${encodeURIComponent(studentId)}`
      : "?action=pullAll";
    const res = await fetch(`${CLOUD_SYNC_URL.trim()}${query}`);
    if (!res.ok) throw new Error("Sync failed");
    const data = await res.json();
    if (!data || !data.ok) throw new Error("Bad response");

    if (data.students && typeof data.students === "object") {
      Object.values(data.students).forEach((remoteStu) => applyCloudStudentProgress(remoteStu));
    }

    if (Array.isArray(data.wallLogs) && data.wallLogs.length > 0) {
      const existingKeys = new Set(state.wallLogs.map((w) => `${w.studentName}::${w.bookTitle}::${w.hook}`));
      const merged = [...state.wallLogs];
      data.wallLogs.forEach((w) => {
        const key = `${w.studentName}::${w.bookTitle}::${w.hook}`;
        if (!existingKeys.has(key)) {
          existingKeys.add(key);
          merged.unshift(w);
        }
      });
      state.wallLogs = merged;
    }

    // Keep current student's active band in sync if promoted/adjusted on another device
    if (state.role === "student") {
      const cur = getCurrentStudent();
      if (cur) state.band = cur.band;
    }

    saveState();
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setCloudSyncStatus(`☁️ Synced ${timeStr}`);

    if (state.role === "teacher" && state.activeTab === "teacher") renderTeacherDashboard();
    else if (state.role === "student") {
      renderHeader();
      updateArcadeGateUI();
      if (state.activeTab === "hub") renderHub();
      if (state.activeTab === "log") renderLogs();
    }
  } catch (e) {
    setCloudSyncStatus("⚠️ Offline (Local Cache)");
  }
}

const INITIAL_WALL_LOGS = [
  {
    studentName: "Nathaniel Wang (4W)",
    bookTitle: "Wonder",
    section: "Beginning • Chapters 1–3 (pp. 3–14)",
    hook: "Auggie has been homeschooled his whole life, and now he has to tour Beecher Prep before starting 5th grade. How will the other kids react when they meet him for the first time?",
    mins: 20
  },
  {
    studentName: "Harvey Chan (4S)",
    bookTitle: "The Wild Robot",
    section: "Middle • Chapters 34–38 (pp. 102–118)",
    hook: "Roz has learned to speak the animals' language and is raising Brightbill the gosling as winter approaches. Can a robot and a young goose survive a freezing island storm together?",
    mins: 25
  },
  {
    studentName: "Emma Wong (4W)",
    bookTitle: "Charlotte's Web",
    section: "End • Final Chapters 20–22 (pp. 163–184)",
    hook: "At the County Fair, Charlotte weaves one final word above Wilbur's pen—no spoilers! How will Wilbur repay Charlotte's friendship when he returns to the barn?",
    mins: 20
  }
];

function loadInitialState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const freshRoster = buildInitialRoster();
    const freshIds = freshRoster.map((s) => s.id).join(",");
    const savedIds = saved && Array.isArray(saved.roster) ? saved.roster.map((s) => s.id).join(",") : "";
    if (saved && savedIds === freshIds && Array.isArray(saved.dailyAreas)) {
      // Sync expanded passage texts & 4-tier passage arrays from INITIAL_DAILY_AREAS without losing progress
      saved.dailyAreas.forEach((area) => {
        const defArea = INITIAL_DAILY_AREAS.find((a) => a.areaId === area.areaId);
        if (!defArea) return;
        if (!Array.isArray(area.approachingPassages) || area.approachingPassages.length === 0) {
          area.approachingPassages = defArea.approachingPassages || [];
        }
        if (!Array.isArray(area.stretchPassages) || area.stretchPassages.length === 0) {
          area.stretchPassages = defArea.stretchPassages;
        }
        ["approachingPassages", "standardPassages", "stretchPassages", "foundationPassages"].forEach((key) => {
          if (!Array.isArray(area[key]) || !Array.isArray(defArea[key])) return;
          area[key].forEach((p) => {
            const match = defArea[key].find((dp) => dp.title === p.title);
            if (match) {
              p.text = match.text;
              p.questions = match.questions;
            }
          });
        });
      });
      return saved;
    }
  } catch (e) {}
  return {
    role: null,
    currentStudentId: "4W01",
    band: "core-g4",
    dyslexiaMode: false,
    ealMode: false,
    l1: "zh",
    visualCluesOn: false,
    testReadyMode: false,
    activeTab: "hub",
    gamesPageOpen: false,
    navHistory: [],
    navForwardHistory: [],
    roster: buildInitialRoster(),
    dailyAreas: INITIAL_DAILY_AREAS,
    wallLogs: INITIAL_WALL_LOGS,
    activeQuest: null,
    currentQuestionIdx: 0,
    selectedOptionIdx: null,
    questionAnswered: false,
    currentAttemptCorrect: [],
    currentFirstAttemptCorrect: [],
    currentPassageUsedHint: false,
    streakBannerMsg: "",
    levelUpBannerMsg: "",
    passageGateNotice: "",
    hintRevealedForCurrent: false,
    highlightEvidence: false,
    freshPackCounter: 0,
    autoGeneratedCount: 0,
    teacherClassFilter: "ALL",
    teacherSearchFilter: "",
    teacherBandFilter: "ALL",
    teacherStrandFilter: "ALL",
    teacherStrategyFilter: "ALL",
    rosterSortKey: "name",
    rosterSortDir: "asc"
  };
}

let state = loadInitialState();

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {}
}

function resetDemoState() {
  localStorage.removeItem(STORAGE_KEY);
  state = loadInitialState();
  state.role = "teacher";
  state.activeTab = "teacher";
  saveState();
  renderAll();
  scrollToTopNow();
}

function getCurrentStudent() {
  return state.roster.find((s) => s.id === state.currentStudentId) || state.roster[0];
}

function ensureStudentSafeguardFields(stu) {
  if (!stu) return;
  if (!stu.activityBestScores || typeof stu.activityBestScores !== "object") stu.activityBestScores = {};
  if (typeof stu.passedDailyPassage !== "boolean") stu.passedDailyPassage = false;
  if (typeof stu.qualityHookSubmitted !== "boolean") stu.qualityHookSubmitted = false;
  if (typeof stu.arcadeUnlocked !== "boolean") stu.arcadeUnlocked = false;
  if (typeof stu.hintlessStreak !== "number") stu.hintlessStreak = 0;
  if (!stu.arcadeSeen || typeof stu.arcadeSeen !== "object") {
    stu.arcadeSeen = { wordle: [], wordsearch: [], hive: [], morpheme: [], connections: [], cloze: [] };
  }
  if (!stu.arcadeIteration || typeof stu.arcadeIteration !== "object") {
    stu.arcadeIteration = { wordle: 1, wordsearch: 1, hive: 1, morpheme: 1, connections: 1, cloze: 1 };
  }
}

function updateStudentArcadeUnlock(stu) {
  if (!stu) return false;
  ensureStudentSafeguardFields(stu);
  stu.arcadeUnlocked = !!(stu.passedDailyPassage && stu.qualityHookSubmitted);
  return stu.arcadeUnlocked;
}

function isArcadeUnlockedForCurrentUser() {
  if (state.role === "teacher") return true;
  const stu = getCurrentStudent();
  if (!stu) return false;
  ensureStudentSafeguardFields(stu);
  return !!stu.arcadeUnlocked;
}

function updateArcadeGateUI() {
  const fab = document.getElementById("fab-word-games");
  const hubBtn = document.getElementById("btn-hub-arcade");
  const unlocked = isArcadeUnlockedForCurrentUser();

  if (fab) {
    fab.classList.toggle("locked", !unlocked);
    fab.textContent = unlocked ? "🎮 Word Games" : "🔒 Word Games";
  }
  if (hubBtn) {
    hubBtn.textContent = unlocked ? "🎮 Open Word Games Arcade" : "🔒 Word Games Arcade";
    hubBtn.classList.toggle("btn-primary", unlocked);
    hubBtn.classList.toggle("btn-secondary", !unlocked);
  }

  const checklistBody = document.getElementById("arcade-checklist-body");
  if (checklistBody) {
    const stu = getCurrentStudent();
    ensureStudentSafeguardFields(stu);
    const step1Done = !!(stu && stu.passedDailyPassage);
    const step2Done = !!(stu && stu.qualityHookSubmitted);
    checklistBody.innerHTML = `
      <div class="arcade-check-item">
        <span>${step1Done ? "✅" : "⬜"}</span>
        <span>Finish a daily passage with <strong>at least 2 out of 3</strong> questions accurate (re-read &amp; retry if needed).</span>
      </div>
      <div class="arcade-check-item">
        <span>${step2Done ? "✅" : "⬜"}</span>
        <span>Post a quality, no-spoiler <strong>Summary or Book Hook</strong> (at least 1 full sentence) in the Reading Log.</span>
      </div>
    `;
  }
}

function handleArcadeTrigger() {
  if (isArcadeUnlockedForCurrentUser()) {
    closeArcadePopover();
    openWordGamesPage();
    return;
  }
  updateArcadeGateUI();
  const pop = document.getElementById("arcade-gate-popover");
  if (pop) pop.classList.toggle("hidden");
}

function closeArcadePopover() {
  const pop = document.getElementById("arcade-gate-popover");
  if (pop) pop.classList.add("hidden");
}

function scrollToTopNow() {
  try {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  } catch (e) {
    window.scrollTo(0, 0);
  }
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

/* =====================================================================
   5. SIGN-IN GATEWAY & NAVIGATION
   ===================================================================== */
function populateSignInGateway() {
  const sel = document.getElementById("gateway-student-select");
  if (!sel) return;
  const sorted = [...state.roster].sort((a, b) =>
    formatFirstLastName(a.name).localeCompare(formatFirstLastName(b.name))
  );
  sel.innerHTML = sorted
    .map((s) => `<option value="${s.id}">${formatFirstLastName(s.name)} (${s.classId} • ${s.qrCode})</option>`)
    .join("");
}

function signInSelectedStudent() {
  const sel = document.getElementById("gateway-student-select");
  if (!sel || !sel.value) return;
  signInAsStudent(sel.value);
}

function normalizeStudentCode(raw) {
  return (raw || "").trim().toUpperCase().replace(/^RQ-?/, "").replace(/[^A-Z0-9]/g, "");
}

function loginWithQr(rawCode) {
  const code = normalizeStudentCode(rawCode);
  const found = state.roster.find(
    (s) => normalizeStudentCode(s.qrCode) === code || normalizeStudentCode(s.id) === code
  );
  const msgEl = document.getElementById("gateway-student-msg");
  if (!found) {
    if (msgEl) msgEl.textContent = `Code "${rawCode}" not found. Try e.g. 4W01 or 4S01.`;
    return;
  }
  if (msgEl) msgEl.textContent = "";
  signInAsStudent(found.id);
}

function signInAsStudent(studentId) {
  const stu = state.roster.find((s) => s.id === studentId);
  if (!stu) return;
  ensureStudentSafeguardFields(stu);
  state.role = "student";
  state.currentStudentId = stu.id;
  state.band = stu.band;
  state.ealMode = stu.band === "eal-foundation" ? true : !!stu.ealMode;
  state.visualCluesOn = stu.band === "eal-foundation";
  state.dyslexiaMode = !!stu.dyslexiaMode;
  state.l1 = stu.l1 || "zh";
  state.activeTab = "hub";
  state.activeQuest = null;
  state.gamesPageOpen = false;
  state.navHistory = [];
  state.navForwardHistory = [];
  closeArcadePopover();
  saveState();
  renderAll();
  scrollToTopNow();
  pullCloudData(stu.id);
}

function signInAsTeacher(passcode) {
  const msgEl = document.getElementById("gateway-teacher-msg");
  const clean = (passcode || "").trim().toUpperCase();
  if (clean && clean !== "4W-TEACH" && clean !== "4WTEACH" && clean !== "TEACHER") {
    if (msgEl) msgEl.textContent = "Incorrect passcode. Use 4W-TEACH or Quick Demo Sign-In.";
    return;
  }
  if (msgEl) msgEl.textContent = "";
  state.role = "teacher";
  state.activeTab = "teacher";
  state.gamesPageOpen = false;
  state.navHistory = [];
  state.navForwardHistory = [];
  closeArcadePopover();
  saveState();
  renderAll();
  scrollToTopNow();
  pullCloudData(null);
}

function signOutUser() {
  stopReadAloud();
  state.role = null;
  state.activeQuest = null;
  state.gamesPageOpen = false;
  state.navHistory = [];
  state.navForwardHistory = [];
  closeArcadePopover();
  saveState();
  renderAll();
  scrollToTopNow();
}

function updateBackButtonVisibility() {
  const backBtn = document.getElementById("btn-nav-back");
  if (backBtn) {
    backBtn.classList.toggle("hidden", !Array.isArray(state.navHistory) || state.navHistory.length === 0);
  }
  const fwdBtn = document.getElementById("btn-nav-forward");
  if (fwdBtn) {
    fwdBtn.classList.toggle("hidden", !Array.isArray(state.navForwardHistory) || state.navForwardHistory.length === 0);
  }
}

function navigateBack() {
  if (!Array.isArray(state.navHistory) || state.navHistory.length === 0) return;
  if (!Array.isArray(state.navForwardHistory)) state.navForwardHistory = [];
  state.navForwardHistory.push({ activeTab: state.activeTab, gamesPageOpen: state.gamesPageOpen });
  const prev = state.navHistory.pop();
  if (!prev) return;
  state.gamesPageOpen = !!prev.gamesPageOpen;
  document.getElementById("word-games-page").classList.toggle("hidden", !state.gamesPageOpen);
  document.getElementById("active-workspace").classList.toggle("hidden", state.gamesPageOpen);
  if (!state.gamesPageOpen) {
    switchTab(prev.activeTab || "hub", true);
  } else {
    updateBackButtonVisibility();
    saveState();
  }
  scrollToTopNow();
}

function navigateForward() {
  if (!Array.isArray(state.navForwardHistory) || state.navForwardHistory.length === 0) return;
  if (!Array.isArray(state.navHistory)) state.navHistory = [];
  state.navHistory.push({ activeTab: state.activeTab, gamesPageOpen: state.gamesPageOpen });
  const next = state.navForwardHistory.pop();
  if (!next) return;
  state.gamesPageOpen = !!next.gamesPageOpen;
  document.getElementById("word-games-page").classList.toggle("hidden", !state.gamesPageOpen);
  document.getElementById("active-workspace").classList.toggle("hidden", state.gamesPageOpen);
  if (!state.gamesPageOpen) {
    switchTab(next.activeTab || "hub", true);
  } else {
    updateBackButtonVisibility();
    saveState();
  }
  scrollToTopNow();
}

function switchTab(tabName, skipHistory) {
  if (tabName !== "lab") stopReadAloud();
  if (!skipHistory && state.activeTab && state.activeTab !== tabName) {
    if (!Array.isArray(state.navHistory)) state.navHistory = [];
    state.navHistory.push({ activeTab: state.activeTab, gamesPageOpen: state.gamesPageOpen });
    state.navForwardHistory = [];
  }
  state.activeTab = tabName;
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`);
  });
  if (tabName === "hub") renderHub();
  if (tabName === "lab") renderLab();
  if (tabName === "log") {
    renderBookHookGuide();
    renderLogs();
  }
  if (tabName === "teacher") renderTeacherDashboard();
  updateBackButtonVisibility();
  saveState();
  scrollToTopNow();
}

/* =====================================================================
   6. ACCESSIBILITY, BAND & GRADUAL RELEASE CONTROLS
   ===================================================================== */
function changeBand(newBand) {
  stopReadAloud();
  state.band = newBand;
  state.activeQuest = null;
  if (newBand === "eal-foundation") {
    state.ealMode = true;
    state.visualCluesOn = true;
    if (!state.l1) state.l1 = "zh";
  } else {
    state.visualCluesOn = false;
  }
  saveState();
  renderAll();
}

function toggleVisualClues() {
  if (state.testReadyMode || state.band === "stretch-g4") return;
  state.visualCluesOn = !state.visualCluesOn;
  saveState();
  renderLab();
}

function toggleTestReadyMode() {
  state.testReadyMode = !state.testReadyMode;
  saveState();
  renderAll();
}

function shouldShowInlineEmojiClues() {
  if (state.testReadyMode) return false;
  if (state.band === "stretch-g4") return false;
  if (state.band === "eal-foundation") return state.visualCluesOn !== false;
  if (state.band === "approaching-g4" || state.band === "core-g4") return !!state.visualCluesOn;
  return false;
}

function stripLeadingEmoji(text) {
  return (text || "").replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]+\s*/u, "");
}

function toggleDyslexia() {
  state.dyslexiaMode = !state.dyslexiaMode;
  if (state.role === "student") {
    const stu = getCurrentStudent();
    if (stu) stu.dyslexiaMode = state.dyslexiaMode;
  }
  saveState();
  renderAll();
}

function toggleEal() {
  state.ealMode = !state.ealMode;
  if (state.role === "student") {
    const stu = getCurrentStudent();
    if (stu) stu.ealMode = state.ealMode;
  }
  saveState();
  renderAll();
}

function changeL1(lang) {
  state.l1 = lang;
  if (state.role === "student") {
    const stu = getCurrentStudent();
    if (stu) stu.l1 = lang;
  }
  saveState();
  renderAll();
}

/* =====================================================================
   7. TODAY'S READING PLAN (4-TIER PROGRESSIVE, PRIORITY-ORDERED, ZERO REPEATS)
   ===================================================================== */
function getStudentAreaPool(area, bandOrFoundation) {
  if (bandOrFoundation === true || bandOrFoundation === "eal-foundation") {
    return area.foundationPassages && area.foundationPassages.length > 0
      ? area.foundationPassages
      : area.standardPassages;
  }
  if (bandOrFoundation === "approaching-g4") {
    return area.approachingPassages && area.approachingPassages.length > 0
      ? area.approachingPassages
      : area.standardPassages;
  }
  if (bandOrFoundation === "stretch-g4") {
    return area.stretchPassages && area.stretchPassages.length > 0
      ? area.stretchPassages
      : area.standardPassages;
  }
  return area.standardPassages;
}

function getDifficultyBadgeLabel(diff) {
  if (diff === 3) return "Lvl 3 • Challenge";
  if (diff === 2) return "Lvl 2 • Mid";
  return "Lvl 1 • Entry";
}

function getOrderedDailyActivities() {
  const stu = getCurrentStudent();
  const activeBand = state.band || (stu ? stu.band : "core-g4");
  const seenSet = new Set(stu ? stu.seenPassageTitles || [] : []);

  const strandScoreMap = {
    "Informational Text": stu ? stu.info : 200,
    "Literature": stu ? stu.lit : 200,
    "Vocabulary Use & Functions": stu ? stu.vocab : 200
  };

  const rankedAreas = [...state.dailyAreas].sort((a, b) => {
    const aIsPriority = stu && a.strand === stu.priorityStrand ? 0 : 1;
    const bIsPriority = stu && b.strand === stu.priorityStrand ? 0 : 1;
    if (aIsPriority !== bIsPriority) return aIsPriority - bIsPriority;
    return (strandScoreMap[a.strand] || 200) - (strandScoreMap[b.strand] || 200);
  });

  const cards = rankedAreas.map((area, idx) => {
    ensureUnseenPassageForStudent(area, activeBand, seenSet);
    const pool = getStudentAreaPool(area, activeBand);
    const unseen = pool
      .filter((p) => !seenSet.has(p.title))
      .sort((a, b) => (a.difficulty || 1) - (b.difficulty || 1));
    const chosenPassage = unseen.length > 0 ? unseen[0] : null;
    const poolExhausted = unseen.length === 0;
    const isCompleted = stu ? (stu.completedActivities || []).includes(area.areaId) : false;

    return {
      kind: "passage",
      orderNum: idx + 1,
      priorityTag: idx === 0 ? "⭐ #1 Top Need" : idx === 1 ? "🎯 #2 Next Focus" : `Step ${idx + 1}`,
      areaId: area.areaId,
      areaTitle: area.areaTitle,
      typeClass: area.typeClass,
      badgeClass: area.badgeClass,
      strand: area.strand,
      passage: chosenPassage,
      unseenCount: unseen.length,
      totalCount: pool.length,
      poolExhausted,
      isCompleted
    };
  });

  const logCompleted = stu ? (stu.completedActivities || []).includes("daily-reading-log") : false;
  cards.push({
    kind: "readinglog",
    orderNum: 5,
    priorityTag: "Step 5 • Final Step",
    areaId: "daily-reading-log",
    areaTitle: "Daily Reading Log & Book Hook",
    typeClass: "type-readinglog",
    badgeClass: "readinglog",
    isCompleted: logCompleted
  });

  return cards;
}

function dismissLevelUpBanner() {
  state.levelUpBannerMsg = "";
  saveState();
  renderHub();
}

function renderHub() {
  const grid = document.getElementById("daily-plan-grid");
  const pill = document.getElementById("daily-progress-pill");
  const lvlBanner = document.getElementById("level-up-banner");
  const lvlText = document.getElementById("level-up-banner-text");
  if (!grid) return;

  if (lvlBanner && lvlText) {
    if (state.levelUpBannerMsg) {
      lvlBanner.classList.remove("hidden");
      lvlText.textContent = state.levelUpBannerMsg;
    } else {
      lvlBanner.classList.add("hidden");
    }
  }

  const cards = getOrderedDailyActivities();
  const doneCount = cards.filter((c) => c.isCompleted).length;
  if (pill) pill.textContent = `${doneCount} / ${cards.length} Completed`;

  grid.innerHTML = cards
    .map((c) => {
      if (c.kind === "readinglog") {
        return `
          <div class="daily-card ${c.typeClass} ${c.isCompleted ? "completed" : ""}">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px;">
                <span class="type-badge ${c.badgeClass}">✍️ Reading Log</span>
                <span class="pill amber">${c.isCompleted ? "✅ Done" : c.priorityTag}</span>
              </div>
              <h3 style="margin:0 0 6px; font-size:1.08rem;">5. Post a Quick Summary or Book Hook</h3>
              <p style="margin:0; font-size:0.88rem; color:#78350f;">
                Log the pages or chapter you read today—share a 1–2 sentence summary or spoiler-free hook!
              </p>
            </div>
            <button class="btn btn-amber" onclick="switchTab('log')">
              ${c.isCompleted ? "✅ View Reading Wall" : "✍️ Complete Reading Log →"}
            </button>
          </div>
        `;
      }

      if (c.poolExhausted || !c.passage) {
        return `
          <div class="daily-card ${c.typeClass} completed">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px; flex-wrap:wrap;">
                <span class="type-badge ${c.badgeClass}">${c.areaTitle}</span>
                <span class="pill green">🏆 All Completed</span>
              </div>
              <h3 style="margin:0 0 4px; font-size:1.06rem;">${c.orderNum}. Every Passage Completed!</h3>
              <p style="margin:0; font-size:0.85rem; color:var(--muted);">
                You finished all ${c.totalCount} passages in this strand with zero repeats.
              </p>
            </div>
            <button class="btn btn-secondary" disabled style="opacity:0.75; cursor:default;">
              ✅ All Passages Completed
            </button>
          </div>
        `;
      }

      const displayTitle = state.testReadyMode ? stripLeadingEmoji(c.passage.title) : c.passage.title;
      const diffTag = getDifficultyBadgeLabel(c.passage.difficulty || 1);
      return `
        <div class="daily-card ${c.typeClass} ${c.isCompleted ? "completed" : ""}">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px; flex-wrap:wrap;">
              <span class="type-badge ${c.badgeClass}">${c.areaTitle}</span>
              <span class="pill ${c.isCompleted ? "green" : "blue"}">${c.isCompleted ? "✅ Done" : c.priorityTag}</span>
            </div>
            <h3 style="margin:0 0 4px; font-size:1.06rem;">${c.orderNum}. ${displayTitle}</h3>
            <p style="margin:0; font-size:0.85rem; color:var(--muted);">${c.passage.skill} • <strong>${diffTag}</strong> • ${c.unseenCount} new left</p>
          </div>
          <button class="btn ${c.isCompleted ? "btn-secondary" : "btn-primary"}" onclick="openDailyActivity('${c.areaId}')">
            ${c.isCompleted ? "✨ Next New Passage →" : `Start Step ${c.orderNum} →`}
          </button>
        </div>
      `;
    })
    .join("");
}

function prepareShuffledPassage(passage) {
  if (!passage || !Array.isArray(passage.questions)) return passage;
  return {
    ...passage,
    questions: passage.questions.map((q) => {
      if (!q || !Array.isArray(q.options) || q.options.length < 2) return q;
      const tagged = q.options.map((opt, idx) => ({
        text: opt,
        isCorrect: idx === q.answer
      }));
      for (let i = tagged.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
      }
      return {
        ...q,
        options: tagged.map((t) => t.text),
        answer: tagged.findIndex((t) => t.isCorrect)
      };
    })
  };
}

function openDailyActivity(areaId) {
  const stu = getCurrentStudent();
  const seenSet = new Set(stu ? stu.seenPassageTitles || [] : []);
  const cards = getOrderedDailyActivities();
  const target = cards.find((c) => c.areaId === areaId && c.kind === "passage");
  if (!target || target.poolExhausted || !target.passage) return;
  if (seenSet.has(target.passage.title)) return;

  state.activeQuest = {
    areaId: target.areaId,
    strand: target.strand,
    passage: prepareShuffledPassage(target.passage)
  };
  state.currentQuestionIdx = 0;
  state.selectedOptionIdx = null;
  state.questionAnswered = false;
  state.currentAttemptCorrect = Array(target.passage.questions.length).fill(null);
  state.currentFirstAttemptCorrect = Array(target.passage.questions.length).fill(null);
  state.currentPassageUsedHint = false;
  state.streakBannerMsg = "";
  state.passageGateNotice = "";
  state.hintRevealedForCurrent = false;
  state.highlightEvidence = false;
  const dictBox = document.getElementById("dict-result-box");
  if (dictBox) dictBox.innerHTML = "";
  const dictInput = document.getElementById("dict-search-input");
  if (dictInput) dictInput.value = "";
  switchTab("lab");
}

/* =====================================================================
   8. ACTIVE PASSAGE, PLAY/PAUSE READ ALOUD & STRATEGY HINTS
   ===================================================================== */
function renderLab() {
  const stu = getCurrentStudent();
  const seenSet = new Set(stu ? stu.seenPassageTitles || [] : []);

  if (state.activeQuest && state.activeQuest.passage && seenSet.has(state.activeQuest.passage.title)) {
    state.activeQuest = null;
  }

  if (!state.activeQuest) {
    const firstCard = getOrderedDailyActivities().find(
      (c) => c.kind === "passage" && !c.poolExhausted && c.passage && !seenSet.has(c.passage.title)
    );
    if (firstCard) {
      state.activeQuest = {
        areaId: firstCard.areaId,
        strand: firstCard.strand,
        passage: prepareShuffledPassage(firstCard.passage)
      };
      state.currentQuestionIdx = 0;
      state.selectedOptionIdx = null;
      state.questionAnswered = false;
      state.currentAttemptCorrect = Array(firstCard.passage.questions.length).fill(null);
      state.currentFirstAttemptCorrect = Array(firstCard.passage.questions.length).fill(null);
      state.currentPassageUsedHint = false;
      state.streakBannerMsg = "";
      state.passageGateNotice = "";
      state.hintRevealedForCurrent = false;
    }
  }

  if (!state.activeQuest) {
    document.getElementById("quest-strand-badge").textContent = "All Strands Completed";
    document.getElementById("quest-title").textContent = "🏆 You Completed Every Available Passage!";
    document.getElementById("passage-container").innerHTML =
      `<p style="margin:0;">Awesome work! You have completed every reading passage currently in your level pool without repeating any text. Head to the <strong>Reading Log</strong> or <strong>Word Games Arcade</strong>!</p>`;
    const ealPanel = document.getElementById("eal-anchor-panel");
    if (ealPanel) {
      ealPanel.classList.add("hidden");
      ealPanel.innerHTML = "";
    }
    document.getElementById("question-counter").textContent = "Done ✅";
    document.getElementById("question-stem").textContent = "No unseen questions remaining right now.";
    document.getElementById("options-container").innerHTML = "";
    document.getElementById("feedback-box").classList.add("hidden");
    document.getElementById("strategy-hint-box").classList.add("hidden");
    const hintBtn = document.getElementById("btn-strategy-hint");
    if (hintBtn) hintBtn.disabled = true;
    document.getElementById("btn-prev-q").disabled = true;
    document.getElementById("btn-next-q").disabled = true;
    return;
  }

  document.getElementById("btn-next-q").disabled = false;
  const p = state.activeQuest.passage;
  const showEmojiClues = shouldShowInlineEmojiClues();

  document.getElementById("quest-strand-badge").textContent = state.activeQuest.strand;
  document.getElementById("quest-title").textContent = state.testReadyMode ? stripLeadingEmoji(p.title) : p.title;

  const testReadyBadge = document.getElementById("student-test-ready-badge");
  if (testReadyBadge) {
    testReadyBadge.classList.toggle("hidden", !state.testReadyMode);
  }

  const visualBtn = document.getElementById("btn-visual-clues");
  if (visualBtn) {
    const showToggle = !state.testReadyMode && (state.band === "approaching-g4" || state.band === "core-g4");
    visualBtn.classList.toggle("hidden", !showToggle);
    visualBtn.classList.toggle("active", !!state.visualCluesOn);
    visualBtn.textContent = state.visualCluesOn ? "🖼️ Visual Clues: ON" : "🖼️ Visual Clues";
  }

  const ealPanel = document.getElementById("eal-anchor-panel");
  if (ealPanel) {
    if (state.ealMode) {
      const lang = state.l1 || "zh";
      const l1Text =
        (p.l1 && p.l1[lang]) ||
        (p.l1 && p.l1.zh) ||
        "阅读提示：点击文章中的任意单词查看词义和词根拆分。";
      const cuesHtml =
        showEmojiClues && p.visualCues
          ? `<div style="font-weight:800; color:#065f46; margin-bottom:4px;">🎬 Story Steps: ${p.visualCues}</div>`
          : "";
      const glossHtml =
        p.glosses && p.glosses.length
          ? `<div style="margin-top:6px; display:flex; gap:6px; flex-wrap:wrap;">${p.glosses
              .map((g) => `<span class="pill green">${g}</span>`)
              .join("")}</div>`
          : "";
      ealPanel.classList.remove("hidden");
      ealPanel.innerHTML = `
        ${cuesHtml}
        <div style="font-size:0.93rem; color:#064e3b;"><strong>🌐 L1 Support:</strong> ${l1Text}</div>
        ${glossHtml}
      `;
    } else {
      ealPanel.classList.add("hidden");
      ealPanel.innerHTML = "";
    }
  }

  const evidenceSet = new Set((p.evidenceWords || []).map((w) => w.toLowerCase()));
  const usedEmojis = new Set();
  const paragraphs = (p.text || "").split(/\n\n+/);
  document.getElementById("passage-container").innerHTML = paragraphs
    .map((para, pIdx) => {
      const tokens = para.split(/(\s+)/);
      const inner = tokens
        .map((tok) => {
          if (/^\s+$/.test(tok)) return tok;
          const clean = tok.toLowerCase().replace(/[^a-z]/g, "");
          const isEvidence = state.highlightEvidence && clean && evidenceSet.has(clean);
          const safeWord = clean.replace(/'/g, "");
          let emojiHtml = "";
          if (showEmojiClues && clean && INLINE_EMOJI_CLUES[clean] && !usedEmojis.has(clean)) {
            usedEmojis.add(clean);
            emojiHtml = `<span class="inline-emoji-clue" aria-hidden="true">${INLINE_EMOJI_CLUES[clean]}</span>`;
          }
          return `<span class="word-token ${isEvidence ? "highlighted-evidence" : ""}" onclick="lookupDictionaryWord('${safeWord}')">${tok}${emojiHtml}</span>`;
        })
        .join("");
      const isReadingThis = ttsState.active && ttsState.currentIdx === pIdx;
      const btnIcon = isReadingThis && !ttsState.paused ? "⏸️" : "▶️";
      return `<div class="passage-para-row ${isReadingThis ? "reading-active" : ""}" data-para-idx="${pIdx}">
        <button class="para-play-btn" title="Read from Paragraph ${pIdx + 1}" aria-label="Read from Paragraph ${pIdx + 1}" onclick="readFromParagraph(${pIdx})">${btnIcon}</button>
        <p>${inner}</p>
      </div>`;
    })
    .join("");

  updateReadAloudUI();

  const chipsEl = document.getElementById("dict-quick-chips");
  if (chipsEl) {
    const sampleWords = (p.evidenceWords || []).slice(0, 5);
    chipsEl.innerHTML = sampleWords
      .map(
        (w) =>
          `<button class="btn btn-secondary btn-sm" style="border-radius:999px;" onclick="lookupDictionaryWord('${w}')">${w}</button>`
      )
      .join("");
    if (sampleWords.length > 0 && !document.getElementById("dict-result-box").innerHTML.trim()) {
      lookupDictionaryWord(sampleWords[0]);
    }
  }

  renderActiveQuestion();
}

const ttsState = { active: false, paused: false, paragraphs: [], currentIdx: 0, token: 0 };

function updateReadAloudUI() {
  const btn = document.getElementById("btn-read-aloud");
  const stopBtn = document.getElementById("btn-read-stop");
  if (btn) {
    if (!ttsState.active) {
      btn.textContent = "🔊 Read Aloud";
      btn.classList.remove("btn-primary");
      btn.classList.add("btn-secondary");
    } else if (ttsState.paused) {
      btn.textContent = "▶️ Resume";
      btn.classList.add("btn-primary");
      btn.classList.remove("btn-secondary");
    } else {
      btn.textContent = "⏸️ Pause";
      btn.classList.add("btn-primary");
      btn.classList.remove("btn-secondary");
    }
  }
  if (stopBtn) {
    stopBtn.classList.toggle("hidden", !ttsState.active);
  }
  document.querySelectorAll(".passage-para-row").forEach((row) => {
    const idx = parseInt(row.dataset.paraIdx, 10);
    const isCurrent = ttsState.active && idx === ttsState.currentIdx;
    row.classList.toggle("reading-active", isCurrent);
    const pBtn = row.querySelector(".para-play-btn");
    if (pBtn) pBtn.textContent = isCurrent && !ttsState.paused ? "⏸️" : "▶️";
  });
}

function speakParagraphAt(idx, runToken) {
  if (!("speechSynthesis" in window)) return;
  if (runToken !== ttsState.token || !ttsState.active || ttsState.paused) return;
  if (idx >= ttsState.paragraphs.length) {
    stopReadAloud();
    return;
  }
  ttsState.currentIdx = idx;
  updateReadAloudUI();

  const utter = new SpeechSynthesisUtterance(ttsState.paragraphs[idx]);
  utter.rate = state.band === "eal-foundation" ? 0.85 : 0.95;
  utter.onend = () => {
    if (runToken === ttsState.token && ttsState.active && !ttsState.paused) {
      speakParagraphAt(idx + 1, runToken);
    }
  };
  utter.onerror = () => {
    if (runToken === ttsState.token && ttsState.active && !ttsState.paused) {
      stopReadAloud();
    }
  };
  window.speechSynthesis.speak(utter);
}

function toggleReadAloud() {
  if (!state.activeQuest || !("speechSynthesis" in window)) return;
  if (!ttsState.active) {
    readFromParagraph(0);
    return;
  }
  if (ttsState.paused) {
    ttsState.paused = false;
    ttsState.token += 1;
    window.speechSynthesis.cancel();
    speakParagraphAt(ttsState.currentIdx, ttsState.token);
  } else {
    ttsState.paused = true;
    ttsState.token += 1;
    window.speechSynthesis.cancel();
    updateReadAloudUI();
  }
}

function readFromParagraph(startIdx) {
  if (!state.activeQuest || !("speechSynthesis" in window)) return;
  if (ttsState.active && !ttsState.paused && ttsState.currentIdx === startIdx) {
    toggleReadAloud();
    return;
  }
  ttsState.paragraphs = (state.activeQuest.passage.text || "").split(/\n\n+/).filter((p) => p.trim());
  if (!ttsState.paragraphs.length) return;
  ttsState.active = true;
  ttsState.paused = false;
  ttsState.currentIdx = Math.max(0, Math.min(startIdx, ttsState.paragraphs.length - 1));
  ttsState.token += 1;
  window.speechSynthesis.cancel();
  speakParagraphAt(ttsState.currentIdx, ttsState.token);
}

function stopReadAloud() {
  ttsState.active = false;
  ttsState.paused = false;
  ttsState.currentIdx = 0;
  ttsState.token += 1;
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  updateReadAloudUI();
}

function pronounceWord(word) {
  if (!word || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(word);
  utter.rate = state.band === "eal-foundation" ? 0.78 : 0.88;
  window.speechSynthesis.speak(utter);
}

function readActiveQuestionAloud() {
  if (!state.activeQuest || !state.activeQuest.passage || !("speechSynthesis" in window)) return;
  const q = state.activeQuest.passage.questions[state.currentQuestionIdx];
  if (!q) return;
  stopReadAloud();
  const letters = ["A", "B", "C", "D"];
  const choicesText = (q.options || [])
    .map((opt, idx) => `Option ${letters[idx]}: ${opt}`)
    .join(". ");
  const fullText = `${q.stem}. ${choicesText}`;
  const utter = new SpeechSynthesisUtterance(fullText);
  utter.rate = state.band === "eal-foundation" ? 0.82 : 0.92;
  window.speechSynthesis.speak(utter);
}

function toggleEvidenceHighlight() {
  state.highlightEvidence = !state.highlightEvidence;
  renderLab();
}

function getCurrentQuestionKey() {
  if (!state.activeQuest || !state.activeQuest.passage) return "";
  return `${state.activeQuest.passage.title}::q${state.currentQuestionIdx}`;
}

function revealStrategyHint() {
  if (!state.activeQuest) return;
  const p = state.activeQuest.passage;
  const q = p.questions[state.currentQuestionIdx];
  const hintObj = getQuestionStrategyHint(q, state.activeQuest.strand);
  const qKey = getCurrentQuestionKey();

  state.hintRevealedForCurrent = true;
  state.currentPassageUsedHint = true;

  const stu = getCurrentStudent();
  if (stu) {
    ensureStudentSafeguardFields(stu);
    if (!Array.isArray(stu.hintedQuestionIds)) stu.hintedQuestionIds = [];
    if (!stu.hintsByStrategy || typeof stu.hintsByStrategy !== "object") stu.hintsByStrategy = {};

    if (!stu.hintedQuestionIds.includes(qKey)) {
      stu.hintedQuestionIds.push(qKey);
      stu.hintsUsed = (stu.hintsUsed || 0) + 1;
      const stratName = hintObj.strategy;
      stu.hintsByStrategy[stratName] = (stu.hintsByStrategy[stratName] || 0) + 1;
    }

    if (stu.hintlessStreak > 0) {
      stu.hintlessStreak = 0;
      state.streakBannerMsg = "Streak reset—using strategies is how we grow!";
    }
  }

  saveState();
  queueStudentCloudSync(stu);
  renderHeader();
  renderActiveQuestion();
}

function renderActiveQuestion() {
  if (!state.activeQuest || !state.activeQuest.passage) return;
  const p = state.activeQuest.passage;
  const q = p.questions[state.currentQuestionIdx];
  if (!q) return;

  document.getElementById("question-counter").textContent = `Question ${state.currentQuestionIdx + 1} of ${p.questions.length}`;
  const stemEl = document.getElementById("question-stem");
  if (stemEl) {
    const stemTokens = (q.stem || "").split(/(\s+)/);
    const clickableStem = stemTokens
      .map((tok) => {
        if (/^\s+$/.test(tok)) return tok;
        const clean = tok.toLowerCase().replace(/[^a-z]/g, "");
        if (!clean) return tok;
        return `<span class="word-token" title="Tap to look up '${clean}'" onclick="lookupDictionaryWord('${clean}')">${tok}</span>`;
      })
      .join("");
    stemEl.innerHTML = `<div style="display:flex; align-items:flex-start; justify-content:space-between; gap:10px; flex-wrap:wrap;">
      <span style="flex:1;">${clickableStem}</span>
      <button class="btn btn-secondary btn-sm" style="flex-shrink:0;" onclick="readActiveQuestionAloud()" aria-label="Read question aloud">🔊 Read Question</button>
    </div>`;
  }

  const hintObj = getQuestionStrategyHint(q, state.activeQuest.strand);
  const qKey = getCurrentQuestionKey();
  const stu = getCurrentStudent();
  const alreadyUsedHint = !!(
    state.hintRevealedForCurrent ||
    (stu && Array.isArray(stu.hintedQuestionIds) && stu.hintedQuestionIds.includes(qKey))
  );

  const hintBtn = document.getElementById("btn-strategy-hint");
  const hintBox = document.getElementById("strategy-hint-box");
  const missedThisQuestion =
    state.questionAnswered && state.selectedOptionIdx !== null && state.selectedOptionIdx !== q.answer;

  if (hintBtn) {
    hintBtn.disabled = alreadyUsedHint;
    hintBtn.classList.toggle("used", alreadyUsedHint);
    hintBtn.classList.toggle("pulse-nudge", !alreadyUsedHint && missedThisQuestion);
    hintBtn.textContent = alreadyUsedHint ? "💡 Hint Used" : "💡 Strategy Hint";
  }

  if (hintBox) {
    if (alreadyUsedHint) {
      hintBox.classList.remove("hidden");
      const zhLine =
        state.ealMode && (state.l1 === "zh" || !state.l1) && hintObj.textZh
          ? `<div style="margin-top:5px; color:#065f46; font-size:0.86rem;">🌐 ${hintObj.textZh}</div>`
          : "";
      const streakResetNote =
        state.streakBannerMsg && state.currentPassageUsedHint
          ? `<div style="margin-top:5px; font-size:0.82rem; color:#92400e;">🌱 ${state.streakBannerMsg}</div>`
          : "";
      hintBox.innerHTML = `
        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:4px;">
          <span class="pill amber" style="font-size:0.75rem;">95% Strategy: ${hintObj.strategy}</span>
        </div>
        <div><strong>Strategy Hint — ${hintObj.strategy}:</strong> ${hintObj.text}</div>
        ${zhLine}
        ${streakResetNote}
      `;
    } else {
      hintBox.classList.add("hidden");
      hintBox.innerHTML = "";
    }
  }

  const optsEl = document.getElementById("options-container");
  const letters = ["A", "B", "C", "D"];
  optsEl.innerHTML = q.options
    .map((opt, idx) => {
      let cls = "option-btn";
      if (state.questionAnswered) {
        if (idx === q.answer && state.selectedOptionIdx === q.answer) cls += " correct";
        else if (idx === state.selectedOptionIdx && idx !== q.answer) cls += " wrong";
      }
      const clickableOpt = (opt || "")
        .split(/(\s+)/)
        .map((tok) => {
          if (/^\s+$/.test(tok)) return tok;
          const clean = tok.toLowerCase().replace(/[^a-z]/g, "");
          if (!clean) return tok;
          return `<span class="word-token" title="Tap to look up '${clean}'" onclick="event.stopPropagation(); lookupDictionaryWord('${clean}')">${tok}</span>`;
        })
        .join("");
      return `<button class="${cls}" ${state.questionAnswered ? "disabled" : ""} onclick="submitOptionAnswer(${idx})">
        <span class="pill blue">${letters[idx]}</span>
        <span>${clickableOpt}</span>
      </button>`;
    })
    .join("");

  const fb = document.getElementById("feedback-box");
  if (state.passageGateNotice) {
    fb.classList.remove("hidden");
    fb.style.background = "#fef3c7";
    fb.style.color = "#92400e";
    const scores = Array.isArray(state.currentAttemptCorrect) ? state.currentAttemptCorrect : [];
    const firstFixIdx = scores.findIndex((v) => v !== true);
    const jumpBtnHtml =
      firstFixIdx >= 0 && firstFixIdx !== state.currentQuestionIdx
        ? `<div style="margin-top:8px;"><button class="btn btn-amber btn-sm" onclick="jumpToQuestion(${firstFixIdx})">🔄 Go to Question ${firstFixIdx + 1} →</button></div>`
        : "";
    fb.innerHTML = `<strong>🔒 Almost there!</strong> ${state.passageGateNotice}${jumpBtnHtml}`;
  } else if (state.questionAnswered) {
    const isCorrect = state.selectedOptionIdx === q.answer;
    fb.classList.remove("hidden");
    fb.style.background = isCorrect ? "#d1fae5" : "#fee2e2";
    fb.style.color = isCorrect ? "#065f46" : "#991b1b";
    const retryBtnHtml = !isCorrect
      ? `<div style="margin-top:8px;"><button class="btn btn-secondary btn-sm" onclick="retryCurrentQuestion()">🔄 Re-read &amp; Try Again</button></div>`
      : "";
    const streakMsgHtml =
      !isCorrect && state.streakBannerMsg
        ? `<div style="margin-top:6px; font-size:0.84rem; color:#78350f;">🌱 ${state.streakBannerMsg}</div>`
        : "";
    fb.innerHTML = `<strong>${isCorrect ? "✅ Great job!" : "💡 Not quite yet — re-read the passage or tap Strategy Hint!"}</strong> ${isCorrect ? q.explanation : ""}${streakMsgHtml}${retryBtnHtml}`;
  } else {
    fb.classList.add("hidden");
  }

  document.getElementById("btn-prev-q").disabled = state.currentQuestionIdx === 0;
  document.getElementById("btn-next-q").textContent =
    state.currentQuestionIdx === p.questions.length - 1 ? "Finish Activity ✅" : "Next Question →";
}

function retryCurrentQuestion() {
  state.selectedOptionIdx = null;
  state.questionAnswered = false;
  state.passageGateNotice = "";
  renderActiveQuestion();
}

function jumpToQuestion(targetIdx) {
  if (!state.activeQuest || !state.activeQuest.passage) return;
  const maxIdx = state.activeQuest.passage.questions.length - 1;
  state.currentQuestionIdx = Math.max(0, Math.min(targetIdx, maxIdx));
  state.selectedOptionIdx = null;
  state.questionAnswered = false;
  state.passageGateNotice = "";
  state.hintRevealedForCurrent = false;
  renderActiveQuestion();
}

function submitOptionAnswer(idx) {
  if (state.questionAnswered || !state.activeQuest) return;
  state.selectedOptionIdx = idx;
  state.questionAnswered = true;
  state.passageGateNotice = "";

  const p = state.activeQuest.passage;
  const q = p.questions[state.currentQuestionIdx];
  if (!Array.isArray(state.currentAttemptCorrect) || state.currentAttemptCorrect.length !== p.questions.length) {
    state.currentAttemptCorrect = Array(p.questions.length).fill(null);
  }
  if (!Array.isArray(state.currentFirstAttemptCorrect) || state.currentFirstAttemptCorrect.length !== p.questions.length) {
    state.currentFirstAttemptCorrect = Array(p.questions.length).fill(null);
  }
  const isCorrect = idx === q.answer;
  state.currentAttemptCorrect[state.currentQuestionIdx] = isCorrect;

  const isFirstAttempt = state.currentFirstAttemptCorrect[state.currentQuestionIdx] === null;
  if (isFirstAttempt) {
    state.currentFirstAttemptCorrect[state.currentQuestionIdx] = isCorrect;
  }

  const stu = getCurrentStudent();
  if (stu) {
    ensureStudentSafeguardFields(stu);
    stu.questionsAnswered = (stu.questionsAnswered || 0) + 1;
    if (isCorrect) {
      stu.questionsCorrect = (stu.questionsCorrect || 0) + 1;
    } else if (isFirstAttempt && stu.hintlessStreak > 0) {
      stu.hintlessStreak = 0;
      state.streakBannerMsg = "Streak reset—using strategies is how we grow!";
    }
  }
  saveState();
  queueStudentCloudSync(stu);
  renderHeader();
  renderActiveQuestion();
}

function changeQuestion(delta) {
  const p = state.activeQuest.passage;
  const nextIdx = state.currentQuestionIdx + delta;
  if (nextIdx < 0) return;

  // Prevent accidentally skipping an unanswered question when moving forward
  if (delta > 0 && nextIdx < p.questions.length) {
    const scores = Array.isArray(state.currentAttemptCorrect) ? state.currentAttemptCorrect : [];
    if (!state.questionAnswered && scores[state.currentQuestionIdx] === null) {
      state.passageGateNotice = "Pick an answer for this question before moving to the next one!";
      renderActiveQuestion();
      return;
    }
  }

  if (nextIdx >= p.questions.length) {
    const scores = Array.isArray(state.currentAttemptCorrect) ? state.currentAttemptCorrect : [];
    const correctCount = scores.filter((v) => v === true).length;
    const requiredCorrect = Math.min(2, p.questions.length);

    if (correctCount < requiredCorrect) {
      const missedNums = p.questions
        .map((_, i) => (scores[i] !== true ? `Q${i + 1}` : null))
        .filter(Boolean)
        .join(", ");
      state.passageGateNotice = `You got ${correctCount} out of ${p.questions.length} accurate so far (${missedNums} still need a correct answer). Re-read the passage and answer at least ${requiredCorrect} out of ${p.questions.length} accurately to finish!`;
      renderActiveQuestion();
      return;
    }

    const firstAttempts = Array.isArray(state.currentFirstAttemptCorrect) ? state.currentFirstAttemptCorrect : [];
    const allFirstAttemptAccurate =
      p.questions.length > 0 &&
      firstAttempts.length === p.questions.length &&
      firstAttempts.every((v) => v === true);

    const stu = getCurrentStudent();
    if (stu) {
      ensureStudentSafeguardFields(stu);
      const usedAnyHintOnPassage =
        !!state.currentPassageUsedHint ||
        p.questions.some(
          (_, qIdx) => Array.isArray(stu.hintedQuestionIds) && stu.hintedQuestionIds.includes(`${p.title}::q${qIdx}`)
        );

      if (allFirstAttemptAccurate && !usedAnyHintOnPassage) {
        stu.hintlessStreak = (stu.hintlessStreak || 0) + 1;
      } else {
        stu.hintlessStreak = 0;
      }

      if (!stu.completedActivities.includes(state.activeQuest.areaId)) {
        stu.completedActivities.push(state.activeQuest.areaId);
      }
      if (!stu.seenPassageTitles.includes(p.title)) {
        stu.seenPassageTitles.push(p.title);
      }
      stu.activityBestScores[state.activeQuest.areaId] = Math.max(
        stu.activityBestScores[state.activeQuest.areaId] || 0,
        correctCount
      );
      stu.passedDailyPassage = true;
      updateStudentArcadeUnlock(stu);
      stu.readingMinutes = (stu.readingMinutes || 15) + 5;

      // Teacher-controlled level-ups: celebrate strong streaks without silently jumping students up a band
      if (stu.band !== "stretch-g4") {
        const acc = stu.questionsAnswered > 0 ? stu.questionsCorrect / stu.questionsAnswered : 0;
        if (stu.hintlessStreak >= 3 && acc >= 0.85) {
          state.levelUpBannerMsg = `🌟 Amazing focus! You hit a ${stu.hintlessStreak}-passage Hintless Streak—your teacher can check your progress for the next level!`;
        }
      }
    }
    state.activeQuest = null;
    state.passageGateNotice = "";
    state.streakBannerMsg = "";
    saveState();
    syncStudentToCloud(stu);
    renderHeader();
    updateArcadeGateUI();
    switchTab("hub");
    return;
  }

  state.currentQuestionIdx = nextIdx;
  state.selectedOptionIdx = null;
  state.questionAnswered = false;
  state.passageGateNotice = "";
  state.hintRevealedForCurrent = false;
  renderActiveQuestion();
}

/* =====================================================================
   9. READING LOG, QUALITY VALIDATION & CLASS READING WALL
   ===================================================================== */
function renderBookHookGuide() {
  const box = document.getElementById("book-hook-guide-box");
  const label = document.getElementById("book-hook-label");
  const textarea = document.getElementById("book-hook");
  if (!box) return;

  if (state.band === "eal-foundation") {
    const l1Tips = {
      zh: "🌐 中文提示：用1–2句写今天读的内容，不要剧透结局！可以用问题结尾。",
      yue: "🌐 粵語提示：用1–2句寫今日睇咗咩，唔好劇透結局！",
      tl: "🌐 Tagalog: Sumulat ng 1–2 pangungusap tungkol sa binasa mo (walang spoiler!).",
      ur: "🌐 اردو: آج کے صفحات کے بارے میں 1–2 جملے لکھیں (کوئی اسپائلر نہیں!)"
    };
    box.innerHTML = `
      <div style="font-weight:800; color:#78350f; margin-bottom:4px;">✍️ Easy Reading Log (NO SPOILERS!)</div>
      <div style="font-size:0.9rem; color:#78350f;">
        • Tell what happened in today's pages: <em>"In this part, ___ did ___."</em><br />
        • Optional question: <em>"What will happen next?"</em>
      </div>
      ${state.ealMode ? `<div style="margin-top:6px; font-size:0.86rem; color:#065f46; font-weight:700;">${l1Tips[state.l1 || "zh"]}</div>` : ""}
    `;
    if (label) label.textContent = "💬 Quick Summary or Book Hook (NO SPOILERS!)";
    if (textarea) textarea.placeholder = "NO SPOILERS! Example: Today I read Chapter 2. Max got muddy paws in the rain. What will Sam do next?";
  } else {
    box.innerHTML = `
      <div style="font-weight:800; color:#78350f; margin-bottom:4px;">✍️ Quick Summary or Book Hook (Your Choice!)</div>
      <ul style="margin:0; padding-left:18px; font-size:0.88rem; color:#78350f;">
        <li><strong>Quick Summary:</strong> Tell what happened in today's pages in 1–2 sentences.</li>
        <li><strong>Book Hook:</strong> Share an exciting moment—<strong>NO SPOILERS!</strong></li>
        <li><strong>Ending Question (optional):</strong> Finish with a question to make classmates curious.</li>
      </ul>
    `;
    if (label) label.textContent = "💬 Quick Summary or Book Hook (NO SPOILERS!)";
    if (textarea) textarea.placeholder = "NO SPOILERS! Write 1–2 sentences about today's pages (quick summary or exciting moment) and optionally end with a question.";
  }
}

function validateBookHookQuality(rawText) {
  const text = (rawText || "").trim();
  const words = text.split(/\s+/).filter((w) => /[a-zA-Z\u4e00-\u9fff]/.test(w));

  if ((text.length < 40 && words.length < 8) || words.length < 5) {
    return {
      ok: false,
      message: "Write at least one full sentence (8+ words or 40+ characters) about what happened so far!"
    };
  }

  if (/(.)\1{4,}/i.test(text)) {
    return {
      ok: false,
      message: "Oops! Avoid repeating the same letter over and over. Write at least one full sentence about what happened so far!"
    };
  }

  const mashPattern = /(asdf|qwer|zxcv|hjkl|uiop|fdsa|rewq|vcxz|lkjh|poiu|jkl;)/i;
  if (mashPattern.test(text)) {
    return {
      ok: false,
      message: "That looks like random keyboard letters! Write at least one full sentence about what happened in your book."
    };
  }

  const lowerWords = words.map((w) => w.toLowerCase().replace(/[^a-z\u4e00-\u9fff]/g, "")).filter(Boolean);
  const uniqueWords = new Set(lowerWords);
  if (lowerWords.length >= 5 && uniqueWords.size <= 2) {
    return {
      ok: false,
      message: "Try using your own words instead of repeating the same word—write at least one full sentence about what happened so far!"
    };
  }

  return { ok: true };
}

function submitBookHook() {
  const title = document.getElementById("book-title").value.trim();
  const section = document.getElementById("book-section").value.trim() || "Today's Pages";
  const hook = document.getElementById("book-hook").value.trim();
  const mins = parseInt(document.getElementById("book-mins").value, 10) || 15;
  const msg = document.getElementById("log-status-msg");

  if (!title || !hook) {
    msg.style.color = "var(--danger)";
    msg.textContent = "Please enter a book title and your quick summary or hook (no spoilers!).";
    return;
  }

  const quality = validateBookHookQuality(hook);
  if (!quality.ok) {
    msg.style.color = "var(--danger)";
    msg.textContent = `✍️ ${quality.message}`;
    return;
  }

  const stu = getCurrentStudent();
  const authorLabel = stu ? `${formatFirstLastName(stu.name)} (${stu.classId})` : "4W Teacher";

  const newPost = {
    postId: `post_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    studentName: authorLabel,
    bookTitle: title,
    section,
    hook,
    mins
  };
  state.wallLogs.unshift(newPost);

  let justUnlockedArcade = false;
  if (stu) {
    ensureStudentSafeguardFields(stu);
    const wasUnlocked = !!stu.arcadeUnlocked;
    stu.readingMinutes = (stu.readingMinutes || 15) + mins;
    stu.qualityHookSubmitted = true;
    if (!stu.completedActivities.includes("daily-reading-log")) {
      stu.completedActivities.push("daily-reading-log");
    }
    updateStudentArcadeUnlock(stu);
    justUnlockedArcade = !wasUnlocked && !!stu.arcadeUnlocked;
  }

  document.getElementById("book-title").value = "";
  document.getElementById("book-section").value = "";
  document.getElementById("book-hook").value = "";
  msg.style.color = "var(--accent)";
  msg.textContent = justUnlockedArcade
    ? "🎉 Posted to the Class Reading Wall — your Word Games Arcade Pass is now UNLOCKED!"
    : "✅ Posted to the Class Reading Wall! Step 5 completed.";

  saveState();
  syncWallPostToCloud(newPost);
  syncStudentToCloud(stu);
  renderHeader();
  renderHub();
  renderLogs();
  updateArcadeGateUI();
}

function renderLogs() {
  const list = document.getElementById("reading-wall-list");
  if (!list) return;
  list.innerHTML = state.wallLogs
    .map(
      (item) => `
      <div class="wall-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
          <strong>📖 ${item.bookTitle}</strong>
          <span class="pill amber">${item.section}</span>
        </div>
        <p style="margin:0 0 8px; font-size:0.94rem;">"${item.hook}"</p>
        <div style="font-size:0.82rem; color:var(--muted); display:flex; justify-content:space-between;">
          <span>✍️ ${item.studentName}</span>
          <span>⏱️ ${item.mins} mins logged</span>
        </div>
      </div>`
    )
    .join("");
}

/* =====================================================================
   10. TEACHER DASHBOARD (SORTABLE & FILTERABLE + REAL QR)
   ===================================================================== */
function setTeacherClassFilter(val) {
  state.teacherClassFilter = val;
  saveState();
  renderTeacherDashboard();
}

function updateTeacherFilter(key, val) {
  if (key === "search") state.teacherSearchFilter = val;
  if (key === "band") state.teacherBandFilter = val;
  if (key === "strand") state.teacherStrandFilter = val;
  if (key === "strategy") state.teacherStrategyFilter = val;
  saveState();
  renderTeacherDashboard();
}

function clearTeacherFilters() {
  state.teacherClassFilter = "ALL";
  state.teacherSearchFilter = "";
  state.teacherBandFilter = "ALL";
  state.teacherStrandFilter = "ALL";
  state.teacherStrategyFilter = "ALL";
  document.getElementById("filter-class-select").value = "ALL";
  document.getElementById("filter-search-input").value = "";
  document.getElementById("filter-band-select").value = "ALL";
  document.getElementById("filter-strand-select").value = "ALL";
  const stratSel = document.getElementById("filter-strategy-select");
  if (stratSel) stratSel.value = "ALL";
  saveState();
  renderTeacherDashboard();
}

function toggleRosterSort(key) {
  if (state.rosterSortKey === key) {
    state.rosterSortDir = state.rosterSortDir === "asc" ? "desc" : "asc";
  } else {
    state.rosterSortKey = key;
    state.rosterSortDir = "asc";
  }
  saveState();
  renderTeacherDashboard();
}

function getFilteredSortedRoster() {
  const search = (state.teacherSearchFilter || "").trim().toLowerCase();
  const filtered = state.roster.filter((s) => {
    if (state.teacherClassFilter !== "ALL" && s.classId !== state.teacherClassFilter) return false;
    if (state.teacherBandFilter !== "ALL" && s.band !== state.teacherBandFilter) return false;
    if (state.teacherStrandFilter !== "ALL" && s.priorityStrand !== state.teacherStrandFilter) return false;
    if (state.teacherStrategyFilter && state.teacherStrategyFilter !== "ALL") {
      const count = (s.hintsByStrategy && s.hintsByStrategy[state.teacherStrategyFilter]) || 0;
      if (count <= 0) return false;
    }
    if (search) {
      const full = `${formatFirstLastName(s.name)} ${s.name} ${s.qrCode}`.toLowerCase();
      if (!full.includes(search)) return false;
    }
    return true;
  });

  const dir = state.rosterSortDir === "asc" ? 1 : -1;
  const key = state.rosterSortKey || "name";
  filtered.sort((a, b) => {
    if (key === "name") return formatFirstLastName(a.name).localeCompare(formatFirstLastName(b.name)) * dir;
    if (key === "classId") return a.classId.localeCompare(b.classId) * dir;
    if (key === "rit") return (a.rit - b.rit) * dir;
    if (key === "lit") return (a.lit - b.lit) * dir;
    if (key === "band") return a.band.localeCompare(b.band) * dir;
    if (key === "priorityStrand") return a.priorityStrand.localeCompare(b.priorityStrand) * dir;
    if (key === "hintsUsed") return ((a.hintsUsed || 0) - (b.hintsUsed || 0)) * dir;
    if (key === "hintlessStreak") return ((a.hintlessStreak || 0) - (b.hintlessStreak || 0)) * dir;
    if (key === "progress") return ((a.completedActivities?.length || 0) - (b.completedActivities?.length || 0)) * dir;
    return 0;
  });

  return filtered;
}

function formatStudentHintsSummary(s) {
  const total = s.hintsUsed || 0;
  if (total === 0 || !s.hintsByStrategy) return `<span style="color:var(--muted);">0</span>`;
  const entries = Object.entries(s.hintsByStrategy)
    .filter(([, cnt]) => cnt > 0)
    .sort((a, b) => b[1] - a[1]);
  if (!entries.length) return `<strong>${total}</strong>`;
  const shortNames = {
    "Making Inferences": "Inferences",
    "Determining Importance": "Importance",
    "Summarizing": "Summarizing",
    "Questioning": "Questioning",
    "Visualizing": "Visualizing",
    "Monitoring Comprehension": "Monitoring",
    "Connecting": "Connecting"
  };
  const [topStrat, topCount] = entries[0];
  const tooltip = entries.map(([k, v]) => `${k}: ${v}`).join(" • ");
  return `<span class="pill amber" title="${tooltip}" style="font-size:0.78rem;">💡 ${total} (${shortNames[topStrat] || topStrat}: ${topCount})</span>`;
}

function getStudentQrLoginUrl(qrCode) {
  const base = window.location.href.split("?")[0].split("#")[0];
  return `${base}?qr=${encodeURIComponent(qrCode)}`;
}

function adjustStudentBand(studentId, delta) {
  const bands = ["eal-foundation", "approaching-g4", "core-g4", "stretch-g4"];
  const stu = state.roster.find((s) => s.id === studentId);
  if (!stu) return;
  const curIdx = bands.indexOf(stu.band);
  const nextIdx = Math.max(0, Math.min(bands.length - 1, curIdx + delta));
  if (nextIdx === curIdx) return;
  stu.band = bands[nextIdx];
  stu.ealMode = stu.band === "eal-foundation" ? true : stu.ealMode;
  saveState();
  syncStudentToCloud(stu);
  renderTeacherDashboard();
}

function renderTeacherDashboard() {
  const rows = getFilteredSortedRoster();
  const kpiGrid = document.getElementById("teacher-kpi-grid");
  const tbody = document.getElementById("teacher-roster-tbody");
  const qrGrid = document.getElementById("qr-cards-grid");

  const testReadyBtn = document.getElementById("btn-test-ready-mode");
  if (testReadyBtn) {
    testReadyBtn.classList.toggle("active", !!state.testReadyMode);
    testReadyBtn.textContent = state.testReadyMode
      ? "📝 Test-Ready Mode (No Emoji Clues): ON"
      : "📝 Test-Ready Mode (No Emoji Clues): OFF";

    // Inject Cloud Sync button & status pill into the Teacher toolbar (no index.html edit needed)
    if (!document.getElementById("btn-cloud-sync") && testReadyBtn.parentElement) {
      const syncBtn = document.createElement("button");
      syncBtn.id = "btn-cloud-sync";
      syncBtn.className = "btn btn-primary btn-sm";
      syncBtn.textContent = "☁️ Sync Cloud Now";
      syncBtn.onclick = () => pullCloudData(null);

      const statusPill = document.createElement("span");
      statusPill.id = "cloud-sync-status-pill";
      statusPill.className = "pill blue";
      statusPill.textContent = cloudSyncStatus;

      testReadyBtn.parentElement.prepend(statusPill);
      testReadyBtn.parentElement.prepend(syncBtn);
    } else {
      const statusPill = document.getElementById("cloud-sync-status-pill");
      if (statusPill) statusPill.textContent = cloudSyncStatus;
    }
  }

  const avgRit = rows.length ? Math.round(rows.reduce((sum, s) => sum + s.rit, 0) / rows.length) : 0;
  const foundationCount = rows.filter((s) => s.band === "eal-foundation").length;
  const totalPassages = state.dailyAreas.reduce(
    (sum, a) =>
      sum +
      a.standardPassages.length +
      (a.approachingPassages ? a.approachingPassages.length : 0) +
      (a.foundationPassages ? a.foundationPassages.length : 0) +
      (a.stretchPassages ? a.stretchPassages.length : 0),
    0
  );

  if (kpiGrid) {
    kpiGrid.innerHTML = `
      <div style="background:var(--surface-soft); padding:12px 14px; border-radius:14px; border:1px solid var(--border);">
        <div style="font-size:0.8rem; color:var(--muted); font-weight:700;">Filtered Students</div>
        <div style="font-size:1.35rem; font-weight:800;">${rows.length} Students</div>
      </div>
      <div style="background:var(--surface-soft); padding:12px 14px; border-radius:14px; border:1px solid var(--border);">
        <div style="font-size:0.8rem; color:var(--muted); font-weight:700;">Mean MAP RIT</div>
        <div style="font-size:1.35rem; font-weight:800;">${avgRit} RIT</div>
      </div>
      <div style="background:var(--surface-soft); padding:12px 14px; border-radius:14px; border:1px solid var(--border);">
        <div style="font-size:0.8rem; color:var(--muted); font-weight:700;">Foundation / EAL Support</div>
        <div style="font-size:1.35rem; font-weight:800;">${foundationCount} Students</div>
      </div>
    `;
  }

  const poolPill = document.getElementById("pool-count-pill");
  if (poolPill) {
    poolPill.textContent = `Pool: ${totalPassages} Passages (4 Tiers)`;
    poolPill.className = "pill blue";
  }

  const autoGenPill = document.getElementById("auto-gen-count-pill");
  if (autoGenPill) {
    autoGenPill.textContent = `Auto-Generated: ${state.autoGeneratedCount || 0}`;
  }

  const stratSummaryEl = document.getElementById("teacher-strategy-summary");
  if (stratSummaryEl) {
    const totals = {};
    rows.forEach((s) => {
      if (s.hintsByStrategy) {
        Object.entries(s.hintsByStrategy).forEach(([k, v]) => {
          if (v > 0) totals[k] = (totals[k] || 0) + v;
        });
      }
    });
    const ranked = Object.entries(totals).sort((a, b) => b[1] - a[1]);
    if (ranked.length) {
      const topList = ranked
        .slice(0, 4)
        .map(([name, cnt]) => `<strong>${name}</strong> (${cnt})`)
        .join(" • ");
      stratSummaryEl.innerHTML = `💡 <strong>Small-Group 95% Strategy Demand (${rows.length} students):</strong> ${topList}`;
    } else {
      stratSummaryEl.innerHTML = `💡 <strong>Small-Group 95% Strategy Demand:</strong> No strategy hints tapped yet for the current filter.`;
    }
  }

  ["name", "classId", "rit", "band", "priorityStrand", "hintsUsed", "hintlessStreak", "progress"].forEach((col) => {
    const el = document.getElementById(`sort-ind-${col}`);
    if (!el) return;
    el.textContent = state.rosterSortKey === col ? (state.rosterSortDir === "asc" ? "▲" : "▼") : "";
  });

  const bandLabelMap = {
    "eal-foundation": "Lvl 1 • Foundation",
    "approaching-g4": "Lvl 2 • Approaching",
    "core-g4": "Lvl 3 • On-Level",
    "stretch-g4": "Lvl 4 • Stretch"
  };

  if (tbody) {
    tbody.innerHTML = rows
      .map((s) => {
        const hStreak = s.hintlessStreak || 0;
        const isStretchCandidate = s.band !== "stretch-g4" && hStreak >= 3;
        const streakCell =
          hStreak > 0
            ? `<span class="pill ${isStretchCandidate ? "green" : "purple"}" title="${
                isStretchCandidate
                  ? "Strong hintless streak — teacher can click ⬆️ to promote up one reading level"
                  : "Consecutive passages solved 3/3 on first attempt with 0 hints"
              }" style="font-size:0.78rem;">🔥 ${hStreak}${isStretchCandidate ? " ⬆️" : ""}</span>`
            : `<span style="color:var(--muted);">0</span>`;

        const canDemote = s.band !== "eal-foundation";
        const canPromote = s.band !== "stretch-g4";

        return `
        <tr>
          <td><strong>${formatFirstLastName(s.name)}</strong></td>
          <td><span class="pill blue">${s.classId}</span></td>
          <td><code>${s.qrCode}</code></td>
          <td><strong>${s.rit}</strong> <span style="color:var(--muted); font-size:0.8rem;">(${s.percentile}th)</span></td>
          <td style="font-size:0.82rem;">L:${s.lit} • I:${s.info} • V:${s.vocab}</td>
          <td>
            <div style="display:flex; align-items:center; gap:4px; white-space:nowrap;">
              <span>${bandLabelMap[s.band] || s.band}</span>
              <button class="btn btn-secondary btn-sm" style="min-height:28px; padding:2px 6px; font-size:0.74rem;" title="Move down one band" ${canDemote ? "" : "disabled"} onclick="adjustStudentBand('${s.id}', -1)">⬇️</button>
              <button class="btn btn-secondary btn-sm" style="min-height:28px; padding:2px 6px; font-size:0.74rem;" title="Promote up one band" ${canPromote ? "" : "disabled"} onclick="adjustStudentBand('${s.id}', 1)">⬆️</button>
            </div>
          </td>
          <td>${s.priorityStrand}</td>
          <td>${formatStudentHintsSummary(s)}</td>
          <td>${streakCell}</td>
          <td>${(s.completedActivities || []).length} / 5</td>
          <td>
            <button class="btn btn-secondary btn-sm" onclick="signInAsStudent('${s.id}')">👁️ Preview</button>
          </td>
        </tr>`;
      })
      .join("");
  }

  const qrFilterLabel = document.getElementById("qr-filter-label");
  if (qrFilterLabel) {
    qrFilterLabel.textContent =
      state.teacherClassFilter === "ALL" ? "All Classes (4W & 4S)" : `Class ${state.teacherClassFilter}`;
  }

  if (qrGrid) {
    qrGrid.innerHTML = rows
      .map(
        (s) => `
        <div class="qr-card">
          <div style="font-weight:800; font-size:0.9rem;">${formatFirstLastName(s.name)}</div>
          <div style="font-size:0.78rem; color:var(--muted);">${s.classId} • <code>${s.qrCode}</code></div>
          <div id="qr-box-${s.id}" class="qr-box"></div>
        </div>`
      )
      .join("");

    rows.forEach((s) => {
      const el = document.getElementById(`qr-box-${s.id}`);
      if (el && typeof QRCode !== "undefined") {
        el.innerHTML = "";
        try {
          new QRCode(el, {
            text: getStudentQrLoginUrl(s.qrCode),
            width: 100,
            height: 100,
            correctLevel: QRCode.CorrectLevel.M
          });
        } catch (e) {}
      }
    });
  }
}

/* =====================================================================
   10B. AUTOMATIC ADAPTIVE PASSAGE ENGINE (ZERO-PREP, NEVER RUNS OUT)
   ===================================================================== */
function shuffleQuestionOptions(stem, correctText, wrong1, wrong2, explanation, strategyHint) {
  const pairs = [
    { text: correctText, isCorrect: true },
    { text: wrong1, isCorrect: false },
    { text: wrong2, isCorrect: false }
  ];
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pairs[i];
    pairs[i] = pairs[j];
    pairs[j] = tmp;
  }
  return {
    stem,
    options: pairs.map((p) => p.text),
    answer: pairs.findIndex((p) => p.isCorrect),
    explanation,
    strategyHint
  };
}

const AUTO_BLUEPRINTS = {
  "lit-inference": {
    "eal-foundation": [
      { hero: "Amina", setting: "sunny park", object: "red kite", problem: "got stuck on a low bush", solution: "asked her brother to gently lift the string", feeling: "proud and happy", emoji: "🪁", zh: "故事大意：阿米娜的风筝挂在灌木上，哥哥帮忙轻轻取下，她开心极了。" },
      { hero: "Ben", setting: "school garden", object: "tiny watering can", problem: "spilled water on his shoes", solution: "laughed and dried his shoes in the warm sun", feeling: "cheerful and calm", emoji: "🪴", zh: "故事大意：本在学校花园浇花时弄湿了鞋子，他笑着在阳光下晒干了。" },
      { hero: "Chloe", setting: "quiet library", object: "picture book", problem: "dropped her bookmark under a chair", solution: "used a small flashlight to spot it", feeling: "relieved and smiling", emoji: "📖", zh: "故事大意：克洛伊的书签掉在椅子下，她用小手电筒找到了它。" },
      { hero: "Dan", setting: "sandy beach", object: "blue bucket", problem: "watched a big wave wash away his sandcastle", solution: "built an even stronger wall higher up the sand", feeling: "brave and excited", emoji: "🏖️", zh: "故事大意：海浪冲走了丹的沙堡，他在更高的沙地上建了一座更坚固的。" }
    ],
    "core-g4": [
      { hero: "Nadia", setting: "the neighborhood community center", object: "hand-painted wooden chessboard", action: "noticed a missing knight right before the tournament", cleverMove: "carved a temporary piece from modeling clay and matched its height", moodWord: "resourceful", contrast: "while two older players argued over whose fault it was" },
      { hero: "Owen", setting: "a misty mountain trail above Tai Mo Shan", object: "fogged-up brass compass", action: "realized the trail marker had fallen behind tall ferns", cleverMove: "paused to check the slope of the stream and locate the painted arrow", moodWord: "steady and observant", contrast: "while the rest of the hiking group wanted to hurry blindly" },
      { hero: "Priya", setting: "the school auditorium backstage", object: "tangled stage-curtain rope", action: "saw the curtain jam five minutes before the Grade 4 play", cleverMove: "traced the pulley loop calmly and freed the knotted cord without ripping the velvet", moodWord: "composed under pressure", contrast: "while classmates panicked beside the lights" },
      { hero: "Toby", setting: "an old harbor boathouse", object: "weathered wooden oar", action: "spotted a splintered handle just as the rowing club arrived", cleverMove: "wrapped waterproof grip tape smoothly around the crack and tested its balance", moodWord: "practical and dependable", contrast: "while others assumed the boat could not launch" }
    ],
    "stretch-g4": [
      { hero: "Evelyn", setting: "the municipal archive basement", artifact: "an uncataloged 1924 harbor map", tension: "her supervisor urged her to clear the shelf quickly for new boxes", insight: "faint pencil notations in the margin traced forgotten freshwater springs beneath modern streets", theme: "patient curiosity uncovers value that haste overlooks" },
      { hero: "Marcus", setting: "a wind-swept coastal lighthouse", artifact: "a cracked Fresnel prism lens", tension: "the supply ferry was delayed by three days of gale-force swells", insight: "by polishing a spare brass reflector and adjusting its focal angle, he kept the beacon visible across the channel", theme: "ingenuity turns limited resources into reliable solutions" },
      { hero: "Sora", setting: "a crowded night-market lantern stall", artifact: "a torn silk dragon frame", tension: "the festival parade began in twenty minutes and customers were already lining up", insight: "instead of hiding the seam, she stitched contrasting gold ribbon along the tear, turning a flaw into the centerpiece", theme: "creativity can transform setbacks into distinctive strengths" },
      { hero: "Julian", setting: "a rooftop weather station", artifact: "a jammed wind-vane bearing", tension: "an unseasonal squall was rolling over the ridge faster than forecasted", insight: "remembering his grandfather's bicycle shop, he freed the salt-crusted ring with a drop of mineral oil just in time to log the peak gust", theme: "practical knowledge from everyday life solves unexpected challenges" }
    ]
  },
  "info-evidence": {
    "eal-foundation": [
      { topic: "Dolphins", emoji: "🐬", fact1: "live in warm and cool oceans", fact2: "swim up to the surface to breathe air through a blowhole", fact3: "use clicking sounds to find fish in the water", zh: "知识要点：海豚生活在海洋里，游到水面呼吸空气，并用声音寻找鱼。" },
      { topic: "Owls", emoji: "🦉", fact1: "hunt for food at night when it is dark", fact2: "have soft feathers that help them fly silently", fact3: "can turn their heads very far to look around", zh: "知识要点：猫头鹰在夜晚觅食，柔软的羽毛让它们无声飞行。" },
      { topic: "Cactus Plants", emoji: "🌵", fact1: "grow in hot, dry deserts with very little rain", fact2: "store water inside their thick green stems", fact3: "have sharp spines that protect them from hungry animals", zh: "知识要点：仙人掌生长在炎热的沙漠里，茎里储存水分，尖刺可以保护自己。" },
      { topic: "Honeybees", emoji: "🐝", fact1: "visit bright flowers to collect sweet nectar", fact2: "carry powdery pollen from one flower to another", fact3: "help fruit trees and gardens grow new seeds", zh: "知识要点：蜜蜂采集花蜜并传播花粉，帮助植物结出新种子。" }
    ],
    "core-g4": [
      { topic: "Bamboo Bridges", phenomenon: "fast-growing hollow stalks that bend without snapping", benefit: "engineers weave lightweight bridges across steep valleys using local plants", evidence: "hollow joints make bamboo surprisingly strong for its weight" },
      { topic: "Rainwater Harvesting", phenomenon: "collecting rain from school roofs into clean underground tanks", benefit: "communities water gardens and flush toilets without draining rivers during dry months", evidence: "one heavy afternoon storm can fill thousands of liters of storage" },
      { topic: "Migrating Monarch Butterflies", phenomenon: "traveling thousands of kilometers each autumn to warmer mountain forests", benefit: "clusters of butterflies share body warmth on high branches through winter", evidence: "milkweed plants along the route supply essential food for young caterpillars" },
      { topic: "Floating Wetland Islands", phenomenon: "woven plant mats anchored in city ponds and canals", benefit: "dangling plant roots absorb excess pollutants and shelter tiny fish", evidence: "within months, murky urban ponds grow clearer and attract wading birds" }
    ],
    "stretch-g4": [
      { topic: "Passive Solar Architecture", mechanism: "orienting windows, thermal stone floors, and deep roof eaves to match seasonal sun angles", impact: "buildings absorb winter sunlight while blocking harsh summer glare, cutting heating and cooling energy by over forty percent", contrast: "conventional glass towers that rely heavily on constant mechanical air-conditioning" },
      { topic: "Mycorrhizal Fungal Networks", mechanism: "microscopic underground threads linking the roots of neighboring forest trees", impact: "older canopy trees transfer surplus sugars to shaded saplings while receiving scarce phosphorus in return", contrast: "the outdated assumption that trees in a forest only compete against one another" },
      { topic: "Acoustic Reef Restoration", mechanism: "playing underwater recordings of healthy coral reefs near degraded seabeds", impact: "drifting fish larvae recognize the crackle of snapping shrimp and settle twice as fast on recovering corals", contrast: "silent bleached reefs that young marine organisms swim past without stopping" },
      { topic: "Tidal Stream Turbines", mechanism: "underwater blades spun by predictable twice-daily ocean tides rather than variable winds", impact: "coastal grids gain steady renewable electricity scheduled years in advance from lunar charts", contrast: "weather-dependent power sources that fluctuate unpredictably from hour to hour" }
    ]
  },
  "vocab-context": {
    "eal-foundation": [
      { target: "sunflower", parts: "sun + flower", meaning: "a tall yellow flower that turns toward the sun", sentence: "A tall yellow sunflower grows in the bright garden and faces the warm sun.", zh: "词语提示：sunflower（向日葵 = sun + flower）。" },
      { target: "toothbrush", parts: "tooth + brush", meaning: "a small brush used to clean your teeth", sentence: "After breakfast, Mia picks up her blue toothbrush to clean her teeth.", zh: "词语提示：toothbrush（牙刷 = tooth + brush）。" },
      { target: "football", parts: "foot + ball", meaning: "a ball game kicked with your feet", sentence: "Leo kicks the black-and-white football across the green grass with his friends.", zh: "词语提示：football（足球 = foot + ball）。" },
      { target: "starfish", parts: "star + fish", meaning: "a sea animal shaped like a star", sentence: "In the clear tide pool, a bright orange starfish rests quietly on a smooth rock.", zh: "词语提示：starfish（海星 = star + fish）。" }
    ],
    "core-g4": [
      { word: "reorganize", prefix: "re-", root: "organize", meaning: "to organize again in a new way", contrastWord: "cluttered", compound: "bookshelf", context: "Because the classroom bookshelf had grown cluttered, our team stayed after lunch to reorganize the mystery novels by author." },
      { word: "unstoppable", prefix: "un-", root: "stop", meaning: "not able to be stopped", contrastWord: "hesitant", compound: "rainstorm", context: "Although the runners looked hesitant at the starting line, they became unstoppable once the cool rainstorm cleared." },
      { word: "preview", prefix: "pre-", root: "view", meaning: "to look at or see before the main event", contrastWord: "unprepared", compound: "notebook", context: "Instead of feeling unprepared, Maya opened her notebook to preview the science chapter headings before class began." },
      { word: "careless", prefix: "-less (suffix)", root: "care", meaning: "without enough care or attention", contrastWord: "cautious", compound: "crosswalk", context: "Unlike a cautious cyclist who checks both directions, a careless rider zoomed right past the painted crosswalk." }
    ],
    "stretch-g4": [
      { word: "ambiguous", rootClue: "ambi- (both ways)", meaning: "open to more than one interpretation; unclear", antonym: "explicit", context: "Whereas the safety manual gave explicit step-by-step instructions, the riddle's wording remained intentionally ambiguous so solvers had to weigh two rival meanings." },
      { word: "ephemeral", rootClue: "epi- + hemera (for a day)", meaning: "lasting for only a very brief time", antonym: "enduring", context: "Unlike the enduring granite cliffs above the bay, the morning rainbow over the waterfall was ephemeral, fading completely within three minutes." },
      { word: "meticulous", rootClue: "careful precision", meaning: "showing extreme attention to tiny details", antonym: "hasty", context: "Rather than making a hasty sketch, the botanical illustrator took a meticulous approach, measuring every leaf vein with calipers." },
      { word: "corroborate", rootClue: "cor- (together) + robor (strength)", meaning: "to confirm or give supporting evidence to a claim", antonym: "contradict", context: "Historians searched old harbor logbooks to corroborate the sailor's diary rather than rely on a single account that other records might contradict." }
    ]
  },
  "main-idea": {
    "eal-foundation": [
      { topic: "Drinking Clean Water", emoji: "💧", point1: "helps your body stay cool when you run and play", point2: "keeps your brain awake for reading and math", summary: "Drinking water every day keeps your body and brain healthy", zh: "文章大意：每天喝干净的水让身体凉爽、大脑清醒又健康。" },
      { topic: "Sharing Classroom Tools", emoji: "🖍️", point1: "means everyone gets a turn with scissors and markers", point2: "helps classmates finish art projects faster together", summary: "Sharing classroom tools helps everyone work together happily", zh: "文章大意：分享教室里的文具能让每个同学都开心地完成作品。" },
      { topic: "Stretching Before Sports", emoji: "🤸", point1: "warms up your legs and arms gently", point2: "helps prevent sore muscles after running", summary: "Stretching before sports keeps your muscles ready and safe", zh: "文章大意：运动前拉伸可以热身，保护肌肉不受伤。" },
      { topic: "Helping Keep Parks Clean", emoji: "🌳", point1: "putting wrappers in bins protects birds and squirrels", point2: "clean grass makes the park fun for every family", summary: "Throwing away trash keeps parks safe and clean for everyone", zh: "文章大意：把垃圾放进垃圾桶，保护公园里的小动物和环境。" }
    ],
    "core-g4": [
      { topic: "School Composting Gardens", claim: "Turning cafeteria fruit peels into rich compost cuts waste and feeds school vegetable beds", detail1: "food scraps break down into dark soil instead of filling landfills", detail2: "students measure plant growth and harvest crisp lettuce for lunch", purpose: "persuade schools to start composting gardens" },
      { topic: "Walking Buses for Morning Drop-Off", claim: "Parent-led walking groups make school mornings safer, healthier, and less congested", detail1: "fewer idling cars outside the gate mean cleaner air for students", detail2: "children arrive alert and energized after a brisk ten-minute walk", purpose: "persuade families to try neighborhood walking groups" },
      { topic: "Student-Run Repair Cafes", claim: "Fixing loose backpack zippers and wobbly chairs teaches practical skills while reducing trash", detail1: "volunteers show kids how simple stitching and tightening extend an item's life", detail2: "classes save money instead of buying replacements every term", purpose: "inform and encourage students to repair everyday items" },
      { topic: "Quiet Reading Corners in Parks", claim: "Weatherproof neighborhood book boxes spark joyful reading outside the classroom", detail1: "families can borrow a picture book or novel during weekend picnics", detail2: "swapping finished books introduces kids to genres they might never pick alone", purpose: "highlight how outdoor book boxes build community reading habits" }
    ],
    "stretch-g4": [
      { topic: "Cool-Roof Reflective Paint in Dense Cities", claim: "Coating dark urban rooftops with sunlight-reflecting paint lowers indoor temperatures and trims peak power demand", counter: "some residents worry white roofs might glare or show dust", evidence: "pilot districts recorded rooftop temperatures dropping by 15°C and summer cooling bills falling by nearly a fifth" },
      { topic: "Restoring Urban Streams Above Ground", claim: "Uncovering buried concrete-pipe streams ('daylighting') reduces flood surges while reviving neighborhood wildlife", counter: "planners initially feared removing parking lots would disrupt local shops", evidence: "restored streamside paths increased foot traffic for nearby cafés while soaking up heavy monsoon runoff" },
      { topic: "Teaching Chess & Logic Games in Primary Schools", claim: "Structured strategy games strengthen planning, patience, and flexible problem-solving across subjects", counter: "critics sometimes assume board games take valuable minutes away from core math drills", evidence: "long-term classroom studies found students who practiced weekly strategy games improved in multi-step reading and math reasoning" },
      { topic: "Edible Seaweed Packaging to Replace Single-Use Plastics", claim: "Biodegradable films spun from fast-growing seaweed can replace disposable snack wrappers without polluting oceans", counter: "manufacturers note that scaling up coastal farms takes upfront investment", evidence: "seaweed requires zero freshwater or fertilizer and dissolves harmlessly in soil within weeks" }
    ]
  }
};

function autoGenerateAdaptivePassage(areaId, band, seenSet) {
  const bandKey = band === "eal-foundation" ? "eal-foundation" : band === "stretch-g4" ? "stretch-g4" : "core-g4";
  const areaBlueprints = (AUTO_BLUEPRINTS[areaId] && AUTO_BLUEPRINTS[areaId][bandKey]) || [];
  const cycle = (state.autoGeneratedCount || 0) + 1;
  const bp = areaBlueprints[(cycle - 1) % Math.max(1, areaBlueprints.length)];
  const difficulty = ((cycle - 1) % 3) + 1;

  let passage = null;

  if (areaId === "lit-inference") {
    if (bandKey === "eal-foundation") {
      const title = `${bp.emoji} ${bp.hero}'s Day at the ${bp.setting} (#${cycle})`;
      passage = {
        difficulty,
        title,
        skill: "Auto-Adaptive Foundation • Story Events & Feelings",
        visualCues: `${bp.emoji} ${bp.object} → 😟 Small problem → ✨ Smart fix → 😊 ${bp.feeling}`,
        l1: { zh: bp.zh, yue: bp.zh, tl: `Buod: Nalutas ni ${bp.hero} ang problema at naging masaya.`, ur: `خلاصہ: ${bp.hero} نے مسئلہ حل کیا اور خوش ہو گیا۔` },
        glosses: [`${bp.emoji} ${bp.object}`, `😊 ${bp.feeling}`],
        text: `${bp.hero} goes to the ${bp.setting} with a ${bp.object}. Oh no! The ${bp.object} ${bp.problem}. ${bp.hero} stops to think and ${bp.solution}. Soon everything is fixed, and ${bp.hero} feels ${bp.feeling}!`,
        evidenceWords: [bp.hero.toLowerCase(), bp.object.split(" ").pop(), bp.feeling.split(" ")[0]],
        questions: [
          shuffleQuestionOptions(
            `Where does ${bp.hero} go in this story?`,
            `To the ${bp.setting}`,
            "To a neighbor's backyard",
            "To a community sports field",
            `The story begins with ${bp.hero} going to the ${bp.setting}.`,
            { strategy: "Questioning", text: "Ask 'Where does the story happen?' and check the opening sentence for the place.", textZh: "策略提示——提问：问问自己“故事发生在哪里？”，查看第一句中的地点。" }
          ),
          shuffleQuestionOptions(
            `How did ${bp.hero} solve the problem?`,
            `${bp.hero} ${bp.solution}`,
            `${bp.hero} decided to go home early`,
            `${bp.hero} waited for someone else to notice`,
            `The passage explains that ${bp.hero} ${bp.solution}.`,
            { strategy: "Summarizing", text: "Trace the story steps from the problem to what happened right after stopping to think.", textZh: "策略提示——总结：顺着故事步骤，看看停下来思考后做了什么来解决问题。" }
          ),
          shuffleQuestionOptions(
            `How does ${bp.hero} feel at the end?`,
            `${bp.feeling}`,
            "Worried and tired",
            "Unsure about what to do next",
            `At the end, ${bp.hero} feels ${bp.feeling}.`,
            { strategy: "Visualizing", text: "Picture the final moment of the story—what expression would be on the character's face?", textZh: "策略提示——视觉化想象：想象故事最后一刻的画面，人物脸上会是什么表情？" }
          )
        ]
      };
    } else if (bandKey === "core-g4") {
      const title = `${bp.hero} and the ${bp.object.replace(/\b\w/g, (m) => m.toUpperCase())} (#${cycle})`;
      passage = {
        difficulty,
        title,
        skill: "Auto-Adaptive Literature • Character Inference & Craft",
        text: `At ${bp.setting}, everyone was preparing for an important afternoon when ${bp.hero} inspected the ${bp.object} and ${bp.action}. A hush fell over the group as minutes ticked away and no quick replacement could be found.\n\n${bp.contrast.charAt(0).toUpperCase() + bp.contrast.slice(1)}, ${bp.hero} took a deep breath, stayed focused, and ${bp.cleverMove}. By the time everyone looked back around, the obstacle had already been solved smoothly.`,
        evidenceWords: [bp.hero.toLowerCase(), bp.object.split(" ").pop(), "focused", "solved"],
        questions: [
          shuffleQuestionOptions(
            `Which character trait best describes ${bp.hero}?`,
            bp.moodWord.charAt(0).toUpperCase() + bp.moodWord.slice(1),
            "Cautious and hesitant to act",
            "Impatient and eager to finish quickly",
            `${bp.hero} stayed focused and ${bp.cleverMove}, showing a ${bp.moodWord} character.`,
            { strategy: "Making Inferences", text: "Combine the character's actions with how they reacted under pressure to infer their strongest trait.", textZh: "策略提示——推论：结合人物的行动和面对压力时的反应，推断其最突出的性格特点。" }
          ),
          shuffleQuestionOptions(
            `Why did the author mention what the other people were doing?`,
            `To contrast their reaction with ${bp.hero}'s calm problem-solving`,
            "To show that the group needed more time to prepare",
            "To explain how the group arrived at the location",
            `Contrasting others' reactions highlights how steady and creative ${bp.hero} remained.`,
            { strategy: "Questioning", text: "Ask: why did the author show two different reactions side by side in the same sentence?", textZh: "策略提示——提问：问问自己，作者为什么要在同一句话里并列描写两种不同的反应？" }
          ),
          shuffleQuestionOptions(
            `What was the key turning point in the passage?`,
            `${bp.hero} ${bp.cleverMove}`,
            `${bp.hero} first noticed the problem with the ${bp.object}`,
            "The group paused to look for a quick replacement",
            `That decisive action resolved the obstacle before others even realized it.`,
            { strategy: "Summarizing", text: "Put the problem and outcome in order—spot the exact action that shifted the situation.", textZh: "策略提示——总结：把问题和结果按顺序理清，找出扭转局面的关键动作。" }
          )
        ]
      };
    } else {
      const title = `The ${bp.artifact.replace(/^an?\s+/i, "").replace(/\b\w/g, (m) => m.toUpperCase())} (#${cycle})`;
      passage = {
        difficulty,
        title,
        skill: "Auto-Adaptive Stretch Literature • Theme & Nuanced Inference",
        text: `Inside ${bp.setting}, ${bp.hero} paused over ${bp.artifact}, studying its weathered markings under the narrow beam of a desk lamp. At first glance, it looked like an ordinary relic that could easily be packed away and forgotten.\n\nAlthough ${bp.tension}, ${bp.hero} refused to rush past the smaller details. Slowing down to examine every edge paid off unexpectedly: ${bp.insight}.\n\nAs the rest of the room moved on to the next task, ${bp.hero} lingered for a moment, quietly reflecting on how ${bp.theme}.`,
        evidenceWords: [bp.hero.toLowerCase(), "examined", "details", "reflected"],
        questions: [
          shuffleQuestionOptions(
            "Which central theme is best developed through this scene?",
            bp.theme.charAt(0).toUpperCase() + bp.theme.slice(1),
            "Finishing a job quickly prevents unnecessary delays",
            "Historical objects are best preserved by leaving them untouched",
            `The narrative shows that ${bp.theme}.`,
            { strategy: "Determining Importance", text: "Look beyond the specific setting and ask what universal lesson a reader can apply to their own life.", textZh: "策略提示——确定重点：跳出具体场景，思考读者可以从中提炼出什么普遍适用的人生道理。" }
          ),
          shuffleQuestionOptions(
            `What obstacle created tension for ${bp.hero}?`,
            bp.tension.charAt(0).toUpperCase() + bp.tension.slice(1),
            "The dim desk lamp made it impossible to see the markings",
            "Others in the room disagreed about what the relic was worth",
            `The external pressure (${bp.tension}) tested ${bp.hero}'s patience.`,
            { strategy: "Monitoring Comprehension", text: "Spot the concession signal word ('Although') to identify the pressure pushing against the protagonist.", textZh: "策略提示——理解监控：找到转折信号词（“Although”），辨别给主角带来压力的阻碍。" }
          ),
          shuffleQuestionOptions(
            `What did ${bp.hero}'s careful attention ultimately uncover or accomplish?`,
            bp.insight.charAt(0).toUpperCase() + bp.insight.slice(1),
            "It convinced the rest of the room to pause their work and help",
            "It showed that the relic belonged in a different archive box",
            `Because ${bp.hero} slowed down, ${bp.insight}.`,
            { strategy: "Connecting", text: "Connect the protagonist's refusal to rush with the exact breakthrough that follows.", textZh: "策略提示——建立联系：把主角不愿匆忙行事的态度与随后出现的突破联系起来。" }
          )
        ]
      };
    }
  } else if (areaId === "info-evidence") {
    if (bandKey === "eal-foundation") {
      const title = `${bp.emoji} Amazing ${bp.topic} (#${cycle})`;
      passage = {
        difficulty,
        title,
        skill: "Auto-Adaptive Foundation • Informational Facts",
        visualCues: `${bp.emoji} ${bp.topic} • Key survival facts`,
        l1: { zh: bp.zh, yue: bp.zh, tl: `Kaalaman tungkol sa ${bp.topic}.`, ur: `${bp.topic} کے بارے میں آسان معلومات۔` },
        glosses: [`${bp.emoji} ${bp.topic}`],
        text: `${bp.topic} are amazing living things in nature. They ${bp.fact1}. They also ${bp.fact2}. Best of all, ${bp.topic.toLowerCase()} ${bp.fact3}!`,
        evidenceWords: [bp.topic.toLowerCase().split(" ")[0], "nature", "amazing"],
        questions: [
          shuffleQuestionOptions(
            `What is one true fact about ${bp.topic.toLowerCase()}?`,
            `They ${bp.fact1}`,
            "They live only in snowy mountain caves",
            "They stay hidden underground all year",
            `The passage states that they ${bp.fact1}.`,
            { strategy: "Questioning", text: "Ask 'What does the text tell us about where or how they live?' and verify the fact.", textZh: "策略提示——提问：问问自己“文章怎么介绍它们的生活方式？”，回到文中核对事实。" }
          ),
          shuffleQuestionOptions(
            `What else can ${bp.topic.toLowerCase()} do?`,
            `They ${bp.fact2}`,
            "They build tall mud nests in trees",
            "They change colors to match the sky",
            `The text explains that they ${bp.fact2}.`,
            { strategy: "Determining Importance", text: "Focus on the specific body feature or action described in the middle sentence.", textZh: "策略提示——确定重点：关注中间句子里描写的具体身体特点或行为。" }
          ),
          shuffleQuestionOptions(
            `Which detail is at the end of the passage?`,
            `${bp.topic} ${bp.fact3}`,
            `${bp.topic} travel in large flocks each winter`,
            `${bp.topic} sleep during the rainy season`,
            `The final sentence shares that ${bp.topic.toLowerCase()} ${bp.fact3}.`,
            { strategy: "Summarizing", text: "Review the closing fact that explains how they survive or help nature.", textZh: "策略提示——总结：回顾结尾那句说明它们如何生存或帮助自然的事实。" }
          )
        ]
      };
    } else if (bandKey === "core-g4") {
      const title = `How ${bp.topic} Work (#${cycle})`;
      passage = {
        difficulty,
        title,
        skill: "Auto-Adaptive Informational • Cause/Effect & Evidence",
        text: `Around the world, planners and scientists are taking a closer look at ${bp.topic.toLowerCase()}. These practical systems rely on ${bp.phenomenon}, turning everyday natural features into dependable tools.\n\nBecause of this thoughtful design, ${bp.benefit}. Researchers also point out that ${bp.evidence}, making this approach both smart and sustainable for growing communities.`,
        evidenceWords: [bp.topic.toLowerCase().split(" ")[0], "natural", "researchers", "sustainable"],
        questions: [
          shuffleQuestionOptions(
            `What is a major benefit of ${bp.topic.toLowerCase()}?`,
            bp.benefit.charAt(0).toUpperCase() + bp.benefit.slice(1),
            "They require less planning than traditional city projects",
            "They completely replace the need for natural habitats",
            `The passage explains that ${bp.benefit}.`,
            { strategy: "Monitoring Comprehension", text: "Look for the cause-and-effect link ('Because of this') to trace the positive result.", textZh: "策略提示——理解监控：找到因果连接词（“Because of this”），追踪带来的积极结果。" }
          ),
          shuffleQuestionOptions(
            `Which supporting evidence do researchers share?`,
            bp.evidence.charAt(0).toUpperCase() + bp.evidence.slice(1),
            "The system works best only during dry winter months",
            "Planners must rebuild the system every few weeks",
            `Researchers highlight that ${bp.evidence}.`,
            { strategy: "Determining Importance", text: "Scan for what researchers specifically point out to prove the idea works.", textZh: "策略提示——确定重点：寻找研究者具体指出的证据，看看它如何证明这个方法有效。" }
          ),
          shuffleQuestionOptions(
            `What makes ${bp.topic.toLowerCase()} possible in the first place?`,
            bp.phenomenon.charAt(0).toUpperCase() + bp.phenomenon.slice(1),
            "Specialized factory materials shipped from overseas",
            "Heavy machinery running continuously overnight",
            `The opening sentence explains that they rely on ${bp.phenomenon}.`,
            { strategy: "Summarizing", text: "Connect the core feature introduced at the start to the outcome described next.", textZh: "策略提示——总结：把开头介绍的核心原理与后面描述的效果联系起来。" }
          )
        ]
      };
    } else {
      const title = `Inside ${bp.topic} (#${cycle})`;
      passage = {
        difficulty,
        title,
        skill: "Auto-Adaptive Stretch Informational • Process & Contrast",
        text: `As cities and ecosystems face mounting environmental pressure, scientists studying ${bp.topic.toLowerCase()} are focusing closely on ${bp.mechanism}. Rather than relying on heavy, resource-draining fixes, this method works with natural forces already present in the environment.\n\nUnlike ${bp.contrast}, this system demonstrates clear, measurable advantages in real-world trials: ${bp.impact}. Each result confirms that small shifts in design can produce outsized benefits over time.\n\nUnderstanding these interactions helps engineers and conservationists collaborate on smarter, more resilient solutions for future generations.`,
        evidenceWords: ["scientists", "measurable", "interactions", "resilient"],
        questions: [
          shuffleQuestionOptions(
            `How does ${bp.topic.toLowerCase()} achieve its results?`,
            `Through ${bp.mechanism}`,
            "By replacing natural cycles with artificial controls",
            "By limiting real-world trials to controlled laboratories",
            `The opening sentence specifies that it works through ${bp.mechanism}.`,
            { strategy: "Determining Importance", text: "Identify the exact scientific mechanism explained before the comparison.", textZh: "策略提示——确定重点：在对比之前找出文章解释的具体科学机制。" }
          ),
          shuffleQuestionOptions(
            "What contrast does the author use to highlight this system's strength?",
            `It is compared against ${bp.contrast}`,
            "It is compared against early laboratory prototypes",
            "It is compared against seasonal weather forecasts",
            `The word 'Unlike' contrasts it with ${bp.contrast}.`,
            { strategy: "Monitoring Comprehension", text: "Use the contrast signal word ('Unlike') to see what older or weaker approach is being compared.", textZh: "策略提示——理解监控：借助对比信号词（“Unlike”），看看文章拿它和什么旧方法进行了对比。" }
          ),
          shuffleQuestionOptions(
            "Which measurable impact supports the author's conclusion?",
            bp.impact.charAt(0).toUpperCase() + bp.impact.slice(1),
            "It eliminates the need for engineers to monitor local ecosystems",
            "It produces results immediately without requiring design shifts",
            `The text cites the concrete outcome that ${bp.impact}.`,
            { strategy: "Questioning", text: "Ask 'What concrete proof shows this system works?' and inspect the evidence after the colon.", textZh: "策略提示——提问：问问自己“有什么具体证据表明这个系统有效？”，查看冒号后的内容。" }
          )
        ]
      };
    }
  } else if (areaId === "vocab-context") {
    if (bandKey === "eal-foundation") {
      const title = `🔎 Word Detective: ${bp.target} (#${cycle})`;
      passage = {
        difficulty,
        title,
        skill: "Auto-Adaptive Foundation • Compound Words & Clues",
        visualCues: `🧩 ${bp.parts} = ${bp.target}`,
        l1: { zh: bp.zh, yue: bp.zh, tl: `Salita: ${bp.target} (${bp.parts}).`, ur: `لفظ: ${bp.target} (${bp.parts})۔` },
        glosses: [`🧩 ${bp.target} (${bp.parts})`],
        text: `${bp.sentence} You can break "${bp.target}" into two smaller words (${bp.parts}) to remember what it means!`,
        evidenceWords: [bp.target],
        questions: [
          shuffleQuestionOptions(
            `Which two smaller words make "${bp.target}"?`,
            bp.parts,
            `${bp.target.slice(0, 3)} + ${bp.target.slice(3)}`,
            `${bp.parts.split(" + ")[0]} + ${bp.parts.split(" + ")[0]}`,
            `"${bp.target}" joins ${bp.parts}.`,
            { strategy: "Monitoring Comprehension", text: "Split the target word right down the middle and check both smaller words.", textZh: "策略提示——理解监控：把目标词从中间拆开，检查左右两个小词。" }
          ),
          shuffleQuestionOptions(
            `What does "${bp.target}" mean in this sentence?`,
            bp.meaning.charAt(0).toUpperCase() + bp.meaning.slice(1),
            "A bright place where people play outside",
            "A smooth tool used for drawing pictures",
            `Context clues and word parts show "${bp.target}" means ${bp.meaning}.`,
            { strategy: "Connecting", text: "Put the meanings of both smaller words together and check if they match the sentence.", textZh: "策略提示——建立联系：把两个小词的意思合在一起，看看是否符合句子语境。" }
          ),
          shuffleQuestionOptions(
            "What strategy helps you figure out a compound word?",
            "Breaking it into two smaller words you already know",
            "Looking only at the first letter of the word",
            "Counting how many syllables are in the sentence",
            "Splitting compound words into two root words unlocks their meaning.",
            { strategy: "Determining Importance", text: "Reflect on the reading move you just used to decode the word.", textZh: "策略提示——确定重点：回想刚才用来破解这个词的阅读方法。" }
          )
        ]
      };
    } else if (bandKey === "core-g4") {
      const title = `Word Craft: ${bp.word.toUpperCase()} (#${cycle})`;
      passage = {
        difficulty,
        title,
        skill: "Auto-Adaptive Vocabulary • Affixes, Context & Compounds",
        text: bp.context,
        evidenceWords: [bp.word, bp.contrastWord, bp.compound],
        questions: [
          shuffleQuestionOptions(
            `Using word parts and context clues, what does "${bp.word}" mean?`,
            bp.meaning.charAt(0).toUpperCase() + bp.meaning.slice(1),
            `The opposite of "${bp.root}" in a quiet setting`,
            `To finish "${bp.root}" faster than usual`,
            `Combining the affix (${bp.prefix}) with the root "${bp.root}" shows it means ${bp.meaning}.`,
            { strategy: "Connecting", text: "Cover the affix, find the meaning of the core root word, then test how the affix shifts its meaning in the sentence.", textZh: "策略提示——建立联系：遮住词缀，先想核心词根的意思，再测试词缀在句子里如何改变词义。" }
          ),
          shuffleQuestionOptions(
            `Which word from the sentence is a compound word made of two standalone roots?`,
            bp.compound,
            bp.contrastWord,
            bp.word,
            `"${bp.compound}" combines two complete standalone root words.`,
            { strategy: "Monitoring Comprehension", text: "Test each choice by splitting it into two halves to see which one forms two real standalone words.", textZh: "策略提示——理解监控：把每个选项从中间切开测试，看看哪一个能拆成两个完整的独立单词。" }
          ),
          shuffleQuestionOptions(
            `Which clue word in the sentence helps set up the meaning of "${bp.word}"?`,
            bp.contrastWord,
            bp.compound,
            "before",
            `The word "${bp.contrastWord}" gives a clear contrast/situation clue.`,
            { strategy: "Monitoring Comprehension", text: "Re-read the first half of the sentence to spot the descriptive clue that contrasts with or leads into the target word.", textZh: "策略提示——理解监控：重读前半句，找出与目标词形成对比或铺垫的线索词。" }
          )
        ]
      };
    } else {
      const title = `Precision Vocabulary: ${bp.word.toUpperCase()} (#${cycle})`;
      passage = {
        difficulty,
        title,
        skill: "Auto-Adaptive Stretch Vocabulary • Antonym Clues & Nuance",
        text: bp.context,
        evidenceWords: [bp.word, bp.antonym],
        questions: [
          shuffleQuestionOptions(
            `Based on context clues, what does "${bp.word}" most nearly mean?`,
            bp.meaning.charAt(0).toUpperCase() + bp.meaning.slice(1),
            `Similar in meaning to "${bp.antonym}"`,
            "Repeated several times for emphasis",
            `The contrast with "${bp.antonym}" and surrounding details show "${bp.word}" means ${bp.meaning}.`,
            { strategy: "Monitoring Comprehension", text: "Locate the contrast signal phrase and use the opposite meaning of the paired word to test your definition.", textZh: "策略提示——理解监控：找到表示对比的信号短语，借助配对反义词的意思反向推导词义。" }
          ),
          shuffleQuestionOptions(
            `Which word in the sentence acts as an antonym (opposite) clue for "${bp.word}"?`,
            bp.antonym,
            "approach",
            "records",
            `"${bp.antonym}" is set in direct contrast to "${bp.word}".`,
            { strategy: "Determining Importance", text: "Scan the sentence for the contrasting word that carries the opposite shade of meaning.", textZh: "策略提示——确定重点：在句子中找出与目标词意思相反的对比词。" }
          ),
          shuffleQuestionOptions(
            "How do classical word roots or contrast signals help on challenging texts?",
            "They let readers deduce unfamiliar academic meanings without stopping their flow",
            "They show which sentences contain the author's main opinion",
            "They replace the need to read the rest of the paragraph",
            "Combining morphology and contrast clues unlocks advanced academic vocabulary.",
            { strategy: "Connecting", text: "Reflect on how you combined word structure and sentence contrast to solve the first question.", textZh: "策略提示——建立联系：回想刚才你是如何把词根结构和句子对比结合起来解出第一题的。" }
          )
        ]
      };
    }
  } else {
    if (bandKey === "eal-foundation") {
      const title = `${bp.emoji} ${bp.topic} (#${cycle})`;
      passage = {
        difficulty,
        title,
        skill: "Auto-Adaptive Foundation • Main Idea",
        visualCues: `${bp.emoji} ${bp.topic} → 👍 Good habit`,
        l1: { zh: bp.zh, yue: bp.zh, tl: `Pangunahing Ideya: ${bp.topic}.`, ur: `مرکزی خیال: ${bp.topic}۔` },
        glosses: [`${bp.emoji} ${bp.topic}`],
        text: `${bp.topic} is a great habit every day. First, it ${bp.point1}. Second, it ${bp.point2}. Everyone can practice this helpful habit!`,
        evidenceWords: [bp.topic.toLowerCase().split(" ")[0], "habit", "helpful"],
        questions: [
          shuffleQuestionOptions(
            "What is the main idea of this passage?",
            bp.summary,
            "How to plan a weekend trip with family",
            "Why students should finish homework early",
            `Every sentence supports the idea that ${bp.summary.toLowerCase()}.`,
            { strategy: "Summarizing", text: "Put both reasons together under one big idea that matches the whole passage.", textZh: "策略提示——总结：把两个理由合在一起，选出能概括整篇文章的中心思想。" }
          ),
          shuffleQuestionOptions(
            "What is one reason this habit is helpful?",
            `It ${bp.point1}`,
            "It takes only a few seconds each week",
            "It helps you pack your backpack faster",
            `The text explains that it ${bp.point1}.`,
            { strategy: "Determining Importance", text: "Check the first supporting reason introduced after the topic sentence.", textZh: "策略提示——确定重点：查看主题句后面给出的第一个理由。" }
          ),
          shuffleQuestionOptions(
            "What is a second detail that supports the main idea?",
            `It ${bp.point2}`,
            "It is only practiced during rainy days",
            "It requires special tools from a store",
            `The second supporting detail says it ${bp.point2}.`,
            { strategy: "Questioning", text: "Ask 'What is the second benefit listed?' and scan for the signal word 'Second'.", textZh: "策略提示——提问：问问自己“列出的第二个好处是什么？”，寻找信号词“Second”。" }
          )
        ]
      };
    } else if (bandKey === "core-g4") {
      const title = `Why Communities Try ${bp.topic} (#${cycle})`;
      passage = {
        difficulty,
        title,
        skill: "Auto-Adaptive Informational • Main Idea & Purpose",
        text: `${bp.claim}. Many schools and families overlook simple daily habits that could save resources while bringing neighbors together.\n\nFor example, ${bp.detail1}. In addition, ${bp.detail2}. More neighborhoods should explore how ${bp.topic.toLowerCase()} can make daily life cleaner, healthier, and more connected.`,
        evidenceWords: [bp.topic.toLowerCase().split(" ")[0], "neighborhoods", "example"],
        questions: [
          shuffleQuestionOptions(
            "Which sentence best states the main idea?",
            bp.claim,
            "Most neighborhoods prefer keeping their current routines",
            "Community projects succeed only when schools provide funding",
            `The whole paragraph builds evidence around the main idea: ${bp.claim}.`,
            { strategy: "Summarizing", text: "Choose the umbrella idea that covers both examples instead of just one small detail.", textZh: "策略提示——总结：选出像“大伞”一样能涵盖两个例子的主旨，而不是单个小细节。" }
          ),
          shuffleQuestionOptions(
            "What is the author's main purpose for writing this passage?",
            `To ${bp.purpose}`,
            "To compare two different neighborhood schedules",
            "To explain the history of how community programs began",
            `Sharing benefits and concluding 'More neighborhoods should explore...' aims to ${bp.purpose}.`,
            { strategy: "Determining Importance", text: "Notice the author's recommendation word ('should') to decide whether the goal is to entertain or persuade.", textZh: "策略提示——确定重点：留意作者表达建议的词（“should”），判断写作目的是娱乐还是说服。" }
          ),
          shuffleQuestionOptions(
            "Which detail supports the author's claim?",
            bp.detail1.charAt(0).toUpperCase() + bp.detail1.slice(1),
            "Neighbors meet once a year to vote on school rules",
            "Families must buy new equipment every semester",
            `The text specifically cites that ${bp.detail1}.`,
            { strategy: "Questioning", text: "Look for the concrete example introduced by 'For example' to verify the supporting detail.", textZh: "策略提示——提问：找一找“For example”引出的具体例子来核对支持细节。" }
          )
        ]
      };
    } else {
      const title = `Evaluating ${bp.topic} (#${cycle})`;
      passage = {
        difficulty,
        title,
        skill: "Auto-Adaptive Stretch Informational • Claims & Counterarguments",
        text: `Across rapidly growing cities, advocates argue that ${bp.claim.toLowerCase()}. As communities search for practical upgrades that balance cost with long-term impact, projects like ${bp.topic.toLowerCase()} have drawn growing attention.\n\nWhile ${bp.counter}, real-world trials tell a compelling story: ${bp.evidence}. Looking at concrete data helps move the debate beyond first impressions.\n\nWeighing both upfront concerns and measurable outcomes shows why forward-thinking planners continue testing and refining this innovation.`,
        evidenceWords: ["advocates", "compelling", "measurable", "innovation"],
        questions: [
          shuffleQuestionOptions(
            "What is the central claim of this passage?",
            bp.claim,
            "Cities should delay new upgrades until every concern disappears",
            "Upfront costs usually outweigh long-term environmental gains",
            `The passage centers on the claim that ${bp.claim.toLowerCase()}.`,
            { strategy: "Summarizing", text: "Distill the main claim that the real-world evidence is used to support.", textZh: "策略提示——总结：提炼出文中实际数据用来支持的核心主张。" }
          ),
          shuffleQuestionOptions(
            "Why did the author include the concern introduced by 'While'?",
            "To address a counterargument fairly before presenting stronger real-world evidence",
            "To suggest that planners should pause testing until costs drop",
            "To prove that first impressions are usually more reliable than data",
            `Acknowledging that ${bp.counter} and answering it with trial results strengthens the argument.`,
            { strategy: "Questioning", text: "Ask: why would a persuasive writer bring up a critic's worry right before sharing positive trial data?", textZh: "策略提示——提问：问问自己，作者为什么要在给出积极试验数据前先提反对者的担忧？" }
          ),
          shuffleQuestionOptions(
            "Which piece of evidence best counters the skeptics' concern?",
            bp.evidence.charAt(0).toUpperCase() + bp.evidence.slice(1),
            "Advocates believe communities should try new projects quickly",
            "Planners continue debating which cities should test the idea first",
            `The measurable trial outcome (${bp.evidence}) directly supports the innovation.`,
            { strategy: "Determining Importance", text: "Identify the concrete trial evidence after the colon that directly answers the skeptics.", textZh: "策略提示——确定重点：找出冒号后面直接回应质疑者的具体试验数据。" }
          )
        ]
      };
    }
  }

  if (passage && seenSet.has(passage.title)) {
    passage.title = `${passage.title} • Set ${Date.now().toString().slice(-3)}`;
  }
  return passage;
}

function ensureUnseenPassageForStudent(area, band, seenSet) {
  if (!area) return;
  const targetArr =
    band === "eal-foundation"
      ? area.foundationPassages
      : band === "approaching-g4"
      ? (area.approachingPassages = area.approachingPassages || [])
      : band === "stretch-g4"
      ? (area.stretchPassages = area.stretchPassages || [])
      : area.standardPassages;

  const hasUnseen = targetArr.some((p) => !seenSet.has(p.title));
  if (hasUnseen) return;

  const generated = autoGenerateAdaptivePassage(area.areaId, band, seenSet);
  if (generated) {
    if (band === "approaching-g4") {
      generated.skill = generated.skill.replace("Auto-Adaptive", "Auto-Adaptive Approaching");
    }
    targetArr.push(generated);
    state.autoGeneratedCount = (state.autoGeneratedCount || 0) + 1;
    saveState();
  }
}

function addCustomDailyPassage() {
  const areaId = document.getElementById("custom-area-select").value;
  const level = document.getElementById("custom-level-select").value;
  const title = document.getElementById("custom-passage-title").value.trim();
  const text = document.getElementById("custom-passage-text").value.trim();
  const stem = document.getElementById("custom-q-stem").value.trim();
  const correct = document.getElementById("custom-q-correct").value.trim();
  const wrong1 = document.getElementById("custom-q-wrong1").value.trim() || "Not supported by the text";
  const msg = document.getElementById("custom-passage-msg");

  if (!title || !text || !stem || !correct) {
    msg.style.color = "var(--danger)";
    msg.textContent = "Please fill in the title, passage, question, and correct answer.";
    return;
  }

  const area = state.dailyAreas.find((a) => a.areaId === areaId);
  if (!area) return;

  const newEntry = {
    difficulty: 2,
    title,
    skill: "Teacher Custom AERO Quest",
    text,
    evidenceWords: title.split(/\s+/).slice(0, 4),
    questions: [
      {
        stem,
        options: [correct, wrong1, "None of the above"],
        answer: 0,
        explanation: `Correct! "${correct}" is supported by the passage.`
      }
    ]
  };

  if (level === "foundation") {
    area.foundationPassages.unshift(newEntry);
  } else if (level === "approaching") {
    area.approachingPassages = area.approachingPassages || [];
    area.approachingPassages.unshift(newEntry);
  } else if (level === "stretch") {
    area.stretchPassages = area.stretchPassages || [];
    area.stretchPassages.unshift(newEntry);
  } else {
    area.standardPassages.unshift(newEntry);
  }

  document.getElementById("custom-passage-title").value = "";
  document.getElementById("custom-passage-text").value = "";
  document.getElementById("custom-q-stem").value = "";
  document.getElementById("custom-q-correct").value = "";
  document.getElementById("custom-q-wrong1").value = "";
  msg.style.color = "var(--accent)";
  msg.textContent = `✅ Added "${title}" to the live unseen pool!`;

  saveState();
  renderTeacherDashboard();
}

/* =====================================================================
   11. WORD GAMES ARCADE (6 GAMES — AUTO-REGENERATING ITERATIONS PER STUDENT)
   ===================================================================== */
function getArcadeSeenList(gameKey) {
  const stu = getCurrentStudent();
  if (!stu) return [];
  ensureStudentSafeguardFields(stu);
  if (!Array.isArray(stu.arcadeSeen[gameKey])) stu.arcadeSeen[gameKey] = [];
  return stu.arcadeSeen[gameKey];
}

function getArcadeIteration(gameKey) {
  const stu = getCurrentStudent();
  if (!stu) return 1;
  ensureStudentSafeguardFields(stu);
  if (!stu.arcadeIteration[gameKey]) stu.arcadeIteration[gameKey] = 1;
  return stu.arcadeIteration[gameKey];
}

function markArcadeItemSeen(gameKey, itemId) {
  const stu = getCurrentStudent();
  if (!stu || itemId === undefined || itemId === null) return;
  ensureStudentSafeguardFields(stu);
  if (!Array.isArray(stu.arcadeSeen[gameKey])) stu.arcadeSeen[gameKey] = [];
  if (!stu.arcadeSeen[gameKey].includes(itemId)) {
    stu.arcadeSeen[gameKey].push(itemId);
    saveState();
    queueStudentCloudSync(stu);
  }
}

function advanceArcadeIteration(gameKey) {
  const stu = getCurrentStudent();
  if (!stu) return 2;
  ensureStudentSafeguardFields(stu);
  stu.arcadeIteration[gameKey] = (stu.arcadeIteration[gameKey] || 1) + 1;
  saveState();
  queueStudentCloudSync(stu);
  return stu.arcadeIteration[gameKey];
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* --- GAME 1: READQUEST WORDLE (STARTER + AUTO-REGENERATED 5-LETTER POOL) --- */
const WORDLE_WORDS = [
  { word: "THEME", clue: "📖 Literature: The big message or lesson an author shares in a story." },
  { word: "INFER", clue: "🔎 Reading: Combining text clues with what you know to figure something out." },
  { word: "TRAIT", clue: "🎭 Literature: A word that describes a character's personality." },
  { word: "GENRE", clue: "📚 Craft: A category of writing such as mystery, poetry, or biography." },
  { word: "CLUES", clue: "💡 Vocabulary: Hints in surrounding sentences that unlock word meanings." },
  { word: "CLAIM", clue: "📣 Informational: The main point or argument an author wants to prove." },
  { word: "CAUSE", clue: "⚡ Text Structure: The reason why an event happens." },
  { word: "QUOTE", clue: "💬 Evidence: Exact words copied from a text inside quotation marks." },
  { word: "FABLE", clue: "🦊 Genre: A short story, often with animals, that teaches a moral." },
  { word: "VERSE", clue: "🎵 Poetry: A single line or section of a poem." },
  { word: "TOPIC", clue: "🧭 Main Idea: The general subject an informational text is about." },
  { word: "VOICE", clue: "🗣️ Craft: The unique style and personality a writer brings to a text." },
  { word: "DRAFT", clue: "✍️ Writing: An early version of a story or essay before final editing." },
  { word: "PROSE", clue: "📄 Craft: Ordinary written language in sentences and paragraphs (not poetry)." },
  { word: "SHIFT", clue: "🔄 Structure: A noticeable change in mood, setting, or perspective." },
  { word: "STAGE", clue: "🎬 Drama: The place where actors perform a play." },
  { word: "INDEX", clue: "📑 Text Feature: An alphabetical list of topics and page numbers at the back of a book." },
  { word: "MORAL", clue: "🌟 Literature: A lesson about right and wrong taught by a story." }
];

const WORDLE_EXPANSION_WORDS = [
  { word: "SOLAR", clue: "☀️ Science: Relating to energy or light that comes from the sun." },
  { word: "TIDAL", clue: "🌊 Science: Caused by the regular rising and falling of ocean tides." },
  { word: "RADAR", clue: "📡 Weather: A system that uses radio waves to track approaching rainstorms." },
  { word: "FERNS", clue: "🌿 Nature: Green leafy plants that grow in shaded, damp forest trails." },
  { word: "SURGE", clue: "🌊 Weather: A sudden, powerful forward rush of ocean water or wind." },
  { word: "SONIC", clue: "🔊 Science: Having to do with sound or the speed of sound." },
  { word: "SCOFF", clue: "💬 Literature: To speak about something in a mocking or dismissive way." },
  { word: "FERRY", clue: "⛴️ Harbour: A boat that carries passengers back and forth across water." },
  { word: "KAYAK", clue: "🛶 Harbour: A narrow boat moved through water with a double-bladed paddle." },
  { word: "TRUNK", clue: "🐘 Nature: An elephant's long, flexible nose or the main stem of a tree." },
  { word: "ROOTS", clue: "🌱 Plants: Underground plant parts that hold soil and drink water." },
  { word: "BLOOM", clue: "🌸 Nature: When a flower opens its petals in spring or summer." },
  { word: "CRAFT", clue: "🛠️ Literature: Skillful techniques an author uses to shape a story." },
  { word: "HUMOR", clue: "😄 Literature: Funny or amusing qualities in a story or poem." },
  { word: "IRONY", clue: "🎭 Stretch ELA: When the outcome is the opposite of what was expected." },
  { word: "PIVOT", clue: "🔄 Story: A turning point where a plot or character changes direction." },
  { word: "VIVID", clue: "🎨 Writing: Producing clear, bright, lifelike pictures in a reader's mind." },
  { word: "LOGIC", clue: "🧠 Reasoning: Clear, sensible thinking supported by facts and evidence." },
  { word: "PROOF", clue: "🔍 Evidence: Facts or details from a text that show a claim is true." },
  { word: "TITLE", clue: "📖 Text Feature: The name of a book, chapter, or article." },
  { word: "CHART", clue: "📊 Text Feature: A visual table or graph that organizes information." },
  { word: "ATLAS", clue: "🗺️ Reference: A book of maps showing countries, rivers, and landforms." },
  { word: "RHYME", clue: "🎶 Poetry: Words that end with the same sound, like 'bright' and 'night'." },
  { word: "METER", clue: "📏 Poetry / Root: A rhythmic beat in poetry, or the Greek root meaning 'measure'." }
];

function getWordlePool() {
  const map = new Map();
  WORDLE_WORDS.forEach((item) => map.set(item.word, item));
  WORDLE_EXPANSION_WORDS.forEach((item) => {
    if (!map.has(item.word)) map.set(item.word, item);
  });
  // Also auto-mine any 5-letter words from CHILDRENS_DICTIONARY
  if (typeof CHILDRENS_DICTIONARY === "object") {
    Object.entries(CHILDRENS_DICTIONARY).forEach(([k, v]) => {
      const upper = k.toUpperCase();
      if (/^[A-Z]{5}$/.test(upper) && !map.has(upper) && v && v.def) {
        map.set(upper, { word: upper, clue: `📖 Dictionary (${v.pos || "word"}): ${v.def}` });
      }
    });
  }
  return Array.from(map.values());
}

let wordleState = { id: "", target: "THEME", clue: "", guesses: [], current: "", done: false, iter: 1 };

function initWordleGame() {
  const pool = getWordlePool();
  const seen = getArcadeSeenList("wordle");
  let unseen = pool.filter((item) => !seen.includes(item.word) && item.word !== wordleState.target);
  let iter = getArcadeIteration("wordle");

  if (unseen.length === 0) {
    // Exhausted all words -> auto-regenerate into a brand-new Mastery Iteration
    const stu = getCurrentStudent();
    if (stu && stu.arcadeSeen) stu.arcadeSeen.wordle = [];
    iter = advanceArcadeIteration("wordle");
    unseen = pool.filter((item) => item.word !== wordleState.target);
  }

  const pick = unseen[Math.floor(Math.random() * unseen.length)] || pool[0];
  wordleState = { id: pick.word, target: pick.word, clue: pick.clue, guesses: [], current: "", done: false, iter };
  document.getElementById("wordle-clue").textContent = `${pick.clue}${iter > 1 ? ` (Iteration ${iter})` : ""}`;
  document.getElementById("wordle-status").textContent = "";
  renderWordle();
}

function renderWordle() {
  const board = document.getElementById("wordle-board");
  const kb = document.getElementById("wordle-keyboard");
  if (!board || !kb) return;

  let rowsHtml = "";
  for (let r = 0; r < 6; r++) {
    const guess = wordleState.guesses[r] || (r === wordleState.guesses.length ? wordleState.current : "");
    const submitted = r < wordleState.guesses.length;
    let tilesHtml = "";
    for (let c = 0; c < 5; c++) {
      const ch = guess[c] || "";
      let cls = "wordle-tile";
      if (submitted && ch) {
        if (wordleState.target[c] === ch) cls += " correct";
        else if (wordleState.target.includes(ch)) cls += " present";
        else cls += " absent";
      }
      tilesHtml += `<div class="${cls}">${ch}</div>`;
    }
    rowsHtml += `<div class="wordle-row">${tilesHtml}</div>`;
  }
  board.innerHTML = rowsHtml;

  const rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
  kb.innerHTML = rows
    .map((row, idx) => {
      const keys = row
        .split("")
        .map((k) => `<button class="kb-key" onclick="handleWordleKey('${k}')">${k}</button>`)
        .join("");
      if (idx === 2) {
        return `<div class="kb-row"><button class="kb-key" onclick="handleWordleKey('ENTER')">GO</button>${keys}<button class="kb-key" onclick="handleWordleKey('DEL')">⌫</button></div>`;
      }
      return `<div class="kb-row">${keys}</div>`;
    })
    .join("");
}

function handleWordleKey(key) {
  if (wordleState.done) return;
  if (key === "DEL") {
    wordleState.current = wordleState.current.slice(0, -1);
  } else if (key === "ENTER") {
    if (wordleState.current.length !== 5) return;
    wordleState.guesses.push(wordleState.current);
    const total = getWordlePool().length;
    if (wordleState.current === wordleState.target) {
      wordleState.done = true;
      markArcadeItemSeen("wordle", wordleState.id);
      const count = getArcadeSeenList("wordle").length;
      document.getElementById("wordle-status").textContent = `🎉 Solved ${wordleState.target}! (${count}/${total} • Iter ${wordleState.iter}) Tap 🔄 New!`;
    } else if (wordleState.guesses.length >= 6) {
      wordleState.done = true;
      markArcadeItemSeen("wordle", wordleState.id);
      document.getElementById("wordle-status").textContent = `Word was ${wordleState.target}. Tap 🔄 New to try a fresh one!`;
    }
    wordleState.current = "";
  } else if (wordleState.current.length < 5) {
    wordleState.current += key;
  }
  renderWordle();
}

/* --- GAME 2: VOCABULARY WORD SEARCH (AUTO-GENERATES FRESH BOARDS ON EXHAUSTION) --- */
const WS_SETS = [
  { id: "ws-0", label: "Story Elements", words: ["INFER", "THEME", "PLOT", "TRAIT", "GENRE", "SIMILE"] },
  { id: "ws-1", label: "Text Features", words: ["CAPTION", "INDEX", "LEGEND", "CHART", "HEADING", "MAP"] },
  { id: "ws-2", label: "Word Parts", words: ["PREFIX", "SUFFIX", "ROOT", "CLUE", "CONTEXT", "MEANING"] },
  { id: "ws-3", label: "Science & Nature", words: ["KELP", "TIDAL", "MANGROVE", "SOLAR", "NECTAR", "RADAR"] },
  { id: "ws-4", label: "Reading Strategies", words: ["CONNECT", "SUMMARY", "PREDICT", "VISUAL", "ASK", "MONITOR"] },
  { id: "ws-5", label: "Character Traits", words: ["BRAVE", "PATIENT", "CALM", "HONEST", "CLEVER", "LOYAL"] }
];

function generateDynamicWordSearchSet(iterNum) {
  const candidates = new Set();
  if (typeof CHILDRENS_DICTIONARY === "object") {
    Object.keys(CHILDRENS_DICTIONARY).forEach((w) => {
      const up = w.toUpperCase();
      if (/^[A-Z]{4,8}$/.test(up)) candidates.add(up);
    });
  }
  if (typeof COMMON_ROOT_WORDS === "object") {
    Object.keys(COMMON_ROOT_WORDS).forEach((w) => {
      const up = w.toUpperCase();
      if (/^[A-Z]{4,8}$/.test(up)) candidates.add(up);
    });
  }
  const picked = shuffleArray(Array.from(candidates)).slice(0, 6);
  return {
    id: `ws-auto-${iterNum}-${Date.now().toString().slice(-4)}`,
    label: `Auto-Generated Mix #${iterNum}`,
    words: picked.length >= 4 ? picked : ["LANTERN", "BREEZE", "HARBOUR", "COMPASS", "VESSEL", "GARDEN"]
  };
}

let wsState = { setId: "", label: "", words: [], grid: [], placed: [], found: [], startCell: null };

function initWordSearchGame() {
  const seen = getArcadeSeenList("wordsearch");
  const unseenStarter = WS_SETS.filter((s) => !seen.includes(s.id) && s.id !== wsState.setId);
  let chosenSet;

  if (unseenStarter.length > 0) {
    chosenSet = unseenStarter[Math.floor(Math.random() * unseenStarter.length)];
  } else {
    // All starter themes exhausted -> auto-generate a brand-new vocabulary board!
    const nextIter = advanceArcadeIteration("wordsearch");
    chosenSet = generateDynamicWordSearchSet(nextIter);
  }

  const size = 10;
  const grid = Array.from({ length: size }, () => Array(size).fill(""));
  const placed = [];
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1]
  ];

  chosenSet.words.forEach((word) => {
    let success = false;
    for (let attempt = 0; attempt < 90 && !success; attempt++) {
      const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
      const maxR = dr === 0 ? size - 1 : size - word.length;
      const maxC = dc === 0 ? size - 1 : size - word.length;
      if (maxR < 0 || maxC < 0) continue;
      const r0 = Math.floor(Math.random() * (maxR + 1));
      const c0 = Math.floor(Math.random() * (maxC + 1));
      let fits = true;
      for (let i = 0; i < word.length; i++) {
        const cur = grid[r0 + dr * i][c0 + dc * i];
        if (cur && cur !== word[i]) {
          fits = false;
          break;
        }
      }
      if (fits) {
        const cells = [];
        for (let i = 0; i < word.length; i++) {
          grid[r0 + dr * i][c0 + dc * i] = word[i];
          cells.push(`${r0 + dr * i},${c0 + dc * i}`);
        }
        placed.push({ word, cells });
        success = true;
      }
    }
  });

  const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!grid[r][c]) grid[r][c] = alpha[Math.floor(Math.random() * alpha.length)];
    }
  }

  wsState = { setId: chosenSet.id, label: chosenSet.label, words: placed.map((p) => p.word), grid, placed, found: [], startCell: null };
  document.getElementById("ws-status").textContent = `Theme: ${chosenSet.label}`;
  renderWordSearch();
}

function renderWordSearch() {
  const gridEl = document.getElementById("ws-grid");
  const bankEl = document.getElementById("ws-word-bank");
  if (!gridEl || !bankEl) return;

  const foundCells = new Set();
  wsState.placed.forEach((p) => {
    if (wsState.found.includes(p.word)) {
      p.cells.forEach((cell) => foundCells.add(cell));
    }
  });

  let html = "";
  for (let r = 0; r < wsState.grid.length; r++) {
    for (let c = 0; c < wsState.grid[r].length; c++) {
      const key = `${r},${c}`;
      const cls = foundCells.has(key)
        ? "ws-cell found"
        : wsState.startCell === key
        ? "ws-cell selected"
        : "ws-cell";
      html += `<button class="${cls}" onclick="tapWsCell(${r},${c})">${wsState.grid[r][c]}</button>`;
    }
  }
  gridEl.innerHTML = html;

  bankEl.innerHTML = wsState.words
    .map((w) => {
      const done = wsState.found.includes(w);
      return `<span class="pill ${done ? "green" : "blue"}" style="${done ? "text-decoration:line-through;" : ""}">${w}</span>`;
    })
    .join("");
}

function tapWsCell(r, c) {
  const key = `${r},${c}`;
  if (!wsState.startCell) {
    wsState.startCell = key;
    renderWordSearch();
    return;
  }
  const first = wsState.startCell;
  wsState.startCell = null;

  const match = wsState.placed.find((p) => {
    const end = p.cells[p.cells.length - 1];
    return (p.cells[0] === first && end === key) || (p.cells[0] === key && end === first);
  });

  if (match && !wsState.found.includes(match.word)) {
    wsState.found.push(match.word);
    if (wsState.found.length === wsState.words.length) {
      markArcadeItemSeen("wordsearch", wsState.setId);
      document.getElementById("ws-status").textContent = "🎉 Board complete! Tap 🔄 New for a brand-new board!";
    } else {
      document.getElementById("ws-status").textContent = `✅ Found ${match.word}! (${wsState.found.length}/${wsState.words.length})`;
    }
  }
  renderWordSearch();
}

/* --- GAME 3: SPELLING HIVE (8 STARTER + AUTO-GENERATED 7-LETTER HONEYCOMBS) --- */
const HIVE_SETS = [
  { id: "h-0", center: "R", outer: ["E", "A", "D", "S", "T", "M"], valid: ["READ", "READS", "STAR", "STARE", "STREAM", "MASTER", "DARE", "RATE", "DEAR", "NEAR", "REST", "TEAM", "SMART", "DREAM", "TRADE", "TREAD", "RED", "EAR", "ARE", "ART"] },
  { id: "h-1", center: "L", outer: ["C", "U", "E", "S", "P", "O"], valid: ["CLUE", "CLUES", "CLOSE", "PULSE", "SLOPE", "POLE", "SOLE", "LOOP", "POOL", "COOL", "PLUS", "PULL", "SLIP", "SPELL", "SELL", "CELL"] },
  { id: "h-2", center: "T", outer: ["S", "O", "R", "I", "E", "N"], valid: ["STORY", "STONE", "STORE", "TONE", "NOTE", "NOTES", "REST", "NEST", "SORT", "TORN", "SENT", "RENT", "TENT", "TIRE", "SITE", "TRIO", "INTO", "TEN", "TIN", "TON"] },
  { id: "h-3", center: "A", outer: ["P", "L", "N", "T", "E", "S"], valid: ["PLANT", "PLANTS", "PLANET", "PLANE", "PLATE", "SLATE", "STALE", "LEAST", "TALE", "TALES", "PALE", "LATE", "LANE", "PLAN", "SNAP", "SLAP", "LAST", "PAST", "EAST", "SEAT", "NEAT", "ANT", "PAN", "TAP"] },
  { id: "h-4", center: "I", outer: ["W", "N", "D", "S", "O", "R"], valid: ["WIND", "WINDS", "WORD", "WORDS", "IRON", "RING", "DRIP", "RIND", "SWORD", "INWARD", "WIN", "DIN", "SIN", "RID", "SIR", "SWORN"] },
  { id: "h-5", center: "O", outer: ["B", "K", "S", "H", "E", "L"], valid: ["BOOK", "BOOKS", "LOOK", "LOOKS", "HOOK", "HOOKS", "SHOOK", "SHOE", "HOLE", "SOLE", "BOLD", "LOSE", "HOSE", "HERO", "LOB"] },
  { id: "h-6", center: "E", outer: ["G", "R", "N", "D", "A", "I"], valid: ["READ", "GRADE", "GRAIN", "GRAND", "GARDEN", "DANGER", "ANGER", "RANGE", "NEAR", "DEAR", "GEAR", "DARE", "RIDE", "RAGE", "AGE", "EAR", "RED", "END", "DEN"] },
  { id: "h-7", center: "C", outer: ["H", "A", "R", "T", "S", "E"], valid: ["CHART", "CHARTS", "CRAFT", "CHASE", "CHEAT", "TEACH", "REACH", "SEARCH", "ARCH", "EACH", "CARE", "CASE", "CAST", "CASH", "CHAT", "RACE", "SCAR", "ACRE", "CAT", "CAR", "ACE"] }
];

const HIVE_WORD_BANK = [
  "ABLE","ACRE","ACT","ACTS","AGE","AIR","AIRS","ALE","ALL","AND","ANT","APE","ARC","ARE","ARM","ART","ASH","ASK","ATE",
  "BACK","BAD","BAG","BAKE","BALL","BAND","BANK","BARK","BARN","BASE","BATH","BEAD","BEAM","BEAN","BEAR","BEAT","BED","BEE","BELL","BELT","BEND","BEST","BET","BIG","BIKE","BILL","BIN","BIRD","BIT","BITE","BOAT","BODY","BOLD","BOLT","BONE","BOOK","BOOM","BOOT","BORN","BOSS","BOTH","BOW","BOX","BOY","BRAVE","BREAD","BREAK","BRICK","BRIGHT","BRING","BROAD","BROOK","BROWN","BRUSH","BUILD","BUILT","BUMP","BURN","BUSH","BUSY","BUT",
  "CAGE","CAKE","CALL","CALM","CAME","CAMP","CAN","CANE","CAP","CAPE","CAR","CARD","CARE","CART","CASE","CASH","CAST","CAT","CATCH","CAVE","CELL","CENT","CHAIN","CHAIR","CHALK","CHART","CHASE","CHAT","CHEAP","CHECK","CHEEK","CHEER","CHEST","CHICK","CHIEF","CHILD","CHIN","CHIP","CHOP","CITY","CLAIM","CLAP","CLASS","CLAW","CLAY","CLEAN","CLEAR","CLEVER","CLIFF","CLIMB","CLIP","CLOCK","CLOSE","CLOTH","CLOUD","CLUB","CLUE","COACH","COAL","COAST","COAT","CODE","COIN","COLD","COMB","COME","CONE","COOK","COOL","COPY","CORD","CORE","CORN","COST","COTTAGE","COULD","COUNT","COURT","COVER","COW","CRAB","CRACK","CRAFT","CRANE","CRASH","CRAWL","CREAM","CREEK","CREEP","CREW","CRISP","CROP","CROSS","CROW","CROWD","CROWN","CRUST","CRY","CUB","CUBE","CUP","CURE","CURL","CURVE","CUT",
  "DAD","DAILY","DAMP","DANCE","DANGER","DARE","DARK","DART","DASH","DATA","DATE","DAWN","DAY","DEAD","DEAL","DEAR","DECK","DEEP","DEER","DEN","DENT","DESK","DEW","DIAL","DICE","DID","DIG","DIM","DIME","DINE","DIP","DIRT","DISH","DISK","DIVE","DOCK","DOG","DOLL","DOME","DONE","DOOR","DOT","DOVE","DOWN","DOZE","DRAFT","DRAG","DRAIN","DRAMA","DRAW","DREAM","DRESS","DRIFT","DRILL","DRINK","DRIP","DRIVE","DROP","DROVE","DRUM","DRY","DUCK","DUE","DUG","DULL","DUMP","DUNE","DUSK","DUST","DUTY",
  "EACH","EAGER","EAGLE","EAR","EARLY","EARN","EARTH","EASE","EAST","EASY","EAT","EDGE","EDIT","EGG","EIGHT","ELBOW","ELDER","ELF","ELK","ELM","ELSE","EMBER","EMPTY","END","ENTER","ENTRY","EQUAL","ERASE","ERROR","EVEN","EVENT","EVER","EVERY","EXACT","EXAM","EXTRA","EYE",
  "FACE","FACT","FADE","FAIL","FAIR","FAIRY","FAITH","FAKE","FALL","FAME","FAN","FANG","FAR","FARE","FARM","FAST","FAT","FATE","FAWN","FEAR","FEAST","FED","FEE","FEED","FEEL","FEET","FELL","FELT","FENCE","FERN","FERRY","FETCH","FEW","FIBER","FIELD","FIERCE","FIFTH","FIFTY","FIG","FIGHT","FILE","FILL","FILM","FINAL","FIND","FINE","FIRE","FIRM","FIRST","FISH","FIST","FIT","FIVE","FIX","FIZZ","FLAG","FLAKE","FLAME","FLAP","FLASH","FLAT","FLEA","FLEET","FLESH","FLEW","FLEX","FLICK","FLING","FLINT","FLIP","FLOAT","FLOCK","FLOOD","FLOOR","FLOUR","FLOW","FLOWN","FLUTE","FLY","FOAM","FOCUS","FOG","FOIL","FOLD","FOLK","FOND","FONT","FOOD","FOOL","FOOT","FOR","FORCE","FORD","FORGE","FORK","FORM","FORT","FORTH","FORTY","FORUM","FOSSIL","FOUND","FOUR","FOWL","FOX","FRAME","FRANK","FREE","FRESH","FRIED","FRIEND","FROG","FROM","FRONT","FROST","FROWN","FROZE","FRUIT","FRY","FUEL","FULL","FUME","FUN","FUND","FUNNY","FUR","FUSE","FUSS",
  "GAIN","GALE","GAME","GANG","GAP","GAPE","GARAGE","GARDEN","GARLIC","GAS","GASP","GATE","GAVE","GAZE","GEAR","GECKO","GEEK","GEL","GEM","GENE","GENRE","GENTLE","GERM","GET","GHOST","GIANT","GIFT","GIG","GILL","GIRL","GIVE","GIVEN","GLAD","GLADE","GLANCE","GLARE","GLASS","GLAZE","GLEAM","GLIDE","GLINT","GLOBE","GLOOM","GLORY","GLOSS","GLOVE","GLOW","GLUE","GNAT","GNAW","GOAL","GOAT","GOD","GOES","GOLD","GOLF","GONE","GONG","GOOD","GOOSE","GORGE","GOT","GOWN","GRAB","GRACE","GRADE","GRAIN","GRAND","GRANT","GRAPE","GRAPH","GRASP","GRASS","GRATE","GRAVE","GRAVY","GRAY","GRAZE","GREAT","GREED","GREEK","GREEN","GREET","GREW","GREY","GRID","GRIEF","GRILL","GRIM","GRIN","GRIND","GRIP","GRIT","GROAN","GROOM","GROOVE","GROPE","GROSS","GROUP","GROVE","GROW","GROWL","GROWN","GRUB","GRUNT","GUARD","GUESS","GUEST","GUIDE","GUILD","GUILT","GULF","GULL","GULP","GUM","GUST","GUT","GUY","GYM",
  "HABIT","HACK","HAD","HAIL","HAIR","HALF","HALL","HALT","HAM","HAND","HANG","HARE","HARK","HARM","HARP","HARSH","HAS","HASH","HASTE","HAT","HATCH","HATE","HAUL","HAUNT","HAVE","HAVEN","HAWK","HAY","HAZE","HAZY","HEAD","HEAL","HEAP","HEAR","HEARD","HEART","HEAT","HEAVE","HEAVY","HEDGE","HEED","HEEL","HEFT","HEIR","HELD","HELLO","HELM","HELP","HEM","HEN","HER","HERB","HERD","HERE","HERO","HERON","HERS","HEX","HID","HIDE","HIGH","HIKE","HILL","HILT","HIM","HIND","HINGE","HINT","HIP","HIRE","HIS","HISS","HIT","HITCH","HIVE","HOARD","HOARSE","HOBBY","HOE","HOG","HOIST","HOLD","HOLE","HOLLY","HOME","HOMER","HONEY","HONK","HONOR","HOOD","HOOF","HOOK","HOOP","HOOT","HOP","HOPE","HORN","HORSE","HOSE","HOST","HOT","HOTEL","HOUND","HOUR","HOUSE","HOVE","HOVER","HOW","HOWL","HUB","HUE","HUFF","HUG","HUGE","HULK","HULL","HUM","HUMAN","HUMID","HUMOR","HUMP","HUNCH","HUNG","HUNK","HUNT","HURL","HURRY","HURT","HUSH","HUSK","HUT","HYMN",
  "ICE","ICON","ICY","IDEA","IDEAL","IDIOM","IDLE","IDOL","IF","IGLOO","ILL","IMAGE","IMP","IN","INCH","INDEX","INFER","INGOT","INK","INLET","INN","INNER","INPUT","INSECT","INSIDE","INSIST","INTO","INTRO","ION","IRATE","IRIS","IRON","IRONY","IS","ISLE","ISSUE","IT","ITCH","ITEM","IVORY","IVY",
  "JAB","JACK","JADE","JAG","JAIL","JAM","JAR","JAW","JAY","JAZZ","JEAN","JEEP","JEER","JELLY","JERK","JEST","JET","JEWEL","JIG","JOB","JOG","JOIN","JOINT","JOKE","JOLLY","JOLT","JOT","JOUST","JOY","JUDGE","JUG","JUICE","JUICY","JUMBO","JUMP","JUNE","JUNGLE","JUNK","JURY","JUST","JUT",
  "KALE","KAYAK","KEEL","KEEN","KEEP","KEG","KELP","KEN","KEPT","KERNEL","KETTLE","KEY","KHAKI","KICK","KID","KIN","KIND","KING","KINK","KISS","KIT","KITE","KITTY","KIWI","KNACK","KNEAD","KNEE","KNEEL","KNELT","KNEW","KNIFE","KNIT","KNOB","KNOCK","KNOLL","KNOT","KNOW","KNOWN","KOALA","KRILL",
  "LAB","LABEL","LABOR","LACE","LACK","LAD","LADLE","LADY","LAG","LAID","LAIN","LAIR","LAKE","LAMB","LAME","LAMP","LANCE","LAND","LANE","LAP","LAPSE","LARCH","LARD","LARGE","LARK","LARVA","LASER","LASH","LASSO","LAST","LATCH","LATE","LATER","LATHE","LAUGH","LAUNCH","LAVA","LAW","LAWN","LAY","LAYER","LAZE","LAZY","LEAD","LEAF","LEAFY","LEAK","LEAKY","LEAN","LEAP","LEAPT","LEARN","LEASE","LEASH","LEAST","LEAVE","LEDGE","LEECH","LEEK","LEER","LEFT","LEG","LEGAL","LEMON","LEMUR","LEND","LENS","LENT","LESS","LEST","LET","LEVEL","LEVER","LIAR","LIBEL","LICK","LID","LIE","LIFE","LIFT","LIGHT","LIKE","LILAC","LILT","LILY","LIMB","LIME","LIMIT","LIMP","LINE","LINEN","LINER","LINGER","LINK","LINT","LION","LIP","LIQUID","LIST","LIT","LITER","LITTER","LITTLE","LIVE","LIVER","LIVID","LLAMA","LOAD","LOAF","LOAM","LOAN","LOB","LOBBY","LOBE","LOCAL","LOCK","LOCUS","LODGE","LOFT","LOFTY","LOG","LOGIC","LOGIN","LOGO","LOIN","LONE","LONER","LONG","LOOK","LOOM","LOON","LOOP","LOOSE","LOOT","LOP","LOPE","LORD","LORE","LOSE","LOSER","LOSS","LOST","LOT","LOTION","LOTUS","LOUD","LOUNGE","LOUSE","LOUT","LOVE","LOVER","LOW","LOWER","LOWLY","LOYAL","LUCID","LUCK","LUCKY","LUGE","LUG","LULL","LUMP","LUMPY","LUNAR","LUNCH","LUNG","LUNGE","LURE","LURID","LURK","LUSH","LUST","LUTE","LYING","LYNX","LYRE","LYRIC",
  "MACE","MACRO","MAD","MADAM","MADE","MAGIC","MAGMA","MAID","MAIL","MAIM","MAIN","MAIZE","MAJOR","MAKE","MAKER","MALE","MALL","MALT","MAMA","MAMMA","MAN","MANE","MANGA","MANGO","MANIA","MANIC","MANOR","MAP","MAPLE","MAR","MARCH","MARE","MARK","MARRY","MARSH","MASH","MASK","MASON","MASS","MAST","MATCH","MATE","MATH","MATTE","MAUL","MAUVE","MAX","MAY","MAYBE","MAYOR","MAZE","ME","MEAD","MEAL","MEAN","MEANT","MEAT","MEATY","MEDAL","MEDIA","MEDIC","MEEK","MEET","MELON","MELT","MEMO","MEN","MEND","MENU","MERCY","MERE","MERGE","MERIT","MERRY","MESA","MESH","MESS","MESSY","MET","METAL","METER","METRO","MEW","MICA","MICE","MICRO","MID","MIDGE","MIDST","MIGHT","MILD","MILE","MILK","MILKY","MILL","MIME","MIMIC","MINCE","MIND","MINE","MINER","MINI","MINK","MINOR","MINT","MINTY","MINUS","MIRE","MIRTH","MISER","MISS","MIST","MISTY","MITE","MITT","MIX","MIXED","MIXER","MOAN","MOAT","MOB","MOCK","MODE","MODEL","MODEM","MOGUL","MOIST","MOLAR","MOLD","MOLDY","MOLE","MOLT","MOM","MOMMY","MONEY","MONK","MONTH","MOO","MOOD","MOODY","MOON","MOOR","MOOSE","MOP","MOPE","MORAL","MORE","MORN","MORON","MORPH","MOSS","MOSSY","MOST","MOTE","MOTEL","MOTH","MOTIF","MOTOR","MOTTO","MOULD","MOULT","MOUND","MOUNT","MOURN","MOUSE","MOUSY","MOUTH","MOVE","MOVER","MOVIE","MOW","MOWER","MUCH","MUCK","MUCKY","MUCUS","MUD","MUDDY","MUFF","MUG","MUGGY","MULCH","MULE","MULL","MUM","MUMMY","MUMPS","MUNCH","MURAL","MURK","MURKY","MUSE","MUSH","MUSHY","MUSIC","MUSK","MUSKY","MUST","MUSTY","MUTE","MUTT","MY","MYRRH","MYTH",
  "NAB","NAG","NAIL","NAIVE","NAKED","NAME","NANNY","NAP","NAPE","NAPPY","NARC","NARWHAL","NASAL","NASTY","NATAL","NATCH","NAVAL","NAVEL","NAVY","NAY","NEAR","NEAT","NECK","NEED","NEEDY","NEIGH","NEON","NERD","NERDY","NERVE","NERVY","NEST","NET","NEVER","NEW","NEWEL","NEWER","NEWLY","NEWS","NEWSY","NEWT","NEXT","NIB","NICE","NICER","NICHE","NICK","NIECE","NIGHT","NINE","NINJA","NINNY","NINTH","NIP","NIPPY","NIT","NITRO","NOB","NOBLE","NOBLY","NOD","NODE","NOEL","NOISE","NOISY","NOMAD","NON","NONCE","NONE","NOOK","NOON","NOOSE","NOR","NORM","NORTH","NOSE","NOSY","NOT","NOTCH","NOTE","NOUN","NOVA","NOVEL","NOW","NUB","NUDE","NUDGE","NUKE","NULL","NUMB","NURSE","NUT","NUTTY","NYLON","NYMPH",
  "OAF","OAK","OAKEN","OAR","OASIS","OAT","OATEN","OATH","OBESE","OBEY","OBOE","OCCUR","OCEAN","OCTAL","OCTET","ODD","ODDER","ODDLY","ODE","ODOR","OF","OFF","OFFAL","OFFER","OFT","OFTEN","OGRE","OH","OHM","OIL","OILY","OINK","OKAY","OLD","OLDER","OLDIE","OLIVE","OMBRE","OMEGA","OMEN","OMIT","ON","ONCE","ONE","ONION","ONSET","ONTO","ONYX","OOH","OOZE","OOZY","OPAL","OPEN","OPERA","OPT","OPTIC","OR","ORAL","ORATE","ORB","ORBIT","ORCA","ORDER","ORGAN","ORGY","ORIOLE","OTHER","OTTER","OUCH","OUGHT","OUNCE","OUR","OURS","OUST","OUT","OUTDO","OUTER","OUTGO","OUTRE","OUZO","OVA","OVAL","OVARY","OVATE","OVEN","OVER","OVERT","OVINE","OVOID","OVULE","OWE","OWING","OWL","OWN","OWNER","OX","OXBOW","OXEN","OXIDE","OZONE",
  "PACE","PACK","PACT","PAD","PADDY","PADRE","PAEAN","PAGAN","PAGE","PAID","PAIL","PAIN","PAINT","PAIR","PAL","PALE","PALER","PALL","PALM","PALMY","PALP","PALSY","PANDA","PANE","PANEL","PANG","PANIC","PANSY","PANT","PANTS","PAPA","PAPAL","PAPAW","PAPER","PAR","PARCH","PARE","PARKA","PARRY","PARSE","PART","PARTY","PASHA","PASS","PASSE","PAST","PASTA","PASTE","PASTY","PAT","PATCH","PATE","PATH","PATIO","PATSY","PATTY","PAUSE","PAVE","PAVER","PAW","PAWL","PAWN","PAY","PAYEE","PAYER","PEA","PEACE","PEACH","PEAK","PEAKY","PEAL","PEAR","PEARL","PEAT","PECAN","PECK","PEDAL","PEE","PEEK","PEEL","PEEN","PEEP","PEER","PEG","PELT","PEN","PENAL","PENCE","PEND","PENNE","PENNY","PEON","PEONY","PEP","PEPPY","PER","PERCH","PERIL","PERK","PERKY","PERM","PERRY","PESKY","PESO","PEST","PESTO","PET","PETAL","PETER","PETIT","PETTY","PEW","PEWEE","PEWIT","PHASE","PHIAL","PHISH","PHLOX","PHONE","PHONY","PHOTO","PHRASE","PHYLE","PI","PIANO","PICA","PICK","PICKY","PICOT","PIE","PIECE","PIER","PIETY","PIG","PIGGY","PIKE","PILE","PILI","PILL","PILOT","PIMP","PIN","PINCH","PINE","PINEY","PING","PINK","PINKY","PINON","PINT","PINTO","PINUP","PION","PIOUS","PIP","PIPE","PIPER","PIPIT","PIQUE","PITA","PITCH","PITH","PITHY","PITON","PITY","PIVOT","PIXEL","PIXIE","PIZZA","PLACE","PLAID","PLAIN","PLAIT","PLAN","PLANE","PLANK","PLANT","PLASH","PLASM","PLATE","PLATY","PLAY","PLAYA","PLAZA","PLEA","PLEAD","PLEAT","PLEBE","PLEDGE","PLENA","PLIED","PLIER","PLINK","PLOD","PLOP","PLOT","PLOW","PLOY","PLUCK","PLUG","PLUM","PLUMB","PLUME","PLUMP","PLUMS","PLUMY","PLUNK","PLUSH","PLY","POACH","POCK","POCKY","POD","POEM","POESY","POET","POETIC","POINT","POISE","POKE","POKER","POKY","POLAR","POLE","POLIO","POLIS","POLKA","POLL","POLO","POLYP","POME","POMP","POND","PONE","PONG","PONY","POOCH","POOF","POOH","POOL","POON","POOP","POOR","POP","POPE","POPPA","POPPY","PORCH","PORE","PORK","PORKY","PORN","PORT","POSE","POSER","POSIT","POSSE","POST","POSY","POT","POTTY","POUCH","POULT","POUND","POUR","POUT","POUTY","POW","POWER","POX","PRAM","PRANK","PRATE","PRAWN","PRAY","PRE","PREEN","PREOP","PREP","PRESS","PREST","PREY","PRICE","PRICK","PRIDE","PRIED","PRIER","PRIG","PRIM","PRIMA","PRIME","PRIMO","PRIMP","PRINT","PRION","PRIOR","PRISE","PRISM","PRIVY","PRIZE","PRO","PROBE","PROD","PROEM","PROF","PROLE","PROM","PROMO","PRONE","PRONG","PROOF","PROP","PROSE","PROSY","PROUD","PROVE","PROW","PROWL","PROXY","PRUDE","PRUNE","PRY","PSALM","PSHAW","PSYCH","PUB","PUBIC","PUCK","PUDGY","PUFF","PUFFY","PUG","PUKE","PUKKA","PULI","PULL","PULP","PULPY","PULSE","PUMA","PUMP","PUN","PUNCH","PUNK","PUNKY","PUNT","PUNTY","PUNY","PUP","PUPA","PUPAE","PUPAL","PUPIL","PUPPY","PURE","PUREE","PURER","PURGE","PURL","PURR","PURSE","PURSY","PUSH","PUSHY","PUSS","PUSSY","PUT","PUTT","PUTTY","PYGMY","PYLON","PYRE","PYREX","PYX",
  "QUACK","QUAD","QUAFF","QUAG","QUAIL","QUAKE","QUAKY","QUALM","QUANT","QUARK","QUART","QUASH","QUASI","QUAY","QUEAN","QUEEN","QUEER","QUELL","QUERN","QUERY","QUEST","QUEUE","QUICK","QUID","QUIET","QUIFF","QUILL","QUILT","QUINT","QUIP","QUIRE","QUIRK","QUIRT","QUIT","QUITE","QUITS","QUOIN","QUOIT","QUOTA","QUOTE","QUOTH",
  "RABBI","RABID","RACE","RACER","RACK","RACY","RAD","RADAR","RADII","RADIO","RADIX","RADON","RAFF","RAFT","RAG","RAGA","RAGE","RAGGED","RAGI","RAID","RAIL","RAIN","RAINY","RAISE","RAJA","RAJAH","RAKE","RAKI","RAKU","RALLY","RALPH","RAM","RAMEN","RAMIE","RAMP","RAMS","RAN","RANCH","RAND","RANDY","RANG","RANGE","RANGY","RANI","RANK","RANT","RAP","RAPE","RAPID","RAPT","RARE","RARER","RASE","RASH","RASP","RASPY","RAT","RATE","RATH","RATIO","RATTY","RAVE","RAVEL","RAVEN","RAVER","RAW","RAWER","RAY","RAYON","RAZE","RAZOR","RE","REACH","REACT","READ","READY","REAL","REALM","REAM","REAP","REAR","REARM","REBAR","REBEL","REBID","REBOX","REBUS","REBUT","RECAP","RECUT","RED","REDO","REDOX","REDUX","REED","REEDY","REEF","REEK","REEL","REEVE","REF","REFER","REFIT","REG","REGAL","REHAB","REIGN","REIN","RELAX","RELAY","RELIC","REMAN","REMAP","REMIT","REMIX","RENAL","REND","RENEW","RENT","REP","REPAY","REPEL","REPLY","REPRO","RERAN","RERUN","RESAW","RESAY","RESET","RESIN","REST","RET","RETCH","RETIE","RETRO","RETRY","REUSE","REV","REVEL","REVUE","REWAX","REWED","REWIN","REX","RHEA","RHEUM","RHINO","RHO","RHUMB","RHYME","RIA","RIAL","RIB","RICE","RICER","RICH","RICK","RID","RIDE","RIDER","RIDGE","RIDGY","RIFE","RIFF","RIFLE","RIFT","RIG","RIGHT","RIGID","RIGOR","RILE","RILL","RIM","RIME","RIMY","RIND","RING","RINK","RINSE","RIOT","RIP","RIPE","RIPEN","RIPER","RISE","RISEN","RISER","RISK","RISKY","RITE","RITZ","RITZY","RIVAL","RIVE","RIVED","RIVEN","RIVER","RIVET","ROAD","ROAM","ROAN","ROAR","ROAST","ROB","ROBE","ROBIN","ROBOT","ROC","ROCK","ROCKY","ROD","RODE","RODEO","ROE","ROGER","ROGUE","ROIL","ROLE","ROLL","ROM","ROMAN","ROMP","ROOD","ROOF","ROOK","ROOM","ROOMY","ROOST","ROOT","ROOTY","ROPE","ROPER","ROPY","ROSE","ROSIN","ROSY","ROT","ROTA","ROTE","ROTI","ROTL","ROTO","ROTOR","ROUE","ROUGE","ROUGH","ROUND","ROUSE","ROUST","ROUT","ROUTE","ROVE","ROVER","ROW","ROWDY","ROWEL","ROWER","ROYAL","RUB","RUBE","RUBY","RUCK","RUDDY","RUDE","RUDER","RUE","RUFF","RUG","RUGBY","RUIN","RULE","RULER","RUM","RUMBA","RUMEN","RUMMY","RUMOR","RUMP","RUN","RUNE","RUNG","RUNIC","RUNNY","RUNT","RUNTY","RUPEE","RURAL","RUSE","RUSH","RUSHY","RUSK","RUST","RUSTY","RUT","RUTH","RUTTY","RYE",
  "SABER","SABLE","SABOT","SABRA","SABRE","SAC","SACK","SAD","SADHU","SADLY","SAFE","SAFER","SAG","SAGA","SAGE","SAGO","SAGY","SAID","SAIL","SAINT","SAITH","SAKE","SAKI","SAL","SALAD","SALE","SALLY","SALON","SALSA","SALT","SALTY","SALVE","SALVO","SAMBA","SAME","SAND","SANDY","SANE","SANER","SANG","SANK","SANS","SAP","SAPID","SAPPY","SARAN","SARGE","SARI","SARK","SASH","SASS","SASSY","SAT","SATAY","SATE","SATIN","SATYR","SAUCE","SAUCY","SAUNA","SAUTE","SAVE","SAVER","SAVOR","SAVOY","SAVVY","SAW","SAWED","SAWN","SAX","SAY","SAYER","SCAB","SCAD","SCAG","SCALD","SCALE","SCALP","SCALY","SCAM","SCAMP","SCAN","SCANT","SCAR","SCARE","SCARF","SCARP","SCARY","SCAT","SCENE","SCENT","SCHMO","SCHWA","SCION","SCOFF","SCOLD","SCONE","SCOOP","SCOOT","SCOPE","SCORE","SCORN","SCOT","SCOUR","SCOUT","SCOW","SCOWL","SCRAG","SCRAM","SCRAP","SCREE","SCREW","SCRIM","SCRIP","SCROD","SCRUB","SCRUM","SCUBA","SCUD","SCUFF","SCULL","SCUM","SCUP","SCURF","SCUT","SEA","SEAL","SEAM","SEAMY","SEAR","SEAT","SEC","SECT","SEDAN","SEDGE","SEDGY","SEE","SEED","SEEDY","SEEK","SEEM","SEEN","SEEP","SEER","SEGNO","SEGUE","SEINE","SEIZE","SELAH","SELF","SELL","SEMEN","SEMI","SEND","SENE","SENNA","SENOR","SENSE","SENT","SEPAL","SEPIA","SEPOY","SEPT","SEPTA","SERA","SERAI","SERF","SERGE","SERIF","SERIN","SEROW","SERUM","SERVE","SERVO","SET","SETA","SETAE","SETAL","SETON","SETUP","SEVEN","SEVER","SEW","SEWED","SEWER","SEWN","SEX","SEXT","SEXY","SH","SHACK","SHAD","SHADE","SHADY","SHAFT","SHAG","SHAH","SHAKE","SHAKO","SHAKY","SHALE","SHALL","SHALT","SHAM","SHAME","SHANK","SHAPE","SHARD","SHARE","SHARK","SHARP","SHAT","SHAVE","SHAW","SHAWL","SHAWM","SHAY","SHE","SHEA","SHEAF","SHEAR","SHED","SHEEN","SHEEP","SHEER","SHEET","SHEIK","SHELF","SHELL","SHEND","SHENT","SHEOL","SHERD","SHEW","SHEWN","SHH","SHIED","SHIER","SHIES","SHIFT","SHILL","SHIM","SHIN","SHINE","SHINY","SHIP","SHIRE","SHIRK","SHIRR","SHIRT","SHIST","SHIT","SHIV","SHIVA","SHIVE","SHIVS","SHLEP","SHLOK","SHMO","SHO","SHOAL","SHOAT","SHOCK","SHOD","SHOE","SHOED","SHOER","SHOG","SHOJI","SHONE","SHOO","SHOOK","SHOOL","SHOON","SHOOT","SHOP","SHOR","SHORE","SHORL","SHORN","SHORT","SHOT","SHOTE","SHOUT","SHOVE","SHOW","SHOWN","SHOWY","SHOYU","SHRED","SHREW","SHRIS","SHROW","SHRUB","SHRUG","SHTIK","SHUCK","SHUL","SHULN","SHUN","SHUNT","SHUSH","SHUTE","SHUT","SHWA","SHY","SHYER","SHYLY","SI","SIAL","SIB","SIBB","SIBBS","SIBYL","SIC","SICE","SICK","SICKO","SICS","SIDE","SIDH","SIDHE","SIDLE","SIEGE","SIEVE","SIFT","SIGH","SIGHT","SIGIL","SIGMA","SIGN","SIGNA","SIKA","SIKE","SIKH","SILD","SILK","SILKY","SILL","SILLY","SILO","SILT","SILTY","SILVA","SIM","SIMA","SIMAR","SIMP","SIMS","SIN","SINCE","SINE","SINEW","SING","SINGE","SINK","SINN","SINS","SIPE","SIPS","SIR","SIRE","SIREE","SIREN","SIRES","SIRRA","SIRUP","SIS","SISAL","SISSY","SIST","SITAR","SITCH","SITE","SITED","SITES","SITH","SITS","SITZ","SIX","SIXES","SIXMO","SIXTE","SIXTH","SIXTY","SIZAR","SIZE","SIZED","SIZER","SIZES","SIZY","SKAG","SKALD","SKANK","SKAT","SKATE","SKAW","SKEAN","SKEED","SKEEN","SKEER","SKEES","SKEET","SKEG","SKEIN","SKELL","SKELM","SKELP","SKENE","SKEP","SKEW","SKEY","SKI","SKID","SKIED","SKIER","SKIES","SKIFF","SKILL","SKIM","SKIMP","SKIN","SKINK","SKINT","SKIP","SKIRL","SKIRR","SKIRT","SKIT","SKITE","SKIVE","SKOAL","SKORT","SKOSH","SKUA","SKULK","SKULL","SKUNK","SKY","SKYED","SKYEY","SLAB","SLACK","SLAG","SLAIN","SLAKE","SLAM","SLANG","SLANK","SLANT","SLAP","SLASH","SLAT","SLATE","SLATY","SLAVE","SLAW","SLAY","SLED","SLEEK","SLEEP","SLEET","SLEPT","SLEW","SLICE","SLICK","SLID","SLIDE","SLIER","SLILY","SLIM","SLIME","SLIMY","SLING","SLINK","SLIP","SLIT","SLOB","SLOE","SLOG","SLOID","SLOJ","SLOOP","SLOP","SLOPE","SLOPS","SLOSH","SLOT","SLOTH","SLOW","SLUB","SLUE","SLUG","SLUM","SLUMP","SLUNG","SLUNK","SLUR","SLURB","SLURP","SLUSH","SLUT","SLY","SLYER","SLYLY","SMACK","SMALL","SMALT","SMARM","SMART","SMASH","SMAZE","SMEAR","SMEEK","SMELL","SMELT","SMEW","SMILE","SMIRK","SMIT","SMITE","SMITH","SMOCK","SMOG","SMOKE","SMOKY","SMOLT","SMOTE","SMUG","SMUT","SNACK","SNAFU","SNAG","SNAIL","SNAKE","SNAKY","SNAP","SNARE","SNARF","SNARK","SNARL","SNASH","SNATH","SNAW","SNEAK","SNEAP","SNECK","SNED","SNEER","SNELL","SNIB","SNICK","SNIDE","SNIFF","SNIG","SNIP","SNIPE","SNIT","SNOB","SNOG","SNOOD","SNOOK","SNOOL","SNOOP","SNOOT","SNORE","SNORT","SNOT","SNOUT","SNOW","SNOWY","SNUB","SNUCK","SNUFF","SNUG","SNYE","SO","SOAK","SOAP","SOAPY","SOAR","SOB","SOBER","SOC","SOCA","SOCK","SOCKO","SOD","SODA","SODDY","SODIC","SODOM","SOFA","SOFT","SOFTA","SOFTY","SOGGY","SOIL","SOJA","SOKE","SOL","SOLA","SOLAN","SOLAR","SOLD","SOLDI","SOLDO","SOLE","SOLEI","SOLID","SOLO","SOLON","SOLUM","SOLUS","SOLVE","SOMA","SOMAN","SOME","SON","SONAR","SONDE","SONES","SONG","SONIC","SONLY","SONNY","SONSY","SOOEY","SOOK","SOON","SOOT","SOOTH","SOOTY","SOP","SOPH","SOPHY","SOPOR","SOPPY","SORA","SORB","SORD","SORE","SOREL","SORER","SORES","SORGO","SORI","SORN","SORRY","SORT","SORTA","SOS","SOT","SOTH","SOTOL","SOU","SOUGH","SOUK","SOUL","SOUND","SOUP","SOUPY","SOUR","SOUSE","SOUTH","SOW","SOWAR","SOWED","SOWER","SOWN","SOX","SOY","SOYA","SOYLE","SPA","SPACE","SPACY","SPADE","SPADO","SPAED","SPAES","SPAHI","SPAIL","SPAIT","SPAKE","SPALE","SPALL","SPAM","SPAN","SPANG","SPANK","SPAR","SPARE","SPARK","SPASM","SPAT","SPATE","SPATS","SPAWN","SPAY","SPAZ","SPEAK","SPEAN","SPEAR","SPEC","SPECK","SPED","SPEED","SPEEL","SPEER","SPEIL","SPEIR","SPELL","SPELT","SPEND","SPENT","SPERM","SPEW","SPICA","SPICE","SPICK","SPICY","SPIED","SPIEL","SPIER","SPIES","SPIFF","SPIK","SPIKE","SPIKY","SPILE","SPILL","SPILT","SPIN","SPINE","SPINY","SPIRE","SPIRT","SPIRY","SPIT","SPITE","SPITZ","SPIV","SPLAT","SPLAY","SPLIT","SPODE","SPOIL","SPOKE","SPOOF","SPOOK","SPOOL","SPOON","SPOOR","SPORE","SPORT","SPOT","SPOUT","SPRAG","SPRAT","SPRAY","SPREE","SPRIG","SPRIT","SPROG","SPRUE","SPRUG","SPUD","SPUE","SPUME","SPUMY","SPUN","SPUNK","SPURN","SPUR","SPURT","SPUTA","SPY","SQUAB","SQUAD","SQUAT","SQUAW","SQUEG","SQUIB","SQUID","STAB","STACK","STADE","STAFF","STAG","STAGE","STAGY","STAID","STAIG","STAIN","STAIR","STAKE","STALE","STALK","STALL","STAMP","STAND","STANE","STANG","STANK","STAPH","STAR","STARE","STARK","STARS","START","STASH","STATE","STATS","STAVE","STAW","STAY","STEAD","STEAK","STEAL","STEAM","STEED","STEEK","STEEL","STEEP","STEER","STEIN","STELA","STELE","STEM","STENO","STEP","STERE","STERN","STET","STEW","STEY","STICH","STICK","STIED","STIES","STIFF","STILE","STILL","STILT","STIME","STIMY","STING","STINK","STINT","STIPE","STIR","STIRK","STIRP","STOA","STOAE","STOAI","STOAS","STOAT","STOB","STOCK","STOGY","STOIC","STOKE","STOLE","STOMA","STOMP","STONE","STONY","STOOD","STOOK","STOOL","STOOP","STOPE","STOP","STORE","STORK","STORM","STORY","STOSS","STOT","STOUP","STOUR","STOUT","STOVE","STOW","STOWP","STRAP","STRAW","STRAY","STREP","STREW","STRIA","STRIP","STROP","STROW","STROY","STRUM","STRUT","STUB","STUCK","STUD","STUDY","STUFF","STULL","STUM","STUMP","STUN","STUNG","STUNK","STUNT","STUPA","STUPE","STURT","STY","STYE","STYED","STYES","STYLE","STYLI","STYMY","SUAVE","SUB","SUBA","SUBAH","SUBAS","SUBER","SUCK","SUCKY","SUCRE","SUD","SUDDS","SUDOR","SUDS","SUDSY","SUE","SUED","SUER","SUET","SUETY","SUGAR","SUGH","SUING","SUINT","SUITE","SUIT","SULCI","SULFA","SULK","SULKY","SULLY","SULU","SUM","SUMAC","SUMMA","SUMO","SUMP","SUN","SUNG","SUNK","SUNN","SUNNA","SUNNS","SUNNY","SUNUP","SUP","SUPER","SUPES","SUPRA","SURAH","SURAL","SURAS","SURD","SURE","SURER","SURF","SURFY","SURGE","SURGY","SURLY","SURRA","SUSHI","SUSS","SUTRA","SUTTA","SWAB","SWAG","SWAGE","SWAIL","SWAIN","SWALE","SWAM","SWAMI","SWAMP","SWAMY","SWAN","SWANG","SWANK","SWAP","SWARD","SWARE","SWARF","SWARM","SWART","SWASH","SWAT","SWATH","SWAY","SWEAR","SWEAT","SWEDE","SWEEP","SWEET","SWELL","SWEPT","SWIFT","SWIG","SWILL","SWIM","SWINE","SWING","SWINK","SWIPE","SWIRL","SWISH","SWISS","SWITH","SWIVE","SWIZ","SWOB","SWOON","SWOOP","SWOP","SWORD","SWORE","SWORN","SWOT","SWOUN","SWUM","SWUNG","SYBO","SYCE","SYKE","SYLI","SYN","SYNC","SYNCH","SYNE","SYNOD","SYNTH","SYPH","SYREN","SYRUP",
  "TAB","TABBY","TABER","TABES","TABID","TABLA","TABLE","TABOO","TABOR","TABUN","TABUS","TACE","TACH","TACHE","TACIT","TACK","TACKY","TACO","TACT","TAD","TAE","TAEL","TAFFY","TAFIA","TAG","TAHR","TAIL","TAIN","TAINT","TAJ","TAKA","TAKE","TAKEN","TAKER","TALA","TALC","TALE","TALI","TALK","TALKY","TALL","TALLY","TALON","TALUK","TALUS","TAM","TAME","TAMED","TAMER","TAMIS","TAMP","TAN","TANA","TANG","TANGO","TANGY","TANK","TANKA","TANSY","TAO","TAP","TAPA","TAPE","TAPER","TAPIR","TAPIS","TAR","TARA","TARDO","TARDY","TARE","TARGE","TARN","TARO","TAROC","TAROK","TAROT","TARP","TARRE","TARRY","TARSI","TART","TARTY","TAS","TASK","TASS","TASSE","TASTE","TASTY","TAT","TATAR","TATER","TATH","TAU","TAUPE","TAUT","TAV","TAW","TAWED","TAWER","TAWIE","TAWNY","TAWSE","TAX","TAXA","TAXED","TAXER","TAXES","TAXI","TAXIS","TAXON","TAXUS","TAZZA","TAZZE","TEA","TEACH","TEAK","TEAL","TEAM","TEAR","TEARY","TEASE","TEAT","TECH","TECHY","TECTA","TED","TEDDY","TEE","TEEL","TEEM","TEEN","TEENS","TEENY","TEETH","TEFF","TEG","TEGG","TEGS","TEGU","TEIID","TELA","TELAE","TELCO","TELE","TELES","TELEX","TELIA","TELIC","TELL","TELS","TEMP","TEMPI","TEMPO","TEMPT","TEN","TENCH","TEND","TENDS","TENET","TENIA","TENON","TENOR","TENSE","TENT","TENTH","TENTS","TENTY","TEPA","TEPAL","TEPAS","TEPEE","TEPID","TEPOY","TERAI","TERCE","TERGA","TERM","TERNE","TERN","TERRA","TERRY","TERSE","TESLA","TEST","TESTA","TESTY","TET","TETH","TETRA","TEW","TEXT","THAE","THAN","THANE","THANK","THARM","THAT","THAW","THE","THEBE","THECA","THEE","THEFT","THEGN","THEIN","THEIR","THEM","THEME","THEN","THENS","THERE","THERM","THESE","THESP","THETA","THEW","THEWY","THEY","THICK","THIEF","THIGH","THILL","THINE","THING","THINK","THINS","THIOL","THIRD","THIRL","THIO","THIS","THOLE","THONG","THORN","THORO","THORP","THOSE","THOU","THOUS","THRAW","THREE","THREW","THRIP","THROB","THROE","THROW","THRUM","THRU","THUD","THUG","THUJA","THUMB","THUMP","THUNK","THURL","THUS","THUYA","THY","THYME","THYMI","THYMY","TI","TIARA","TIBIA","TIC","TICAL","TICK","TICS","TID","TIDAL","TIDDY","TIDE","TIDED","TIDES","TIDY","TIE","TIED","TIER","TIES","TIFF","TIFT","TIG","TIGE","TIGER","TIGHT","TIGON","TIKE","TIKI","TIL","TILAK","TILDE","TILE","TILED","TILER","TILES","TILL","TILLS","TILT","TILTH","TIM","TIME","TIMED","TIMER","TIMES","TIMID","TIN","TINCT","TINE","TINEA","TINED","TINES","TING","TINGE","TINGS","TINNY","TINS","TINT","TINTS","TINY","TIP","TIPI","TIPIS","TIPPY","TIPS","TIPSY","TIRE","TIRED","TIRES","TIRL","TIRO","TIT","TITAN","TITER","TITHI","TITIS","TITLE","TITRE","TITTY","TIZZY","TO","TOAD","TOADY","TOAST","TOBY","TOD","TODAY","TODDY","TOE","TOEA","TOED","TOES","TOFF","TOFFS","TOFFY","TOFT","TOFU","TOG","TOGA","TOGAE","TOGAS","TOGE","TOGS","TOGUE","TOIL","TOILE","TOILS","TOIT","TOKE","TOKED","TOKEN","TOKER","TOKES","TOLA","TOLAR","TOLAS","TOLD","TOLE","TOLU","TOLYL","TOM","TOMAN","TOMB","TOME","TOMMY","TON","TONAL","TONDI","TONDO","TONE","TONED","TONER","TONES","TONEY","TONG","TONGA","TONGS","TONIC","TONNE","TONS","TONUS","TOO","TOOK","TOOL","TOOLS","TOOM","TOON","TOOT","TOOTH","TOOTS","TOP","TOPAZ","TOPE","TOPED","TOPEE","TOPER","TOPES","TOPHE","TOPHI","TOPHS","TOPIC","TOPIS","TOPOI","TOPOS","TOPPY","TOPS","TOQUE","TOR","TORA","TORAH","TORAS","TORC","TORCH","TORCS","TORE","TORI","TORIC","TORII","TORO","TOROS","TOROT","TORR","TORRS","TORSE","TORSI","TORSK","TORSO","TORT","TORTA","TORTE","TORTS","TORUS","TOSA","TOSE","TOSH","TOSS","TOST","TOT","TOTAL","TOTED","TOTEM","TOTER","TOTES","TOTS","TOUCH","TOUGH","TOUR","TOURS","TOUSE","TOUT","TOUTS","TOW","TOWAI","TOWED","TOWEL","TOWER","TOWIE","TOWNY","TOWS","TOWY","TOY","TOYED","TOYER","TOYON","TOYS","TOYO","TRACE","TRACK","TRACT","TRAD","TRADE","TRAGI","TRAIK","TRAIL","TRAIN","TRAIT","TRAM","TRAMP","TRAMS","TRANK","TRANQ","TRANS","TRAP","TRAPS","TRAPT","TRASH","TRASS","TRAVE","TRAWL","TRAY","TRAYS","TREAD","TREAT","TREED","TREEN","TREES","TREK","TREKS","TREND","TRESS","TRET","TRETS","TREY","TREYS","TRIAC","TRIAD","TRIAL","TRIBE","TRICE","TRICK","TRIED","TRIER","TRIES","TRIG","TRIGO","TRIGS","TRIKE","TRILL","TRIM","TRIMS","TRINE","TRIO","TRIOL","TRIOS","TRIP","TRIPE","TRIPS","TRITE","TROAK","TROCK","TROD","TRODE","TROG","TROIS","TROKE","TROLL","TROMP","TRONA","TRONE","TROOP","TROOZ","TROPE","TROT","TROTH","TROTS","TROUT","TROVE","TROW","TROWS","TROY","TROYS","TRU","TRUCE","TRUCK","TRUE","TRUED","TRUER","TRUES","TRUG","TRUGS","TRULL","TRULY","TRUMP","TRUNK","TRUSS","TRUST","TRUTH","TRY","TRYMA","TRYST","TSADE","TSADI","TSAR","TSARS","TSK","TSKS","TSUBA","TUB","TUBA","TUBAE","TUBAL","TUBAS","TUBBY","TUBE","TUBED","TUBER","TUBES","TUBS","TUCK","TUCKS","TUFA","TUFF","TUFFS","TUFT","TUFTS","TUFTY","TUG","TUGS","TUI","TUIS","TULE","TULES","TULIP","TULLE","TUM","TUMID","TUMMY","TUMOR","TUMP","TUMS","TUN","TUNA","TUNAS","TUNE","TUNED","TUNER","TUNES","TUNG","TUNGS","TUNIC","TUNNY","TUNS","TUP","TUPS","TUQUE","TURD","TURF","TURFS","TURFY","TURK","TURKS","TURN","TURNS","TURPS","TUSH","TUSHY","TUSK","TUSKS","TUT","TUTE","TUTEE","TUTOR","TUTS","TUTTI","TUTTY","TUTU","TUTUS","TUX","TUXES","TUYER","TWA","TWAE","TWAIN","TWANG","TWAS","TWAT","TWAY","TWEAK","TWEED","TWEEN","TWEET","TWERP","TWICE","TWIER","TWIG","TWIGS","TWILL","TWIN","TWINE","TWINS","TWINY","TWIRL","TWIRP","TWIST","TWIT","TWITS","TWIXT","TWO","TWOS","TWYER","TYE","TYEE","TYER","TYES","TYIN","TYING","TYKE","TYKES","TYNE","TYNES","TYPE","TYPED","TYPES","TYPEY","TYPIC","TYPO","TYPOS","TYPP","TYPPS","TYPY","TYRE","TYRED","TYRES","TYRO","TYROS","TYTHE","TZAR","TZARS",
  "UDDER","UGH","UGLY","UKE","ULCER","ULNA","ULTRA","UMBER","UMBO","UMP","UN","UNAPT","UNARM","UNARY","UNAU","UNBAN","UNBAR","UNBID","UNBOX","UNCAP","UNCIA","UNCLE","UNCO","UNCOS","UNCOY","UNCUS","UNCUT","UNDE","UNDER","UNDID","UNDO","UNDUE","UNDY","UNFED","UNFIT","UNFIX","UNGOT","UNHAT","UNHIP","UNI","UNICA","UNIFY","UNION","UNIT","UNITE","UNITS","UNITY","UNJAM","UNLAY","UNLED","UNLET","UNLIT","UNMAN","UNMET","UNMEW","UNMIX","UNPEG","UNPEN","UNPIN","UNRIG","UNRIP","UNSAY","UNSET","UNSEW","UNSEX","UNTIE","UNTIL","UNTO","UNWED","UNWET","UNWIT","UNWON","UNZIP","UP","UPAS","UPBY","UPBYE","UPDO","UPDOS","UPDRY","UPEND","UPLIT","UPON","UPPER","UPSET","URAEI","URARE","URARI","URASE","URATE","URBAN","URD","URDS","UREA","UREAL","UREAS","UREDO","UREIC","URGE","URGED","URGER","URGES","URIAL","URIC","URINE","URSA","URSID","URUS","US","USAGE","USE","USED","USER","USES","USHER","USING","USNEA","USNIC","USQUE","USUAL","USURP","USURY","UTA","UTAS","UTE","UTERI","UTES","UTILE","UTTER","UVEA","UVEAL","UVEAS","UVULA",
  "VAC","VACUA","VAG","VAGI","VAGUE","VAGUS","VAIL","VAILS","VAIN","VAIR","VAIRS","VAKIL","VALE","VALES","VALET","VALID","VALOR","VALSE","VALUE","VALVE","VAMP","VAMPS","VAMPY","VAN","VANDA","VANE","VANED","VANES","VANG","VANGS","VANS","VAPID","VAPOR","VAR","VARA","VARAS","VARIA","VARIX","VARNA","VARUS","VARVE","VAS","VASA","VASE","VASES","VAST","VASTS","VASTY","VAT","VATIC","VATS","VATU","VAU","VAUNT","VAV","VAVAS","VAVS","VAW","VAWS","VEAL","VEALS","VEALY","VEE","VEEP","VEEPS","VEER","VEERS","VEERY","VEES","VEG","VEGA","VEGAN","VEGAS","VEGES","VEGIE","VEIL","VEILS","VEIN","VEINS","VEINY","VELA","VELAR","VELD","VELDS","VELDT","VELUM","VENA","VENAE","VENAL","VEND","VENDS","VENGE","VENIN","VENOM","VENT","VENTS","VENUE","VERA","VERB","VERBS","VERGE","VERSE","VERSO","VERST","VERT","VERTS","VERTU","VERVE","VEST","VESTA","VESTS","VET","VETCH","VETO","VETS","VEXT","VIA","VIAL","VIALS","VIAND","VIBE","VIBES","VICAR","VICE","VICED","VICES","VICHY","VID","VIDEO","VIDS","VIE","VIED","VIER","VIERS","VIES","VIEW","VIEWS","VIEWY","VIG","VIGA","VIGAS","VIGIL","VIGOR","VIGS","VILE","VILER","VILLA","VILLI","VILLS","VIM","VIMS","VINA","VINAL","VINAS","VINCA","VINE","VINED","VINES","VINIC","VINNY","VINO","VINOS","VINY","VINYL","VIOL","VIOLA","VIOLS","VIPER","VIRAL","VIREO","VIRES","VIRGA","VIRID","VIRLS","VIRTU","VIRUS","VIS","VISA","VISAS","VISE","VISED","VISES","VISIT","VISOR","VISTA","VITA","VITAE","VITAL","VITTA","VIVA","VIVAS","VIVID","VIXEN","VIZIR","VIZOR","VOCAB","VOCAL","VOCE","VOCES","VODKA","VODOU","VODUN","VOE","VOES","VOGIE","VOGUE","VOICE","VOID","VOIDS","VOILA","VOILE","VOLA","VOLAR","VOLE","VOLES","VOLTA","VOLTE","VOLTI","VOLTS","VOMER","VOMIT","VOTE","VOTED","VOTER","VOTES","VOUCH","VOW","VOWED","VOWEL","VOWER","VOWS","VROU","VROW","VROWS","VUG","VUGG","VUGGS","VUGH","VUGHS","VUGS","VULGO","VULVA","VYING",
  "WAB","WABS","WACK","WACKE","WACKO","WACKS","WACKY","WAD","WADDY","WADE","WADED","WADER","WADES","WADI","WADIS","WADS","WADY","WAE","WAES","WAFF","WAFFS","WAFT","WAFTS","WAG","WAGE","WAGED","WAGER","WAGES","WAGON","WAGS","WAHOO","WAIF","WAIFS","WAIL","WAILS","WAIN","WAINS","WAIR","WAIRS","WAIST","WAIT","WAITS","WAIVE","WAKE","WAKED","WAKEN","WAKER","WAKES","WALE","WALED","WALER","WALES","WALK","WALKS","WALL","WALLA","WALLS","WALLY","WALTZ","WAME","WAMES","WAMUS","WAN","WAND","WANDS","WANE","WANED","WANES","WANEY","WANK","WANKS","WANLY","WANS","WANT","WANTS","WANY","WAP","WAPS","WAR","WARB","WARBS","WARD","WARDS","WARE","WARED","WARES","WARK","WARKS","WARM","WARMS","WARN","WARNS","WARP","WARPS","WARS","WARST","WART","WARTS","WARTY","WARY","WAS","WASH","WASHY","WASP","WASPS","WASPY","WAST","WASTE","WASTS","WAT","WATAP","WATCH","WATER","WATS","WATT","WATTS","WAUGH","WAUK","WAUKS","WAUL","WAULS","WAUR","WAVE","WAVED","WAVER","WAVES","WAVEY","WAVY","WAW","WAWL","WAWLS","WAWS","WAX","WAXED","WAXEN","WAXER","WAXES","WAY","WAYS","WE","WEAK","WEAL","WEALD","WEALS","WEAN","WEANS","WEAR","WEARS","WEARY","WEAVE","WEB","WEBBY","WEBER","WEBS","WECHT","WED","WEDEL","WEDGE","WEDGY","WEDS","WEE","WEED","WEEDS","WEEDY","WEEK","WEEKS","WEEL","WEEN","WEENS","WEENY","WEEP","WEEPS","WEEPY","WEER","WEEST","WEET","WEETS","WEEVE","WEFT","WEFTS","WEIGH","WEIR","WEIRD","WEIRS","WEKA","WEKAS","WELD","WELDS","WELL","WELLS","WELLY","WELSH","WELT","WELTS","WEM","WEMS","WEN","WENCH","WEND","WENDS","WENS","WENT","WEPT","WERE","WERT","WEST","WESTS","WET","WETLY","WETS","WHA","WHAM","WHAMO","WHAMS","WHANG","WHAP","WHAPS","WHARE","WHAT","WHATS","WHAUP","WHEAL","WHEAT","WHEEL","WHEEN","WHEEP","WHELK","WHELM","WHELP","WHEN","WHENS","WHERE","WHET","WHETS","WHEW","WHEWS","WHEYS","WHICH","WHID","WHIDS","WHIFF","WHIG","WHIGS","WHILE","WHIM","WHIMS","WHIN","WHINE","WHINS","WHINY","WHIP","WHIPS","WHIPT","WHIR","WHIRL","WHIRR","WHIRS","WHISH","WHISK","WHIST","WHIT","WHITE","WHITS","WHITY","WHIZ","WHIZZ","WHO","WHOA","WHOM","WHOMP","WHOOF","WHOOP","WHOP","WHOPS","WHORE","WHORL","WHORT","WHOSE","WHOSO","WHUMP","WHUP","WHUPS","WHY","WHYS","WICE","WICH","WICHS","WICK","WICKS","WIDE","WIDER","WIDOW","WIDTH","WIELD","WIFE","WIFED","WIFES","WIFEY","WIFTY","WIG","WIGAN","WIGGY","WIGS","WILD","WILDS","WILE","WILED","WILES","WILL","WILLS","WILLY","WILT","WILTS","WILY","WIMP","WIMPS","WIMPY","WIN","WINCE","WINCH","WIND","WINDS","WINDY","WINE","WINED","WINES","WINEY","WING","WINGS","WINGY","WINK","WINKS","WINO","WINOS","WINS","WINY","WINZE","WIPE","WIPED","WIPER","WIPES","WIRE","WIRED","WIRER","WIRES","WIRRA","WIRY","WIS","WISE","WISED","WISER","WISES","WISH","WISHA","WISHT","WISP","WISPS","WISPY","WISS","WIST","WISTS","WIT","WITAN","WITCH","WITE","WITED","WITES","WITH","WITHE","WITHY","WITS","WITT","WITTY","WIVE","WIVED","WIVER","WIVES","WIZEN","WIZES","WO","WOAD","WOADS","WOALD","WOCK","WOCKS","WODGE","WOE","WOES","WOFUL","WOG","WOGS","WOK","WOKE","WOKEN","WOKS","WOLD","WOLDS","WOLF","WOLFS","WOLVE","WOMAN","WOMB","WOMBS","WOMBY","WOMEN","WOMYN","WON","WONK","WONKS","WONKY","WONS","WONT","WONTS","WOO","WOOD","WOODS","WOODY","WOOED","WOOER","WOOF","WOOFS","WOOL","WOOLS","WOOLY","WOON","WOONS","WOOPS","WOOS","WOOSH","WOOST","WOOZY","WOP","WOPS","WORD","WORDS","WORDY","WORE","WORK","WORKS","WORLD","WORM","WORMS","WORMY","WORN","WORRY","WORSE","WORST","WORTH","WOS","WOST","WOT","WOTS","WOULD","WOUND","WOVE","WOVEN","WOW","WOWED","WOWS","WRACK","WRANG","WRAP","WRAPS","WRAPT","WRATH","WREAK","WRECK","WREN","WRENS","WREST","WRICK","WRIED","WRIER","WRIES","WRING","WRIST","WRIT","WRITE","WRITS","WRONG","WROTE","WROTH","WRUNG","WRY","WRYER","WRYLY","WUD","WUDDY","WUSS","WUSSY","WYE","WYES","WYLE","WYLED","WYLES","WYND","WYNDS","WYNN","WYNNS","WYNS","WYTE","WYTED","WYTES",
  "XEBEC","XENIA","XENIC","XENON","XERIC","XEROX","XERUS","XI","XIS","XYLAN","XYLEM","XYLOL","XYLYL","XYSTI","XYSTS",
  "YACK","YACKS","YAFF","YAFFS","YAG","YAGER","YAGI","YAGIS","YAGS","YAH","YAHOO","YAHS","YAK","YAKS","YALD","YAM","YAMEN","YAMS","YAMUN","YANG","YANGS","YANK","YANKS","YAP","YAPOK","YAPON","YAPS","YAR","YARD","YARDS","YARE","YARN","YARNS","YAUDS","YAULD","YAUP","YAUPS","YAW","YAWED","YAWEY","YAWL","YAWLS","YAWN","YAWNS","YAWP","YAWPS","YAWS","YAY","YAYS","YE","YEA","YEAH","YEAHS","YEAN","YEANS","YEAR","YEARN","YEARS","YEAS","YEAST","YECH","YECHS","YECHY","YED","YEGG","YEGGS","YEH","YELK","YELKS","YELL","YELLS","YELP","YELPS","YEN","YENS","YENTA","YENTE","YEP","YEPS","YERBA","YERK","YERKS","YES","YESES","YET","YETI","YETIS","YETT","YETTS","YEUK","YEUKS","YEUKY","YEW","YEWS","YID","YIDS","YIELD","YILL","YILLS","YIN","YINS","YIP","YIPE","YIPES","YIPS","YIRD","YIRDS","YIRR","YIRRS","YIRTH","YLEM","YLEMS","YOB","YOBBO","YOBS","YOCK","YOCKS","YOD","YODE","YODEL","YODH","YODHS","YODLE","YODS","YOGA","YOGAS","YOGEE","YOGH","YOGHS","YOGI","YOGIC","YOGIN","YOGIS","YOKE","YOKED","YOKEL","YOKES","YOLK","YOLKS","YOLKY","YOM","YOMIM","YON","YOND","YONI","YONIS","YORE","YOU","YOUK","YOUKS","YOUNG","YOUNGS","YOUR","YOURN","YOURS","YOUSE","YOUTH","YOW","YOWE","YOWED","YOWES","YOWIE","YOWL","YOWLS","YOWS","YU","YUAN","YUANS","YUCA","YUCAS","YUCCH","YUCCA","YUCK","YUCKS","YUCKY","YUGA","YUGAS","YUK","YUKKY","YUKS","YULE","YULES","YUM","YUMMY","YUP","YUPON","YUPPY","YUPS","YURT","YURTA","YURTS","YUS","YWIS",
  "ZAG","ZAGS","ZANY","ZAP","ZAPS","ZARF","ZARFS","ZAX","ZAXES","ZEA","ZEAL","ZEALS","ZEAS","ZEBEC","ZEBRA","ZEBUS","ZED","ZEDS","ZEE","ZEES","ZEIN","ZEINS","ZEK","ZEKS","ZEP","ZEPS","ZERK","ZERKS","ZERO","ZEROS","ZEST","ZESTS","ZESTY","ZETA","ZETAS","ZIG","ZIGS","ZILL","ZILLA","ZILLS","ZIN","ZINC","ZINCS","ZINCY","ZINE","ZINEB","ZINES","ZING","ZINGS","ZINGY","ZINKY","ZINS","ZIP","ZIPPY","ZIPS","ZITI","ZITIS","ZIT","ZITS","ZIZIT","ZLOTE","ZLOTY","ZOA","ZOAEA","ZOBO","ZOBUS","ZOEAE","ZOEAL","ZOEAS","ZOIC","ZONA","ZONAE","ZONAL","ZONE","ZONED","ZONER","ZONES","ZONK","ZONKS","ZOO","ZOOEA","ZOOID","ZOOKS","ZOOM","ZOOMS","ZOON","ZOONS","ZOOT","ZOOTY","ZOOY","ZORI","ZORIL","ZORIS","ZOUK","ZOUKS","ZOWIE","ZYGA","ZYME","ZYMES"
];

function buildHiveFullDictionary() {
  const set = new Set(HIVE_WORD_BANK);
  if (typeof CHILDRENS_DICTIONARY === "object") {
    Object.keys(CHILDRENS_DICTIONARY).forEach((w) => {
      const up = w.toUpperCase();
      if (/^[A-Z]{3,}$/.test(up)) set.add(up);
    });
  }
  return Array.from(set);
}

function generateDynamicHiveSet(iterNum) {
  const dict = buildHiveFullDictionary();
  const vowels = ["A", "E", "I", "O", "U"];
  const consonants = ["R", "S", "T", "L", "N", "D", "C", "M", "P", "H", "B", "G", "K", "W"];

  for (let attempt = 0; attempt < 40; attempt++) {
    const pickedVowels = shuffleArray(vowels).slice(0, 2);
    const pickedCons = shuffleArray(consonants).slice(0, 5);
    const all7 = shuffleArray([...pickedVowels, ...pickedCons]);
    const center = all7[0];
    const outer = all7.slice(1);
    const allowed = new Set(all7);

    const valid = dict.filter((w) => {
      if (w.length < 3 || !w.includes(center)) return false;
      for (let i = 0; i < w.length; i++) {
        if (!allowed.has(w[i])) return false;
      }
      return true;
    });

    if (valid.length >= 12) {
      return {
        id: `h-auto-${iterNum}-${center}${outer.join("")}`,
        center,
        outer,
        valid,
        autoIter: iterNum
      };
    }
  }
  // Safe high-yield fallback
  return {
    id: `h-auto-${iterNum}-S`,
    center: "S",
    outer: ["T", "A", "R", "E", "L", "N"],
    valid: dict.filter((w) => w.length >= 3 && w.includes("S") && /^[STARELN]+$/.test(w)),
    autoIter: iterNum
  };
}

let hiveState = { setObj: null, word: "", found: [] };

function initHiveGame() {
  const seen = getArcadeSeenList("hive");
  const curId = hiveState.setObj ? hiveState.setObj.id : "";
  const unseenStarter = HIVE_SETS.filter((s) => !seen.includes(s.id) && s.id !== curId);
  let chosen;

  if (unseenStarter.length > 0) {
    chosen = unseenStarter[Math.floor(Math.random() * unseenStarter.length)];
  } else {
    const nextIter = advanceArcadeIteration("hive");
    chosen = generateDynamicHiveSet(nextIter);
  }

  hiveState = { setObj: chosen, word: "", found: [] };
  document.getElementById("hive-status").textContent = chosen.autoIter
    ? `✨ Auto-Hive #${chosen.autoIter} — find 3+ words to master!`
    : "Find 3+ words to master this hive!";
  renderHive();
}

function renderHive() {
  if (!hiveState.setObj) {
    initHiveGame();
    return;
  }
  const curSet = hiveState.setObj;
  document.getElementById("hive-current").textContent = hiveState.word || "Tap letters...";
  const box = document.getElementById("hive-letters");
  if (!box) return;
  box.innerHTML = [
    `<button class="hive-btn center" onclick="addHiveLetter('${curSet.center}')">${curSet.center}</button>`,
    ...curSet.outer.map((l) => `<button class="hive-btn" onclick="addHiveLetter('${l}')">${l}</button>`)
  ].join("");
}

function addHiveLetter(l) {
  hiveState.word += l;
  renderHive();
}

function hiveBackspace() {
  hiveState.word = hiveState.word.slice(0, -1);
  renderHive();
}

function submitHiveWord() {
  const curSet = hiveState.setObj;
  if (!curSet) return;
  const w = hiveState.word.toUpperCase();
  const st = document.getElementById("hive-status");
  const allowed = new Set([curSet.center, ...curSet.outer]);
  const onlyAllowedLetters = w.split("").every((ch) => allowed.has(ch));
  const isValidInBank =
    curSet.valid.includes(w) ||
    (onlyAllowedLetters && HIVE_WORD_BANK.includes(w)) ||
    (onlyAllowedLetters && typeof CHILDRENS_DICTIONARY === "object" && !!CHILDRENS_DICTIONARY[w.toLowerCase()]);

  if (w.length < 3 || !w.includes(curSet.center)) {
    st.textContent = `Include the gold letter "${curSet.center}" (3+ letters)!`;
  } else if (isValidInBank && !hiveState.found.includes(w)) {
    hiveState.found.push(w);
    if (hiveState.found.length >= 3) {
      markArcadeItemSeen("hive", curSet.id);
      st.textContent = `🐝 Awesome! ${w} (${hiveState.found.length} found) — Hive mastered! Tap 🔄 New anytime.`;
    } else {
      st.textContent = `🐝 Great word: ${w}! (${hiveState.found.length} found)`;
    }
  } else {
    st.textContent = hiveState.found.includes(w) ? "Already found!" : "Try another combination!";
  }
  hiveState.word = "";
  renderHive();
}

/* --- GAME 4: PREFIX, ROOT & SUFFIX BUILDER (STARTER + AUTO-SYNTHESIZED POOL) --- */
const MORPHEME_PUZZLES = [
  { id: "m-0", clue: "Build the word that means 'not familiar':", answer: "unfamiliar", choices: ["unfamiliar", "refamiliar", "familiarless"] },
  { id: "m-1", clue: "Build the word that means 'to read again':", answer: "reread", choices: ["reread", "unread", "readful"] },
  { id: "m-2", clue: "Build the word that means 'full of peace':", answer: "peaceful", choices: ["peaceful", "unpeace", "peaceless"] },
  { id: "m-3", clue: "Build the word that means 'without care':", answer: "careless", choices: ["careless", "careful", "recare"] },
  { id: "m-4", clue: "Build the word that means 'to view before':", answer: "preview", choices: ["preview", "review", "misview"] },
  { id: "m-5", clue: "Build the word that means 'not able to be stopped':", answer: "unstoppable", choices: ["unstoppable", "restoppable", "stopless"] },
  { id: "m-6", clue: "Build the word that means 'to spell wrongly':", answer: "misspell", choices: ["misspell", "unspell", "spellful"] },
  { id: "m-7", clue: "Build the word that means 'an instrument to see far away':", answer: "telescope", choices: ["telescope", "microscope", "chronometer"] },
  { id: "m-8", clue: "Build the word that means 'the study of living things':", answer: "biology", choices: ["biology", "geology", "chronology"] },
  { id: "m-9", clue: "Build the word that means 'to organize again':", answer: "reorganize", choices: ["reorganize", "disorganize", "unorganize"] },
  { id: "m-10", clue: "Build the word that means 'not agreeing':", answer: "disagree", choices: ["disagree", "reagree", "agreeful"] },
  { id: "m-11", clue: "Build the word that means 'the state of being kind':", answer: "kindness", choices: ["kindness", "kindless", "unkind"] },
  { id: "m-12", clue: "Build the word that means 'water heated deep underground':", answer: "hydrothermal", choices: ["hydrothermal", "photosynthesis", "biomimicry"] },
  { id: "m-13", clue: "Build the word that means 'able to be read':", answer: "readable", choices: ["readable", "readless", "misread"] },
  { id: "m-14", clue: "Build the word that means 'a scientist who studies plants':", answer: "botanist", choices: ["botanist", "astronomer", "chronometer"] }
];

const MORPHEME_GENERATOR_BANK = [
  { root: "write", affix: "re-", answer: "rewrite", meaning: "to write again", wrongs: ["unwrite", "writeless"] },
  { root: "heat", affix: "pre-", answer: "preheat", meaning: "to heat before cooking", wrongs: ["reheat", "heatless"] },
  { root: "happy", affix: "un-", answer: "unhappy", meaning: "not happy", wrongs: ["rehappy", "happyless"] },
  { root: "fear", affix: "-less", answer: "fearless", meaning: "without fear", wrongs: ["fearful", "unfear"] },
  { root: "hope", affix: "-ful", answer: "hopeful", meaning: "full of hope", wrongs: ["hopeless", "rehope"] },
  { root: "like", affix: "dis-", answer: "dislike", meaning: "to not like", wrongs: ["relike", "likeless"] },
  { root: "tell", affix: "re-", answer: "retell", meaning: "to tell a story again", wrongs: ["untell", "tellful"] },
  { root: "lock", affix: "un-", answer: "unlock", meaning: "to open a lock (opposite of lock)", wrongs: ["relock", "lockless"] },
  { root: "joy", affix: "-ful", answer: "joyful", meaning: "full of joy", wrongs: ["joyless", "unjoy"] },
  { root: "end", affix: "-less", answer: "endless", meaning: "without an end", wrongs: ["endful", "reend"] },
  { root: "dark", affix: "-ness", answer: "darkness", meaning: "the state of being dark", wrongs: ["darkless", "undark"] },
  { root: "break", affix: "-able", answer: "breakable", meaning: "able to be broken", wrongs: ["breakless", "unbreak"] },
  { root: "trust", affix: "mis-", answer: "mistrust", meaning: "to wrongly trust or lack trust", wrongs: ["retrust", "trustless"] },
  { root: "fiction", affix: "non-", answer: "nonfiction", meaning: "writing that is not fiction (true facts)", wrongs: ["refiction", "fictionless"] },
  { root: "marine", affix: "sub-", answer: "submarine", meaning: "a vessel that travels under the sea", wrongs: ["premarine", "marineless"] },
  { root: "graph", affix: "auto-", answer: "autograph", meaning: "a signature written by oneself", wrongs: ["telegraph", "geograph"] },
  { root: "phone", affix: "tele-", answer: "telephone", meaning: "a device to carry sound far away", wrongs: ["microphone", "autophone"] },
  { root: "logy", affix: "geo-", answer: "geology", meaning: "the study of Earth and rocks", wrongs: ["biology", "chronology"] },
  { root: "build", affix: "re-", answer: "rebuild", meaning: "to build again", wrongs: ["unbuild", "buildless"] },
  { root: "help", affix: "-ful", answer: "helpful", meaning: "full of help", wrongs: ["helpless", "rehelp"] }
];

function getMorphemePool() {
  const generated = MORPHEME_GENERATOR_BANK.map((b, i) => ({
    id: `m-auto-${i}`,
    clue: `Build the word that means '${b.meaning}':`,
    answer: b.answer,
    choices: [b.answer, ...b.wrongs]
  }));
  return [...MORPHEME_PUZZLES, ...generated];
}

let morphState = { puzzle: null, iter: 1 };

function nextMorphemePuzzle() {
  const pool = getMorphemePool();
  const seen = getArcadeSeenList("morpheme");
  const curId = morphState.puzzle ? morphState.puzzle.id : "";
  let unseen = pool.filter((p) => !seen.includes(p.id) && p.id !== curId);
  let iter = getArcadeIteration("morpheme");

  if (unseen.length === 0) {
    const stu = getCurrentStudent();
    if (stu && stu.arcadeSeen) stu.arcadeSeen.morpheme = [];
    iter = advanceArcadeIteration("morpheme");
    unseen = pool.filter((p) => p.id !== curId);
  }

  morphState = { puzzle: unseen[Math.floor(Math.random() * unseen.length)] || pool[0], iter };
  renderMorphemeGame();
}

function renderMorphemeGame() {
  if (!morphState.puzzle) {
    nextMorphemePuzzle();
    return;
  }
  const p = morphState.puzzle;
  document.getElementById("morph-clue").textContent = `${p.clue}${morphState.iter > 1 ? ` (Iteration ${morphState.iter})` : ""}`;
  document.getElementById("morph-status").textContent = "";
  document.getElementById("morph-options").innerHTML = shuffleArray(p.choices)
    .map((c) => `<button class="btn btn-secondary" onclick="checkMorph('${c}')">${c}</button>`)
    .join("");
}

function checkMorph(choice) {
  const p = morphState.puzzle;
  if (!p) return;
  if (choice === p.answer) {
    markArcadeItemSeen("morpheme", p.id);
    const done = getArcadeSeenList("morpheme").length;
    const total = getMorphemePool().length;
    document.getElementById("morph-status").textContent = `✅ Correct! "${p.answer}" matches the clue. (${done}/${total}) Tap 🔄 Next!`;
  } else {
    document.getElementById("morph-status").textContent = "💡 Try another word part combination!";
  }
}

/* --- GAME 5: SHADES OF MEANING CONNECTIONS (5 STARTER + AUTO-REMIXED BOARDS) --- */
const CONN_BOARDS = [
  {
    id: "c-0",
    groups: [
      { label: "Gentle Wind", words: ["BREEZE", "PUFF", "DRAFT", "ZEPHYR"] },
      { label: "Strong Storm Wind", words: ["GALE", "GUST", "TEMPEST", "SQUALL"] },
      { label: "Text Features", words: ["CAPTION", "HEADING", "DIAGRAM", "GLOSSARY"] },
      { label: "Story Elements", words: ["SETTING", "THEME", "PLOT", "CONFLICT"] }
    ]
  },
  {
    id: "c-1",
    groups: [
      { label: "Ways to Look Closely", words: ["PEER", "SCAN", "INSPECT", "SCRUTINIZE"] },
      { label: "Ways to Speak Softly", words: ["WHISPER", "MURMUR", "MUTTER", "MUMBLE"] },
      { label: "Water Movements", words: ["DRIZZLE", "CURRENT", "TIDE", "SURGE"] },
      { label: "Compound Words", words: ["SUNLIGHT", "ROOFTOP", "BACKPACK", "GUIDEBOOK"] }
    ]
  },
  {
    id: "c-2",
    groups: [
      { label: "Positive Character Traits", words: ["PATIENT", "GENEROUS", "RESOURCEFUL", "LOYAL"] },
      { label: "Figurative Language", words: ["SIMILE", "METAPHOR", "HYPERBOLE", "IDIOM"] },
      { label: "95% Reading Strategies", words: ["INFER", "SUMMARIZE", "VISUALIZE", "CONNECT"] },
      { label: "Reference Tools", words: ["DICTIONARY", "ATLAS", "THESAURUS", "INDEX"] }
    ]
  },
  {
    id: "c-3",
    groups: [
      { label: "Small / Tiny Shades", words: ["TINY", "PETITE", "MINUTE", "MICROSCOPIC"] },
      { label: "Huge / Big Shades", words: ["GIANT", "MASSIVE", "ENORMOUS", "VAST"] },
      { label: "Prefixes Meaning 'Not'", words: ["UN-", "DIS-", "NON-", "IM-"] },
      { label: "Greek Science Roots", words: ["BIO", "CHRON", "PHOTO", "TELE"] }
    ]
  },
  {
    id: "c-4",
    groups: [
      { label: "Author's Purposes", words: ["PERSUADE", "INFORM", "ENTERTAIN", "EXPLAIN"] },
      { label: "Coastal Ecosystem Words", words: ["MANGROVE", "KELP", "HARBOUR", "ESTUARY"] },
      { label: "Neutral / Calm Verbs", words: ["PROPOSE", "SUGGEST", "NOTE", "EXPLAINED"] },
      { label: "Urgent / Forceful Verbs", words: ["DEMAND", "INSIST", "URGE", "COMMAND"] }
    ]
  }
];

const EXTRA_CONN_GROUPS = [
  { label: "Story Genres", words: ["FABLE", "MYSTERY", "BIOGRAPHY", "FANTASY"] },
  { label: "Parts of Speech", words: ["NOUN", "VERB", "ADJECTIVE", "ADVERB"] },
  { label: "Contrast Signal Words", words: ["UNLIKE", "HOWEVER", "WHEREAS", "ALTHOUGH"] },
  { label: "Cause & Effect Signals", words: ["BECAUSE", "THEREFORE", "SINCE", "RESULT"] },
  { label: "Natural Habitats", words: ["WETLAND", "DESERT", "CANOPY", "TUNDRA"] },
  { label: "Weather Instruments", words: ["RADAR", "COMPASS", "BAROMETER", "VANE"] },
  { label: "Renewable Energy", words: ["SOLAR", "TIDAL", "WIND", "HYDRO"] },
  { label: "Shades of Happy", words: ["CHEERFUL", "JOYFUL", "THRILLED", "ECSTATIC"] },
  { label: "Shades of Fast", words: ["BRISK", "SWIFT", "RAPID", "FRANTIC"] },
  { label: "Compound School Words", words: ["NOTEBOOK", "BOOKSHELF", "CLASSROOM", "CROSSWALK"] }
];

function generateDynamicConnBoard(iterNum) {
  const allGroups = [...CONN_BOARDS.flatMap((b) => b.groups), ...EXTRA_CONN_GROUPS];
  const shuffled = shuffleArray(allGroups);
  const picked = [];
  const usedWords = new Set();

  for (const g of shuffled) {
    if (picked.length === 4) break;
    if (g.words.some((w) => usedWords.has(w))) continue;
    picked.push(g);
    g.words.forEach((w) => usedWords.add(w));
  }

  return {
    id: `c-auto-${iterNum}-${Date.now().toString().slice(-4)}`,
    label: `Auto-Board #${iterNum} (Fresh Mix)`,
    groups: picked
  };
}

let connState = { boardId: "", label: "", groups: [], solved: [], selected: [], tiles: [] };

function initConnGame() {
  const seen = getArcadeSeenList("connections");
  const unseenStarter = CONN_BOARDS.filter((b) => !seen.includes(b.id) && b.id !== connState.boardId);
  let chosen;

  if (unseenStarter.length > 0) {
    const pick = unseenStarter[Math.floor(Math.random() * unseenStarter.length)];
    const num = CONN_BOARDS.findIndex((b) => b.id === pick.id) + 1;
    chosen = { id: pick.id, label: `Board ${num} of ${CONN_BOARDS.length}`, groups: pick.groups };
  } else {
    const nextIter = advanceArcadeIteration("connections");
    chosen = generateDynamicConnBoard(nextIter);
  }

  const tiles = shuffleArray(chosen.groups.flatMap((g) => g.words));
  connState = { boardId: chosen.id, label: chosen.label, groups: chosen.groups, solved: [], selected: [], tiles };
  document.getElementById("conn-status").textContent = chosen.label;
  renderConnGame();
}

function renderConnGame() {
  const solvedEl = document.getElementById("conn-solved");
  const gridEl = document.getElementById("conn-grid");
  if (!solvedEl || !gridEl) return;

  solvedEl.innerHTML = connState.solved
    .map(
      (g) =>
        `<div style="background:#d1fae5; color:#065f46; padding:8px 10px; border-radius:10px; margin-bottom:6px; font-weight:700; font-size:0.84rem;">✅ ${g.label}: ${g.words.join(", ")}</div>`
    )
    .join("");

  const solvedWords = new Set(connState.solved.flatMap((g) => g.words));
  gridEl.innerHTML = connState.tiles
    .filter((w) => !solvedWords.has(w))
    .map((w) => {
      const sel = connState.selected.includes(w);
      const longCls = w.length >= 9 ? " long-word" : "";
      return `<button class="conn-tile${longCls}${sel ? " selected" : ""}" onclick="toggleConnWord('${w}')">${w}</button>`;
    })
    .join("");
}

function toggleConnWord(word) {
  if (connState.selected.includes(word)) {
    connState.selected = connState.selected.filter((w) => w !== word);
  } else if (connState.selected.length < 4) {
    connState.selected.push(word);
  }
  renderConnGame();
}

function submitConnGuess() {
  if (connState.selected.length !== 4) return;
  const match = connState.groups.find((g) => g.words.every((w) => connState.selected.includes(w)));
  const st = document.getElementById("conn-status");
  if (match) {
    connState.solved.push(match);
    connState.selected = [];
    if (connState.solved.length === connState.groups.length) {
      markArcadeItemSeen("connections", connState.boardId);
      st.textContent = "🎉 Board solved! Tap 🔄 Reset for a brand-new Connections board!";
    } else {
      st.textContent = `🎉 Found group: ${match.label}!`;
    }
  } else {
    st.textContent = "💡 Not quite a matching set of 4—try again!";
  }
  renderConnGame();
}

/* --- GAME 6: CLOZE CONTEXT DETECTIVE (STARTER + AUTO-MINED DICTIONARY/PASSAGE POOL) --- */
const CLOZE_PUZZLES = [
  { id: "cl-0", sentence: "Unlike the noisy playground, the reading corner was _____ and calm.", answer: "peaceful", choices: ["peaceful", "fierce", "unfamiliar"] },
  { id: "cl-1", sentence: "We checked the map _____ in our guidebook to see what the trail symbols meant.", answer: "legend", choices: ["legend", "gale", "drizzle"] },
  { id: "cl-2", sentence: "The scout bee's waggle dance gives exact _____ to the nectar-rich flowers.", answer: "directions", choices: ["directions", "erosion", "shavings"] },
  { id: "cl-3", sentence: "Engineers used _____ to copy the kingfisher's beak when redesigning the bullet train.", answer: "biomimicry", choices: ["biomimicry", "erosion", "connotation"] },
  { id: "cl-4", sentence: "Because the spring inside the pocket watch was so _____, Leo handled it with tweezers.", answer: "delicate", choices: ["delicate", "outdated", "iconic"] },
  { id: "cl-5", sentence: "Dense mangrove roots slow typhoon waves and protect coastal villages from soil _____.", answer: "erosion", choices: ["erosion", "nectar", "drizzle"] },
  { id: "cl-6", sentence: "When the wind strengthened from a gentle breeze into a fierce _____, we sought shelter.", answer: "gale", choices: ["gale", "current", "gleam"] },
  { id: "cl-7", sentence: "Rather than glancing quickly, the scientist had to _____ every detail under the lens.", answer: "scrutinize", choices: ["scrutinize", "discard", "vanish"] },
  { id: "cl-8", sentence: "Bright city skyscrapers can _____ migrating songbirds that navigate by the stars.", answer: "disorient", choices: ["disorient", "preserve", "propose"] },
  { id: "cl-9", sentence: "Unlike a harsh demand, a calmly _____ idea invites everyone to discuss it together.", answer: "proposed", choices: ["proposed", "scoffed", "tapered"] },
  { id: "cl-10", sentence: "Because the jellyfish was _____, faint light passed right through its glowing body.", answer: "translucent", choices: ["translucent", "concrete", "sheltered"] },
  { id: "cl-11", sentence: "In the dark ocean depths, vent bacteria use _____ instead of sunlight to make food.", answer: "chemosynthesis", choices: ["chemosynthesis", "evaporation", "biodiversity"] },
  { id: "cl-12", sentence: "Lina was so _____ that she happily shared half of her apples with Ben.", answer: "generous", choices: ["generous", "hesitant", "careless"] },
  { id: "cl-13", sentence: "Maya flipped to the _____ at the back of her book to look up an unfamiliar science term.", answer: "glossary", choices: ["glossary", "pavilion", "vessel"] },
  { id: "cl-14", sentence: "Packing native _____ tightly together helps a pocket forest grow ten times faster.", answer: "saplings", choices: ["saplings", "collisions", "fractures"] }
];

function getClozePool() {
  const pool = [...CLOZE_PUZZLES];
  const existingAnswers = new Set(pool.map((p) => p.answer.toLowerCase()));

  // Auto-generate additional context-clue sentences from CHILDRENS_DICTIONARY
  if (typeof CHILDRENS_DICTIONARY === "object") {
    const allKeys = Object.keys(CHILDRENS_DICTIONARY);
    allKeys.forEach((word) => {
      if (existingAnswers.has(word)) return;
      const entry = CHILDRENS_DICTIONARY[word];
      if (!entry || !entry.def) return;
      const samePos = allKeys.filter((k) => k !== word && CHILDRENS_DICTIONARY[k].pos === entry.pos);
      const distractors = shuffleArray(samePos.length >= 2 ? samePos : allKeys.filter((k) => k !== word)).slice(0, 2);
      const cleanDef = entry.def.replace(/\.$/, "");
      pool.push({
        id: `cl-dict-${word}`,
        sentence: `Which vocabulary word means: "${cleanDef}"?`,
        answer: word,
        choices: [word, ...distractors]
      });
    });
  }
  return pool;
}

let clozeState = { puzzle: null, iter: 1 };

function nextClozePuzzle() {
  const pool = getClozePool();
  const seen = getArcadeSeenList("cloze");
  const curId = clozeState.puzzle ? clozeState.puzzle.id : "";
  let unseen = pool.filter((p) => !seen.includes(p.id) && p.id !== curId);
  let iter = getArcadeIteration("cloze");

  if (unseen.length === 0) {
    const stu = getCurrentStudent();
    if (stu && stu.arcadeSeen) stu.arcadeSeen.cloze = [];
    iter = advanceArcadeIteration("cloze");
    unseen = pool.filter((p) => p.id !== curId);
  }

  clozeState = { puzzle: unseen[Math.floor(Math.random() * unseen.length)] || pool[0], iter };
  renderClozeGame();
}

function renderClozeGame() {
  if (!clozeState.puzzle) {
    nextClozePuzzle();
    return;
  }
  const p = clozeState.puzzle;
  document.getElementById("cloze-sentence").textContent = `${p.sentence}${clozeState.iter > 1 ? ` (Iteration ${clozeState.iter})` : ""}`;
  document.getElementById("cloze-status").textContent = "";
  document.getElementById("cloze-options").innerHTML = shuffleArray(p.choices)
    .map((c) => `<button class="btn btn-secondary" onclick="checkCloze('${c}')">${c}</button>`)
    .join("");
}

function checkCloze(choice) {
  const p = clozeState.puzzle;
  if (!p) return;
  if (choice === p.answer) {
    markArcadeItemSeen("cloze", p.id);
    const done = getArcadeSeenList("cloze").length;
    const total = getClozePool().length;
    document.getElementById("cloze-status").textContent = `✅ Spot on! "${p.answer}" fits the context clues. (${done}/${total}) Tap 🔄 Next!`;
  } else {
    document.getElementById("cloze-status").textContent = "💡 Re-read the context clues in the sentence!";
  }
}

function openWordGamesPage() {
  stopReadAloud();
  if (!Array.isArray(state.navHistory)) state.navHistory = [];
  state.navHistory.push({ activeTab: state.activeTab, gamesPageOpen: false });
  state.navForwardHistory = [];
  state.gamesPageOpen = true;
  document.getElementById("active-workspace").classList.add("hidden");
  document.getElementById("word-games-page").classList.remove("hidden");
  initWordleGame();
  initWordSearchGame();
  initHiveGame();
  nextMorphemePuzzle();
  initConnGame();
  nextClozePuzzle();
  updateBackButtonVisibility();
  saveState();
  scrollToTopNow();
}

function closeWordGamesPage() {
  if (!Array.isArray(state.navForwardHistory)) state.navForwardHistory = [];
  state.navForwardHistory.push({ activeTab: state.activeTab, gamesPageOpen: true });
  if (Array.isArray(state.navHistory) && state.navHistory.length > 0) {
    const top = state.navHistory[state.navHistory.length - 1];
    if (!top.gamesPageOpen && top.activeTab === state.activeTab) {
      state.navHistory.pop();
    }
  }
  state.gamesPageOpen = false;
  document.getElementById("word-games-page").classList.add("hidden");
  document.getElementById("active-workspace").classList.remove("hidden");
  updateBackButtonVisibility();
  saveState();
  scrollToTopNow();
}

/* =====================================================================
   12. HEADER, ROLE CHROME & INITIALIZATION
   ===================================================================== */
function renderHeader() {
  const titleEl = document.getElementById("header-title");
  const subEl = document.getElementById("header-subtitle");
  const hudRow = document.getElementById("hud-pills-row");
  const streakEl = document.getElementById("stat-streak");
  const hintlessEl = document.getElementById("stat-hintless-streak");
  const accEl = document.getElementById("stat-accuracy");

  if (state.role === "teacher") {
    titleEl.textContent = "ReadQuest Studio — Teacher View";
    subEl.textContent = "Class 4W & 4S MAP Reading 2–5 AERO Analytics";
    if (hudRow) hudRow.classList.add("hidden");
    return;
  }

  const stu = getCurrentStudent();
  if (!stu) return;
  ensureStudentSafeguardFields(stu);
  titleEl.textContent = `${formatFirstLastName(stu.name)} (${stu.classId} • ${stu.qrCode})`;
  subEl.textContent = `Priority Focus: ${stu.priorityStrand}`;
  if (hudRow) hudRow.classList.remove("hidden");

  const acc =
    stu.questionsAnswered > 0 ? `${Math.round((stu.questionsCorrect / stu.questionsAnswered) * 100)}%` : "--";
  streakEl.textContent = `🔥 Streak: ${stu.streak || 4} days`;
  if (hintlessEl) hintlessEl.textContent = `🔥 Hintless Streak: ${stu.hintlessStreak || 0}`;
  accEl.textContent = `🎯 Accuracy: ${acc}`;
}

function renderAll() {
  document.body.classList.toggle("dyslexia-mode", !!state.dyslexiaMode);

  const gateway = document.getElementById("signin-gateway");
  const workspace = document.getElementById("active-workspace");
  const gamesPage = document.getElementById("word-games-page");
  const fab = document.getElementById("fab-word-games");

  populateSignInGateway();

  if (!state.role) {
    gateway.classList.remove("hidden");
    workspace.classList.add("hidden");
    gamesPage.classList.add("hidden");
    fab.classList.add("hidden");
    closeArcadePopover();
    return;
  }

  gateway.classList.add("hidden");
  if (state.gamesPageOpen) {
    workspace.classList.add("hidden");
    gamesPage.classList.remove("hidden");
  } else {
    workspace.classList.remove("hidden");
    gamesPage.classList.add("hidden");
  }
  fab.classList.toggle("hidden", state.role !== "student" || state.gamesPageOpen);

  const controlBar = document.getElementById("learner-control-bar");
  const bandGroup = document.getElementById("band-selector-group");
  const showControls = state.role === "teacher" || state.band === "eal-foundation";
  controlBar.classList.toggle("hidden", !showControls);
  bandGroup.classList.toggle("hidden", state.role !== "teacher");

  document.getElementById("band-select").value = state.band;
  document.getElementById("l1-select").value = state.l1 || "zh";
  document.getElementById("btn-dyslexia").classList.toggle("active", !!state.dyslexiaMode);
  document.getElementById("btn-eal").classList.toggle("active", !!state.ealMode);

  document.getElementById("tab-btn-teacher").classList.toggle("hidden", state.role !== "teacher");

  renderHeader();
  updateArcadeGateUI();
  switchTab(state.activeTab || (state.role === "teacher" ? "teacher" : "hub"), true);
}

function checkUrlQrAutoLogin() {
  const params = new URLSearchParams(window.location.search);
  const qr = params.get("qr");
  if (qr) {
    loginWithQr(qr);
  }
}

renderAll();
checkUrlQrAutoLogin();
scrollToTopNow();
