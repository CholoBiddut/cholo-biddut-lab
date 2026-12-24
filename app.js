// ==========================================
// 1. STATE & STORAGE
// ==========================================
const STORAGE_KEY = "cholo_biddut_progress_v4";

let state = {
  filter: "all",
  solvedIds: [],
  solvedCount: 0,
  correctCount: 0,
  streak: 0,
  maxStreak: 0,
  timedQuizzesDone: 0,
  currentQuestion: null,
  currentBankInfo: { en: "Bank status: ready", bn: "ব্যাংক স্ট্যাটাস: প্রস্তুত" },
  selectedOption: null,
  answered: false,
  lang: "en",
  recentDynamicIndices: [],
  resistorBands: 4,
  mode: "practice", // "practice" | "timed"
  quizTotal: 10,
  quizCurrentNum: 0,
  quizCorrectNum: 0,
  quizSecondsLeft: 300,
  quizTimerId: null,
  quizUsedIds: []
};

let appInitialized = false;
let scrollSpyLockUntil = 0;
let deferredInstallPrompt = null;
const customSelectSyncers = [];

function showToast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) return;
  const el = document.createElement("div");
  el.className = `toast-item ${type === "success" ? "success" : ""}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateX(20px)";
    el.style.transition = "all 0.25s ease";
    setTimeout(() => el.remove(), 260);
  }, 3200);
}
window.showCholoToast = showToast;
window.getCholoLang = () => state.lang;

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved) {
      state.solvedIds = saved.solvedIds || [];
      state.solvedCount = saved.solvedCount || 0;
      state.correctCount = saved.correctCount || 0;
      state.streak = saved.streak || 0;
      state.maxStreak = saved.maxStreak || state.streak;
      state.timedQuizzesDone = saved.timedQuizzesDone || 0;
    }
  } catch (e) {}
  updateStatsUI();
}

function saveProgress() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        solvedIds: state.solvedIds,
        solvedCount: state.solvedCount,
        correctCount: state.correctCount,
        streak: state.streak,
        maxStreak: state.maxStreak,
        timedQuizzesDone: state.timedQuizzesDone
      })
    );
  } catch (e) {}
}

// ==========================================
// 2. ACHIEVEMENT BADGES ENGINE
// ==========================================
const BADGE_RULES = [
  { id: "starter", icon: "⚡", label: "Circuit Starter", reqText: "5 Solved", check: s => s.solvedCount >= 5 },
  { id: "streak5", icon: "🔥", label: "5x Streak", reqText: "5 Streak", check: s => s.maxStreak >= 5 },
  { id: "pro25", icon: "🛠️", label: "Embedded Pro", reqText: "25 Solved", check: s => s.solvedCount >= 25 },
  { id: "sprinter", icon: "⏱️", label: "Quiz Sprinter", reqText: "1 Timed Quiz", check: s => s.timedQuizzesDone >= 1 },
  { id: "legend50", icon: "🏆", label: "Lab Legend", reqText: "50 Solved", check: s => s.solvedCount >= 50 }
];

function getUnlockedBadges() {
  return BADGE_RULES.filter(b => b.check(state)).map(b => `${b.icon} ${b.label}`);
}

function renderBadgesStrip() {
  const strip = document.getElementById("badgesStrip");
  if (!strip) return;
  strip.innerHTML = BADGE_RULES.map(b => {
    const unlocked = b.check(state);
    return `<span class="badge-chip ${unlocked ? "unlocked" : ""}" title="${b.reqText}">
      ${b.icon} ${b.label} <small class="mono">(${unlocked ? "✓" : b.reqText})</small>
    </span>`;
  }).join("");
}

function updateStatsUI() {
  const sEl = document.getElementById("statSolved");
  const cEl = document.getElementById("statCorrect");
  const stEl = document.getElementById("statStreak");
  if (sEl) sEl.textContent = state.solvedCount;
  if (cEl) cEl.textContent = state.correctCount;
  if (stEl) stEl.textContent = state.streak;
  renderBadgesStrip();
}

// Expose helpers for firebase-backend.js
window.getCholoStats = () => ({
  correct: state.correctCount,
  solved: state.solvedCount,
  badges: getUnlockedBadges()
});

window.syncCholoStatsFromCloud = (cloudCorrect, cloudSolved) => {
  state.correctCount = Math.max(state.correctCount, cloudCorrect);
  state.solvedCount = Math.max(state.solvedCount, cloudSolved);
  saveProgress();
  updateStatsUI();
};

window.appendDatabaseQuestions = dbQuestions => {
  if (!Array.isArray(dbQuestions) || typeof QUESTION_BANK === "undefined") return;
  const existingIds = new Set(QUESTION_BANK.map(q => q.id));
  dbQuestions.forEach(q => {
    if (q && q.id && !existingIds.has(q.id)) {
      QUESTION_BANK.push(q);
      existingIds.add(q.id);
    }
  });
};

// Safe no-op stubs so any legacy reference never throws
window.registerCloudBoards = () => {};
window.registerCloudSnippets = () => {};

// ==========================================
// 3. LANGUAGE SWITCHER (EN ↔ বাংলা)
// ==========================================
function setCholoLanguage(nextLang) {
  state.lang = nextLang === "bn" ? "bn" : "en";
  document.documentElement.lang = state.lang;

  const langToggle = document.getElementById("langToggle");
  if (langToggle) {
    langToggle.textContent = state.lang === "en" ? "🌐 বাংলা" : "🌐 EN";
  }

  document.querySelectorAll("[data-en]").forEach(el => {
    const val = el.getAttribute(`data-${state.lang}`);
    if (val !== null) el.textContent = val;
  });

  if (state.mode === "timed") {
    const nextBtn = document.getElementById("nextQuestionBtn");
    if (nextBtn) {
      nextBtn.textContent =
        state.quizCurrentNum === state.quizTotal
          ? state.lang === "bn" ? "ফলাফল দেখুন (Scorecard) 🏆" : "Finish & View Scorecard 🏆"
          : state.lang === "bn" ? "পরবর্তী প্রশ্ন →" : "Next Quiz Question →";
    }
  }

  if (state.currentQuestion) renderQuestion();
  window.renderCholoTerminalFact?.();
  customSelectSyncers.forEach(fn => fn());
  window.CholoBackend?.refreshAuthUI?.();
}

// ==========================================
// 4. DIVERSE BILINGUAL DYNAMIC GENERATOR
// ==========================================
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function uniqueOptions(correct, candidates) {
  const set = new Set([correct]);
  for (const c of candidates) {
    if (set.size >= 4) break;
    if (c !== correct) set.add(c);
  }
  let bump = 1;
  while (set.size < 4) {
    set.add(`${correct} (${bump++})`);
  }
  return shuffleArray([...set]);
}

function generateDynamicQuestion(preferredCategory = "all") {
  const elGenerators = [
    () => {
      const isEsp32 = Math.random() < 0.5;
      const bits = isEsp32 ? 12 : 10;
      const vref = isEsp32 ? 3.3 : 5.0;
      const levels = Math.pow(2, bits);
      const adcVal = isEsp32 ? randInt(500, 3800) : randInt(150, 950);
      const measuredV = ((adcVal / (levels - 1)) * vref).toFixed(2);
      const correctStr = `${measuredV} V`;
      const opts = uniqueOptions(correctStr, [
        `${((adcVal / levels) * (isEsp32 ? 5.0 : 3.3)).toFixed(2)} V`,
        `${(vref / 2).toFixed(2)} V`,
        `${((adcVal / 100) * 0.3).toFixed(2)} V`
      ]);
      return {
        id: "dyn_el_adc_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "ADC & SENSORS", bn: "ADC ও সেন্সর" },
        question: {
          en: `A ${bits}-bit microcontroller ADC (${isEsp32 ? "ESP32, Vref = 3.3V" : "Arduino UNO, Vref = 5.0V"}) reads a raw analog value of ${adcVal}. What is the actual sensor input voltage?`,
          bn: `একটি ${bits}-বিট মাইক্রোকন্ট্রোলার ADC (${isEsp32 ? "ESP32, Vref = 3.3V" : "Arduino UNO, Vref = 5.0V"}) অ্যানালগ পিনে ${adcVal} মান রিড করেছে। ইনপুট সেন্সর ভোল্টেজ কত?`
        },
        code: "",
        options: { en: opts, bn: opts },
        answer: opts.indexOf(correctStr),
        explanation: {
          en: `A ${bits}-bit ADC divides ${vref}V into ${levels - 1} steps. Voltage = (${adcVal} / ${levels - 1}) × ${vref}V = ${measuredV}V.`,
          bn: `একটি ${bits}-বিট ADC মোট ${vref}V-কে ${levels - 1} ভাগে ভাগ করে। ভোল্টেজ = (${adcVal} / ${levels - 1}) × ${vref}V = ${measuredV}V।`
        }
      };
    },
    () => {
      const current = randInt(4, 15);
      const rds_mOhm = [10, 20, 40, 50, 80][randInt(0, 4)];
      const rds = rds_mOhm / 1000;
      const lossW = (current * current * rds).toFixed(2);
      const correctStr = `${lossW} W`;
      const opts = uniqueOptions(correctStr, [
        `${(current * rds).toFixed(2)} W`,
        `${(current * current * rds * 2).toFixed(2)} W`,
        `${(lossW / 2).toFixed(2)} W`
      ]);
      return {
        id: "dyn_el_mosfet_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "POWER ELECTRONICS", bn: "পাওয়ার ইলেকট্রনিক্স" },
        question: {
          en: `An N-Channel MOSFET with Rds(on) = ${rds_mOhm} mΩ (${rds} Ω) carries a continuous current of ${current} A. How much heat power (I² × Rds) does it dissipate?`,
          bn: `একটি N-Channel MOSFET-এর Rds(on) = ${rds_mOhm} mΩ (${rds} Ω) এবং এর ভেতর দিয়ে ${current} A কারেন্ট প্রবাহিত হচ্ছে। এতে কত ওয়াট তাপ (I² × Rds) উৎপন্ন হবে?`
        },
        code: "",
        options: { en: opts, bn: opts },
        answer: opts.indexOf(correctStr),
        explanation: {
          en: `MOSFET conduction heat loss is P = I² × Rds(on) = ${current}² × ${rds} = ${lossW} W.`,
          bn: `MOSFET-এ তাপ অপচয়ের সূত্র P = I² × Rds(on) = ${current}² × ${rds} = ${lossW} W।`
        }
      };
    }
  ];

  const cppGenerators = [
    () => {
      const bit = randInt(1, 3);
      const initial = 15;
      const result = initial & ~(1 << bit);
      const correctStr = `${result}`;
      const opts = uniqueOptions(correctStr, [`${initial | (1 << bit)}`, `${1 << bit}`, `${initial - 1}`]);
      return {
        id: "dyn_cpp_bit_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "BITWISE REGISTER", bn: "বিটওয়াইজ রেজিস্টার" },
        question: {
          en: "In embedded C, clearing a specific bit uses 'reg &= ~(1 << bit)'. What decimal value does 'reg' hold after this runs?",
          bn: "এম্বেডেড C-তে নির্দিষ্ট বিট 0 করতে 'reg &= ~(1 << bit)' লেখা হয়। নিচের কোডের পর 'reg'-এর দশমিক মান কত হবে?"
        },
        code: `uint8_t reg = 15;      // binary 00001111\nreg &amp;= ~(1 &lt;&lt; ${bit});   // clear bit ${bit}\nprintf("%d", reg);`,
        options: { en: opts, bn: opts },
        answer: opts.indexOf(correctStr),
        explanation: {
          en: `'reg' starts at 15 (00001111). '&= ~(1 << ${bit})' clears bit ${bit} while keeping other bits intact → ${result}.`,
          bn: `'reg' শুরুতে 15 (00001111)। '&= ~(1 << ${bit})' অপারেশনে বাকি বিট ঠিক থেকে ${bit} নম্বর বিট 0 হয়ে মান ${result} হয়।`
        }
      };
    },
    () => {
      const start = randInt(250, 254);
      const add = randInt(4, 9);
      const wrapped = (start + add) % 256;
      const correctStr = `${wrapped}`;
      const opts = uniqueOptions(correctStr, [`${start + add}`, `255`, `0`]);
      return {
        id: "dyn_cpp_ovf_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "INTEGER OVERFLOW", bn: "ইন্টিজার ওভারফ্লো" },
        question: {
          en: "An 8-bit unsigned integer (uint8_t) holds 0–255. What happens when this C++ code overflows past 255?",
          bn: "একটি 8-বিট unsigned integer (uint8_t) সর্বোচ্চ 0–255 রাখতে পারে। 255 ছাড়িয়ে গেলে আউটপুট কত হবে?"
        },
        code: `uint8_t pwm = ${start};\npwm = pwm + ${add};\ncout &lt;&lt; (int)pwm;`,
        options: { en: opts, bn: opts },
        answer: opts.indexOf(correctStr),
        explanation: {
          en: `'uint8_t' wraps around modulo 256 when exceeding 255: (${start} + ${add}) % 256 = ${wrapped}.`,
          bn: `'uint8_t'-এর সর্বোচ্চ সীমা 255 পার হলে এটি আবার 0 থেকে গণনা শুরু করে এবং ফলাফল ${wrapped} হয়।`
        }
      };
    }
  ];

  const pyGenerators = [
    () => {
      const items = ["'VCC'", "'GND'", "'SDA'", "'SCL'", "'MOSI'"];
      const negIdx = randInt(1, 3);
      const ans = items[items.length - negIdx].replace(/'/g, "");
      const opts = uniqueOptions(ans, ["VCC", "GND", "SDA", "SCL", "MOSI"]);
      return {
        id: "dyn_py_slice_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "PYTHON SLICING", bn: "PYTHON স্লাইসিং" },
        question: {
          en: "What pin name does this Python negative-indexing snippet print?",
          bn: "নিচের Python নেগেটিভ ইনডেক্সিং কোডটি কোন পিনের নাম প্রিন্ট করবে?"
        },
        code: `pins = [${items.join(", ")}]\nprint(pins[-${negIdx}])`,
        options: { en: opts, bn: opts },
        answer: opts.indexOf(ans),
        explanation: {
          en: `In Python, negative indices count from the end (-1 is 'MOSI'), so pins[-${negIdx}] returns '${ans}'.`,
          bn: `Python-এ নেগেটিভ ইনডেক্স শেষ দিক থেকে গণনা করে (-1 মানে শেষ উপাদান), তাই '${ans}' প্রিন্ট হবে।`
        }
      };
    },
    () => {
      const thresh = randInt(3, 5);
      const nums = [2, 3, 4, 5, 6];
      const filtered = nums.filter(n => n > thresh).map(n => n * 2);
      const ans = `[${filtered.join(", ")}]`;
      const opts = uniqueOptions(ans, [
        `[${nums.filter(n => n >= thresh).map(n => n * 2).join(", ")}]`,
        `[${nums.filter(n => n > thresh).join(", ")}]`,
        `[4, 6, 8, 10, 12]`
      ]);
      return {
        id: "dyn_py_comp_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "LIST COMPREHENSION", bn: "লিস্ট কম্প্রিহেনশন" },
        question: {
          en: "What list is printed by this Python list comprehension?",
          bn: "নিচের Python লিস্ট কম্প্রিহেনশন কোডটি কোন লিস্ট প্রিন্ট করবে?"
        },
        code: `voltages = [2, 3, 4, 5, 6]\nhigh = [v * 2 for v in voltages if v > ${thresh}]\nprint(high)`,
        options: { en: opts, bn: opts },
        answer: opts.indexOf(ans),
        explanation: {
          en: `Filters 'voltages' > ${thresh} and multiplies each by 2, producing ${ans}.`,
          bn: `${thresh}-এর চেয়ে বড় সংখ্যাগুলো নিয়ে 2 দিয়ে গুণ করে ${ans} তৈরি হয়েছে।`
        }
      };
    }
  ];

  let pool = [...elGenerators, ...cppGenerators, ...pyGenerators];
  if (preferredCategory === "electronics") pool = elGenerators;
  else if (preferredCategory === "cpp") pool = cppGenerators;
  else if (preferredCategory === "python") pool = pyGenerators;

  let idx = randInt(0, pool.length - 1);
  if (pool.length > 1 && state.recentDynamicIndices.includes(idx)) {
    const alts = pool.map((_, i) => i).filter(i => !state.recentDynamicIndices.includes(i));
    if (alts.length > 0) idx = alts[randInt(0, alts.length - 1)];
  }
  state.recentDynamicIndices.push(idx);
  if (state.recentDynamicIndices.length > Math.max(1, pool.length - 1)) state.recentDynamicIndices.shift();

  return pool[idx]();
}

