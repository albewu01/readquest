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
            if (match) p.text = match.text;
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
  state.gamesPageOpen = false;
  state.navHistory = [];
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
  closeArcadePopover();
  saveState();
  renderAll();
  scrollToTopNow();
  pullCloudData(null);
}

function signOutUser() {
  stopReadAloud();
  state.role = null;
  state.gamesPageOpen = false;
  state.navHistory = [];
  closeArcadePopover();
  saveState();
  renderAll();
  scrollToTopNow();
}

function updateBackButtonVisibility() {
  const btn = document.getElementById("btn-nav-back");
  if (!btn) return;
  btn.classList.toggle("hidden", state.navHistory.length === 0);
}

function navigateBack() {
  const prev = state.navHistory.pop();
  if (!prev) return;
  state.gamesPageOpen = !!prev.gamesPageOpen;
  document.getElementById("word-games-page").classList.toggle("hidden", !state.gamesPageOpen);
  document.getElementById("active-workspace").classList.toggle("hidden", state.gamesPageOpen);
  if (!state.gamesPageOpen) {
    switchTab(prev.activeTab || "hub", true);
  }
  updateBackButtonVisibility();
  scrollToTopNow();
}

function switchTab(tabName, skipHistory) {
  if (tabName !== "lab") stopReadAloud();
  if (!skipHistory && state.activeTab && state.activeTab !== tabName) {
    state.navHistory.push({ activeTab: state.activeTab, gamesPageOpen: state.gamesPageOpen });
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
  state.band = newBand;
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
    passage: target.passage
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
        passage: firstCard.passage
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
  document.getElementById("question-stem").textContent = q.stem;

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
      return `<button class="${cls}" ${state.questionAnswered ? "disabled" : ""} onclick="submitOptionAnswer(${idx})">
        <span class="pill blue">${letters[idx]}</span>
        <span>${opt}</span>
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
      // Automatic Mastery Level-Up across all 4 reading bands
      if (stu.band !== "stretch-g4") {
        const acc = stu.questionsAnswered > 0 ? stu.questionsCorrect / stu.questionsAnswered : 0;
        const seenAfter = new Set(stu.seenPassageTitles || []);
        const allBandStrandsDone = state.dailyAreas.every((area) => {
          const pool = getStudentAreaPool(area, stu.band);
          return pool.every((item) => seenAfter.has(item.title));
        });
        const hitMasteryStreak = stu.hintlessStreak >= 3 && acc >= 0.85;

        if (allBandStrandsDone || hitMasteryStreak) {
          const bandOrder = ["eal-foundation", "approaching-g4", "core-g4", "stretch-g4"];
          const bandNames = {
            "approaching-g4": "Level 2 — Approaching Grade 4",
            "core-g4": "Level 3 — On-Level Grade 4",
            "stretch-g4": "Level 4 — Stretch Grade 4/5"
          };
          const curIdx = bandOrder.indexOf(stu.band);
          const nextBand = bandOrder[Math.min(bandOrder.length - 1, curIdx + 1)];
          const nextLabel = bandNames[nextBand] || nextBand;
          stu.band = nextBand;
          state.band = nextBand;
          state.visualCluesOn = false;
          stu.completedActivities = (stu.completedActivities || []).filter((id) => id === "daily-reading-log");
          state.levelUpBannerMsg = allBandStrandsDone
            ? `🚀 Level Up! You completed every passage in your band and unlocked ${nextLabel} passages!`
            : `🔥 Mastery Level Up! Your ${stu.hintlessStreak}-passage Hintless Streak unlocked ${nextLabel} passages!`;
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
        const isStretchCandidate = (s.band === "approaching-g4" || s.band === "core-g4") && hStreak >= 3;
        const streakCell =
          hStreak > 0
            ? `<span class="pill ${isStretchCandidate ? "green" : "purple"}" title="${
                isStretchCandidate
                  ? "Strong hintless streak — consider promoting up one reading level"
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
            "To a noisy train station",
            "To a snowy mountain",
            `The story begins with ${bp.hero} going to the ${bp.setting}.`,
            { strategy: "Questioning", text: "Ask 'Where does the story happen?' and check the opening sentence for the place.", textZh: "策略提示——提问：问问自己“故事发生在哪里？”，查看第一句中的地点。" }
          ),
          shuffleQuestionOptions(
            `How did ${bp.hero} solve the problem?`,
            `${bp.hero} ${bp.solution}`,
            `${bp.hero} went home without trying`,
            `${bp.hero} threw the ${bp.object} away`,
            `The passage explains that ${bp.hero} ${bp.solution}.`,
            { strategy: "Summarizing", text: "Trace the story steps from the problem to what happened right after stopping to think.", textZh: "策略提示——总结：顺着故事步骤，看看停下来思考后做了什么来解决问题。" }
          ),
          shuffleQuestionOptions(
            `How does ${bp.hero} feel at the end?`,
            `${bp.feeling}`,
            "Angry and tired",
            "Scared of the dark",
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
            "Careless and easily distracted",
            "Impatient and ready to quit",
            `${bp.hero} stayed focused and ${bp.cleverMove}, showing a ${bp.moodWord} character.`,
            { strategy: "Making Inferences", text: "Combine the character's actions with how they reacted under pressure to infer their strongest trait.", textZh: "策略提示——推论：结合人物的行动和面对压力时的反应，推断其最突出的性格特点。" }
          ),
          shuffleQuestionOptions(
            `Why did the author mention what the other people were doing?`,
            `To contrast their reaction with ${bp.hero}'s calm problem-solving`,
            "To show that nobody cared about the event",
            "To explain how the building was constructed",
            `Contrasting others' reactions highlights how steady and creative ${bp.hero} remained.`,
            { strategy: "Questioning", text: "Ask: why did the author show two different reactions side by side in the same sentence?", textZh: "策略提示——提问：问问自己，作者为什么要在同一句话里并列描写两种不同的反应？" }
          ),
          shuffleQuestionOptions(
            `What was the key turning point in the passage?`,
            `${bp.hero} ${bp.cleverMove}`,
            `${bp.hero} walked away from ${bp.setting}`,
            "The event was canceled for the day",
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
            "Speed is always more valuable than careful observation",
            "Old objects should immediately be discarded",
            `The narrative shows that ${bp.theme}.`,
            { strategy: "Determining Importance", text: "Look beyond the specific setting and ask what universal lesson a reader can apply to their own life.", textZh: "策略提示——确定重点：跳出具体场景，思考读者可以从中提炼出什么普遍适用的人生道理。" }
          ),
          shuffleQuestionOptions(
            `What obstacle created tension for ${bp.hero}?`,
            bp.tension.charAt(0).toUpperCase() + bp.tension.slice(1),
            `${bp.hero} forgot why they came to ${bp.setting}`,
            "There were no details worth noticing",
            `The external pressure (${bp.tension}) tested ${bp.hero}'s patience.`,
            { strategy: "Monitoring Comprehension", text: "Spot the concession signal word ('Although') to identify the pressure pushing against the protagonist.", textZh: "策略提示——理解监控：找到转折信号词（“Although”），辨别给主角带来压力的阻碍。" }
          ),
          shuffleQuestionOptions(
            `What did ${bp.hero}'s careful attention ultimately uncover or accomplish?`,
            bp.insight.charAt(0).toUpperCase() + bp.insight.slice(1),
            "Nothing useful was discovered",
            "Someone else finished the task instead",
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
            "They live inside school lockers",
            "They are made of plastic",
            `The passage states that they ${bp.fact1}.`,
            { strategy: "Questioning", text: "Ask 'What does the text tell us about where or how they live?' and verify the fact.", textZh: "策略提示——提问：问问自己“文章怎么介绍它们的生活方式？”，回到文中核对事实。" }
          ),
          shuffleQuestionOptions(
            `What else can ${bp.topic.toLowerCase()} do?`,
            `They ${bp.fact2}`,
            "They drive yellow buses",
            "They bake bread",
            `The text explains that they ${bp.fact2}.`,
            { strategy: "Determining Importance", text: "Focus on the specific body feature or action described in the middle sentence.", textZh: "策略提示——确定重点：关注中间句子里描写的具体身体特点或行为。" }
          ),
          shuffleQuestionOptions(
            `Which detail is at the end of the passage?`,
            `${bp.topic} ${bp.fact3}`,
            `${bp.topic} sleep all summer`,
            `${bp.topic} paint pictures`,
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
            "They make cities louder and warmer",
            "They replace all schools and parks",
            `The passage explains that ${bp.benefit}.`,
            { strategy: "Monitoring Comprehension", text: "Look for the cause-and-effect link ('Because of this') to trace the positive result.", textZh: "策略提示——理解监控：找到因果连接词（“Because of this”），追踪带来的积极结果。" }
          ),
          shuffleQuestionOptions(
            `Which supporting evidence do researchers share?`,
            bp.evidence.charAt(0).toUpperCase() + bp.evidence.slice(1),
            "The method only works once every century",
            "Nobody has ever tested it outdoors",
            `Researchers highlight that ${bp.evidence}.`,
            { strategy: "Determining Importance", text: "Scan for what researchers specifically point out to prove the idea works.", textZh: "策略提示——确定重点：寻找研究者具体指出的证据，看看它如何证明这个方法有效。" }
          ),
          shuffleQuestionOptions(
            `What makes ${bp.topic.toLowerCase()} possible in the first place?`,
            bp.phenomenon.charAt(0).toUpperCase() + bp.phenomenon.slice(1),
            "Heavy steel machines running all night",
            "Freezing snowstorms in July",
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
            "By ignoring natural cycles completely",
            "By replacing ecosystems with concrete walls",
            `The opening sentence specifies that it works through ${bp.mechanism}.`,
            { strategy: "Determining Importance", text: "Identify the exact scientific mechanism explained before the comparison.", textZh: "策略提示——确定重点：在对比之前找出文章解释的具体科学机制。" }
          ),
          shuffleQuestionOptions(
            "What contrast does the author use to highlight this system's strength?",
            `It is compared against ${bp.contrast}`,
            "It is compared against ancient poetry",
            "No comparison is made in the text",
            `The word 'Unlike' contrasts it with ${bp.contrast}.`,
            { strategy: "Monitoring Comprehension", text: "Use the contrast signal word ('Unlike') to see what older or weaker approach is being compared.", textZh: "策略提示——理解监控：借助对比信号词（“Unlike”），看看文章拿它和什么旧方法进行了对比。" }
          ),
          shuffleQuestionOptions(
            "Which measurable impact supports the author's conclusion?",
            bp.impact.charAt(0).toUpperCase() + bp.impact.slice(1),
            "It costs twice as much with no benefit",
            "It prevents scientists from collecting data",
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
            "cat + hat",
            "run + jump",
            `"${bp.target}" joins ${bp.parts}.`,
            { strategy: "Monitoring Comprehension", text: "Split the target word right down the middle and check both smaller words.", textZh: "策略提示——理解监控：把目标词从中间拆开，检查左右两个小词。" }
          ),
          shuffleQuestionOptions(
            `What does "${bp.target}" mean in this sentence?`,
            bp.meaning.charAt(0).toUpperCase() + bp.meaning.slice(1),
            "A noisy airplane",
            "A winter coat",
            `Context clues and word parts show "${bp.target}" means ${bp.meaning}.`,
            { strategy: "Connecting", text: "Put the meanings of both smaller words together and check if they match the sentence.", textZh: "策略提示——建立联系：把两个小词的意思合在一起，看看是否符合句子语境。" }
          ),
          shuffleQuestionOptions(
            "What strategy helps you figure out a compound word?",
            "Breaking it into two smaller words you already know",
            "Skipping the whole paragraph",
            "Counting only the vowels",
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
            "To sleep through the afternoon",
            "To paint something bright yellow",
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
            "afternoon",
            "chapter",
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
            "Completely identical in every way",
            "Loud enough to wake a neighborhood",
            `The contrast with "${bp.antonym}" and surrounding details show "${bp.word}" means ${bp.meaning}.`,
            { strategy: "Monitoring Comprehension", text: "Locate the contrast signal phrase and use the opposite meaning of the paired word to test your definition.", textZh: "策略提示——理解监控：找到表示对比的信号短语，借助配对反义词的意思反向推导词义。" }
          ),
          shuffleQuestionOptions(
            `Which word in the sentence acts as an antonym (opposite) clue for "${bp.word}"?`,
            bp.antonym,
            "manual",
            "minutes",
            `"${bp.antonym}" is set in direct contrast to "${bp.word}".`,
            { strategy: "Determining Importance", text: "Scan the sentence for the contrasting word that carries the opposite shade of meaning.", textZh: "策略提示——确定重点：在句子中找出与目标词意思相反的对比词。" }
          ),
          shuffleQuestionOptions(
            "How do classical word roots or contrast signals help on challenging texts?",
            "They let readers deduce unfamiliar academic meanings without stopping their flow",
            "They tell you which page number to skip",
            "They always make a word mean the exact same thing as its neighbor",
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
            "How to fly a kite in the wind",
            "Where to buy new shoes",
            `Every sentence supports the idea that ${bp.summary.toLowerCase()}.`,
            { strategy: "Summarizing", text: "Put both reasons together under one big idea that matches the whole passage.", textZh: "策略提示——总结：把两个理由合在一起，选出能概括整篇文章的中心思想。" }
          ),
          shuffleQuestionOptions(
            "What is one reason this habit is helpful?",
            `It ${bp.point1}`,
            "It makes you late for school",
            "It breaks your pencils",
            `The text explains that it ${bp.point1}.`,
            { strategy: "Determining Importance", text: "Check the first supporting reason introduced after the topic sentence.", textZh: "策略提示——确定重点：查看主题句后面给出的第一个理由。" }
          ),
          shuffleQuestionOptions(
            "What is a second detail that supports the main idea?",
            `It ${bp.point2}`,
            "It snows in the classroom",
            "It turns grass purple",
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
            "Neighborhoods never change their routines",
            "Only scientists are allowed to join community projects",
            `The whole paragraph builds evidence around the main idea: ${bp.claim}.`,
            { strategy: "Summarizing", text: "Choose the umbrella idea that covers both examples instead of just one small detail.", textZh: "策略提示——总结：选出像“大伞”一样能涵盖两个例子的主旨，而不是单个小细节。" }
          ),
          shuffleQuestionOptions(
            "What is the author's main purpose for writing this passage?",
            `To ${bp.purpose}`,
            "To entertain with a fairy tale",
            "To warn people never to go outside",
            `Sharing benefits and concluding 'More neighborhoods should explore...' aims to ${bp.purpose}.`,
            { strategy: "Determining Importance", text: "Notice the author's recommendation word ('should') to decide whether the goal is to entertain or persuade.", textZh: "策略提示——确定重点：留意作者表达建议的词（“should”），判断写作目的是娱乐还是说服。" }
          ),
          shuffleQuestionOptions(
            "Which detail supports the author's claim?",
            bp.detail1.charAt(0).toUpperCase() + bp.detail1.slice(1),
            "Projects require zero teamwork",
            "Students stopped going to school",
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
            "Cities should stop testing new environmental solutions",
            "Upfront concerns always outweigh measurable results",
            `The passage centers on the claim that ${bp.claim.toLowerCase()}.`,
            { strategy: "Summarizing", text: "Distill the main claim that the real-world evidence is used to support.", textZh: "策略提示——总结：提炼出文中实际数据用来支持的核心主张。" }
          ),
          shuffleQuestionOptions(
            "Why did the author include the concern introduced by 'While'?",
            "To address a counterargument fairly before presenting stronger real-world evidence",
            "To prove the entire idea has already failed",
            "To change the topic to an unrelated story",
            `Acknowledging that ${bp.counter} and answering it with trial results strengthens the argument.`,
            { strategy: "Questioning", text: "Ask: why would a persuasive writer bring up a critic's worry right before sharing positive trial data?", textZh: "策略提示——提问：问问自己，作者为什么要在给出积极试验数据前先提反对者的担忧？" }
          ),
          shuffleQuestionOptions(
            "Which piece of evidence best counters the skeptics' concern?",
            bp.evidence.charAt(0).toUpperCase() + bp.evidence.slice(1),
            "Advocates like talking about new ideas",
            "Cities have many streets",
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
   11. WORD GAMES ARCADE (6 GAMES — NON-REPEATING PER STUDENT)
   ===================================================================== */
function getArcadeSeenList(gameKey) {
  const stu = getCurrentStudent();
  if (!stu) return [];
  ensureStudentSafeguardFields(stu);
  if (!Array.isArray(stu.arcadeSeen[gameKey])) stu.arcadeSeen[gameKey] = [];
  return stu.arcadeSeen[gameKey];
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

function pickUnseenArcadeIndex(gameKey, poolLength, currentIdx) {
  const seen = getArcadeSeenList(gameKey);
  let unseen = [];
  for (let i = 0; i < poolLength; i++) {
    if (!seen.includes(i) && i !== currentIdx) unseen.push(i);
  }
  if (unseen.length === 0) {
    // Student completed the full pool—reset cycle while avoiding immediate repeat
    const stu = getCurrentStudent();
    if (stu && stu.arcadeSeen) stu.arcadeSeen[gameKey] = [];
    saveState();
    for (let i = 0; i < poolLength; i++) {
      if (i !== currentIdx) unseen.push(i);
    }
  }
  if (unseen.length === 0) return 0;
  return unseen[Math.floor(Math.random() * unseen.length)];
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* --- GAME 1: READQUEST WORDLE (18 AERO WORDS, NO REPEATS) --- */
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

let wordleState = { idx: -1, target: "THEME", clue: "", guesses: [], current: "", done: false };

function initWordleGame() {
  const nextIdx = pickUnseenArcadeIndex("wordle", WORDLE_WORDS.length, wordleState.idx);
  const pick = WORDLE_WORDS[nextIdx];
  wordleState = { idx: nextIdx, target: pick.word, clue: pick.clue, guesses: [], current: "", done: false };
  document.getElementById("wordle-clue").textContent = pick.clue;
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
    if (wordleState.current === wordleState.target) {
      wordleState.done = true;
      markArcadeItemSeen("wordle", wordleState.idx);
      const count = getArcadeSeenList("wordle").length;
      document.getElementById("wordle-status").textContent = `🎉 Solved ${wordleState.target}! (${count}/${WORDLE_WORDS.length} words) Tap 🔄 New for a fresh word!`;
    } else if (wordleState.guesses.length >= 6) {
      wordleState.done = true;
      markArcadeItemSeen("wordle", wordleState.idx);
      document.getElementById("wordle-status").textContent = `Word was ${wordleState.target}. Tap 🔄 New to try a fresh one!`;
    }
    wordleState.current = "";
  } else if (wordleState.current.length < 5) {
    wordleState.current += key;
  }
  renderWordle();
}

/* --- GAME 2: VOCABULARY WORD SEARCH (6 THEMED SETS + RANDOMIZED DIRECTIONS) --- */
const WS_SETS = [
  { label: "Story Elements", words: ["INFER", "THEME", "PLOT", "TRAIT", "GENRE", "SIMILE"] },
  { label: "Text Features", words: ["CAPTION", "INDEX", "LEGEND", "CHART", "HEADING", "MAP"] },
  { label: "Word Parts", words: ["PREFIX", "SUFFIX", "ROOT", "CLUE", "CONTEXT", "MEANING"] },
  { label: "Science & Nature", words: ["KELP", "TIDAL", "MANGROVE", "SOLAR", "NECTAR", "RADAR"] },
  { label: "Reading Strategies", words: ["CONNECT", "SUMMARY", "PREDICT", "VISUAL", "ASK", "MONITOR"] },
  { label: "Character Traits", words: ["BRAVE", "PATIENT", "CALM", "HONEST", "CLEVER", "LOYAL"] }
];
let wsState = { setIdx: -1, words: [], grid: [], placed: [], found: [], startCell: null };

function initWordSearchGame() {
  const nextIdx = pickUnseenArcadeIndex("wordsearch", WS_SETS.length, wsState.setIdx);
  const chosenSet = WS_SETS[nextIdx];
  const size = 10;
  const grid = Array.from({ length: size }, () => Array(size).fill(""));
  const placed = [];
  const dirs = [
    [0, 1],  // horizontal
    [1, 0],  // vertical
    [1, 1]   // diagonal down-right
  ];

  chosenSet.words.forEach((word) => {
    let success = false;
    for (let attempt = 0; attempt < 80 && !success; attempt++) {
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

  wsState = { setIdx: nextIdx, words: placed.map((p) => p.word), grid, placed, found: [], startCell: null };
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
      markArcadeItemSeen("wordsearch", wsState.setIdx);
      document.getElementById("ws-status").textContent = "🎉 Board complete! Tap 🔄 New for a brand-new theme!";
    } else {
      document.getElementById("ws-status").textContent = `✅ Found ${match.word}! (${wsState.found.length}/${wsState.words.length})`;
    }
  }
  renderWordSearch();
}

/* --- GAME 3: SPELLING HIVE (8 HONEYCOMB SETS, NO REPEATS) --- */
const HIVE_SETS = [
  { center: "R", outer: ["E", "A", "D", "S", "T", "M"], valid: ["READ", "READS", "STAR", "STARE", "STREAM", "MASTER", "DARE", "RATE", "DEAR", "NEAR", "REST", "TEAM", "SMART", "DREAM", "TRADE", "TREAD", "RED", "EAR", "ARE", "ART"] },
  { center: "L", outer: ["C", "U", "E", "S", "P", "O"], valid: ["CLUE", "CLUES", "CLOSE", "PULSE", "SLOPE", "POLE", "SOLE", "LOOP", "POOL", "COOL", "PLUS", "PULL", "SLIP", "SPELL", "SELL", "CELL", "LOUSE"] },
  { center: "T", outer: ["S", "O", "R", "I", "E", "N"], valid: ["STORY", "STONE", "STORE", "TONE", "NOTE", "NOTES", "REST", "NEST", "SORT", "TORN", "SENT", "RENT", "TENT", "TIRE", "SITE", "TRIO", "INTO", "TEN", "TIN", "TON"] },
  { center: "A", outer: ["P", "L", "N", "T", "E", "S"], valid: ["PLANT", "PLANTS", "PLANET", "PLANE", "PLATE", "SLATE", "STALE", "LEAST", "TALE", "TALES", "PALE", "LATE", "LANE", "PLAN", "SNAP", "SLAP", "LAST", "PAST", "EAST", "SEAT", "NEAT", "ANT", "PAN", "TAP"] },
  { center: "I", outer: ["W", "N", "D", "S", "O", "R"], valid: ["WIND", "WINDS", "WORD", "WORDS", "IRON", "RING", "DRIP", "RIND", "SWORD", "INWARD", "WIN", "DIN", "SIN", "RID", "SIR", "SWORN"] },
  { center: "O", outer: ["B", "K", "S", "H", "E", "L"], valid: ["BOOK", "BOOKS", "LOOK", "LOOKS", "HOOK", "HOOKS", "SHOOK", "SHOE", "HOLE", "SOLE", "BOLD", "LOSE", "HOSE", "HERO", "BOBS", "LOB"] },
  { center: "E", outer: ["G", "R", "N", "D", "A", "I"], valid: ["READ", "GRADE", "GRAIN", "GRAND", "GARDEN", "DANGER", "ANGER", "RANGE", "NEAR", "DEAR", "GEAR", "DARE", "RIDE", "RAGE", "AGE", "EAR", "RED", "END", "DEN"] },
  { center: "C", outer: ["H", "A", "R", "T", "S", "E"], valid: ["CHART", "CHARTS", "CRAFT", "CHASE", "CHEAT", "TEACH", "REACH", "SEARCH", "ARCH", "EACH", "CARE", "CASE", "CAST", "CASH", "CHAT", "RACE", "SCAR", "ACRE", "CAT", "CAR", "ACE"] }
];
let hiveState = { setIdx: -1, word: "", found: [] };

function initHiveGame() {
  const nextIdx = pickUnseenArcadeIndex("hive", HIVE_SETS.length, hiveState.setIdx);
  hiveState = { setIdx: nextIdx, word: "", found: [] };
  document.getElementById("hive-status").textContent = "Find 3+ words to master this hive!";
  renderHive();
}

function renderHive() {
  if (hiveState.setIdx < 0) hiveState.setIdx = pickUnseenArcadeIndex("hive", HIVE_SETS.length, -1);
  const curSet = HIVE_SETS[hiveState.setIdx];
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
  const curSet = HIVE_SETS[hiveState.setIdx];
  const w = hiveState.word.toUpperCase();
  const st = document.getElementById("hive-status");
  if (w.length < 3 || !w.includes(curSet.center)) {
    st.textContent = `Include the gold letter "${curSet.center}" (3+ letters)!`;
  } else if (curSet.valid.includes(w) && !hiveState.found.includes(w)) {
    hiveState.found.push(w);
    if (hiveState.found.length >= 3) {
      markArcadeItemSeen("hive", hiveState.setIdx);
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

/* --- GAME 4: PREFIX, ROOT & SUFFIX BUILDER (15 PUZZLES, NO REPEATS) --- */
const MORPHEME_PUZZLES = [
  { clue: "Build the word that means 'not familiar':", answer: "unfamiliar", choices: ["unfamiliar", "refamiliar", "familiarless"] },
  { clue: "Build the word that means 'to read again':", answer: "reread", choices: ["reread", "unread", "readful"] },
  { clue: "Build the word that means 'full of peace':", answer: "peaceful", choices: ["peaceful", "unpeace", "peaceless"] },
  { clue: "Build the word that means 'without care':", answer: "careless", choices: ["careless", "careful", "recare"] },
  { clue: "Build the word that means 'to view before':", answer: "preview", choices: ["preview", "review", "misview"] },
  { clue: "Build the word that means 'not able to be stopped':", answer: "unstoppable", choices: ["unstoppable", "restoppable", "stopless"] },
  { clue: "Build the word that means 'to spell wrongly':", answer: "misspell", choices: ["misspell", "unspell", "spellful"] },
  { clue: "Build the word that means 'an instrument to see far away':", answer: "telescope", choices: ["telescope", "microscope", "chronometer"] },
  { clue: "Build the word that means 'the study of living things':", answer: "biology", choices: ["biology", "geology", "chronology"] },
  { clue: "Build the word that means 'to organize again':", answer: "reorganize", choices: ["reorganize", "disorganize", "unorganize"] },
  { clue: "Build the word that means 'not agreeing':", answer: "disagree", choices: ["disagree", "reagree", "agreeful"] },
  { clue: "Build the word that means 'the state of being kind':", answer: "kindness", choices: ["kindness", "kindless", "unkind"] },
  { clue: "Build the word that means 'water heated deep underground':", answer: "hydrothermal", choices: ["hydrothermal", "photosynthesis", "biomimicry"] },
  { clue: "Build the word that means 'able to be read':", answer: "readable", choices: ["readable", "readless", "misread"] },
  { clue: "Build the word that means 'a scientist who studies plants':", answer: "botanist", choices: ["botanist", "astronomer", "chronometer"] }
];
let morphIdx = -1;

function nextMorphemePuzzle() {
  morphIdx = pickUnseenArcadeIndex("morpheme", MORPHEME_PUZZLES.length, morphIdx);
  renderMorphemeGame();
}

function renderMorphemeGame() {
  if (morphIdx < 0) morphIdx = pickUnseenArcadeIndex("morpheme", MORPHEME_PUZZLES.length, -1);
  const p = MORPHEME_PUZZLES[morphIdx];
  document.getElementById("morph-clue").textContent = p.clue;
  document.getElementById("morph-status").textContent = "";
  document.getElementById("morph-options").innerHTML = shuffleArray(p.choices)
    .map((c) => `<button class="btn btn-secondary" onclick="checkMorph('${c}')">${c}</button>`)
    .join("");
}

function checkMorph(choice) {
  const p = MORPHEME_PUZZLES[morphIdx];
  if (choice === p.answer) {
    markArcadeItemSeen("morpheme", morphIdx);
    const done = getArcadeSeenList("morpheme").length;
    document.getElementById("morph-status").textContent = `✅ Correct! "${p.answer}" matches the clue. (${done}/${MORPHEME_PUZZLES.length}) Tap 🔄 Next!`;
  } else {
    document.getElementById("morph-status").textContent = "💡 Try another word part combination!";
  }
}

/* --- GAME 5: SHADES OF MEANING CONNECTIONS (5 FULL BOARDS, NO REPEATS) --- */
const CONN_BOARDS = [
  [
    { label: "Gentle Wind", words: ["BREEZE", "PUFF", "DRAFT", "ZEPHYR"] },
    { label: "Strong Storm Wind", words: ["GALE", "GUST", "TEMPEST", "SQUALL"] },
    { label: "Text Features", words: ["CAPTION", "HEADING", "DIAGRAM", "GLOSSARY"] },
    { label: "Story Elements", words: ["SETTING", "THEME", "PLOT", "CONFLICT"] }
  ],
  [
    { label: "Ways to Look Closely", words: ["PEER", "SCAN", "INSPECT", "SCRUTINIZE"] },
    { label: "Ways to Speak Softly", words: ["WHISPER", "MURMUR", "MUTTER", "MUMBLE"] },
    { label: "Water Movements", words: ["DRIZZLE", "CURRENT", "TIDE", "SURGE"] },
    { label: "Compound Words", words: ["SUNLIGHT", "ROOFTOP", "BACKPACK", "GUIDEBOOK"] }
  ],
  [
    { label: "Positive Character Traits", words: ["PATIENT", "GENEROUS", "RESOURCEFUL", "LOYAL"] },
    { label: "Figurative Language", words: ["SIMILE", "METAPHOR", "HYPERBOLE", "IDIOM"] },
    { label: "95% Reading Strategies", words: ["INFER", "SUMMARIZE", "VISUALIZE", "CONNECT"] },
    { label: "Reference Tools", words: ["DICTIONARY", "ATLAS", "THESAURUS", "INDEX"] }
  ],
  [
    { label: "Small / Tiny Shades", words: ["TINY", "PETITE", "MINUTE", "MICROSCOPIC"] },
    { label: "Huge / Big Shades", words: ["GIANT", "MASSIVE", "ENORMOUS", "VAST"] },
    { label: "Prefixes Meaning 'Not'", words: ["UN-", "DIS-", "NON-", "IM-"] },
    { label: "Greek Science Roots", words: ["BIO", "CHRON", "PHOTO", "TELE"] }
  ],
  [
    { label: "Author's Purposes", words: ["PERSUADE", "INFORM", "ENTERTAIN", "EXPLAIN"] },
    { label: "Coastal Ecosystem Words", words: ["MANGROVE", "KELP", "HARBOUR", "ESTUARY"] },
    { label: "Neutral / Calm Verbs", words: ["PROPOSE", "SUGGEST", "NOTE", "EXPLAINED"] },
    { label: "Urgent / Forceful Verbs", words: ["DEMAND", "INSIST", "URGE", "COMMAND"] }
  ]
];
let connState = { boardIdx: -1, groups: [], solved: [], selected: [], tiles: [] };

function initConnGame() {
  const nextIdx = pickUnseenArcadeIndex("connections", CONN_BOARDS.length, connState.boardIdx);
  const groups = CONN_BOARDS[nextIdx];
  const tiles = shuffleArray(groups.flatMap((g) => g.words));
  connState = { boardIdx: nextIdx, groups, solved: [], selected: [], tiles };
  document.getElementById("conn-status").textContent = `Board ${nextIdx + 1} of ${CONN_BOARDS.length}`;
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
      return `<button class="conn-tile ${sel ? "selected" : ""}" onclick="toggleConnWord('${w}')">${w}</button>`;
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
      markArcadeItemSeen("connections", connState.boardIdx);
      st.textContent = "🎉 Board solved! Tap 🔄 Reset for a brand-new Connections board!";
    } else {
      st.textContent = `🎉 Found group: ${match.label}!`;
    }
  } else {
    st.textContent = "💡 Not quite a matching set of 4—try again!";
  }
  renderConnGame();
}

/* --- GAME 6: CLOZE CONTEXT DETECTIVE (15 PUZZLES, NO REPEATS) --- */
const CLOZE_PUZZLES = [
  { sentence: "Unlike the noisy playground, the reading corner was _____ and calm.", answer: "peaceful", choices: ["peaceful", "fierce", "unfamiliar"] },
  { sentence: "We checked the map _____ in our guidebook to see what the trail symbols meant.", answer: "legend", choices: ["legend", "gale", "drizzle"] },
  { sentence: "The scout bee's waggle dance gives exact _____ to the nectar-rich flowers.", answer: "directions", choices: ["directions", "erosion", "shavings"] },
  { sentence: "Engineers used _____ to copy the kingfisher's beak when redesigning the bullet train.", answer: "biomimicry", choices: ["biomimicry", "erosion", "connotation"] },
  { sentence: "Because the spring inside the pocket watch was so _____, Leo handled it with tweezers.", answer: "delicate", choices: ["delicate", "outdated", "iconic"] },
  { sentence: "Dense mangrove roots slow typhoon waves and protect coastal villages from soil _____.", answer: "erosion", choices: ["erosion", "nectar", "drizzle"] },
  { sentence: "When the wind strengthened from a gentle breeze into a fierce _____, we sought shelter.", answer: "gale", choices: ["gale", "current", "gleam"] },
  { sentence: "Rather than glancing quickly, the scientist had to _____ every detail under the lens.", answer: "scrutinize", choices: ["scrutinize", "discard", "vanish"] },
  { sentence: "Bright city skyscrapers can _____ migrating songbirds that navigate by the stars.", answer: "disorient", choices: ["disorient", "preserve", "propose"] },
  { sentence: "Unlike a harsh demand, a calmly _____ idea invites everyone to discuss it together.", answer: "proposed", choices: ["proposed", "scoffed", "tapered"] },
  { sentence: "Because the jellyfish was _____, faint light passed right through its glowing body.", answer: "translucent", choices: ["translucent", "concrete", "sheltered"] },
  { sentence: "In the dark ocean depths, vent bacteria use _____ instead of sunlight to make food.", answer: "chemosynthesis", choices: ["chemosynthesis", "evaporation", "biodiversity"] },
  { sentence: "Lina was so _____ that she happily shared half of her apples with Ben.", answer: "generous", choices: ["generous", "hesitant", "careless"] },
  { sentence: "Maya flipped to the _____ at the back of her book to look up an unfamiliar science term.", answer: "glossary", choices: ["glossary", "pavilion", "vessel"] },
  { sentence: "Packing native _____ tightly together helps a pocket forest grow ten times faster.", answer: "saplings", choices: ["saplings", "collisions", "fractures"] }
];
let clozeIdx = -1;

function nextClozePuzzle() {
  clozeIdx = pickUnseenArcadeIndex("cloze", CLOZE_PUZZLES.length, clozeIdx);
  renderClozeGame();
}

function renderClozeGame() {
  if (clozeIdx < 0) clozeIdx = pickUnseenArcadeIndex("cloze", CLOZE_PUZZLES.length, -1);
  const p = CLOZE_PUZZLES[clozeIdx];
  document.getElementById("cloze-sentence").textContent = p.sentence;
  document.getElementById("cloze-status").textContent = "";
  document.getElementById("cloze-options").innerHTML = shuffleArray(p.choices)
    .map((c) => `<button class="btn btn-secondary" onclick="checkCloze('${c}')">${c}</button>`)
    .join("");
}

function checkCloze(choice) {
  const p = CLOZE_PUZZLES[clozeIdx];
  if (choice === p.answer) {
    markArcadeItemSeen("cloze", clozeIdx);
    const done = getArcadeSeenList("cloze").length;
    document.getElementById("cloze-status").textContent = `✅ Spot on! "${p.answer}" fits the context clues. (${done}/${CLOZE_PUZZLES.length}) Tap 🔄 Next!`;
  } else {
    document.getElementById("cloze-status").textContent = "💡 Re-read the context clues in the sentence!";
  }
}

function openWordGamesPage() {
  stopReadAloud();
  state.navHistory.push({ activeTab: state.activeTab, gamesPageOpen: false });
  state.gamesPageOpen = true;
  document.getElementById("active-workspace").classList.add("hidden");
  document.getElementById("word-games-page").classList.remove("hidden");
  initWordleGame();
  initWordSearchGame();
  initHiveGame();
  nextMorphemePuzzle();
  initConnGame();
  nextClozePuzzle();
  scrollToTopNow();
}

function closeWordGamesPage() {
  state.gamesPageOpen = false;
  document.getElementById("word-games-page").classList.add("hidden");
  document.getElementById("active-workspace").classList.remove("hidden");
  updateBackButtonVisibility();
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