// ==========================================
// 5. TIMED QUIZ & PRO SCORECARD STUDIO
// ==========================================
const SC_THEMES = {
  amber: {
    bg1: "#060913", bg2: "#101b36", accent: "#ff9900", accent2: "#ff5e00",
    text: "#f8fafc", muted: "#9aa7c2", panel: "rgba(12, 20, 42, 0.88)",
    border: "rgba(255, 153, 0, 0.55)", softBorder: "rgba(255, 255, 255, 0.12)",
    dot: "rgba(130, 165, 255, 0.14)", track: "rgba(255, 255, 255, 0.12)", isLight: false
  },
  cyan: {
    bg1: "#030b17", bg2: "#0a233b", accent: "#06b6d4", accent2: "#3b82f6",
    text: "#f0f9ff", muted: "#93c5fd", panel: "rgba(7, 25, 45, 0.9)",
    border: "rgba(6, 182, 212, 0.58)", softBorder: "rgba(56, 189, 248, 0.22)",
    dot: "rgba(56, 189, 248, 0.14)", track: "rgba(56, 189, 248, 0.18)", isLight: false
  },
  emerald: {
    bg1: "#03120c", bg2: "#092b1d", accent: "#10b981", accent2: "#34d399",
    text: "#ecfdf5", muted: "#86efac", panel: "rgba(6, 32, 21, 0.9)",
    border: "rgba(16, 185, 129, 0.58)", softBorder: "rgba(52, 211, 153, 0.22)",
    dot: "rgba(52, 211, 153, 0.13)", track: "rgba(52, 211, 153, 0.18)", isLight: false
  },
  violet: {
    bg1: "#0d061c", bg2: "#211042", accent: "#c084fc", accent2: "#f59e0b",
    text: "#faf5ff", muted: "#d8b4fe", panel: "rgba(23, 11, 46, 0.9)",
    border: "rgba(192, 132, 252, 0.58)", softBorder: "rgba(216, 180, 254, 0.22)",
    dot: "rgba(216, 180, 254, 0.13)", track: "rgba(216, 180, 254, 0.18)", isLight: false
  },
  light: {
    bg1: "#ffffff", bg2: "#eef2f8", accent: "#ea580c", accent2: "#f59e0b",
    text: "#0f172a", muted: "#475569", panel: "rgba(255, 255, 255, 0.96)",
    border: "rgba(15, 23, 42, 0.22)", softBorder: "rgba(15, 23, 42, 0.12)",
    dot: "rgba(15, 23, 42, 0.08)", track: "rgba(15, 23, 42, 0.12)", isLight: true
  }
};

const scState = {
  theme: "amber",
  layout: "modern",
  data: { score: 0, total: 10, timeTakenSec: 0, modeLabel: "TIMED CHALLENGE", certId: "CB-2026-0001", dateStr: "" }
};

const scLogoImg = new Image();
scLogoImg.src = "CholoBiddut.png";
scLogoImg.onload = () => {
  if (!document.getElementById("scorecardModal")?.classList.contains("hidden")) drawProScorecard();
};

function scRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function scFitText(ctx, text, maxW, startSize, weight, family) {
  let size = startSize;
  while (size > 18) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxW) break;
    size -= 2;
  }
  return size;
}

function scDrawBrandLogo(ctx, x, y, targetH, t) {
  if (scLogoImg.complete && scLogoImg.naturalWidth > 0) {
    const ratio = scLogoImg.naturalWidth / scLogoImg.naturalHeight;
    const drawW = Math.min(260, targetH * ratio);
    const drawH = drawW / ratio;
    if (t.isLight) {
      ctx.fillStyle = "#0b1121";
      scRoundRect(ctx, x - 12, y - 6, drawW + 24, drawH + 12, 12);
      ctx.fill();
    }
    ctx.drawImage(scLogoImg, x, y, drawW, drawH);
    return drawW;
  }
  ctx.fillStyle = t.accent;
  ctx.font = "bold 24px monospace";
  ctx.fillText("CHOLO BIDDUT", x, y + targetH * 0.68);
  return 200;
}

function scDrawCircuitTraces(ctx, W, H, t) {
  ctx.save();
  ctx.strokeStyle = t.isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(255, 255, 255, 0.06)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 120); ctx.lineTo(80, 120); ctx.lineTo(120, 80); ctx.lineTo(240, 80);
  ctx.moveTo(W, H - 130); ctx.lineTo(W - 90, H - 130); ctx.lineTo(W - 140, H - 80); ctx.lineTo(W - 280, H - 80);
  ctx.stroke();
  ctx.fillStyle = t.accent;
  [[240, 80], [W - 280, H - 80]].forEach(([px, py]) => {
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function scGetRankTitle(pct) {
  if (pct >= 90) return "Grandmaster Circuit Engineer";
  if (pct >= 75) return "Senior Embedded Specialist";
  if (pct >= 55) return "Electronics & Code Explorer";
  if (pct >= 30) return "Rising Hardware Maker";
  return "Circuit Apprentice";
}

function scGetUserName() {
  const input = document.getElementById("scCustomName");
  const typed = input ? input.value.trim() : "";
  if (typed) return typed;
  return (window.getCholoCurrentUserName && window.getCholoCurrentUserName()) || "Cholo Biddut Learner";
}

function drawProScorecard() {
  const canvas = document.getElementById("scCanvas");
  if (!canvas) return;
  canvas.width = 1200;
  canvas.height = 675;
  const ctx = canvas.getContext("2d");
  const W = 1200;
  const H = 675;
  const t = SC_THEMES[scState.theme] || SC_THEMES.amber;
  const { score, total, timeTakenSec, modeLabel, certId, dateStr } = scState.data;
  const safeTotal = Math.max(1, total);
  const pct = Math.min(100, Math.round((score / safeTotal) * 100));
  const userName = scGetUserName();
  const rankTitle = scGetRankTitle(pct);
  const mins = String(Math.floor(Math.max(0, timeTakenSec) / 60)).padStart(2, "0");
  const secs = String(Math.max(0, timeTakenSec) % 60).padStart(2, "0");
  const timeText = timeTakenSec >= 0 ? `${mins}:${secs}` : `${state.maxStreak}x`;
  const thirdLabel = timeTakenSec >= 0 ? "TIME TAKEN" : "BEST STREAK";

  // Solid flat background (no gradients)
  ctx.fillStyle = t.bg1;
  ctx.fillRect(0, 0, W, H);

  // Subtle single-color dot matrix
  ctx.fillStyle = t.dot;
  for (let x = 28; x < W; x += 32) {
    for (let y = 28; y < H; y += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (scState.layout === "certificate") {
    scDrawCircuitTraces(ctx, W, H, t);
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 4;
    scRoundRect(ctx, 28, 28, W - 56, H - 56, 18);
    ctx.stroke();
    ctx.strokeStyle = t.softBorder;
    ctx.lineWidth = 1.5;
    scRoundRect(ctx, 44, 44, W - 88, H - 88, 12);
    ctx.stroke();

    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 5;
    const cLen = 36;
    [[44, 44, 1, 1], [W - 44, 44, -1, 1], [44, H - 44, 1, -1], [W - 44, H - 44, -1, -1]].forEach(([cx, cy, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * cLen);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * cLen, cy);
      ctx.stroke();
    });

    scDrawBrandLogo(ctx, W / 2 - 90, 74, 58, t);
    ctx.textAlign = "center";
    ctx.fillStyle = t.accent;
    ctx.font = "bold 20px monospace";
    ctx.fillText("CERTIFICATE OF ACHIEVEMENT", W / 2, 178);
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 140, 198);
    ctx.lineTo(W / 2 + 140, 198);
    ctx.stroke();
    ctx.fillStyle = t.muted;
    ctx.font = "500 22px sans-serif";
    ctx.fillText("This certifies that", W / 2, 246);
    const nSize = scFitText(ctx, userName, 860, 62, "700", "'Space Grotesk', sans-serif");
    ctx.fillStyle = t.text;
    ctx.font = `700 ${nSize}px 'Space Grotesk', sans-serif`;
    ctx.fillText(userName, W / 2, 326);
    ctx.fillStyle = t.muted;
    ctx.font = "500 24px sans-serif";
    ctx.fillText(`has completed ${modeLabel} on Cholo Biddut Engineering Lab`, W / 2, 386);
    ctx.fillStyle = t.accent;
    ctx.font = "bold 28px monospace";
    ctx.fillText(`SCORE: ${score} / ${total}   •   ACCURACY: ${pct}%   •   ${thirdLabel}: ${timeText}`, W / 2, 438);
    ctx.fillStyle = t.text;
    ctx.font = "600 22px sans-serif";
    ctx.fillText(rankTitle, W / 2, 486);

    ctx.textAlign = "left";
    ctx.fillStyle = t.muted;
    ctx.font = "bold 16px monospace";
    ctx.fillText(`ISSUED: ${dateStr}`, 84, 570);
    ctx.fillText(`ID: ${certId}`, 84, 598);

    ctx.save();
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W / 2, 568, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(W / 2, 568, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = "center";
    ctx.fillStyle = t.accent;
    ctx.font = "bold 12px monospace";
    ctx.fillText("VERIFIED", W / 2, 564);
    ctx.font = "bold 11px monospace";
    ctx.fillText("2026 LAB", W / 2, 582);
    ctx.restore();

    ctx.textAlign = "right";
    ctx.fillStyle = t.text;
    ctx.font = "italic 700 26px serif";
    ctx.fillText("Cholo Biddut Lab", W - 84, 572);
    ctx.fillStyle = t.muted;
    ctx.font = "14px monospace";
    ctx.fillText("cholobiddut.github.io/cholo-biddut-lab", W - 84, 598);
    ctx.textAlign = "left";
    return;
  }

  if (scState.layout === "social") {
    ctx.fillStyle = t.accent;
    ctx.fillRect(0, 0, 22, H);

    scDrawCircuitTraces(ctx, W, H, t);
    scDrawBrandLogo(ctx, 68, 56, 54, t);
    ctx.textAlign = "right";
    ctx.fillStyle = t.muted;
    ctx.font = "bold 17px monospace";
    ctx.fillText(`${modeLabel}  •  #${certId}`, W - 64, 88);

    ctx.textAlign = "left";
    ctx.fillStyle = t.accent;
    ctx.font = "bold 140px monospace";
    ctx.fillText(`${score}/${total}`, 68, 304);

    scRoundRect(ctx, 68, 344, 540, 22, 11);
    ctx.fillStyle = t.track;
    ctx.fill();
    if (pct > 0) {
      scRoundRect(ctx, 68, 344, Math.max(22, (540 * pct) / 100), 22, 11);
      ctx.fillStyle = t.accent;
      ctx.fill();
    }

    const nameSize = scFitText(ctx, userName, 620, 48, "700", "'Space Grotesk', sans-serif");
    ctx.fillStyle = t.text;
    ctx.font = `700 ${nameSize}px 'Space Grotesk', sans-serif`;
    ctx.fillText(userName, 68, 446);
    ctx.fillStyle = t.muted;
    ctx.font = "600 24px sans-serif";
    ctx.fillText(rankTitle, 68, 488);

    ctx.fillStyle = t.panel;
    scRoundRect(ctx, 730, 160, 406, 360, 22);
    ctx.fill();
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    [
      { k: "ACCURACY", v: `${pct}%` },
      { k: thirdLabel, v: timeText },
      { k: "DATE", v: dateStr }
    ].forEach((r, idx) => {
      const ry = 226 + idx * 102;
      ctx.fillStyle = t.muted;
      ctx.font = "bold 15px monospace";
      ctx.fillText(r.k, 768, ry);
      ctx.fillStyle = idx === 0 ? t.accent : t.text;
      ctx.font = "bold 36px monospace";
      ctx.fillText(r.v, 768, ry + 42);
    });

    ctx.fillStyle = t.muted;
    ctx.font = "17px monospace";
    ctx.fillText("Test your Electronics & Coding skills at  cholobiddut.github.io/cholo-biddut-lab", 68, 608);
    return;
  }

  scDrawCircuitTraces(ctx, W, H, t);
  ctx.strokeStyle = t.border;
  ctx.lineWidth = 3;
  scRoundRect(ctx, 26, 26, W - 52, H - 52, 24);
  ctx.stroke();

  scDrawBrandLogo(ctx, 64, 58, 56, t);
  const badgeText = `${modeLabel} • #${certId}`;
  ctx.font = "bold 15px monospace";
  const bW = ctx.measureText(badgeText).width + 34;
  ctx.fillStyle = t.panel;
  scRoundRect(ctx, W - 64 - bW, 64, bW, 42, 21);
  ctx.fill();
  ctx.strokeStyle = t.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = t.accent;
  ctx.fillText(badgeText, W - 64 - bW + 17, 90);

  ctx.fillStyle = t.accent;
  ctx.font = "bold 17px monospace";
  ctx.fillText("ELECTRONICS & PROGRAMMING LAB SCORECARD", 64, 178);
  const modernNameSize = scFitText(ctx, userName, 740, 56, "700", "'Space Grotesk', sans-serif");
  ctx.fillStyle = t.text;
  ctx.font = `700 ${modernNameSize}px 'Space Grotesk', sans-serif`;
  ctx.fillText(userName, 64, 244);

  ctx.fillStyle = t.accent;
  ctx.fillRect(64, 264, 190, 5);
  ctx.fillStyle = t.muted;
  ctx.font = "600 24px sans-serif";
  ctx.fillText(`Rank: ${rankTitle}`, 64, 306);

  const badges = getUnlockedBadges().slice(0, 3);
  if (badges.length) {
    let bx = 64;
    ctx.font = "bold 15px sans-serif";
    badges.forEach(b => {
      const bw = ctx.measureText(b).width + 26;
      if (bx + bw > 820) return;
      ctx.fillStyle = t.panel;
      scRoundRect(ctx, bx, 332, bw, 36, 18);
      ctx.fill();
      ctx.strokeStyle = t.border;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = t.text;
      ctx.fillText(b, bx + 13, 355);
      bx += bw + 10;
    });
  }

  const gx = W - 210;
  const gy = 258;
  const gr = 104;
  ctx.lineWidth = 18;
  ctx.strokeStyle = t.track;
  ctx.beginPath();
  ctx.arc(gx, gy, gr, 0, Math.PI * 2);
  ctx.stroke();

  if (pct > 0) {
    ctx.strokeStyle = t.accent;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(gx, gy, gr, -Math.PI / 2, -Math.PI / 2 + (pct / 100) * Math.PI * 2);
    ctx.stroke();
    ctx.lineCap = "butt";
  }

  ctx.textAlign = "center";
  ctx.fillStyle = t.text;
  ctx.font = "bold 48px monospace";
  ctx.fillText(`${pct}%`, gx, gy + 12);
  ctx.fillStyle = t.muted;
  ctx.font = "bold 14px monospace";
  ctx.fillText("ACCURACY", gx, gy + 40);
  ctx.textAlign = "left";

  [
    { label: "SCORE", val: `${score} / ${total}`, x: 64 },
    { label: "ACCURACY", val: `${pct}%`, x: 432 },
    { label: thirdLabel, val: timeText, x: 800 }
  ].forEach(tile => {
    ctx.fillStyle = t.panel;
    scRoundRect(ctx, tile.x, 412, 336, 144, 18);
    ctx.fill();
    ctx.strokeStyle = t.softBorder;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = t.muted;
    ctx.font = "bold 16px monospace";
    ctx.fillText(tile.label, tile.x + 28, 456);
    ctx.fillStyle = t.accent;
    ctx.font = "bold 48px monospace";
    ctx.fillText(tile.val, tile.x + 28, 520);
  });

  ctx.fillStyle = t.muted;
  ctx.font = "16px monospace";
  ctx.fillText(`Issued: ${dateStr}  •  cholobiddut.github.io/cholo-biddut-lab`, 64, 608);
  ctx.textAlign = "right";
  ctx.fillStyle = t.accent;
  ctx.font = "bold 16px monospace";
  ctx.fillText("Build. Learn. Experiment.", W - 64, 608);
  ctx.textAlign = "left";
}

function generateScorecardCanvas(score, total, timeTakenSec) {
  const randCode = String(Math.floor(1000 + Math.random() * 9000));
  const dateStr = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  scState.data = {
    score: Number(score) || 0,
    total: Math.max(1, Number(total) || 1),
    timeTakenSec: Number(timeTakenSec),
    modeLabel: Number(timeTakenSec) >= 0 ? "TIMED CHALLENGE" : "OVERALL LAB STATS",
    certId: `CB-2026-${randCode}`,
    dateStr
  };
  const nameInput = document.getElementById("scCustomName");
  if (nameInput && !nameInput.value.trim()) {
    const autoName = (window.getCholoCurrentUserName && window.getCholoCurrentUserName()) || "";
    if (autoName) nameInput.value = autoName;
  }
  drawProScorecard();
}

function startTimedQuiz() {
  state.mode = "timed";
  state.quizCurrentNum = 0;
  state.quizCorrectNum = 0;
  state.quizSecondsLeft = 300;
  state.quizUsedIds = [];

  document.getElementById("modePracticeBtn")?.classList.remove("active");
  document.getElementById("modeTimedBtn")?.classList.add("active");
  document.getElementById("timedQuizBar")?.classList.remove("hidden");
  document.getElementById("practiceToolbar")?.classList.add("hidden");

  if (state.quizTimerId) clearInterval(state.quizTimerId);
  updateQuizTimerUI();

  state.quizTimerId = setInterval(() => {
    state.quizSecondsLeft--;
    updateQuizTimerUI();
    if (state.quizSecondsLeft <= 0) finishTimedQuiz();
  }, 1000);

  document.getElementById("qa-arena")?.scrollIntoView({ behavior: "smooth" });
  pickNextQuestion();
}

function exitTimedQuiz(silent = false) {
  if (state.quizTimerId) {
    clearInterval(state.quizTimerId);
    state.quizTimerId = null;
  }
  state.mode = "practice";
  document.getElementById("modeTimedBtn")?.classList.remove("active");
  document.getElementById("modePracticeBtn")?.classList.add("active");
  document.getElementById("timedQuizBar")?.classList.add("hidden");
  document.getElementById("practiceToolbar")?.classList.remove("hidden");
  const nextBtn = document.getElementById("nextQuestionBtn");
  if (nextBtn) {
    nextBtn.textContent = state.lang === "bn" ? "পরবর্তী র‍্যান্ডম প্রশ্ন →" : "Next Random Question →";
  }
  if (!silent) pickNextQuestion();
}

function updateQuizTimerUI() {
  const el = document.getElementById("quizTimerDisplay");
  if (!el) return;
  const mins = String(Math.floor(Math.max(0, state.quizSecondsLeft) / 60)).padStart(2, "0");
  const secs = String(Math.max(0, state.quizSecondsLeft) % 60).padStart(2, "0");
  el.textContent = `${mins}:${secs}`;
}

function finishTimedQuiz() {
  if (state.quizTimerId) {
    clearInterval(state.quizTimerId);
    state.quizTimerId = null;
  }
  state.timedQuizzesDone++;
  saveProgress();
  updateStatsUI();

  if (window.CholoBackend?.syncScoreToCloud) {
    window.CholoBackend.syncScoreToCloud(state.correctCount, state.solvedCount, getUnlockedBadges());
  }

  const timeTakenSec = 300 - Math.max(0, state.quizSecondsLeft);
  generateScorecardCanvas(state.quizCorrectNum, state.quizTotal, timeTakenSec);
  document.getElementById("scorecardModal")?.classList.remove("hidden");
  exitTimedQuiz(true);
  pickNextQuestion();
}

// ==========================================
// 6. Q&A SELECTION, RENDERING & COMPACT LAYOUT
// ==========================================
function cbCleanBadgeTimestamp() {
  const badge = document.getElementById("qBadge");
  if (!badge) return;
  const txt = badge.textContent || "";
  if (/\b(DYN_[A-Z]+_[A-Z]+)_\d{6,}\b/.test(txt)) {
    badge.textContent = txt.replace(/\b(DYN_[A-Z]+_[A-Z]+)_\d{6,}\b/g, "$1");
  }
}

function cbUpdateOptionsGridDensity() {
  const grid = document.getElementById("optionsGrid");
  if (!grid) return;
  const btns = [...grid.querySelectorAll(".option-btn")];
  if (btns.length !== 4) {
    grid.classList.remove("opts-compact-2col");
    return;
  }
  const allShort = btns.every(btn => {
    const clone = btn.cloneNode(true);
    clone.querySelector(".opt-key")?.remove();
    const cleanText = (clone.textContent || "").trim();
    return cleanText.length > 0 && cleanText.length <= 16;
  });
  grid.classList.toggle("opts-compact-2col", allShort);
}

function pickNextQuestion() {
  state.answered = false;
  state.selectedOption = null;
  document.getElementById("explanationBox")?.classList.add("hidden");

  const bank = typeof QUESTION_BANK !== "undefined" && Array.isArray(QUESTION_BANK) ? QUESTION_BANK : [];

  if (state.mode === "timed") {
    if (state.quizCurrentNum >= state.quizTotal) {
      finishTimedQuiz();
      return;
    }
    state.quizCurrentNum++;
    const progTxt = document.getElementById("quizProgressText");
    const progBar = document.getElementById("quizProgressBar");
    const nextBtn = document.getElementById("nextQuestionBtn");
    if (progTxt) progTxt.textContent = `${state.quizCurrentNum} / ${state.quizTotal}`;
    if (progBar) progBar.style.width = `${(state.quizCurrentNum / state.quizTotal) * 100}%`;
    if (nextBtn) {
      nextBtn.textContent =
        state.quizCurrentNum === state.quizTotal
          ? state.lang === "bn" ? "ফলাফল দেখুন (Scorecard) 🏆" : "Finish & View Scorecard 🏆"
          : state.lang === "bn" ? "পরবর্তী প্রশ্ন →" : "Next Quiz Question →";
    }

    if (bank.length === 0 || state.quizCurrentNum % 3 === 0) {
      state.currentQuestion = generateDynamicQuestion("all");
    } else {
      let unseen = bank.filter(q => !state.quizUsedIds.includes(q.id));
      if (unseen.length === 0) unseen = [...bank];
      const pick = shuffleArray(unseen)[0];
      state.quizUsedIds.push(pick.id);
      state.currentQuestion = pick;
    }
    state.currentBankInfo = {
      en: `Timed Challenge: Q ${state.quizCurrentNum} / ${state.quizTotal}`,
      bn: `টাইমড কুইজ: ১০টির মধ্যে ${state.quizCurrentNum} নম্বর`
    };
    renderQuestion();
    return;
  }

  if (bank.length === 0 || state.filter === "dynamic" || Math.random() < 0.25) {
    state.currentQuestion = generateDynamicQuestion(state.filter);
    state.currentBankInfo = {
      en: "Dynamic Concept Engine",
      bn: "ডাইনামিক কনসেপ্ট ইঞ্জিন"
    };
    renderQuestion();
    return;
  }

  let pool = bank.filter(q => (state.filter === "all" ? true : q.category === state.filter));
  if (pool.length === 0) {
    state.currentQuestion = generateDynamicQuestion(state.filter);
    renderQuestion();
    return;
  }

  let unseen = pool.filter(q => !state.solvedIds.includes(q.id));
  if (unseen.length === 0) {
    const poolIds = pool.map(q => q.id);
    state.solvedIds = state.solvedIds.filter(id => !poolIds.includes(id));
    saveProgress();
    unseen = [...pool];
  }

  state.currentQuestion = shuffleArray(unseen)[0];
  const remaining = unseen.length - 1;
  state.currentBankInfo = {
    en: `Bank: ${pool.length} Qs (${remaining} left)`,
    bn: `প্রশ্নব্যাংক: ${pool.length}টি (${remaining}টি বাকি)`
  };
  renderQuestion();
}

function renderQuestion() {
  const q = state.currentQuestion;
  if (!q) return;
  const lang = state.lang;

  const badgeEl = document.getElementById("qBadge");
  const diffEl = document.getElementById("qDifficulty");
  const textEl = document.getElementById("qText");
  const infoEl = document.getElementById("bankInfo");
  if (!badgeEl || !textEl) return;

  const authorBadge = q.submittedBy ? ` • BY ${q.submittedBy.toUpperCase()}` : "";
  badgeEl.textContent = `${String(q.id || "Q").toUpperCase()} // ${String(q.category || "LAB").toUpperCase()}${authorBadge}`;
  cbCleanBadgeTimestamp();

  if (diffEl) diffEl.textContent = (q.difficulty && (q.difficulty[lang] || q.difficulty.en)) || "CHALLENGE";
  textEl.textContent = (q.question && (q.question[lang] || q.question.en)) || "";
  if (infoEl) infoEl.textContent = state.currentBankInfo[lang] || state.currentBankInfo.en;

  const codeBox = document.getElementById("qCodeBox");
  const codeEl = document.getElementById("qCode");
  if (codeBox && codeEl) {
    if (q.code && q.code.trim() !== "") {
      codeEl.innerHTML = q.code;
      codeBox.classList.remove("hidden");
    } else {
      codeBox.classList.add("hidden");
    }
  }

  const optionsGrid = document.getElementById("optionsGrid");
  if (optionsGrid) {
    optionsGrid.innerHTML = "";
    const letters = ["A", "B", "C", "D"];
    const opts = (q.options && (q.options[lang] || q.options.en)) || [];
    opts.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.innerHTML = `<span class="opt-key">${letters[idx]}.</span><span>${optText}</span>`;

      if (state.answered) {
        btn.disabled = true;
        if (idx === q.answer) btn.classList.add("correct");
        if (idx === state.selectedOption && idx !== q.answer) btn.classList.add("wrong");
      } else {
        btn.onclick = () => handleAnswer(idx, btn);
      }
      optionsGrid.appendChild(btn);
    });
    cbUpdateOptionsGridDensity();
  }

  const videoWrap = document.getElementById("videoExplainWrap");
  const videoLink = document.getElementById("videoExplainLink");
  if (videoWrap && videoLink) {
    if (q.youtubeUrl && q.youtubeUrl.trim().startsWith("http")) {
      videoLink.href = q.youtubeUrl.trim();
      videoWrap.classList.remove("hidden");
    } else {
      videoWrap.classList.add("hidden");
    }
  }

  if (state.answered) {
    const isCorrect = state.selectedOption === q.answer;
    const expStatus = document.getElementById("expStatus");
    const expText = document.getElementById("expText");
    if (expStatus) {
      expStatus.textContent = isCorrect
        ? lang === "bn" ? "✓ সঠিক উত্তর!" : "✓ CORRECT"
        : lang === "bn" ? "✕ ভুল উত্তর" : "✕ INCORRECT";
      expStatus.style.color = isCorrect ? "var(--success)" : "var(--danger)";
    }
    if (expText) expText.textContent = (q.explanation && (q.explanation[lang] || q.explanation.en)) || "";
    document.getElementById("explanationBox")?.classList.remove("hidden");
  }
}

function handleAnswer(selectedIndex, clickedBtn) {
  if (state.answered || !state.currentQuestion) return;
  state.answered = true;
  state.selectedOption = selectedIndex;

  const q = state.currentQuestion;
  const lang = state.lang;
  const allButtons = document.querySelectorAll(".option-btn");
  allButtons.forEach(b => (b.disabled = true));

  const isCorrect = selectedIndex === q.answer;
  allButtons[q.answer]?.classList.add("correct");

  const expStatus = document.getElementById("expStatus");
  if (isCorrect) {
    state.correctCount++;
    state.streak++;
    if (state.streak > state.maxStreak) state.maxStreak = state.streak;
    if (state.mode === "timed") state.quizCorrectNum++;
    if (expStatus) {
      expStatus.textContent = lang === "bn" ? "✓ সঠিক উত্তর!" : "✓ CORRECT";
      expStatus.style.color = "var(--success)";
    }
  } else {
    clickedBtn?.classList.add("wrong");
    state.streak = 0;
    if (expStatus) {
      expStatus.textContent = lang === "bn" ? "✕ ভুল উত্তর" : "✕ INCORRECT";
      expStatus.style.color = "var(--danger)";
    }
  }

  state.solvedCount++;
  if (!String(q.id).startsWith("dyn_") && !state.solvedIds.includes(q.id)) {
    state.solvedIds.push(q.id);
  }

  saveProgress();
  updateStatsUI();

  if (window.CholoBackend?.syncScoreToCloud) {
    window.CholoBackend.syncScoreToCloud(state.correctCount, state.solvedCount, getUnlockedBadges());
  }

  const expText = document.getElementById("expText");
  if (expText) expText.textContent = (q.explanation && (q.explanation[lang] || q.explanation.en)) || "";
  document.getElementById("explanationBox")?.classList.remove("hidden");
}

// ==========================================
// 7. CALCULATOR SWITCHER & SAFE FORMULA ENGINE
// ==========================================
function switchCalculatorPanel(calcId) {
  document.querySelectorAll(".calc-panel").forEach(panel => {
    panel.classList.toggle("hidden", panel.dataset.calcId !== calcId);
  });
}

function evaluateMathFormula(expr, vars) {
  const scope = { PI: Math.PI, E: Math.E, ...vars };
  let pos = 0;
  const str = String(expr || "").replace(/\s+/g, "");

  function parseExpression() {
    let val = parseTerm();
    while (pos < str.length && (str[pos] === "+" || str[pos] === "-")) {
      const op = str[pos++];
      const right = parseTerm();
      val = op === "+" ? val + right : val - right;
    }
    return val;
  }
  function parseTerm() {
    let val = parsePower();
    while (pos < str.length && (str[pos] === "*" || str[pos] === "/" || str[pos] === "%")) {
      const op = str[pos++];
      const right = parsePower();
      if (op === "*") val *= right;
      else if (op === "/") val = right === 0 ? NaN : val / right;
      else val %= right;
    }
    return val;
  }
  function parsePower() {
    let base = parseUnary();
    if (pos < str.length && str[pos] === "^") {
      pos++;
      return Math.pow(base, parsePower());
    }
    return base;
  }
  function parseUnary() {
    if (str[pos] === "+") { pos++; return parseUnary(); }
    if (str[pos] === "-") { pos++; return -parseUnary(); }
    return parsePrimary();
  }
  function parsePrimary() {
    if (str[pos] === "(") {
      pos++;
      const val = parseExpression();
      if (str[pos] === ")") pos++;
      return val;
    }
    const numMatch = str.slice(pos).match(/^[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/);
    if (numMatch) {
      pos += numMatch[0].length;
      return parseFloat(numMatch[0]);
    }
    const idMatch = str.slice(pos).match(/^[a-zA-Z_][a-zA-Z0-9_]*/);
    if (idMatch) {
      const name = idMatch[0];
      pos += name.length;
      if (str[pos] === "(") {
        pos++;
        const args = [];
        if (str[pos] !== ")") {
          args.push(parseExpression());
          while (str[pos] === ",") { pos++; args.push(parseExpression()); }
        }
        if (str[pos] === ")") pos++;
        const fns = {
          sqrt: x => Math.sqrt(x), pow: (x, y) => Math.pow(x, y),
          sin: x => Math.sin(x), cos: x => Math.cos(x), tan: x => Math.tan(x),
          log10: x => Math.log10(x), log: x => Math.log(x), abs: x => Math.abs(x),
          round: x => Math.round(x), min: (x, y) => Math.min(x, y), max: (x, y) => Math.max(x, y)
        };
        return fns[name] ? fns[name](...args) : NaN;
      }
      return Object.prototype.hasOwnProperty.call(scope, name) ? Number(scope[name]) : NaN;
    }
    return NaN;
  }
  const res = parseExpression();
  return pos === str.length ? res : NaN;
}

window.registerCloudCalculators = customCalcs => {
  if (!Array.isArray(customCalcs) || customCalcs.length === 0) return;
  const optgroup = document.getElementById("customCalcOptgroup");
  const panelsWrap = document.getElementById("calculatorPanels");
  if (!optgroup || !panelsWrap) return;

  optgroup.innerHTML = "";
  optgroup.classList.remove("hidden");
  document.querySelectorAll(".custom-cloud-calc-panel").forEach(el => el.remove());

  customCalcs.forEach(c => {
    const calcId = `custom_calc_${c.id}`;
    const opt = document.createElement("option");
    opt.value = calcId;
    opt.textContent = `🔧 ${c.titleEn}`;
    optgroup.appendChild(opt);

    const inputs = Array.isArray(c.inputs) ? c.inputs : [];
    const inputCols = inputs.map((inp, idx) => `
      <div class="input-row">
        <label>${inp.labelEn} (${inp.symbol})</label>
        <input type="number" id="${calcId}_in_${idx}" value="${inp.defaultVal ?? ""}" step="any" />
      </div>
    `).join("");

    const panel = document.createElement("div");
    panel.className = "calc-panel custom-cloud-calc-panel hidden";
    panel.dataset.calcId = calcId;
    panel.innerHTML = `
      <div class="calc-card single-calc-card">
        <div class="calc-head mono">
          <span>CUSTOM LAB TOOL</span>
          <span class="accent">${c.formulaDisplay || c.formula}</span>
        </div>
        <h3>${c.titleEn}</h3>
        <p class="calc-note">${c.description || ""}</p>
        <div class="calc-inputs-3">${inputCols}</div>
        <div class="calc-actions">
          <button type="button" class="btn-calc" id="${calcId}_btn">Calculate</button>
        </div>
        <div id="${calcId}_res" class="calc-result mono">Click Calculate to see result...</div>
      </div>
    `;
    panelsWrap.appendChild(panel);

    document.getElementById(`${calcId}_btn`)?.addEventListener("click", () => {
      const vars = {};
      inputs.forEach((inp, idx) => {
        vars[inp.symbol] = parseFloat(document.getElementById(`${calcId}_in_${idx}`).value);
      });
      const val = evaluateMathFormula(c.formula, vars);
      const outEl = document.getElementById(`${calcId}_res`);
      if (!outEl) return;
      outEl.textContent = isNaN(val) || !isFinite(val)
        ? "Invalid input values or division by zero."
        : `${c.outputLabel || "Result"}: ${val.toFixed(4)} ${c.outputUnit || ""}`;
    });
  });

  customSelectSyncers.forEach(fn => fn());
};

// ==========================================
// 8. VISUAL RESISTOR COLOR CODE CALCULATOR
// ==========================================
const RESISTOR_COLORS = [
  { name: "Black (কালো)", digit: 0, mult: 1, hex: "#111827" },
  { name: "Brown (বাদামী)", digit: 1, mult: 10, tol: 1, hex: "#78350f" },
  { name: "Red (লাল)", digit: 2, mult: 100, tol: 2, hex: "#dc2626" },
  { name: "Orange (কমলা)", digit: 3, mult: 1000, hex: "#f97316" },
  { name: "Yellow (হলুদ)", digit: 4, mult: 10000, hex: "#eab308" },
  { name: "Green (সবুজ)", digit: 5, mult: 100000, tol: 0.5, hex: "#16a34a" },
  { name: "Blue (নীল)", digit: 6, mult: 1000000, tol: 0.25, hex: "#2563eb" },
  { name: "Violet (বেগুনি)", digit: 7, mult: 10000000, tol: 0.1, hex: "#7c3aed" },
  { name: "Grey (ধূসর)", digit: 8, mult: 100000000, tol: 0.05, hex: "#6b7280" },
  { name: "White (সাদা)", digit: 9, mult: 1000000000, hex: "#f8fafc" },
  { name: "Gold (সোনালী)", mult: 0.1, tol: 5, hex: "#d4af37" },
  { name: "Silver (রুপালী)", mult: 0.01, tol: 10, hex: "#cbd5e1" }
];

function formatOhms(ohms) {
  if (ohms >= 1e9) return `${+(ohms / 1e9).toFixed(2)} GΩ`;
  if (ohms >= 1e6) return `${+(ohms / 1e6).toFixed(2)} MΩ`;
  if (ohms >= 1e3) return `${+(ohms / 1e3).toFixed(2)} kΩ`;
  return `${+ohms.toFixed(2)} Ω`;
}

function initResistorDecoder() {
  const b1 = document.getElementById("resBand1");
  const b2 = document.getElementById("resBand2");
  const b3 = document.getElementById("resBand3");
  const mul = document.getElementById("resBandMul");
  const tol = document.getElementById("resBandTol");
  if (!b1 || !b2 || !b3 || !mul || !tol) return;

  b1.innerHTML = "";
  b2.innerHTML = "";
  b3.innerHTML = "";
  mul.innerHTML = "";
  tol.innerHTML = "";

  RESISTOR_COLORS.forEach((c, idx) => {
    if (c.digit !== undefined) {
      if (c.digit > 0) b1.add(new Option(`${c.digit} - ${c.name}`, idx));
      b2.add(new Option(`${c.digit} - ${c.name}`, idx));
      b3.add(new Option(`${c.digit} - ${c.name}`, idx));
    }
    if (c.mult !== undefined) mul.add(new Option(`×${formatOhms(c.mult).replace(" Ω", "")} - ${c.name}`, idx));
    if (c.tol !== undefined) tol.add(new Option(`±${c.tol}% - ${c.name}`, idx));
  });

  b1.value = "1";
  b2.value = "0";
  b3.value = "0";
  mul.value = "2";
  tol.value = "10";

  [b1, b2, b3, mul, tol].forEach(sel => sel.addEventListener("change", updateResistorVisual));

  document.querySelectorAll(".band-mode-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".band-mode-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.resistorBands = Number(btn.dataset.bands);
      const is5Band = state.resistorBands === 5;
      document.getElementById("band3Wrap")?.classList.toggle("hidden", !is5Band);
      document.getElementById("svgBand3")?.classList.toggle("hidden", !is5Band);
      updateResistorVisual();
    });
  });

  updateResistorVisual();
}

function updateResistorVisual() {
  const b1 = document.getElementById("resBand1");
  const b2 = document.getElementById("resBand2");
  const b3 = document.getElementById("resBand3");
  const mul = document.getElementById("resBandMul");
  const tol = document.getElementById("resBandTol");
  if (!b1 || !b2 || !b3 || !mul || !tol) return;

  const c1 = RESISTOR_COLORS[Number(b1.value)];
  const c2 = RESISTOR_COLORS[Number(b2.value)];
  const c3 = RESISTOR_COLORS[Number(b3.value)];
  const cMul = RESISTOR_COLORS[Number(mul.value)];
  const cTol = RESISTOR_COLORS[Number(tol.value)];
  if (!c1 || !c2 || !c3 || !cMul || !cTol) return;

  document.getElementById("svgBand1")?.setAttribute("fill", c1.hex);
  document.getElementById("svgBand2")?.setAttribute("fill", c2.hex);
  document.getElementById("svgBand3")?.setAttribute("fill", c3.hex);
  document.getElementById("svgBandMul")?.setAttribute("fill", cMul.hex);
  document.getElementById("svgBandTol")?.setAttribute("fill", cTol.hex);

  const significant = state.resistorBands === 5 ? c1.digit * 100 + c2.digit * 10 + c3.digit : c1.digit * 10 + c2.digit;
  const ohms = significant * cMul.mult;
  const tolPct = cTol.tol;
  const valEl = document.getElementById("resColorValue");
  const rangeEl = document.getElementById("resColorRange");
  if (valEl) valEl.textContent = `${formatOhms(ohms)} ±${tolPct}%`;
  if (rangeEl) rangeEl.textContent = `Range: ${formatOhms(ohms * (1 - tolPct / 100))} – ${formatOhms(ohms * (1 + tolPct / 100))}`;
}

// ==========================================
// 9. ALL 9 BUILT-IN CALCULATOR FUNCTIONS
// ==========================================
function clearInputs(ids, resultId) {
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  const out = document.getElementById(resultId);
  if (out) out.textContent = state.lang === "bn" ? "মুছে ফেলা হয়েছে। নতুন মান দিন।" : "Cleared. Enter new values.";
}

function calcOhmsLaw() {
  const v = parseFloat(document.getElementById("ohmV")?.value);
  const i = parseFloat(document.getElementById("ohmI")?.value);
  const r = parseFloat(document.getElementById("ohmR")?.value);
  const out = document.getElementById("ohmResult");
  if (!out) return;
  if (!isNaN(v) && !isNaN(i) && i !== 0) {
    out.textContent = `R = ${(v / i).toFixed(2)} Ω | Power P = ${(v * i).toFixed(2)} W`;
  } else if (!isNaN(v) && !isNaN(r) && r !== 0) {
    const calcI = v / r;
    out.textContent = `I = ${calcI.toFixed(4)} A (${(calcI * 1000).toFixed(1)} mA) | P = ${(v * calcI).toFixed(2)} W`;
  } else if (!isNaN(i) && !isNaN(r)) {
    const calcV = i * r;
    out.textContent = `V = ${calcV.toFixed(2)} V | Power P = ${(calcV * i).toFixed(2)} W`;
  } else {
    out.textContent = state.lang === "bn" ? "যেকোনো ২টি সঠিক মান দিন।" : "Please enter any 2 valid non-zero values.";
  }
}

function calcLedResistor() {
  const vs = parseFloat(document.getElementById("ledVs")?.value);
  const vf = parseFloat(document.getElementById("ledVf")?.value);
  const ifMa = parseFloat(document.getElementById("ledIf")?.value);
  const out = document.getElementById("ledResult");
  if (!out) return;
  if (isNaN(vs) || isNaN(vf) || isNaN(ifMa) || ifMa <= 0 || vs <= vf) {
    out.textContent = state.lang === "bn" ? "Vs > Vf এবং If > 0 mA দিন।" : "Ensure Vs > Vf and If > 0 mA.";
    return;
  }
  const rExact = (vs - vf) / (ifMa / 1000);
  const standardE24 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82, 100, 120, 150, 180, 220, 270, 330, 390, 470, 560, 680, 820, 1000, 1500, 2200, 3300, 4700, 10000];
  const nearest = standardE24.find(val => val >= rExact) || Math.ceil(rExact);
  out.textContent = `Exact: ${rExact.toFixed(1)} Ω → Use ${nearest} Ω (${((vs - vf) * ifMa).toFixed(0)} mW)`;
}

function calcVoltageDivider() {
  const vin = parseFloat(document.getElementById("vdVin")?.value);
  const r1 = parseFloat(document.getElementById("vdR1")?.value);
  const r2 = parseFloat(document.getElementById("vdR2")?.value);
  const out = document.getElementById("vdResult");
  if (!out) return;
  if (isNaN(vin) || isNaN(r1) || isNaN(r2) || r1 + r2 <= 0) {
    out.textContent = state.lang === "bn" ? "সঠিক ধনাত্মক মান দিন।" : "Enter valid positive resistor values.";
    return;
  }
  out.textContent = `Vout = ${((vin * r2) / (r1 + r2)).toFixed(2)} V | Current = ${((vin / (r1 + r2)) * 1000).toFixed(2)} mA`;
}

function calcResistorNetwork() {
  const raw = document.getElementById("resList")?.value || "";
  const values = raw.split(",").map(s => parseFloat(s.trim())).filter(n => !isNaN(n) && n > 0);
  const out = document.getElementById("resNetResult");
  if (!out) return;
  if (values.length < 2) {
    out.textContent = state.lang === "bn" ? "কমা দিয়ে অন্তত ২টি মান লিখুন।" : "Enter at least 2 positive numbers separated by commas.";
    return;
  }
  const series = values.reduce((a, b) => a + b, 0);
  const parallel = 1 / values.reduce((a, b) => a + 1 / b, 0);
  out.textContent = `Series: ${series.toFixed(2)} Ω | Parallel: ${parallel.toFixed(2)} Ω`;
}

function calc555Timer() {
  const r1 = parseFloat(document.getElementById("t555R1")?.value) * 1000;
  const r2 = parseFloat(document.getElementById("t555R2")?.value) * 1000;
  const c = parseFloat(document.getElementById("t555C")?.value) * 1e-6;
  const out = document.getElementById("t555Result");
  if (!out) return;
  if (isNaN(r1) || isNaN(r2) || isNaN(c) || r1 <= 0 || r2 <= 0 || c <= 0) {
    out.textContent = state.lang === "bn" ? "R1, R2 ও C-এর সঠিক মান দিন।" : "Enter positive values for R1, R2, and C.";
    return;
  }
  out.textContent = `Freq: ${(1.44 / ((r1 + 2 * r2) * c)).toFixed(2)} Hz | Duty Cycle: ${(((r1 + r2) / (r1 + 2 * r2)) * 100).toFixed(2)}%`;
}

function calcTransformer() {
  const vp = parseFloat(document.getElementById("trVp")?.value);
  const vs = parseFloat(document.getElementById("trVs")?.value);
  const is = parseFloat(document.getElementById("trIs")?.value);
  const out = document.getElementById("trResult");
  if (!out) return;
  if (isNaN(vp) || isNaN(vs) || isNaN(is) || vp <= 0 || vs <= 0 || is < 0) {
    out.textContent = state.lang === "bn" ? "সঠিক ভোল্টেজ ও কারেন্ট দিন।" : "Enter valid positive voltages and current.";
    return;
  }
  out.textContent = `Ratio: ${(vp / vs).toFixed(2)}:1 | Ip: ${((vs * is) / vp).toFixed(3)} A | Power: ${(vs * is).toFixed(1)} VA`;
}

function calcBatteryBackup() {
  const v = parseFloat(document.getElementById("batV")?.value);
  const ah = parseFloat(document.getElementById("batAh")?.value);
  const loadW = parseFloat(document.getElementById("batLoad")?.value);
  const out = document.getElementById("batResult");
  if (!out) return;
  if (isNaN(v) || isNaN(ah) || isNaN(loadW) || v <= 0 || ah <= 0 || loadW <= 0) {
    out.textContent = state.lang === "bn" ? "সঠিক ভোল্টেজ, Ah ও লোড ওয়াট দিন।" : "Enter valid positive Voltage, Ah, and Load Watts.";
    return;
  }
  const hours = (v * ah * 0.85) / loadW;
  const wholeHrs = Math.floor(hours);
  const mins = Math.round((hours - wholeHrs) * 60);
  out.textContent = `Backup: ${hours.toFixed(2)} hrs (${wholeHrs}h ${mins}m) | Draw: ${(loadW / (v * 0.85)).toFixed(2)} A`;
}

function calcCapacitorRC() {
  const vs = parseFloat(document.getElementById("capVs")?.value);
  const rOhm = parseFloat(document.getElementById("capR")?.value) * 1000;
  const cFarad = parseFloat(document.getElementById("capC")?.value) * 1e-6;
  const out = document.getElementById("capResult");
  if (!out) return;
  if (isNaN(vs) || isNaN(rOhm) || isNaN(cFarad) || rOhm <= 0 || cFarad <= 0) {
    out.textContent = state.lang === "bn" ? "R এবং C-এর সঠিক মান দিন।" : "Enter valid positive values for R and C.";
    return;
  }
  const tauSec = rOhm * cFarad;
  const fullSec = tauSec * 5;
  const energyMj = 0.5 * cFarad * vs * vs * 1000;
  out.textContent = `τ = ${tauSec < 1 ? (tauSec * 1000).toFixed(1) + " ms" : tauSec.toFixed(2) + " s"} | Full (5τ) = ${fullSec < 1 ? (fullSec * 1000).toFixed(1) + " ms" : fullSec.toFixed(2) + " s"} | ${energyMj.toFixed(2)} mJ`;
}

function applyRegPreset() {
  const sel = document.getElementById("regPreset");
  if (!sel) return;
  const [r1, r2] = sel.value.split(",");
  const r1El = document.getElementById("regR1");
  const r2El = document.getElementById("regR2");
  if (r1El) r1El.value = r1;
  if (r2El) r2El.value = r2;
  calcRegulator();
}

function calcRegulator() {
  const vin = parseFloat(document.getElementById("regVin")?.value);
  const r1 = parseFloat(document.getElementById("regR1")?.value);
  const r2 = parseFloat(document.getElementById("regR2")?.value);
  const iload = parseFloat(document.getElementById("regIload")?.value);
  const out = document.getElementById("regResult");
  if (!out) return;
  if (isNaN(vin) || isNaN(r1) || isNaN(r2) || isNaN(iload) || r1 <= 0 || r2 < 0 || iload < 0) {
    out.textContent = state.lang === "bn" ? "সঠিক ধনাত্মক মান দিন।" : "Enter valid positive values.";
    return;
  }
  const vout = 1.25 * (1 + r2 / r1);
  if (vin < vout + 1.5) {
    out.textContent = `Vout = ${vout.toFixed(2)} V (Warning: Vin needs ≥ ${(vout + 2).toFixed(1)} V dropout!)`;
    return;
  }
  const heatW = (vin - vout) * iload;
  out.textContent = `Vout: ${vout.toFixed(2)} V | Heat: ${heatW.toFixed(2)} W${heatW >= 1.5 ? " (Heatsink!)" : " (Safe)"}`;
}

// ==========================================
// 10. MOBILE BOTTOM NAV, SCROLL-SPY & ACCOUNT SHEET
// ==========================================
function setActiveBottomTab(key) {
  document.querySelectorAll("#mobileBottomNav .bn-item").forEach(btn => {
    const match = btn.dataset.target === key || (key === "account" && btn.dataset.action === "account");
    btn.classList.toggle("active", match);
  });
}

function openAccountSheet() {
  const backdrop = document.getElementById("accountSheetBackdrop");
  if (!backdrop) return;
  window.CholoBackend?.refreshAuthUI?.();
  backdrop.classList.add("open");
  backdrop.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  setActiveBottomTab("account");
}

function closeAccountSheet() {
  const backdrop = document.getElementById("accountSheetBackdrop");
  if (!backdrop) return;
  backdrop.classList.remove("open");
  backdrop.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  updateScrollSpyFallback();
}

window.openCholoAccountSheet = openAccountSheet;
window.closeCholoAccountSheet = closeAccountSheet;

function updateScrollSpyFallback() {
  if (window.scrollY < 160) {
    setActiveBottomTab("home");
    return;
  }
  const sections = ["home", "qa-arena", "calculators", "projects"];
  let current = "home";
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.42) {
      current = id;
    }
  });
  setActiveBottomTab(current);
  // Sync desktop active nav link while scrolling
  const desktopSections = ["home", "qa-arena", "calculators", "projects", "leaderboard", "notices", "opinions", "about"];
  let desktopCurrent = "home";
  desktopSections.forEach(id => {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= 160) desktopCurrent = id;
  });
  document.querySelectorAll("#desktopNav a").forEach(a => {
    a.classList.toggle("active", a.getAttribute("href") === `#${desktopCurrent}`);
  });
}

// ==========================================
// 11. PROFESSIONAL CUSTOM DROPDOWN MENUS
// ==========================================
const CB_CALC_META = {
  "resistor-color": { icon: "🎨", title: "Resistor Color Code", titleBn: "রেজিস্টর কালার কোড", sub: "4 & 5 Band Visual Decoder", subBn: "৪ ও ৫ ব্যান্ড ভিজ্যুয়াল ডিকোডার" },
  "ohms-law": { icon: "⚡", title: "Ohm's Law & Power", titleBn: "ওহমের সূত্র ও পাওয়ার", sub: "V = I × R  •  P = V × I" },
  "led-resistor": { icon: "💡", title: "LED Resistor Calculator", titleBn: "LED রেজিস্টর ক্যালকুলেটর", sub: "R = (Vs − Vf) / If  •  E24" },
  "voltage-divider": { icon: "📉", title: "Voltage Divider", titleBn: "ভোল্টেজ ডিভাইডার", sub: "Vout = Vin × R2 / (R1 + R2)" },
  "resistor-network": { icon: "🔗", title: "Series & Parallel", titleBn: "সিরিজ ও প্যারালাল", sub: "Equivalent Rs & Rp Network", subBn: "সমতুল্য Rs ও Rp নেটওয়ার্ক" },
  "timer-555": { icon: "⏱", title: "IC 555 Astable Timer", titleBn: "IC 555 টাইমার ও PWM", sub: "Frequency & PWM Duty Cycle", subBn: "ফ্রিকোয়েন্সি ও ডিউটি সাইকেল" },
  "transformer": { icon: "🔌", title: "Transformer & AC Power", titleBn: "ট্রান্সফরমার ও AC পাওয়ার", sub: "Turns Ratio • Ip • VA Rating", subBn: "রেশিও • Ip • VA রেটিং" },
  "battery-backup": { icon: "🔋", title: "Battery Backup & Load", titleBn: "ব্যাটারি ব্যাকআপ ও লোড", sub: "IPS / UPS / Li-ion Runtime", subBn: "IPS / UPS / লিথিয়াম রানটাইম" },
  "capacitor-rc": { icon: "⚡", title: "Capacitor RC Timing", titleBn: "ক্যাপাসিটর RC টাইমিং", sub: "τ = R×C • Full (5τ) • Energy", subBn: "τ = R×C • পূর্ণ (5τ) • শক্তি" },
  "regulator-lm317": { icon: "🌡", title: "LM317 / 7805 Regulator", titleBn: "LM317 / 7805 রেগুলেটর", sub: "Vout & Heatsink Heat Loss", subBn: "Vout ও হিটসিঙ্ক তাপ অপচয়" }
};

const CB_ENHANCED_SELECTS = [
  { id: "calculatorSelect", title: "Select Calculator", compact: false, showSearch: true },
  { id: "resBand1", title: "Band 1 (1st Digit)", compact: true, showSearch: false },
  { id: "resBand2", title: "Band 2 (2nd Digit)", compact: true, showSearch: false },
  { id: "resBand3", title: "Band 3 (3rd Digit)", compact: true, showSearch: false },
  { id: "resBandMul", title: "Multiplier Band", compact: true, showSearch: false },
  { id: "resBandTol", title: "Tolerance Band", compact: true, showSearch: false },
  { id: "ledPreset", title: "LED Color Preset", compact: true, showSearch: false },
  { id: "regPreset", title: "Voltage Preset", compact: true, showSearch: false }
];

function cbParseOptionDisplay(selectEl, opt) {
  if (selectEl.id === "calculatorSelect" && CB_CALC_META[opt.value]) {
    const m = CB_CALC_META[opt.value];
    const isBn = state.lang === "bn";
    return {
      icon: m.icon,
      swatch: null,
      title: isBn && m.titleBn ? m.titleBn : m.title,
      sub: isBn && m.subBn ? m.subBn : m.sub
    };
  }
  if (selectEl.id.startsWith("resBand")) {
    const colorObj = RESISTOR_COLORS[Number(opt.value)];
    if (colorObj) {
      return { icon: null, swatch: colorObj.hex, title: (opt.textContent || "").trim(), sub: "" };
    }
  }

  let raw = (opt.textContent || "").trim();
  let icon = "⚙️";
  let sub = "";
  try {
    const emojiMatch = raw.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*/u);
    if (emojiMatch) {
      icon = emojiMatch[1];
      raw = raw.slice(emojiMatch[0].length).trim();
    }
  } catch (e) {}
  const parenMatch = raw.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
  if (parenMatch && parenMatch[1].trim().length >= 3) {
    raw = parenMatch[1].trim();
    sub = parenMatch[2].trim();
  }
  return { icon, swatch: null, title: raw, sub };
}

function initCholoCustomSelects() {
  if (document.getElementById("cbSelectOverlay")) return;

  const overlay = document.createElement("div");
  overlay.id = "cbSelectOverlay";
  overlay.className = "cb-select-overlay";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `
    <div class="cb-select-panel" role="dialog" aria-modal="true">
      <div class="cb-sheet-handle" aria-hidden="true"></div>
      <div class="cb-panel-header">
        <span class="cb-panel-title" id="cbPanelTitle">SELECT OPTION</span>
        <button type="button" class="cb-panel-close" id="cbPanelCloseBtn" aria-label="Close">✕</button>
      </div>
      <div class="cb-panel-search-wrap hidden" id="cbSearchWrap">
        <input type="text" id="cbPanelSearch" class="cb-panel-search" placeholder="Search options..." autocomplete="off" />
      </div>
      <div class="cb-select-list" id="cbSelectList" role="listbox"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  const panel = overlay.querySelector(".cb-select-panel");
  const titleEl = document.getElementById("cbPanelTitle");
  const searchWrap = document.getElementById("cbSearchWrap");
  const searchInput = document.getElementById("cbPanelSearch");
  const listEl = document.getElementById("cbSelectList");
  let activeCtx = null;

  function closeMenu() {
    if (activeCtx) {
      activeCtx.trigger.classList.remove("open");
      activeCtx.trigger.setAttribute("aria-expanded", "false");
    }
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    activeCtx = null;
  }

  function positionDesktopPanel(trigger) {
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const panelW = Math.min(vw - 24, Math.max(rect.width, 320));
    const left = Math.max(12, Math.min(rect.left, vw - panelW - 12));
    const spaceBelow = vh - rect.bottom - 14;
    const spaceAbove = rect.top - 14;

    panel.style.width = `${panelW}px`;
    panel.style.left = `${left}px`;
    panel.style.right = "auto";
    if (spaceBelow >= 230 || spaceBelow >= spaceAbove) {
      panel.style.top = `${rect.bottom + 8}px`;
      panel.style.bottom = "auto";
      panel.style.maxHeight = `${Math.max(190, Math.min(410, spaceBelow))}px`;
    } else {
      panel.style.top = "auto";
      panel.style.bottom = `${vh - rect.top + 8}px`;
      panel.style.maxHeight = `${Math.max(190, Math.min(410, spaceAbove))}px`;
    }
  }

  function renderOptionRow(selectEl, opt) {
    const meta = cbParseOptionDisplay(selectEl, opt);
    const isActive = opt.value === selectEl.value;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `cb-select-opt ${isActive ? "active" : ""}`;
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", String(isActive));

    const leftBox = document.createElement("div");
    leftBox.className = "cb-opt-left";
    if (meta.swatch) {
      const sw = document.createElement("span");
      sw.className = "cb-opt-swatch-box";
      sw.style.backgroundColor = meta.swatch;
      leftBox.appendChild(sw);
    } else if (meta.icon) {
      const ic = document.createElement("span");
      ic.className = "cb-opt-icon-box";
      ic.textContent = meta.icon;
      leftBox.appendChild(ic);
    }

    const texts = document.createElement("div");
    texts.className = "cb-opt-texts";
    const tEl = document.createElement("span");
    tEl.className = "cb-opt-title";
    tEl.textContent = meta.title;
    texts.appendChild(tEl);
    if (meta.sub) {
      const sEl = document.createElement("span");
      sEl.className = "cb-opt-sub";
      sEl.textContent = meta.sub;
      texts.appendChild(sEl);
    }
    leftBox.appendChild(texts);
    btn.appendChild(leftBox);

    const check = document.createElement("span");
    check.className = "cb-opt-check";
    check.textContent = "✓";
    btn.appendChild(check);

    btn.addEventListener("click", () => {
      const changed = selectEl.value !== opt.value;
      selectEl.value = opt.value;
      activeCtx?.syncTrigger();
      closeMenu();
      if (changed) selectEl.dispatchEvent(new Event("change", { bubbles: true }));
    });
    return btn;
  }

  function renderList(ctx, filterText = "") {
    const { selectEl } = ctx;
    const q = filterText.trim().toLowerCase();
    listEl.innerHTML = "";
    let matchCount = 0;

    Array.from(selectEl.children).forEach(child => {
      if (child.tagName === "OPTGROUP") {
        if (child.classList.contains("hidden")) return;
        const opts = Array.from(child.querySelectorAll("option")).filter(o => {
          const meta = cbParseOptionDisplay(selectEl, o);
          return !q || `${meta.title} ${meta.sub} ${o.textContent}`.toLowerCase().includes(q);
        });
        if (!opts.length) return;
        const grp = document.createElement("div");
        grp.className = "cb-select-group";
        grp.textContent = child.label || "";
        listEl.appendChild(grp);
        opts.forEach(o => { listEl.appendChild(renderOptionRow(selectEl, o)); matchCount++; });
      } else if (child.tagName === "OPTION") {
        const meta = cbParseOptionDisplay(selectEl, child);
        if (!q || `${meta.title} ${meta.sub} ${child.textContent}`.toLowerCase().includes(q)) {
          listEl.appendChild(renderOptionRow(selectEl, child));
          matchCount++;
        }
      }
    });

    if (matchCount === 0) {
      const empty = document.createElement("div");
      empty.className = "cb-empty-search";
      empty.textContent = state.lang === "bn" ? "কোনো অপশন পাওয়া যায়নি।" : "No matching options found.";
      listEl.appendChild(empty);
    }
  }

  function openMenu(ctx) {
    activeCtx = ctx;
    const isDesktop = window.innerWidth > 768;
    const totalOpts = ctx.selectEl.querySelectorAll("option").length;
    titleEl.textContent = ctx.title;
    searchInput.value = "";
    searchWrap.classList.toggle("hidden", !(ctx.showSearch && totalOpts >= 6));
    renderList(ctx, "");

    overlay.classList.toggle("desktop-mode", isDesktop);
    if (isDesktop) {
      positionDesktopPanel(ctx.trigger);
    } else {
      panel.style.width = "";
      panel.style.left = "";
      panel.style.right = "";
      panel.style.top = "";
      panel.style.bottom = "";
      panel.style.maxHeight = "";
      document.body.style.overflow = "hidden";
    }
    ctx.trigger.classList.add("open");
    ctx.trigger.setAttribute("aria-expanded", "true");
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    setTimeout(() => { listEl.querySelector(".cb-select-opt.active")?.scrollIntoView({ block: "nearest" }); }, 30);
  }

  document.getElementById("cbPanelCloseBtn")?.addEventListener("click", closeMenu);
  overlay.addEventListener("click", e => { if (e.target === overlay) closeMenu(); });
  searchInput.addEventListener("input", () => { if (activeCtx) renderList(activeCtx, searchInput.value); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && activeCtx) closeMenu(); });
  window.addEventListener("resize", () => { if (activeCtx && overlay.classList.contains("desktop-mode")) closeMenu(); });

  CB_ENHANCED_SELECTS.forEach(cfg => {
    const selectEl = document.getElementById(cfg.id);
    if (!selectEl || selectEl.dataset.cbEnhanced === "1") return;
    selectEl.dataset.cbEnhanced = "1";

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = `cb-select-trigger ${cfg.compact ? "compact" : ""}`;
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.innerHTML = `
      <span class="cb-trig-left">
        <span class="cb-trig-visual"></span>
        <span class="cb-trig-texts">
          <span class="cb-trig-title">Select...</span>
          <span class="cb-trig-sub hidden"></span>
        </span>
      </span>
      <svg class="cb-trig-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="6 9 12 15 18 9"></polyline>
      </svg>
    `;

    selectEl.classList.add("cb-native-hidden");
    selectEl.parentNode.insertBefore(trigger, selectEl.nextSibling);

    function syncTrigger() {
      const opt = selectEl.options[selectEl.selectedIndex] || selectEl.options[0];
      if (!opt) return;
      const meta = cbParseOptionDisplay(selectEl, opt);
      const vis = trigger.querySelector(".cb-trig-visual");
      const titleNode = trigger.querySelector(".cb-trig-title");
      const subNode = trigger.querySelector(".cb-trig-sub");

      vis.innerHTML = "";
      if (meta.swatch) {
        const sw = document.createElement("span");
        sw.className = "cb-trig-swatch";
        sw.style.backgroundColor = meta.swatch;
        vis.appendChild(sw);
      } else if (meta.icon && !cfg.compact) {
        const ic = document.createElement("span");
        ic.className = "cb-trig-icon";
        ic.textContent = meta.icon;
        vis.appendChild(ic);
      }

      titleNode.textContent = selectEl.id.startsWith("resBand")
        ? meta.title.replace(/\s*\([^()]+\)\s*$/, "")
        : meta.title;

      if (meta.sub && !cfg.compact) {
        subNode.textContent = meta.sub;
        subNode.classList.remove("hidden");
      } else {
        subNode.classList.add("hidden");
      }
    }

    const ctx = { selectEl, trigger, syncTrigger, ...cfg };
    customSelectSyncers.push(syncTrigger);
    syncTrigger();

    trigger.addEventListener("click", () => {
      if (activeCtx === ctx) closeMenu();
      else openMenu(ctx);
    });
    selectEl.addEventListener("change", syncTrigger);

    const mo = new MutationObserver(() => {
      syncTrigger();
      if (activeCtx === ctx) renderList(ctx, searchInput.value);
    });
    mo.observe(selectEl, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  });
}

// ==========================================
// 12. PWA & SAFE INITIALIZATION
// ==========================================
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  deferredInstallPrompt = e;
  document.getElementById("installAppBtn")?.classList.remove("hidden");
  document.getElementById("mobileInstallAppBtn")?.classList.remove("hidden");
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

function initApp() {
  if (appInitialized) return;
  appInitialized = true;

  // Bind Language, Theme & Mobile Menu FIRST so nothing can block them
  document.getElementById("langToggle")?.addEventListener("click", () => {
    setCholoLanguage(state.lang === "en" ? "bn" : "en");
  });

  const THEME_KEY = "cholo_biddut_theme_v2";
  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");
  const applyTheme = mode => {
    const safeMode = mode === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", safeMode);
    if (themeIcon) themeIcon.textContent = safeMode === "dark" ? "☀" : "☾";
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", safeMode === "dark" ? "#060a16" : "#f4f7fb");
  };

  let savedTheme = "light";
  try {
    savedTheme = localStorage.getItem(THEME_KEY) || "light";
  } catch (e) {}
  applyTheme(savedTheme);

  themeToggle?.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (e) {}
  });

  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileNav = document.getElementById("mobileNav");
  const menuIcon = document.getElementById("menuIcon");
  mobileMenuBtn?.addEventListener("click", () => {
    if (!mobileNav) return;
    const isHidden = mobileNav.classList.toggle("hidden");
    if (menuIcon) menuIcon.textContent = isHidden ? "☰" : "✕";
    mobileMenuBtn.setAttribute("aria-expanded", String(!isHidden));
  });
  document.querySelectorAll(".mobile-link").forEach(link => {
    link.addEventListener("click", () => {
      mobileNav?.classList.add("hidden");
      if (menuIcon) menuIcon.textContent = "☰";
      mobileMenuBtn?.setAttribute("aria-expanded", "false");
    });
  });

  // Core Lab Data & Calculators
  loadProgress();
  pickNextQuestion();
  initResistorDecoder();
  setTimeout(initCholoCustomSelects, 0);

  // Smooth Scroll Reveal (unobserves after showing for lightweight scrolling)
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06 }
    );
    document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));
  } else {
    document.querySelectorAll(".reveal").forEach(el => el.classList.add("visible"));
  }

  // PWA Install Buttons
  const triggerInstall = async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === "accepted") {
      document.getElementById("installAppBtn")?.classList.add("hidden");
      document.getElementById("mobileInstallAppBtn")?.classList.add("hidden");
    }
    deferredInstallPrompt = null;
  };
  document.getElementById("installAppBtn")?.addEventListener("click", triggerInstall);
  document.getElementById("mobileInstallAppBtn")?.addEventListener("click", triggerInstall);

  // Calculator Dropdown & Scroll Stabilizer
  document.getElementById("calculatorSelect")?.addEventListener("change", e => {
    switchCalculatorPanel(e.target.value);
    setTimeout(() => {
      const wrap = document.getElementById("calculatorPanels");
      if (!wrap) return;
      const navH = document.querySelector(".navbar")?.offsetHeight || 70;
      const rect = wrap.getBoundingClientRect();
      if (rect.top < navH + 4) {
        window.scrollTo({ top: Math.max(0, window.scrollY + rect.top - navH - 12), behavior: "smooth" });
      }
    }, 45);
  });

  // Q&A Filters (scoped strictly to #qaFilters so project filters never clash)
  document.querySelectorAll("#qaFilters .filter-pill").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#qaFilters .filter-pill").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.filter = btn.dataset.filter || "all";
      state.recentDynamicIndices = [];
      pickNextQuestion();
    });
  });

  document.getElementById("nextQuestionBtn")?.addEventListener("click", () => {
    pickNextQuestion();
    setTimeout(() => {
      const qaCard = document.getElementById("qaCard");
      if (!qaCard) return;
      const navH = document.querySelector(".navbar")?.offsetHeight || 70;
      const rect = qaCard.getBoundingClientRect();
      if (rect.top < navH + 4 || rect.top > window.innerHeight * 0.7) {
        window.scrollTo({ top: Math.max(0, window.scrollY + rect.top - navH - 12), behavior: "smooth" });
      }
    }, 45);
  });

  document.getElementById("resetProgressBtn")?.addEventListener("click", () => {
    state.solvedIds = [];
    state.solvedCount = 0;
    state.correctCount = 0;
    state.streak = 0;
    state.recentDynamicIndices = [];
    saveProgress();
    updateStatsUI();
    pickNextQuestion();
    showToast(state.lang === "bn" ? "প্র্যাকটিস প্রগ্রেস রিসেট হয়েছে।" : "Practice progress reset.");
  });

  // Timed Quiz Mode
  document.getElementById("modePracticeBtn")?.addEventListener("click", () => exitTimedQuiz(false));
  document.getElementById("modeTimedBtn")?.addEventListener("click", startTimedQuiz);
  document.getElementById("heroTimedBtn")?.addEventListener("click", startTimedQuiz);
  document.getElementById("quitTimedBtn")?.addEventListener("click", () => exitTimedQuiz(false));

  // Scorecard Studio Controls
  document.getElementById("openProgressScorecardBtn")?.addEventListener("click", () => {
    const total = Math.max(1, state.solvedCount || 10);
    generateScorecardCanvas(state.correctCount, state.solvedCount > 0 ? total : 10, -1);
    document.getElementById("scorecardModal")?.classList.remove("hidden");
  });
  document.getElementById("closeScorecardBtn")?.addEventListener("click", () => {
    document.getElementById("scorecardModal")?.classList.add("hidden");
  });
  document.getElementById("playAgainTimedBtn")?.addEventListener("click", () => {
    document.getElementById("scorecardModal")?.classList.add("hidden");
    startTimedQuiz();
  });
  document.getElementById("downloadScorecardBtn")?.addEventListener("click", () => {
    const canvas = document.getElementById("scCanvas");
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `CholoBiddut_Scorecard_${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast(state.lang === "bn" ? "স্কোরকার্ড PNG ডাউনলোড হয়েছে!" : "Scorecard PNG downloaded!", "success");
  });
  document.getElementById("shareScorecardBtn")?.addEventListener("click", async () => {
    const shareText = `I scored ${state.quizCorrectNum}/10 on Cholo Biddut Engineering Lab! Test your Electronics & Coding skills: https://cholobiddut.github.io/cholo-biddut-lab/`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Cholo Biddut Lab Scorecard", text: shareText });
        return;
      } catch (e) {}
    }
    await navigator.clipboard.writeText(shareText);
    showToast(state.lang === "bn" ? "ফলাফল কপি হয়েছে! ফেসবুকে পেস্ট করে শেয়ার করুন।" : "Result summary copied! Paste it on Facebook.", "success");
  });

  document.querySelectorAll("#scThemePicker .sc-swatch").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#scThemePicker .sc-swatch").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      scState.theme = btn.dataset.scTheme || "amber";
      drawProScorecard();
    });
  });
  document.querySelectorAll("#scLayoutPicker .sc-layout-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#scLayoutPicker .sc-layout-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      scState.layout = btn.dataset.scLayout || "modern";
      drawProScorecard();
    });
  });
  document.getElementById("scCustomName")?.addEventListener("input", () => drawProScorecard());

  // Community Question Submission Modals
  document.getElementById("openSubmitQBtn")?.addEventListener("click", () => {
    document.getElementById("submitQModal")?.classList.remove("hidden");
  });
  document.querySelectorAll("[data-open-submit-q]").forEach(btn => {
    btn.addEventListener("click", () => document.getElementById("submitQModal")?.classList.remove("hidden"));
  });
  document.getElementById("closeSubmitQBtn")?.addEventListener("click", () => {
    document.getElementById("submitQModal")?.classList.add("hidden");
  });

  // Mobile Bottom Nav & Account Sheet
  document.querySelectorAll("#mobileBottomNav .bn-item").forEach(btn => {
    btn.addEventListener("click", () => {
      if (btn.dataset.action === "account") {
        openAccountSheet();
        return;
      }
      const targetId = btn.dataset.target;
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (!targetEl) return;
      closeAccountSheet();
      setActiveBottomTab(targetId);
      scrollSpyLockUntil = Date.now() + 750;
      targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  document.getElementById("closeAccountSheetBtn")?.addEventListener("click", closeAccountSheet);
  document.getElementById("accountSheetBackdrop")?.addEventListener("click", e => {
    if (e.target.id === "accountSheetBackdrop") closeAccountSheet();
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      closeAccountSheet();
      document.getElementById("scorecardModal")?.classList.add("hidden");
      document.getElementById("submitQModal")?.classList.add("hidden");
    }
  });

  let spyTick = false;
  window.addEventListener(
    "scroll",
    () => {
      if (Date.now() < scrollSpyLockUntil || spyTick) return;
      spyTick = true;
      requestAnimationFrame(() => {
        const sheetOpen = document.getElementById("accountSheetBackdrop")?.classList.contains("open");
        if (!sheetOpen) updateScrollSpyFallback();
        spyTick = false;
      });
    },
    { passive: true }
  );
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}


// ==========================================
// 13. TERMINAL FACT & MYTH ENGINE (Built-in + Cloud + Likes)
// ==========================================
const TERMINAL_FACTS = [
  {
    type: "MYTH",
    category: "ELECTRONICS",
    en: {
      title: "Myth: A higher-wattage charger burns out your phone or Arduino.",
      explain: "Truth: Voltage must match (e.g., 5V), but a device only draws the current it needs. Higher current rating simply gives extra headroom."
    },
    bn: {
      title: "মিথ: বেশি ওয়াটের চার্জার লাগালেই ফোন বা Arduino পুড়ে যাবে।",
      explain: "সত্য: ভোল্টেজ ঠিক (যেমন 5V) থাকলেই যন্ত্র শুধু তার প্রয়োজনীয় কারেন্ট টেনে নেয়। বেশি ওয়াট বা অ্যাম্পিয়ার মানে চার্জারের বাড়তি ক্ষমতা।"
    }
  },
  {
    type: "FACT",
    category: "PROGRAMMING",
    en: {
      title: "An actual moth was taped into an early computer debugging log.",
      explain: "In 1947, Grace Hopper's team found a real moth trapped inside a Harvard Mark II relay and taped it in the logbook as a 'bug'."
    },
    bn: {
      title: "কম্পিউটার ডিবাগিং লগবুকে সত্যিই একটি আসল পোকা (মথ) পাওয়া গিয়েছিল!",
      explain: "১৯৪৭ সালে Harvard Mark II কম্পিউটারের একটি রিলেতে মথ আটকে গিয়েছিল; সেটি লগবুকে আঠা দিয়ে রেখে 'Debugging' নামটি জনপ্রিয় হয়।"
    }
  },
  {
    type: "FACT",
    category: "ELECTRONICS",
    en: {
      title: "Electrons actually flow from Negative (−) to Positive (+).",
      explain: "Circuit diagrams show 'conventional current' (+ to −), a convention set before electrons were discovered to carry negative charge."
    },
    bn: {
      title: "বাস্তবে ইলেকট্রন ব্যাটারির নেগেটিভ (−) থেকে পজিটিভ (+) প্রান্তে যায়।",
      explain: "ডায়াগ্রামে আমরা + থেকে − দিকে প্রচলিত কারেন্ট আঁকি, কারণ ইলেকট্রনের নেগেটিভ চার্জ আবিষ্কারের আগেই এই নিয়ম চালু হয়েছিল।"
    }
  },
  {
    type: "MYTH",
    category: "ELECTRONICS",
    en: {
      title: "Myth: Touching the AC neutral wire can never shock you.",
      explain: "Truth: Under a load, open neutral, or swapped wiring, the neutral wire can become live and deliver a dangerous shock."
    },
    bn: {
      title: "মিথ: AC লাইনের নিউট্রাল তারে হাত দিলে কখনোই শক লাগে না।",
      explain: "সত্য: লোড যুক্ত থাকা অবস্থায়, নিউট্রাল তার কেটে গেলে বা ওয়্যারিং উল্টো থাকলে নিউট্রাল তারেও মারাত্মক শক লাগতে পারে।"
    }
  },
  {
    type: "FACT",
    category: "PYTHON",
    en: {
      title: "Python was NOT named after the snake!",
      explain: "Creator Guido van Rossum named it after the British comedy show 'Monty Python's Flying Circus' because he wanted a short, fun name."
    },
    bn: {
      title: "Python ভাষার নাম কোনো সাপের নামে রাখা হয়নি!",
      explain: "এর নির্মাতা Guido van Rossum ব্রিটিশ কমেডি শো 'Monty Python's Flying Circus'-এর নামে এই ভাষার নাম দিয়েছিলেন।"
    }
  },
  {
    type: "MYTH",
    category: "ARDUINO",
    en: {
      title: "Myth: analogWrite() on Arduino UNO outputs real analog voltage.",
      explain: "Truth: It outputs a fast 0V/5V square wave (PWM). Your LED dims because it switches faster than your eye can see."
    },
    bn: {
      title: "মিথ: Arduino UNO-র analogWrite() সরাসরি অ্যানালগ ভোল্টেজ দেয়।",
      explain: "সত্য: এটি আসলে দ্রুত 0V/5V অন-অফ হওয়া ডিজিটাল স্কয়ার ওয়েভ (PWM) তৈরি করে, যা চোখের পলকে পরিবর্তন হয় বলে গড় ভোল্টেজ মনে হয়।"
    }
  },
  {
    type: "FACT",
    category: "PROGRAMMING",
    en: {
      title: "0.1 + 0.2 == 0.3 returns False in Python, JS & C/C++!",
      explain: "Binary floating-point (IEEE 754) cannot store 0.1 and 0.2 exactly, so the sum evaluates to 0.30000000000000004."
    },
    bn: {
      title: "Python, JS বা C/C++-এ 0.1 + 0.2 == 0.3 করলে উত্তর আসে False!",
      explain: "বাইনারি ফ্লোটিং-পয়েন্ট (IEEE 754) 0.1 এবং 0.2 পুরোপুরি নিখুঁতভাবে রাখতে পারে না; যোগফল হয় 0.30000000000000004।"
    }
  },
  {
    type: "MYTH",
    category: "ELECTRONICS",
    en: {
      title: "Myth: A 1.5V battery with huge current rating can electrocute you.",
      explain: "Truth: Current harms, but Ohm's law (I = V/R) says dry skin resistance keeps current tiny at just 1.5V."
    },
    bn: {
      title: "মিথ: ১.৫V ব্যাটারিতে অনেক অ্যাম্পিয়ার থাকলেই মানুষকে শক দিয়ে মারবে।",
      explain: "সত্য: ক্ষতি কারেন্ট করে, কিন্তু ওহমের সূত্র (I = V/R) অনুযায়ী মানুষের শুকনো ত্বকের রেজিস্ট্যান্স বেশি হওয়ায় ১.৫V বিপজ্জনক কারেন্ট পাঠাতে পারে না।"
    }
  },
  {
    type: "FACT",
    category: "ELECTRONICS",
    en: {
      title: "ESP32 GPIO pins are NOT 5V tolerant!",
      explain: "ESP32 runs on 3.3V logic. Connecting raw 5V signals (like HC-SR04 Echo) directly can damage the pin—use a voltage divider."
    },
    bn: {
      title: "ESP32-র GPIO পিনগুলো ৫V সহ্য করতে পারে না!",
      explain: "ESP32 হলো 3.3V লজিক বোর্ড। ৫V সেন্সর সিগন্যাল (যেমন HC-SR04 Echo) সরাসরি না দিয়ে ভোল্টেজ ডিভাইডার ব্যবহার করা নিরাপদ।"
    }
  },
  {
    type: "MYTH",
    category: "ELECTRONICS",
    en: {
      title: "Myth: Unplugged power supplies are always safe to touch inside.",
      explain: "Truth: Large filter capacitors in SMPS or chargers can hold high voltage for minutes or hours after unplugging."
    },
    bn: {
      title: "মিথ: প্লাগ খুলে ফেললেই পাওয়ার সাপ্লাইয়ের ভেতর হাত দেওয়া নিরাপদ।",
      explain: "সত্য: SMPS বা চার্জারের বড় ক্যাপাসিটর প্লাগ খোলার পরও অনেকক্ষণ উচ্চ ভোল্টেজ জমিয়ে রাখতে পারে এবং শক দিতে পারে।"
    }
  },
  {
    type: "FACT",
    category: "ELECTRONICS",
    en: {
      title: "On a 50 Hz AC line, a bulb dims and brightens 100 times per second.",
      explain: "AC voltage crosses zero twice every cycle (50 × 2 = 100). Persistence of vision makes it appear completely steady."
    },
    bn: {
      title: "৫০ Hz AC লাইনে একটি বাল্ব প্রতি সেকেন্ডে ১০০ বার উজ্জ্বল-ম্লান হয়।",
      explain: "প্রতি সাইকেলে AC ভোল্টেজ ২ বার শূন্যে (0V) নামে (৫০ × ২ = ১০০ বার), কিন্তু আমাদের চোখ এত দ্রুত পরিবর্তন ধরতে পারে না।"
    }
  },
  {
    type: "MYTH",
    category: "C / C++",
    en: {
      title: "Myth: delay() and millis() work the same way on Arduino.",
      explain: "Truth: delay() freezes the chip so buttons/sensors get missed, while millis() tracks elapsed time without blocking loop()."
    },
    bn: {
      title: "মিথ: Arduino কোডে delay() ও millis() একই কাজ করে।",
      explain: "সত্য: delay() পুরো প্রোগ্রাম থামিয়ে রাখে, ফলে বাটন বা সেন্সর মিস হয়; কিন্তু millis() কোড না থামিয়েই একসাথে একাধিক কাজ চালায়।"
    }
  },
  {
    type: "FACT",
    category: "ELECTRONICS",
    en: {
      title: "A transformer cannot step up or down steady DC voltage.",
      explain: "Induction needs a changing magnetic flux (dΦ/dt). Steady DC creates zero induction and can overheat the primary coil."
    },
    bn: {
      title: "ট্রান্সফরমার কখনোই ডিসি (DC) ভোল্টেজে কাজ করে না।",
      explain: "ভোল্টেজ উৎপন্ন হতে পরিবর্তনশীল ম্যাগনেটিক ফ্লাক্স (dΦ/dt) লাগে; ডিসিতে তা না থাকায় প্রাইমারি কয়েল অতিরিক্ত গরম হয়ে পুড়ে যেতে পারে।"
    }
  },
  {
    type: "MYTH",
    category: "ELECTRONICS",
    en: {
      title: "Myth: Adding resistors in parallel increases total resistance.",
      explain: "Truth: Parallel branches give current extra paths, so total resistance drops below even the smallest resistor."
    },
    bn: {
      title: "মিথ: প্যারালালে রেজিস্টর যোগ করলে মোট রেজিস্ট্যান্স বাড়ে।",
      explain: "সত্য: প্যারালালে কারেন্ট যাওয়ার নতুন পথ তৈরি হয়, তাই মোট রেজিস্ট্যান্স সবচেয়ে ছোট রেজিস্টরের মানের চেয়েও কমে যায়।"
    }
  },
  {
    type: "FACT",
    category: "C / C++",
    en: {
      title: "In C/C++, 'a' and \"a\" are completely different types.",
      explain: "'a' is a single char (ASCII value 97), while \"a\" is a char array ending with a hidden null byte ('\\0')."
    },
    bn: {
      title: "C/C++ ভাষায় 'a' এবং \"a\" কিন্তু এক জিনিস নয়!",
      explain: "'a' হলো একটি সিঙ্গেল ক্যারেক্টার (ASCII মান 97), আর \"a\" হলো একটি স্ট্রিং অ্যারে যার শেষে গোপন '\\0' (null) থাকে।"
    }
  },
  {
    type: "MYTH",
    category: "PYTHON",
    en: {
      title: "Myth: Python's '==' and 'is' operators mean the exact same thing.",
      explain: "Truth: '==' compares values, while 'is' checks whether both variables point to the exact same object in memory."
    },
    bn: {
      title: "মিথ: Python-এ '==' এবং 'is' একই কাজ করে।",
      explain: "সত্য: '==' দুটি ভেরিয়েবলের মান সমান কি না দেখে, আর 'is' দেখে দুটি মেমোরির একই জায়গায় থাকা অবজেক্ট কি না।"
    }
  },
  {
    type: "FACT",
    category: "ELECTRONICS",
    en: {
      title: "Electrons actually drift slower than a snail inside a DC wire!",
      explain: "Typical drift velocity is fractions of a mm per second, yet the electromagnetic signal travels nearly at light speed."
    },
    bn: {
      title: "ডিসি তারের ভেতর ইলেকট্রন শামুকের চেয়েও ধীরে চলে!",
      explain: "সাধারণ তারে ইলেকট্রনের গড় গতি সেকেন্ডে মাত্র মিলিমিটারের ভগ্নাংশ, কিন্তু ইলেকট্রিক সিগন্যাল প্রায় আলোর গতিতে ছড়ায়।"
    }
  },
  {
    type: "MYTH",
    category: "ELECTRONICS",
    en: {
      title: "Myth: Modern Li-ion batteries must drain to 0% before recharging.",
      explain: "Truth: That applied to older NiCd batteries. Li-ion cells generally last longer with partial charges (often 20%–80%)."
    },
    bn: {
      title: "মিথ: নতুন লিথিয়াম ব্যাটারি ০% না করে চার্জ দিলে নষ্ট হয়ে যায়।",
      explain: "সত্য: এটি পুরনো NiCd ব্যাটারির নিয়ম ছিল। আধুনিক Li-ion ব্যাটারি সাধারণত ২০%–৮০% চার্জের মধ্যে রাখলে বেশি দিন ভালো থাকে।"
    }
  },
  {
    type: "MYTH",
    category: "C / C++",
    en: {
      title: "Myth: C++ is always much slower than plain C.",
      explain: "Truth: Clean C++ compiles to native machine code with zero-cost abstractions, usually matching C's execution speed."
    },
    bn: {
      title: "মিথ: C++ সবসময় C-এর চেয়ে অনেক স্লো হয়।",
      explain: "সত্য: ভালোভাবে লেখা C++ কোডও C-এর মতোই মেশিন কোডে কম্পাইল হয় এবং সাধারণত C-এর সমান গতিতেই চলে।"
    }
  },
  {
    type: "FACT",
    category: "ELECTRONICS",
    en: {
      title: "An LED without a resistor can burn out within seconds.",
      explain: "Above its forward voltage (Vf), current shoots up rapidly for even tiny voltage rises—always add a current-limiting resistor."
    },
    bn: {
      title: "রেজিস্টর ছাড়া LED লাগালে সেটি কয়েক সেকেন্ডেই পুড়ে যেতে পারে।",
      explain: "Vf পার হলে সামান্য ভোল্টেজ বাড়লেও LED-র কারেন্ট অনেক বেশি বেড়ে যায়; তাই নিরাপদে চালাতে সিরিজ রেজিস্টর ব্যবহার করা জরুরি।"
    }
  }
];

const BUILTIN_TERMINAL_FACTS = TERMINAL_FACTS.map((item, idx) => ({
  id: `builtin_${idx}`,
  isCloud: false,
  ...item
}));

const TF_QUEUE_KEY = "cholo_biddut_fact_queue_v2";
let terminalFactsList = [...BUILTIN_TERMINAL_FACTS];
const tfState = { currentId: BUILTIN_TERMINAL_FACTS[0].id };
let tfMemoryQueue = [];

function tfShuffleIds(ids, excludeId = "") {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length > 1 && arr[0] === excludeId) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

function tfLoadQueueState() {
  try {
    const saved = JSON.parse(localStorage.getItem(TF_QUEUE_KEY));
    if (saved && Array.isArray(saved.queue)) {
      return {
        queue: saved.queue.filter(id => typeof id === "string"),
        lastId: typeof saved.lastId === "string" ? saved.lastId : "",
        seenCloudIds: Array.isArray(saved.seenCloudIds) ? saved.seenCloudIds : []
      };
    }
  } catch (e) {}
  return { queue: [...tfMemoryQueue], lastId: tfState.currentId || "", seenCloudIds: [] };
}

function tfSaveQueueState(obj) {
  tfMemoryQueue = [...obj.queue];
  try {
    localStorage.setItem(TF_QUEUE_KEY, JSON.stringify(obj));
  } catch (e) {}
}

function tfPickNextId() {
  const validIds = new Set(terminalFactsList.map(f => f.id));
  const saved = tfLoadQueueState();
  let queue = saved.queue.filter(id => validIds.has(id));

  if (queue.length === 0) {
    queue = tfShuffleIds(terminalFactsList.map(f => f.id), saved.lastId);
  }

  const nextId = queue.shift() || terminalFactsList[0].id;
  tfSaveQueueState({ queue, lastId: nextId, seenCloudIds: saved.seenCloudIds });
  return nextId;
}

function getCurrentTerminalFact() {
  return terminalFactsList.find(f => f.id === tfState.currentId) || terminalFactsList[0];
}

function updateFactLikeUI(animatePop = false) {
  const likeBtn = document.getElementById("tfLikeBtn");
  const likeCountEl = document.getElementById("tfLikeCount");
  if (!likeBtn || !likeCountEl) return;

  const item = getCurrentTerminalFact();
  if (!item) return;

  const likeInfo = window.CholoBackend?.getFactLikeState
    ? window.CholoBackend.getFactLikeState(item.id)
    : { count: 0, liked: false };

  likeCountEl.textContent = String(likeInfo.count || 0);
  likeBtn.classList.toggle("liked", Boolean(likeInfo.liked));
  likeBtn.setAttribute("aria-pressed", String(Boolean(likeInfo.liked)));

  if (animatePop && likeInfo.liked) {
    likeBtn.classList.remove("just-liked");
    void likeBtn.offsetWidth;
    likeBtn.classList.add("just-liked");
  }
}

function renderTerminalFact() {
  const titleEl = document.getElementById("tfTitle");
  const expEl = document.getElementById("tfExplain");
  const cmdEl = document.getElementById("tfCommand");
  const badgeEl = document.getElementById("tfTypeBadge");
  const catEl = document.getElementById("tfCategory");
  const countEl = document.getElementById("tfCounter");
  if (!titleEl || !expEl) return;

  const idx = Math.max(0, terminalFactsList.findIndex(f => f.id === tfState.currentId));
  const item = terminalFactsList[idx] || terminalFactsList[0];
  tfState.currentId = item.id;

  const lang = typeof state !== "undefined" && state.lang === "bn" ? "bn" : "en";
  const content = item[lang] || item.en;
  const isMyth = item.type === "MYTH";

  if (cmdEl) cmdEl.textContent = isMyth ? "> myth.check()" : "> fact.random()";
  if (badgeEl) {
    badgeEl.textContent = isMyth
      ? (lang === "bn" ? "মিথ বনাম সত্য" : "MYTH")
      : (lang === "bn" ? "জেনে রাখুন" : "FACT");
    badgeEl.className = `tf-badge ${isMyth ? "is-myth" : "is-fact"}`;
  }
  if (catEl) catEl.textContent = String(item.category || "ELECTRONICS").toUpperCase();
  titleEl.textContent = content.title;
  expEl.textContent = content.explain;
  if (countEl) {
    countEl.textContent = `${String(idx + 1).padStart(2, "0")} / ${String(terminalFactsList.length).padStart(2, "0")}`;
  }

  updateFactLikeUI(false);
}

window.registerCloudFacts = cloudFacts => {
  if (!Array.isArray(cloudFacts)) return;
  const normalized = cloudFacts
    .filter(f => f && f.id && f.isActive !== false)
    .map(f => ({
      id: `fact_${f.id}`,
      isCloud: true,
      type: String(f.type || "FACT").toUpperCase() === "MYTH" ? "MYTH" : "FACT",
      category: String(f.category || "ELECTRONICS").toUpperCase(),
      en: {
        title: f.titleEn || f.titleBn || "",
        explain: f.explainEn || f.explainBn || ""
      },
      bn: {
        title: f.titleBn || f.titleEn || "",
        explain: f.explainBn || f.explainEn || ""
      }
    }))
    .filter(f => f.en.title.trim() !== "");

  // Combine Admin-published cloud facts + built-in 20 facts
  terminalFactsList = [...normalized, ...BUILTIN_TERMINAL_FACTS];

  // Prioritize newly added Admin facts in the user's queue so they appear next
  const saved = tfLoadQueueState();
  const seenSet = new Set(saved.seenCloudIds);
  const brandNewIds = normalized.map(f => f.id).filter(id => !seenSet.has(id));
  if (brandNewIds.length > 0) {
    const validIds = new Set(terminalFactsList.map(f => f.id));
    const mergedQueue = [
      ...brandNewIds.filter(id => id !== tfState.currentId && !saved.queue.includes(id)),
      ...saved.queue.filter(id => validIds.has(id))
    ];
    tfSaveQueueState({
      queue: mergedQueue,
      lastId: saved.lastId,
      seenCloudIds: [...seenSet, ...brandNewIds]
    });
  }

  // Keep currently visible fact undisturbed; just update total counter & likes
  if (!terminalFactsList.some(f => f.id === tfState.currentId)) {
    tfState.currentId = tfPickNextId();
  }
  renderTerminalFact();
};

function initTerminalFacts() {
  if (!document.getElementById("tfTitle")) return;
  tfState.currentId = tfPickNextId();
  renderTerminalFact();

  const nextBtn = document.getElementById("tfNextBtn");
  if (nextBtn && !nextBtn.dataset.bound) {
    nextBtn.dataset.bound = "1";
    nextBtn.addEventListener("click", () => {
      tfState.currentId = tfPickNextId();
      renderTerminalFact();
    });
  }

  const likeBtn = document.getElementById("tfLikeBtn");
  if (likeBtn && !likeBtn.dataset.bound) {
    likeBtn.dataset.bound = "1";
    likeBtn.addEventListener("click", async () => {
      const item = getCurrentTerminalFact();
      if (!item) return;
      if (!window.CholoBackend?.toggleFactLike) {
        showToast(state.lang === "bn" ? "লাইক সেবা এখনো লোড হচ্ছে..." : "Like service is still loading...");
        return;
      }
      likeBtn.classList.add("is-busy");
      await window.CholoBackend.toggleFactLike(item.id);
      likeBtn.classList.remove("is-busy");
    });
  }
}

window.renderCholoTerminalFact = renderTerminalFact;
window.updateCholoFactLikeUI = updateFactLikeUI;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTerminalFacts);
} else {
  initTerminalFacts();
}
