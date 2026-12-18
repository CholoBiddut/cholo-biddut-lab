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
  // Timed Quiz Mode
  mode: "practice", // "practice" | "timed"
  quizTotal: 10,
  quizCurrentNum: 0,
  quizCorrectNum: 0,
  quizSecondsLeft: 300,
  quizTimerId: null,
  quizUsedIds: []
};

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
  document.getElementById("statSolved").textContent = state.solvedCount;
  document.getElementById("statCorrect").textContent = state.correctCount;
  document.getElementById("statStreak").textContent = state.streak;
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
  if (!Array.isArray(dbQuestions)) return;
  const existingIds = new Set(QUESTION_BANK.map(q => q.id));
  dbQuestions.forEach(q => {
    if (q && q.id && !existingIds.has(q.id)) {
      QUESTION_BANK.push(q);
      existingIds.add(q.id);
    }
  });
};

// ==========================================
// 3. DIVERSE BILINGUAL DYNAMIC GENERATOR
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
// 4. Q&A SELECTION, TIMED QUIZ & SCORECARD
// ==========================================
function startTimedQuiz() {
  state.mode = "timed";
  state.quizCurrentNum = 0;
  state.quizCorrectNum = 0;
  state.quizSecondsLeft = 300; // 5 minutes
  state.quizUsedIds = [];

  document.getElementById("modePracticeBtn").classList.remove("active");
  document.getElementById("modeTimedBtn").classList.add("active");
  document.getElementById("timedQuizBar").classList.remove("hidden");
  document.getElementById("practiceToolbar").classList.add("hidden");

  if (state.quizTimerId) clearInterval(state.quizTimerId);
  updateQuizTimerUI();

  state.quizTimerId = setInterval(() => {
    state.quizSecondsLeft--;
    updateQuizTimerUI();
    if (state.quizSecondsLeft <= 0) {
      finishTimedQuiz();
    }
  }, 1000);

  document.getElementById("qa-arena").scrollIntoView({ behavior: "smooth" });
  pickNextQuestion();
}

function exitTimedQuiz(silent = false) {
  if (state.quizTimerId) {
    clearInterval(state.quizTimerId);
    state.quizTimerId = null;
  }
  state.mode = "practice";
  document.getElementById("modeTimedBtn").classList.remove("active");
  document.getElementById("modePracticeBtn").classList.add("active");
  document.getElementById("timedQuizBar").classList.add("hidden");
  document.getElementById("practiceToolbar").classList.remove("hidden");
  document.getElementById("nextQuestionBtn").textContent =
    state.lang === "bn" ? "পরবর্তী র‍্যান্ডম প্রশ্ন →" : "Next Random Question →";
  if (!silent) pickNextQuestion();
}

function updateQuizTimerUI() {
  const mins = String(Math.floor(Math.max(0, state.quizSecondsLeft) / 60)).padStart(2, "0");
  const secs = String(Math.max(0, state.quizSecondsLeft) % 60).padStart(2, "0");
  document.getElementById("quizTimerDisplay").textContent = `${mins}:${secs}`;
}

function finishTimedQuiz() {
  if (state.quizTimerId) {
    clearInterval(state.quizTimerId);
    state.quizTimerId = null;
  }
  state.timedQuizzesDone++;
  saveProgress();
  updateStatsUI();

  if (window.CholoBackend && window.CholoBackend.syncScoreToCloud) {
    window.CholoBackend.syncScoreToCloud(state.correctCount, state.solvedCount, getUnlockedBadges());
  }

  const timeTakenSec = 300 - Math.max(0, state.quizSecondsLeft);
  generateScorecardCanvas(state.quizCorrectNum, state.quizTotal, timeTakenSec);
  document.getElementById("scorecardModal").classList.remove("hidden");
  exitTimedQuiz(true);
  pickNextQuestion();
}

// ==========================================
// PRO SCORECARD STUDIO (5 Themes × 3 Layouts)
// ==========================================
const SC_THEMES = {
  amber: {
    bg1: "#060913",
    bg2: "#101b36",
    accent: "#ff9900",
    accent2: "#ff5e00",
    text: "#f8fafc",
    muted: "#9aa7c2",
    panel: "rgba(12, 20, 42, 0.88)",
    border: "rgba(255, 153, 0, 0.55)",
    softBorder: "rgba(255, 255, 255, 0.12)",
    dot: "rgba(130, 165, 255, 0.14)",
    track: "rgba(255, 255, 255, 0.12)",
    isLight: false
  },
  cyan: {
    bg1: "#030b17",
    bg2: "#0a233b",
    accent: "#06b6d4",
    accent2: "#3b82f6",
    text: "#f0f9ff",
    muted: "#93c5fd",
    panel: "rgba(7, 25, 45, 0.9)",
    border: "rgba(6, 182, 212, 0.58)",
    softBorder: "rgba(56, 189, 248, 0.22)",
    dot: "rgba(56, 189, 248, 0.14)",
    track: "rgba(56, 189, 248, 0.18)",
    isLight: false
  },
  emerald: {
    bg1: "#03120c",
    bg2: "#092b1d",
    accent: "#10b981",
    accent2: "#34d399",
    text: "#ecfdf5",
    muted: "#86efac",
    panel: "rgba(6, 32, 21, 0.9)",
    border: "rgba(16, 185, 129, 0.58)",
    softBorder: "rgba(52, 211, 153, 0.22)",
    dot: "rgba(52, 211, 153, 0.13)",
    track: "rgba(52, 211, 153, 0.18)",
    isLight: false
  },
  violet: {
    bg1: "#0d061c",
    bg2: "#211042",
    accent: "#c084fc",
    accent2: "#f59e0b",
    text: "#faf5ff",
    muted: "#d8b4fe",
    panel: "rgba(23, 11, 46, 0.9)",
    border: "rgba(192, 132, 252, 0.58)",
    softBorder: "rgba(216, 180, 254, 0.22)",
    dot: "rgba(216, 180, 254, 0.13)",
    track: "rgba(216, 180, 254, 0.18)",
    isLight: false
  },
  light: {
    bg1: "#ffffff",
    bg2: "#eef2f8",
    accent: "#ea580c",
    accent2: "#f59e0b",
    text: "#0f172a",
    muted: "#475569",
    panel: "rgba(255, 255, 255, 0.96)",
    border: "rgba(15, 23, 42, 0.22)",
    softBorder: "rgba(15, 23, 42, 0.12)",
    dot: "rgba(15, 23, 42, 0.08)",
    track: "rgba(15, 23, 42, 0.12)",
    isLight: true
  }
};

const scState = {
  theme: "amber",
  layout: "modern",
  data: {
    score: 0,
    total: 10,
    timeTakenSec: 0,
    modeLabel: "TIMED CHALLENGE",
    certId: "CB-2026-0001",
    dateStr: ""
  }
};

const scLogoImg = new Image();
scLogoImg.src = "CholoBiddut.png";
scLogoImg.onload = () => {
  if (!document.getElementById("scorecardModal")?.classList.contains("hidden")) {
    drawProScorecard();
  }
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

  // Base gradient background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, t.bg1);
  bg.addColorStop(1, t.bg2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Tech dot grid
  ctx.fillStyle = t.dot;
  for (let x = 28; x < W; x += 32) {
    for (let y = 28; y < H; y += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ambient glow orb
  const orb = ctx.createRadialGradient(W * 0.82, H * 0.25, 20, W * 0.82, H * 0.25, 360);
  orb.addColorStop(0, t.isLight ? "rgba(234, 88, 12, 0.14)" : "rgba(255, 255, 255, 0.08)");
  orb.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = orb;
  ctx.fillRect(0, 0, W, H);

  if (scState.layout === "certificate") {
    // ===== CERTIFICATE LAYOUT =====
    scDrawCircuitTraces(ctx, W, H, t);
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 4;
    scRoundRect(ctx, 28, 28, W - 56, H - 56, 18);
    ctx.stroke();

    ctx.strokeStyle = t.softBorder;
    ctx.lineWidth = 1.5;
    scRoundRect(ctx, 44, 44, W - 88, H - 88, 12);
    ctx.stroke();

    // Corner accent brackets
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

    // Bottom info & seal
    ctx.textAlign = "left";
    ctx.fillStyle = t.muted;
    ctx.font = "bold 16px monospace";
    ctx.fillText(`ISSUED: ${dateStr}`, 84, 570);
    ctx.fillText(`ID: ${certId}`, 84, 598);

    // Center verified seal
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
    // ===== MINIMAL SOCIAL SHARE LAYOUT =====
    // Diagonal accent band
    const band = ctx.createLinearGradient(0, 0, 420, H);
    band.addColorStop(0, t.accent);
    band.addColorStop(1, t.accent2);
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, 22, H);

    scDrawCircuitTraces(ctx, W, H, t);
    scDrawBrandLogo(ctx, 68, 56, 54, t);

    ctx.textAlign = "right";
    ctx.fillStyle = t.muted;
    ctx.font = "bold 17px monospace";
    ctx.fillText(`${modeLabel}  •  #${certId}`, W - 64, 88);

    // Huge score display on left
    ctx.textAlign = "left";
    ctx.fillStyle = t.accent;
    ctx.font = "bold 140px monospace";
    ctx.fillText(`${score}/${total}`, 68, 304);

    // Horizontal progress bar
    scRoundRect(ctx, 68, 344, 540, 22, 11);
    ctx.fillStyle = t.track;
    ctx.fill();
    if (pct > 0) {
      const barGrad = ctx.createLinearGradient(68, 0, 68 + 540, 0);
      barGrad.addColorStop(0, t.accent);
      barGrad.addColorStop(1, t.accent2);
      scRoundRect(ctx, 68, 344, Math.max(22, (540 * pct) / 100), 22, 11);
      ctx.fillStyle = barGrad;
      ctx.fill();
    }

    const nameSize = scFitText(ctx, userName, 620, 48, "700", "'Space Grotesk', sans-serif");
    ctx.fillStyle = t.text;
    ctx.font = `700 ${nameSize}px 'Space Grotesk', sans-serif`;
    ctx.fillText(userName, 68, 446);

    ctx.fillStyle = t.muted;
    ctx.font = "600 24px sans-serif";
    ctx.fillText(rankTitle, 68, 488);

    // Right metric column
    ctx.fillStyle = t.panel;
    scRoundRect(ctx, 730, 160, 406, 360, 22);
    ctx.fill();
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    const rows = [
      { k: "ACCURACY", v: `${pct}%` },
      { k: thirdLabel, v: timeText },
      { k: "DATE", v: dateStr }
    ];
    rows.forEach((r, idx) => {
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

  // ===== MODERN CARD LAYOUT (DEFAULT) =====
  scDrawCircuitTraces(ctx, W, H, t);

  ctx.strokeStyle = t.border;
  ctx.lineWidth = 3;
  scRoundRect(ctx, 26, 26, W - 52, H - 52, 24);
  ctx.stroke();

  // Top Header: Logo + Verified Pill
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

  // Left: Learner Name & Rank Title
  ctx.fillStyle = t.accent;
  ctx.font = "bold 17px monospace";
  ctx.fillText("ELECTRONICS & PROGRAMMING LAB SCORECARD", 64, 178);

  const modernNameSize = scFitText(ctx, userName, 740, 56, "700", "'Space Grotesk', sans-serif");
  ctx.fillStyle = t.text;
  ctx.font = `700 ${modernNameSize}px 'Space Grotesk', sans-serif`;
  ctx.fillText(userName, 64, 244);

  const uGrad = ctx.createLinearGradient(64, 0, 320, 0);
  uGrad.addColorStop(0, t.accent);
  uGrad.addColorStop(1, t.accent2);
  ctx.fillStyle = uGrad;
  ctx.fillRect(64, 264, 190, 5);

  ctx.fillStyle = t.muted;
  ctx.font = "600 24px sans-serif";
  ctx.fillText(`Rank: ${rankTitle}`, 64, 306);

  // Unlocked Badges Row (up to 3)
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

  // Right: Circular Radial Accuracy Gauge
  const gx = W - 210;
  const gy = 258;
  const gr = 104;
  ctx.lineWidth = 18;
  ctx.strokeStyle = t.track;
  ctx.beginPath();
  ctx.arc(gx, gy, gr, 0, Math.PI * 2);
  ctx.stroke();

  if (pct > 0) {
    const ringGrad = ctx.createLinearGradient(gx - gr, gy - gr, gx + gr, gy + gr);
    ringGrad.addColorStop(0, t.accent);
    ringGrad.addColorStop(1, t.accent2);
    ctx.strokeStyle = ringGrad;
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

  // 3 Glass Stat Tiles
  const tiles = [
    { label: "SCORE", val: `${score} / ${total}`, x: 64 },
    { label: "ACCURACY", val: `${pct}%`, x: 432 },
    { label: thirdLabel, val: timeText, x: 800 }
  ];
  tiles.forEach(tile => {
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

  // Footer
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

function pickNextQuestion() {
  state.answered = false;
  state.selectedOption = null;
  document.getElementById("explanationBox").classList.add("hidden");

  // Handle Timed Quiz progression
  if (state.mode === "timed") {
    if (state.quizCurrentNum >= state.quizTotal) {
      finishTimedQuiz();
      return;
    }
    state.quizCurrentNum++;
    document.getElementById("quizProgressText").textContent = `${state.quizCurrentNum} / ${state.quizTotal}`;
    document.getElementById("quizProgressBar").style.width = `${(state.quizCurrentNum / state.quizTotal) * 100}%`;
    document.getElementById("nextQuestionBtn").textContent =
      state.quizCurrentNum === state.quizTotal
        ? state.lang === "bn" ? "ফলাফল দেখুন (Scorecard) 🏆" : "Finish & View Scorecard 🏆"
        : state.lang === "bn" ? "পরবর্তী প্রশ্ন →" : "Next Quiz Question →";

    // Mix curated + dynamic in Timed Quiz
    if (state.quizCurrentNum % 3 === 0) {
      state.currentQuestion = generateDynamicQuestion("all");
    } else {
      let unseen = QUESTION_BANK.filter(q => !state.quizUsedIds.includes(q.id));
      if (unseen.length === 0) unseen = [...QUESTION_BANK];
      const pick = shuffleArray(unseen)[0];
      state.quizUsedIds.push(pick.id);
      state.currentQuestion = pick;
    }
    state.currentBankInfo = {
      en: `Timed Challenge: Question ${state.quizCurrentNum} of ${state.quizTotal}`,
      bn: `টাইমড চ্যালেঞ্জ: ১০টির মধ্যে ${state.quizCurrentNum} নম্বর প্রশ্ন`
    };
    renderQuestion();
    return;
  }

  // Practice Mode
  if (state.filter === "dynamic" || Math.random() < 0.25) {
    state.currentQuestion = generateDynamicQuestion(state.filter);
    state.currentBankInfo = {
      en: "Dynamic Concept Engine (Infinite engineering & code challenges)",
      bn: "ডাইনামিক কনসেপ্ট ইঞ্জিন (অসীম ইঞ্জিনিয়ারিং ও কোড চ্যালেঞ্জ)"
    };
    renderQuestion();
    return;
  }

  let pool = QUESTION_BANK.filter(q =>
    state.filter === "all" ? true : q.category === state.filter
  );

  let unseen = pool.filter(q => !state.solvedIds.includes(q.id));
  if (unseen.length === 0) {
    const poolIds = pool.map(q => q.id);
    state.solvedIds = state.solvedIds.filter(id => !poolIds.includes(id));
    saveProgress();
    unseen = [...pool];
  }

  const selected = shuffleArray(unseen)[0];
  state.currentQuestion = selected;

  const remaining = unseen.length - 1;
  state.currentBankInfo = {
    en: `Question Bank: ${pool.length} questions (${remaining} unseen left)`,
    bn: `প্রশ্নব্যাংক: মোট ${pool.length}টি প্রশ্ন (আরও ${remaining}টি নতুন প্রশ্ন বাকি)`
  };
  renderQuestion();
}

function renderQuestion() {
  const q = state.currentQuestion;
  if (!q) return;
  const lang = state.lang;

  const authorBadge = q.submittedBy ? ` • BY ${q.submittedBy.toUpperCase()}` : "";
  document.getElementById("qBadge").textContent = `${q.id.toUpperCase()} // ${q.category.toUpperCase()}${authorBadge}`;
  document.getElementById("qDifficulty").textContent = (q.difficulty && (q.difficulty[lang] || q.difficulty.en)) || "CHALLENGE";
  document.getElementById("qText").textContent = q.question[lang] || q.question.en;
  document.getElementById("bankInfo").textContent = state.currentBankInfo[lang];

  const codeBox = document.getElementById("qCodeBox");
  const codeEl = document.getElementById("qCode");
  if (q.code && q.code.trim() !== "") {
    codeEl.innerHTML = q.code;
    codeBox.classList.remove("hidden");
  } else {
    codeBox.classList.add("hidden");
  }

  const optionsGrid = document.getElementById("optionsGrid");
  optionsGrid.innerHTML = "";
  const letters = ["A", "B", "C", "D"];
  const opts = q.options[lang] || q.options.en;

  opts.forEach((optText, idx) => {
    const btn = document.createElement("button");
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

  // Optional YouTube Video Explanation Button
  const videoWrap = document.getElementById("videoExplainWrap");
  const videoLink = document.getElementById("videoExplainLink");
  if (q.youtubeUrl && q.youtubeUrl.trim().startsWith("http")) {
    videoLink.href = q.youtubeUrl.trim();
    videoWrap.classList.remove("hidden");
  } else {
    videoWrap.classList.add("hidden");
  }

  if (state.answered) {
    const isCorrect = state.selectedOption === q.answer;
    const expStatus = document.getElementById("expStatus");
    expStatus.textContent = isCorrect
      ? lang === "bn" ? "✓ সঠিক উত্তর!" : "✓ CORRECT"
      : lang === "bn" ? "✕ ভুল উত্তর" : "✕ INCORRECT";
    expStatus.style.color = isCorrect ? "var(--success)" : "var(--danger)";
    document.getElementById("expText").textContent = q.explanation[lang] || q.explanation.en;
    document.getElementById("explanationBox").classList.remove("hidden");
  }
}

function handleAnswer(selectedIndex, clickedBtn) {
  if (state.answered) return;
  state.answered = true;
  state.selectedOption = selectedIndex;

  const q = state.currentQuestion;
  const lang = state.lang;
  const allButtons = document.querySelectorAll(".option-btn");
  allButtons.forEach(b => (b.disabled = true));

  const isCorrect = selectedIndex === q.answer;
  allButtons[q.answer].classList.add("correct");

  const expStatus = document.getElementById("expStatus");
  if (isCorrect) {
    state.correctCount++;
    state.streak++;
    if (state.streak > state.maxStreak) state.maxStreak = state.streak;
    if (state.mode === "timed") state.quizCorrectNum++;
    expStatus.textContent = lang === "bn" ? "✓ সঠিক উত্তর!" : "✓ CORRECT";
    expStatus.style.color = "var(--success)";
  } else {
    clickedBtn.classList.add("wrong");
    state.streak = 0;
    expStatus.textContent = lang === "bn" ? "✕ ভুল উত্তর" : "✕ INCORRECT";
    expStatus.style.color = "var(--danger)";
  }

  state.solvedCount++;
  if (!q.id.startsWith("dyn_") && !state.solvedIds.includes(q.id)) {
    state.solvedIds.push(q.id);
  }

  saveProgress();
  updateStatsUI();

  if (window.CholoBackend && window.CholoBackend.syncScoreToCloud) {
    window.CholoBackend.syncScoreToCloud(state.correctCount, state.solvedCount, getUnlockedBadges());
  }

  document.getElementById("expText").textContent = q.explanation[lang] || q.explanation.en;
  document.getElementById("explanationBox").classList.remove("hidden");
}

// ==========================================
// 5. DROPDOWN CALCULATOR SWITCHER + SAFE CUSTOM FORMULA ENGINE
// ==========================================
function switchCalculatorPanel(calcId) {
  document.querySelectorAll(".calc-panel").forEach(panel => {
    panel.classList.toggle("hidden", panel.dataset.calcId !== calcId);
  });
}

// Safe Recursive-Descent Math Evaluator (No eval() used!)
function evaluateMathFormula(expr, vars) {
  const scope = {
    PI: Math.PI,
    E: Math.E,
    ...vars
  };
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
      const exp = parsePower();
      return Math.pow(base, exp);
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

    // Number (supports scientific notation like 1e-6)
    const numMatch = str.slice(pos).match(/^[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/);
    if (numMatch) {
      pos += numMatch[0].length;
      return parseFloat(numMatch[0]);
    }

    // Identifier (function or variable)
    const idMatch = str.slice(pos).match(/^[a-zA-Z_][a-zA-Z0-9_]*/);
    if (idMatch) {
      const name = idMatch[0];
      pos += name.length;
      if (str[pos] === "(") {
        pos++;
        const args = [];
        if (str[pos] !== ")") {
          args.push(parseExpression());
          while (str[pos] === ",") {
            pos++;
            args.push(parseExpression());
          }
        }
        if (str[pos] === ")") pos++;
        const fns = {
          sqrt: x => Math.sqrt(x),
          pow: (x, y) => Math.pow(x, y),
          sin: x => Math.sin(x),
          cos: x => Math.cos(x),
          tan: x => Math.tan(x),
          log10: x => Math.log10(x),
          log: x => Math.log(x),
          abs: x => Math.abs(x),
          round: x => Math.round(x),
          min: (x, y) => Math.min(x, y),
          max: (x, y) => Math.max(x, y)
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

  // Remove old dynamic panels if refreshed
  document.querySelectorAll(".custom-cloud-calc-panel").forEach(el => el.remove());

  customCalcs.forEach(c => {
    const calcId = `custom_calc_${c.id}`;
    const opt = document.createElement("option");
    opt.value = calcId;
    opt.textContent = `🔧 ${c.titleEn}`;
    optgroup.appendChild(opt);

    const inputs = Array.isArray(c.inputs) ? c.inputs : [];
    const inputCols = inputs
      .map(
        (inp, idx) => `
        <div class="input-row">
          <label>${inp.labelEn} (${inp.symbol})</label>
          <input type="number" id="${calcId}_in_${idx}" value="${inp.defaultVal ?? ""}" step="any" />
        </div>
      `
      )
      .join("");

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

    document.getElementById(`${calcId}_btn`).addEventListener("click", () => {
      const vars = {};
      inputs.forEach((inp, idx) => {
        vars[inp.symbol] = parseFloat(document.getElementById(`${calcId}_in_${idx}`).value);
      });
      const val = evaluateMathFormula(c.formula, vars);
      const outEl = document.getElementById(`${calcId}_res`);
      if (isNaN(val) || !isFinite(val)) {
        outEl.textContent = "Invalid input values or division by zero.";
      } else {
        outEl.textContent = `${c.outputLabel || "Result"}: ${val.toFixed(4)} ${c.outputUnit || ""}`;
      }
    });
  });
};

// ==========================================
// 6. VISUAL RESISTOR COLOR CODE CALCULATOR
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
  if (!b1) return;

  RESISTOR_COLORS.forEach((c, idx) => {
    if (c.digit !== undefined) {
      if (c.digit > 0) b1.add(new Option(`${c.digit} - ${c.name}`, idx));
      b2.add(new Option(`${c.digit} - ${c.name}`, idx));
      b3.add(new Option(`${c.digit} - ${c.name}`, idx));
    }
    if (c.mult !== undefined) {
      mul.add(new Option(`×${formatOhms(c.mult).replace(" Ω", "")} - ${c.name}`, idx));
    }
    if (c.tol !== undefined) {
      tol.add(new Option(`±${c.tol}% - ${c.name}`, idx));
    }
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
      document.getElementById("band3Wrap").classList.toggle("hidden", !is5Band);
      document.getElementById("svgBand3").classList.toggle("hidden", !is5Band);
      updateResistorVisual();
    });
  });

  updateResistorVisual();
}

function updateResistorVisual() {
  const c1 = RESISTOR_COLORS[Number(document.getElementById("resBand1").value)];
  const c2 = RESISTOR_COLORS[Number(document.getElementById("resBand2").value)];
  const c3 = RESISTOR_COLORS[Number(document.getElementById("resBand3").value)];
  const cMul = RESISTOR_COLORS[Number(document.getElementById("resBandMul").value)];
  const cTol = RESISTOR_COLORS[Number(document.getElementById("resBandTol").value)];

  document.getElementById("svgBand1").setAttribute("fill", c1.hex);
  document.getElementById("svgBand2").setAttribute("fill", c2.hex);
  document.getElementById("svgBand3").setAttribute("fill", c3.hex);
  document.getElementById("svgBandMul").setAttribute("fill", cMul.hex);
  document.getElementById("svgBandTol").setAttribute("fill", cTol.hex);

  const significant =
    state.resistorBands === 5
      ? c1.digit * 100 + c2.digit * 10 + c3.digit
      : c1.digit * 10 + c2.digit;

  const ohms = significant * cMul.mult;
  const tolPct = cTol.tol;
  document.getElementById("resColorValue").textContent = `${formatOhms(ohms)} ±${tolPct}%`;
  document.getElementById("resColorRange").textContent = `Range: ${formatOhms(ohms * (1 - tolPct / 100))} – ${formatOhms(ohms * (1 + tolPct / 100))}`;
}

// ==========================================
// 7. BUILT-IN CALCULATOR FUNCTIONS
// ==========================================
function clearInputs(ids, resultId) {
  ids.forEach(id => (document.getElementById(id).value = ""));
  document.getElementById(resultId).textContent = "Cleared. Enter new values.";
}

function calcOhmsLaw() {
  const v = parseFloat(document.getElementById("ohmV").value);
  const i = parseFloat(document.getElementById("ohmI").value);
  const r = parseFloat(document.getElementById("ohmR").value);
  const out = document.getElementById("ohmResult");
  if (!isNaN(v) && !isNaN(i) && i !== 0) {
    out.textContent = `R = ${(v / i).toFixed(2)} Ω | Power P = ${(v * i).toFixed(2)} W`;
  } else if (!isNaN(v) && !isNaN(r) && r !== 0) {
    const calcI = v / r;
    out.textContent = `I = ${calcI.toFixed(4)} A (${(calcI * 1000).toFixed(1)} mA) | P = ${(v * calcI).toFixed(2)} W`;
  } else if (!isNaN(i) && !isNaN(r)) {
    const calcV = i * r;
    out.textContent = `V = ${calcV.toFixed(2)} V | Power P = ${(calcV * i).toFixed(2)} W`;
  } else {
    out.textContent = "Please enter any 2 valid non-zero values.";
  }
}

function calcLedResistor() {
  const vs = parseFloat(document.getElementById("ledVs").value);
  const vf = parseFloat(document.getElementById("ledVf").value);
  const ifMa = parseFloat(document.getElementById("ledIf").value);
  const out = document.getElementById("ledResult");
  if (isNaN(vs) || isNaN(vf) || isNaN(ifMa) || ifMa <= 0 || vs <= vf) {
    out.textContent = "Ensure Vs > Vf and If > 0 mA.";
    return;
  }
  const rExact = (vs - vf) / (ifMa / 1000);
  const standardE24 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82, 100, 120, 150, 180, 220, 270, 330, 390, 470, 560, 680, 820, 1000, 1500, 2200, 3300, 4700, 10000];
  const nearest = standardE24.find(val => val >= rExact) || Math.ceil(rExact);
  out.textContent = `Exact: ${rExact.toFixed(1)} Ω → Use ${nearest} Ω (${((vs - vf) * ifMa).toFixed(0)} mW)`;
}

function calcVoltageDivider() {
  const vin = parseFloat(document.getElementById("vdVin").value);
  const r1 = parseFloat(document.getElementById("vdR1").value);
  const r2 = parseFloat(document.getElementById("vdR2").value);
  const out = document.getElementById("vdResult");
  if (isNaN(vin) || isNaN(r1) || isNaN(r2) || r1 + r2 <= 0) {
    out.textContent = "Enter valid positive resistor values.";
    return;
  }
  out.textContent = `Vout = ${((vin * r2) / (r1 + r2)).toFixed(2)} V | Current = ${((vin / (r1 + r2)) * 1000).toFixed(2)} mA`;
}

function calcResistorNetwork() {
  const values = document.getElementById("resList").value.split(",").map(s => parseFloat(s.trim())).filter(n => !isNaN(n) && n > 0);
  const out = document.getElementById("resNetResult");
  if (values.length < 2) {
    out.textContent = "Enter at least 2 positive numbers separated by commas.";
    return;
  }
  const series = values.reduce((a, b) => a + b, 0);
  const parallel = 1 / values.reduce((a, b) => a + 1 / b, 0);
  out.textContent = `Series: ${series.toFixed(2)} Ω | Parallel: ${parallel.toFixed(2)} Ω`;
}

function calc555Timer() {
  const r1 = parseFloat(document.getElementById("t555R1").value) * 1000;
  const r2 = parseFloat(document.getElementById("t555R2").value) * 1000;
  const c = parseFloat(document.getElementById("t555C").value) * 1e-6;
  const out = document.getElementById("t555Result");
  if (isNaN(r1) || isNaN(r2) || isNaN(c) || r1 <= 0 || r2 <= 0 || c <= 0) {
    out.textContent = "Enter positive values for R1, R2, and C.";
    return;
  }
  out.textContent = `Freq: ${(1.44 / ((r1 + 2 * r2) * c)).toFixed(2)} Hz | Duty Cycle: ${(((r1 + r2) / (r1 + 2 * r2)) * 100).toFixed(2)}%`;
}

function calcTransformer() {
  const vp = parseFloat(document.getElementById("trVp").value);
  const vs = parseFloat(document.getElementById("trVs").value);
  const is = parseFloat(document.getElementById("trIs").value);
  const out = document.getElementById("trResult");
  if (isNaN(vp) || isNaN(vs) || isNaN(is) || vp <= 0 || vs <= 0 || is < 0) {
    out.textContent = "Enter valid positive voltages and current.";
    return;
  }
  out.textContent = `Ratio: ${(vp / vs).toFixed(2)}:1 | Ip: ${((vs * is) / vp).toFixed(3)} A | Power: ${(vs * is).toFixed(1)} VA`;
}

function calcBatteryBackup() {
  const v = parseFloat(document.getElementById("batV").value);
  const ah = parseFloat(document.getElementById("batAh").value);
  const loadW = parseFloat(document.getElementById("batLoad").value);
  const out = document.getElementById("batResult");
  if (isNaN(v) || isNaN(ah) || isNaN(loadW) || v <= 0 || ah <= 0 || loadW <= 0) {
    out.textContent = "Enter valid positive Voltage, Ah, and Load Watts.";
    return;
  }
  const hours = (v * ah * 0.85) / loadW;
  const wholeHrs = Math.floor(hours);
  const mins = Math.round((hours - wholeHrs) * 60);
  out.textContent = `Backup: ${hours.toFixed(2)} hrs (${wholeHrs}h ${mins}m) | Draw: ${(loadW / (v * 0.85)).toFixed(2)} A`;
}

function calcCapacitorRC() {
  const vs = parseFloat(document.getElementById("capVs").value);
  const rOhm = parseFloat(document.getElementById("capR").value) * 1000;
  const cFarad = parseFloat(document.getElementById("capC").value) * 1e-6;
  const out = document.getElementById("capResult");
  if (isNaN(vs) || isNaN(rOhm) || isNaN(cFarad) || rOhm <= 0 || cFarad <= 0) {
    out.textContent = "Enter valid positive values for R and C.";
    return;
  }
  const tauSec = rOhm * cFarad;
  const fullSec = tauSec * 5;
  const energyMj = 0.5 * cFarad * vs * vs * 1000;
  out.textContent = `τ = ${tauSec < 1 ? (tauSec * 1000).toFixed(1) + " ms" : tauSec.toFixed(2) + " s"} | Full (5τ) = ${fullSec < 1 ? (fullSec * 1000).toFixed(1) + " ms" : fullSec.toFixed(2) + " s"} | ${energyMj.toFixed(2)} mJ`;
}

function applyRegPreset() {
  const [r1, r2] = document.getElementById("regPreset").value.split(",");
  document.getElementById("regR1").value = r1;
  document.getElementById("regR2").value = r2;
  calcRegulator();
}

function calcRegulator() {
  const vin = parseFloat(document.getElementById("regVin").value);
  const r1 = parseFloat(document.getElementById("regR1").value);
  const r2 = parseFloat(document.getElementById("regR2").value);
  const iload = parseFloat(document.getElementById("regIload").value);
  const out = document.getElementById("regResult");
  if (isNaN(vin) || isNaN(r1) || isNaN(r2) || isNaN(iload) || r1 <= 0 || r2 < 0 || iload < 0) {
    out.textContent = "Enter valid positive values.";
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
// 8. DROPDOWN PINOUTS & CODE TEMPLATES (BUILT-IN + CLOUD)
// ==========================================
const BOARD_DATA = {
  uno: {
    name: "Arduino UNO (ATmega328P)",
    specs: {
      en: "MCU: <strong>ATmega328P (16 MHz)</strong> • Logic: <strong>5V</strong> • Max Pin Current: <strong>20 mA</strong> • Flash: <strong>32 KB</strong>",
      bn: "চিপ: <strong>ATmega328P (16 MHz)</strong> • লজিক: <strong>5V</strong> • সর্বোচ্চ পিন কারেন্ট: <strong>20 mA</strong> • ফ্ল্যাশ: <strong>32 KB</strong>"
    },
    rows: [
      { bus: "I2C (OLED, MPU6050)", pins: "A4 (SDA), A5 (SCL)", noteEn: "Requires 4.7kΩ pull-ups if module lacks them", noteBn: "মডিউলে না থাকলে 4.7kΩ Pull-up রেজিস্টর লাগে" },
      { bus: "SPI (SD Card, NRF24)", pins: "D11 (MOSI), D12 (MISO), D13 (SCK), D10 (SS)", noteEn: "D13 is connected to the built-in LED", noteBn: "D13 পিনটি অনবোর্ড LED-এর সাথে যুক্ত থাকে" },
      { bus: "UART Serial", pins: "D0 (RX), D1 (TX)", noteEn: "Shared with USB; disconnect during code upload", noteBn: "USB-এর সাথে শেয়ার করা; কোড আপলোডের সময় খুলে রাখুন" },
      { bus: "PWM (~ Analog Out)", pins: "D3, D5, D6, D9, D10, D11", noteEn: "8-bit PWM (0–255) for motor speed & LED dimming", noteBn: "8-বিট PWM (0–255), মোটর স্পিড ও LED কন্ট্রোলের জন্য" },
      { bus: "ADC (Analog In)", pins: "A0 – A5 (10-bit: 0–1023)", noteEn: "0–5V range; ~4.88 mV resolution per step", noteBn: "0–5V ইনপুট রেঞ্জ; প্রতি ধাপে ~4.88 mV সূক্ষ্মতা" },
      { bus: "External Interrupts", pins: "D2 (INT0), D3 (INT1)", noteEn: "Best for rotary encoders & IR speed sensors", noteBn: "রোটারি এনকোডার ও স্পিড সেন্সরের জন্য সেরা পিন" }
    ]
  },
  nano: {
    name: "Arduino Nano (ATmega328P)",
    specs: {
      en: "MCU: <strong>ATmega328P (16 MHz)</strong> • Logic: <strong>5V</strong> • Breadboard Friendly • Extra Analog: <strong>A6, A7 (Input Only)</strong>",
      bn: "চিপ: <strong>ATmega328P (16 MHz)</strong> • লজিক: <strong>5V</strong> • ব্রেডবোর্ড ফ্রেন্ডলি • অতিরিক্ত অ্যানালগ: <strong>A6, A7 (শুধু ইনপুট)</strong>"
    },
    rows: [
      { bus: "I2C (OLED, RTC)", pins: "A4 (SDA), A5 (SCL)", noteEn: "Same hardware I2C pins as Arduino UNO", noteBn: "Arduino UNO-এর মতোই A4 এবং A5 পিন" },
      { bus: "SPI Bus", pins: "D11 (MOSI), D12 (MISO), D13 (SCK), D10 (CS)", noteEn: "High-speed bus for TFT displays & RF modules", noteBn: "TFT ডিসপ্লে ও RF মডিউলের জন্য হাই-স্পিড বাস" },
      { bus: "ADC (Analog In)", pins: "A0 – A7 (8 Channels)", noteEn: "A6 & A7 CANNOT be used as digitalWrite() pins!", noteBn: "সতর্কতা: A6 ও A7 পিনে digitalWrite() কাজ করে না!" },
      { bus: "Power Pins", pins: "VIN (7–12V), 5V, 3.3V", noteEn: "3.3V pin supplies ~50mA max from USB chip", noteBn: "3.3V পিনে সর্বোচ্চ ~50mA পাওয়া যায়" }
    ]
  },
  esp32: {
    name: "ESP32 DevKit V1 (Wi-Fi + BT)",
    specs: {
      en: "MCU: <strong>Dual-Core 240 MHz</strong> • Logic: <strong>3.3V ONLY (Not 5V Tolerant!)</strong> • Wi-Fi + BT • <strong>12-bit ADC</strong>",
      bn: "চিপ: <strong>ডুয়াল-কোর 240 MHz</strong> • লজিক: <strong>শুধুমাত্র 3.3V (5V দেবেন না!)</strong> • Wi-Fi + BT • <strong>12-বিট ADC</strong>"
    },
    rows: [
      { bus: "Default I2C", pins: "GPIO 21 (SDA), GPIO 22 (SCL)", noteEn: "Can be remapped via Wire.begin(SDA, SCL)", noteBn: "Wire.begin(SDA, SCL) দিয়ে যেকোনো পিনে সেট করা যায়" },
      { bus: "VSPI (SPI)", pins: "GPIO 23 (MOSI), 19 (MISO), 18 (SCK), 5 (CS)", noteEn: "Fast hardware SPI up to 40+ MHz", noteBn: "খুবই দ্রুতগতির হার্ডওয়্যার SPI বাস" },
      { bus: "UART2 Serial", pins: "GPIO 16 (RX2), GPIO 17 (TX2)", noteEn: "Best for GPS / GSM modules without blocking USB", noteBn: "GPS বা GSM মডিউলের জন্য সেরা পিন" },
      { bus: "ADC1 (Safe with Wi-Fi)", pins: "GPIO 32, 33, 34, 35, 36, 39", noteEn: "ADC2 pins fail when Wi-Fi is ON; always prefer ADC1!", noteBn: "Wi-Fi চালু থাকলে ADC2 কাজ করে না; সবসময় ADC1 ব্যবহার করুন!" },
      { bus: "Input-Only Pins", pins: "GPIO 34, 35, 36 (VP), 39 (VN)", noteEn: "No internal pull-up/pull-down resistors on these 4 pins", noteBn: "এই ৪টি পিনে ভেতরে Pull-up/Pull-down রেজিস্টর নেই" }
    ]
  }
};

const CODE_TEMPLATES = [
  {
    id: "tpl_millis",
    langTag: "C++ // ARDUINO & ESP32",
    title: "Non-Blocking Timer (millis)",
    note: "Blink LEDs or read sensors on schedule without freezing your loop with delay().",
    code: `const int LED_PIN = 2;\nunsigned long prevMillis = 0;\nconst unsigned long interval = 500; // 500ms\n\nvoid setup() {\n  pinMode(LED_PIN, OUTPUT);\n}\n\nvoid loop() {\n  unsigned long now = millis();\n  if (now - prevMillis >= interval) {\n    prevMillis = now;\n    digitalWrite(LED_PIN, !digitalRead(LED_PIN));\n  }\n}`
  },
  {
    id: "tpl_i2c",
    langTag: "C++ // I2C DIAGNOSTIC",
    title: "I2C Device Address Scanner",
    note: "Find the exact hex address (e.g., 0x3C for OLED or 0x68 for MPU6050) on your I2C bus.",
    code: `#include <Wire.h>\n\nvoid setup() {\n  Wire.begin();\n  Serial.begin(115200);\n  Serial.println("Scanning I2C bus...");\n  for (byte addr = 1; addr < 127; addr++) {\n    Wire.beginTransmission(addr);\n    if (Wire.endTransmission() == 0) {\n      Serial.print("Found device at 0x");\n      Serial.println(addr, HEX);\n    }\n  }\n}\n\nvoid loop() {}`
  },
  {
    id: "tpl_adc",
    langTag: "C++ // ADC SENSOR",
    title: "Accurate ADC Voltage Reader",
    note: "Convert raw analogRead() counts into real voltage (use 3.3 & 4095.0 for ESP32).",
    code: `const int SENSOR_PIN = A0;\n\nvoid setup() {\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  int raw = analogRead(SENSOR_PIN);\n  float voltage = (raw / 1023.0) * 5.0;\n  Serial.print("Voltage: ");\n  Serial.print(voltage, 2);\n  Serial.println(" V");\n  delay(250);\n}`
  },
  {
    id: "tpl_pyserial",
    langTag: "PYTHON // SERIAL MONITOR",
    title: "Read Arduino Serial Data in Python",
    note: "Requires 'pip install pyserial'. Reads live sensor values from Arduino USB port.",
    code: `import serial, time\n\nser = serial.Serial("COM3", 9600, timeout=1)\ntime.sleep(2)  # Wait for Arduino reset\n\nwhile True:\n    line = ser.readline().decode("utf-8", errors="ignore").strip()\n    if line:\n        print(f"Sensor Data: {line}")`
  }
];

function populateBoardDropdown() {
  const sel = document.getElementById("boardSelect");
  if (!sel) return;
  const currentVal = sel.value || "uno";
  sel.innerHTML = "";
  Object.keys(BOARD_DATA).forEach(key => {
    sel.add(new Option(BOARD_DATA[key].name, key));
  });
  sel.value = BOARD_DATA[currentVal] ? currentVal : "uno";
  renderSelectedBoard();
}

function renderSelectedBoard() {
  const key = document.getElementById("boardSelect").value;
  const board = BOARD_DATA[key];
  if (!board) return;
  const lang = state.lang;

  document.getElementById("boardSpecBox").innerHTML = board.specs[lang] || board.specs.en;
  document.getElementById("boardPinTableBody").innerHTML = (board.rows || [])
    .map(
      r => `
      <tr>
        <td><strong>${r.bus}</strong></td>
        <td class="mono accent">${r.pins}</td>
        <td>${lang === "bn" ? (r.noteBn || r.noteEn) : r.noteEn}</td>
      </tr>
    `
    )
    .join("");
}

function populateSnippetDropdown() {
  const sel = document.getElementById("snippetSelect");
  if (!sel) return;
  const currentVal = sel.value || CODE_TEMPLATES[0].id;
  sel.innerHTML = "";
  CODE_TEMPLATES.forEach(tpl => {
    sel.add(new Option(`${tpl.title} (${tpl.langTag.split("//")[0].trim()})`, tpl.id));
  });
  sel.value = CODE_TEMPLATES.some(t => t.id === currentVal) ? currentVal : CODE_TEMPLATES[0].id;
  renderSelectedSnippet();
}

function renderSelectedSnippet() {
  const id = document.getElementById("snippetSelect").value;
  const tpl = CODE_TEMPLATES.find(t => t.id === id) || CODE_TEMPLATES[0];
  document.getElementById("snippetLangTag").textContent = tpl.langTag;
  document.getElementById("snippetTitle").textContent = tpl.title;
  document.getElementById("snippetNote").textContent = tpl.note || "";
  document.getElementById("activeSnippetCode").textContent = tpl.code;
}

window.registerCloudBoards = cloudBoards => {
  if (!Array.isArray(cloudBoards)) return;
  cloudBoards.forEach(b => {
    if (b && b.id && b.name) {
      BOARD_DATA[`cloud_${b.id}`] = {
        name: b.name,
        specs: { en: b.specs || "", bn: b.specs || "" },
        rows: Array.isArray(b.rows) ? b.rows : []
      };
    }
  });
  populateBoardDropdown();
};

window.registerCloudSnippets = cloudSnippets => {
  if (!Array.isArray(cloudSnippets)) return;
  cloudSnippets.forEach(s => {
    const id = `cloud_snip_${s.id}`;
    if (!CODE_TEMPLATES.some(t => t.id === id)) {
      CODE_TEMPLATES.push({
        id,
        langTag: s.langTag || "CODE // TEMPLATE",
        title: s.title,
        note: s.note || "",
        code: s.code || ""
      });
    }
  });
  populateSnippetDropdown();
};

// ==========================================
// 9. PWA INSTALL & SCROLL REVEAL & EVENT LISTENERS
// ==========================================
let deferredInstallPrompt = null;

window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  deferredInstallPrompt = e;
  document.getElementById("installAppBtn")?.classList.remove("hidden");
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

document.addEventListener("DOMContentLoaded", () => {
  loadProgress();
  pickNextQuestion();
  initResistorDecoder();
  populateBoardDropdown();
  populateSnippetDropdown();

  // Scroll Reveal Observer
  const revealObserver = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
        }
      });
    },
    { threshold: 0.08 }
  );
  document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

  // PWA Install Button
  document.getElementById("installAppBtn")?.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === "accepted") {
      document.getElementById("installAppBtn").classList.add("hidden");
    }
    deferredInstallPrompt = null;
  });

  // Calculator Dropdown
  document.getElementById("calculatorSelect").addEventListener("change", e => {
    switchCalculatorPanel(e.target.value);
  });

  // Board & Code Dropdowns
  document.getElementById("boardSelect").addEventListener("change", renderSelectedBoard);
  document.getElementById("snippetSelect").addEventListener("change", renderSelectedSnippet);

  // Copy Selected Code Snippet
  document.getElementById("copySnippetBtn").addEventListener("click", async () => {
    const codeText = document.getElementById("activeSnippetCode").textContent;
    try {
      await navigator.clipboard.writeText(codeText);
      showToast(state.lang === "bn" ? "✓ কোড ক্লিপবোর্ডে কপি হয়েছে!" : "✓ Code copied to clipboard!", "success");
    } catch (err) {
      showToast("Copy failed. Please copy manually.");
    }
  });

  // Timed Quiz & Mode Buttons
  document.getElementById("modePracticeBtn").addEventListener("click", () => exitTimedQuiz(false));
  document.getElementById("modeTimedBtn").addEventListener("click", startTimedQuiz);
  document.getElementById("heroTimedBtn").addEventListener("click", startTimedQuiz);
  document.getElementById("quitTimedBtn").addEventListener("click", () => exitTimedQuiz(false));

  // Scorecard Modal Buttons
  document.getElementById("closeScorecardBtn").addEventListener("click", () => {
    document.getElementById("scorecardModal").classList.add("hidden");
  });
  document.getElementById("playAgainTimedBtn").addEventListener("click", () => {
    document.getElementById("scorecardModal").classList.add("hidden");
    startTimedQuiz();
  });
  document.getElementById("downloadScorecardBtn").addEventListener("click", () => {
    const canvas = document.getElementById("scCanvas");
    const link = document.createElement("a");
    link.download = `CholoBiddut_Scorecard_${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast("Scorecard PNG downloaded!", "success");
  });
  document.getElementById("shareScorecardBtn").addEventListener("click", async () => {
    const shareText = `I scored ${state.quizCorrectNum}/10 on Cholo Biddut Engineering Lab! Test your Electronics & Coding skills: https://cholobiddut.github.io/cholo-biddut-lab/`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Cholo Biddut Lab Scorecard", text: shareText });
        return;
      } catch (e) {}
    }
    await navigator.clipboard.writeText(shareText);
    showToast("Result summary copied! Paste it on Facebook.", "success");
  });

  // Community Question Submission Modal
  document.getElementById("openSubmitQBtn").addEventListener("click", () => {
    document.getElementById("submitQModal").classList.remove("hidden");
  });
  document.getElementById("closeSubmitQBtn").addEventListener("click", () => {
    document.getElementById("submitQModal").classList.add("hidden");
  });

  // Filter Pills
  document.querySelectorAll(".filter-pill").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-pill").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.filter = btn.dataset.filter;
      state.recentDynamicIndices = [];
      pickNextQuestion();
    });
  });

  document.getElementById("nextQuestionBtn").addEventListener("click", pickNextQuestion);

  document.getElementById("resetProgressBtn").addEventListener("click", () => {
    state.solvedIds = [];
    state.solvedCount = 0;
    state.correctCount = 0;
    state.streak = 0;
    state.recentDynamicIndices = [];
    saveProgress();
    updateStatsUI();
    pickNextQuestion();
    showToast("Practice progress reset.");
  });

  // Mobile Menu
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileNav = document.getElementById("mobileNav");
  const menuIcon = document.getElementById("menuIcon");
  mobileMenuBtn.addEventListener("click", () => {
    const isHidden = mobileNav.classList.toggle("hidden");
    menuIcon.textContent = isHidden ? "☰" : "✕";
    mobileMenuBtn.setAttribute("aria-expanded", String(!isHidden));
  });
  document.querySelectorAll(".mobile-link").forEach(link => {
    link.addEventListener("click", () => {
      mobileNav.classList.add("hidden");
      menuIcon.textContent = "☰";
      mobileMenuBtn.setAttribute("aria-expanded", "false");
    });
  });

  // Theme Toggle
  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");
  themeToggle.addEventListener("click", () => {
    const html = document.documentElement;
    const isDark = html.getAttribute("data-theme") === "dark";
    html.setAttribute("data-theme", isDark ? "light" : "dark");
    themeIcon.textContent = isDark ? "☾" : "☀";
  });

  // Language Toggle
  const langToggle = document.getElementById("langToggle");
  langToggle.addEventListener("click", () => {
    state.lang = state.lang === "en" ? "bn" : "en";
    langToggle.textContent = state.lang === "en" ? "🌐 বাংলা" : "🌐 EN";
    document.querySelectorAll("[data-en]").forEach(el => {
      el.textContent = el.getAttribute(`data-${state.lang}`);
    });
    renderQuestion();
    renderSelectedBoard();
  });
});


// ==========================================
// 10. MOBILE BOTTOM NAV, SCROLL-SPY & ACCOUNT SHEET
// ==========================================
window.getCholoLang = () => state.lang;

let scrollSpyLockUntil = 0;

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
  const sections = ["home", "qa-arena", "calculators", "cheatsheet"];
  let current = "home";
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.42) {
      current = id;
    }
  });
  setActiveBottomTab(current);
}

document.addEventListener("DOMContentLoaded", () => {
  // Bottom Nav Button Clicks
  document.querySelectorAll("#mobileBottomNav .bn-item").forEach(btn => {
    btn.addEventListener("click", () => {
      if (btn.dataset.action === "account") {
        openAccountSheet();
        return;
      }
      const targetId = btn.dataset.target;
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;

      closeAccountSheet();
      setActiveBottomTab(targetId);
      scrollSpyLockUntil = Date.now() + 750;
      targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  // Account Sheet Close Listeners
  document.getElementById("closeAccountSheetBtn")?.addEventListener("click", closeAccountSheet);
  document.getElementById("accountSheetBackdrop")?.addEventListener("click", e => {
    if (e.target.id === "accountSheetBackdrop") closeAccountSheet();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeAccountSheet();
  });

  // Smooth Scroll-Spy for Bottom Nav
  let ticking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (Date.now() < scrollSpyLockUntil || ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const sheetOpen = document.getElementById("accountSheetBackdrop")?.classList.contains("open");
        if (!sheetOpen) updateScrollSpyFallback();
        ticking = false;
      });
    },
    { passive: true }
  );

  // Sync Account Sheet & Mobile Auth labels when Language toggles
  document.getElementById("langToggle")?.addEventListener("click", () => {
    window.CholoBackend?.refreshAuthUI?.();
  });
});


// ==========================================
// 11. SCORECARD STUDIO CONTROLS, SCROLL GUARD & MOBILE POLISH
// ==========================================
window.addEventListener("beforeinstallprompt", () => {
  document.getElementById("mobileInstallAppBtn")?.classList.remove("hidden");
});

document.addEventListener("DOMContentLoaded", () => {
  // Mobile Drawer Install App button
  document.getElementById("mobileInstallAppBtn")?.addEventListener("click", async () => {
    if (typeof deferredInstallPrompt === "undefined" || !deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === "accepted") {
      document.getElementById("mobileInstallAppBtn")?.classList.add("hidden");
      document.getElementById("installAppBtn")?.classList.add("hidden");
    }
    deferredInstallPrompt = null;
  });

  // All extra "Submit Question" callout buttons open the same submission modal
  document.querySelectorAll("[data-open-submit-q]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.getElementById("submitQModal")?.classList.remove("hidden");
    });
  });

  // Open Scorecard Studio anytime with Overall Practice Progress
  document.getElementById("openProgressScorecardBtn")?.addEventListener("click", () => {
    const total = Math.max(1, state.solvedCount || 10);
    generateScorecardCanvas(state.correctCount, state.solvedCount > 0 ? total : 10, -1);
    document.getElementById("scorecardModal")?.classList.remove("hidden");
  });

  // Live Scorecard Color Theme Swatches
  document.querySelectorAll("#scThemePicker .sc-swatch").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#scThemePicker .sc-swatch").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      scState.theme = btn.dataset.scTheme;
      drawProScorecard();
    });
  });

  // Live Scorecard Layout Selector
  document.querySelectorAll("#scLayoutPicker .sc-layout-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#scLayoutPicker .sc-layout-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      scState.layout = btn.dataset.scLayout;
      drawProScorecard();
    });
  });

  // Live Custom Name on Scorecard
  document.getElementById("scCustomName")?.addEventListener("input", () => {
    drawProScorecard();
  });

  // Smooth Scroll Stabilizer: Keep #qaCard top neatly visible ONLY if scrolled past
  document.getElementById("nextQuestionBtn")?.addEventListener("click", () => {
    setTimeout(() => {
      const qaCard = document.getElementById("qaCard");
      if (!qaCard) return;
      const nav = document.querySelector(".navbar");
      const navH = nav ? nav.offsetHeight : 76;
      const rect = qaCard.getBoundingClientRect();
      if (rect.top < navH + 4 || rect.top > window.innerHeight * 0.7) {
        const y = Math.max(0, window.scrollY + rect.top - navH - 12);
        window.scrollTo({ top: y, behavior: "smooth" });
      }
    }, 45);
  });

  // Smooth Scroll Stabilizer: Keep Calculator panel neatly framed when switching dropdown
  document.getElementById("calculatorSelect")?.addEventListener("change", () => {
    setTimeout(() => {
      const wrap = document.getElementById("calculatorPanels");
      if (!wrap) return;
      const nav = document.querySelector(".navbar");
      const navH = nav ? nav.offsetHeight : 76;
      const rect = wrap.getBoundingClientRect();
      if (rect.top < navH + 4) {
        const y = Math.max(0, window.scrollY + rect.top - navH - 12);
        window.scrollTo({ top: y, behavior: "smooth" });
      }
    }, 45);
  });
});


// ==========================================
// 12. COMPACT Q&A AUTO-LAYOUT & PRO CUSTOM DROPDOWNS
// ==========================================
const CB_CALC_META = {
  "resistor-color": { icon: "🎨", title: "Resistor Color Code", sub: "4 & 5 Band Visual Decoder" },
  "ohms-law": { icon: "⚡", title: "Ohm's Law & Power", sub: "V = I × R  •  P = V × I" },
  "led-resistor": { icon: "💡", title: "LED Resistor Calculator", sub: "R = (Vs − Vf) / If  •  E24" },
  "voltage-divider": { icon: "📉", title: "Voltage Divider", sub: "Vout = Vin × R2 / (R1 + R2)" },
  "resistor-network": { icon: "🔗", title: "Series & Parallel", sub: "Equivalent Rs & Rp Network" },
  "timer-555": { icon: "⏱", title: "IC 555 Astable Timer", sub: "Frequency & PWM Duty Cycle" },
  "transformer": { icon: "🔌", title: "Transformer & AC Power", sub: "Turns Ratio • Ip • VA Rating" },
  "battery-backup": { icon: "🔋", title: "Battery Backup & Load", sub: "IPS / UPS / Li-ion Runtime" },
  "capacitor-rc": { icon: "⚡", title: "Capacitor RC Timing", sub: "τ = R×C • Full (5τ) • Energy" },
  "regulator-lm317": { icon: "🌡", title: "LM317 / 7805 Regulator", sub: "Vout & Heatsink Heat Loss" }
};

const CB_ENHANCED_SELECTS = [
  { id: "calculatorSelect", title: "Select Calculator", compact: false, showSearch: true },
  { id: "boardSelect", title: "Select Microcontroller", compact: false, showSearch: false },
  { id: "snippetSelect", title: "Select Code Template", compact: false, showSearch: true },
  { id: "resBand1", title: "Band 1 (1st Digit)", compact: true, showSearch: false },
  { id: "resBand2", title: "Band 2 (2nd Digit)", compact: true, showSearch: false },
  { id: "resBand3", title: "Band 3 (3rd Digit)", compact: true, showSearch: false },
  { id: "resBandMul", title: "Multiplier Band", compact: true, showSearch: false },
  { id: "resBandTol", title: "Tolerance Band", compact: true, showSearch: false },
  { id: "ledPreset", title: "LED Color Preset", compact: true, showSearch: false },
  { id: "regPreset", title: "Voltage Preset", compact: true, showSearch: false }
];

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

function cbParseOptionDisplay(selectEl, opt) {
  if (selectEl.id === "calculatorSelect" && CB_CALC_META[opt.value]) {
    return { ...CB_CALC_META[opt.value], swatch: null };
  }

  // Resistor color swatch support
  if (selectEl.id.startsWith("resBand") && typeof RESISTOR_COLORS !== "undefined") {
    const colorObj = RESISTOR_COLORS[Number(opt.value)];
    if (colorObj) {
      return {
        icon: null,
        swatch: colorObj.hex,
        title: (opt.textContent || "").trim(),
        sub: ""
      };
    }
  }

  let raw = (opt.textContent || "").trim();
  let icon = selectEl.id === "boardSelect" ? "🎛" : selectEl.id === "snippetSelect" ? "💻" : "⚙️";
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

  // Portal appended directly to body so transforms/overflow never clip it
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
      if (changed) {
        selectEl.dispatchEvent(new Event("change", { bubbles: true }));
      }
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
        opts.forEach(o => {
          listEl.appendChild(renderOptionRow(selectEl, o));
          matchCount++;
        });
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
      empty.textContent = "No matching options found.";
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

    setTimeout(() => {
      listEl.querySelector(".cb-select-opt.active")?.scrollIntoView({ block: "nearest" });
    }, 30);
  }

  document.getElementById("cbPanelCloseBtn")?.addEventListener("click", closeMenu);
  overlay.addEventListener("click", e => {
    if (e.target === overlay) closeMenu();
  });
  searchInput.addEventListener("input", () => {
    if (activeCtx) renderList(activeCtx, searchInput.value);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && activeCtx) closeMenu();
  });
  window.addEventListener("resize", () => {
    if (activeCtx && overlay.classList.contains("desktop-mode")) closeMenu();
  });

  // Enhance every configured select element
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
    syncTrigger();

    trigger.addEventListener("click", () => {
      if (activeCtx === ctx) closeMenu();
      else openMenu(ctx);
    });

    selectEl.addEventListener("change", syncTrigger);

    // Auto-sync when Admin cloud items or JS dynamically rebuild options
    const mo = new MutationObserver(() => {
      syncTrigger();
      if (activeCtx === ctx) renderList(ctx, searchInput.value);
    });
    mo.observe(selectEl, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  // Initial compact checks + MutationObservers for dynamically loaded questions
  cbCleanBadgeTimestamp();
  cbUpdateOptionsGridDensity();

  const optGrid = document.getElementById("optionsGrid");
  if (optGrid) {
    new MutationObserver(cbUpdateOptionsGridDensity).observe(optGrid, { childList: true });
  }

  const badgeEl = document.getElementById("qBadge");
  if (badgeEl) {
    new MutationObserver(cbCleanBadgeTimestamp).observe(badgeEl, { childList: true, characterData: true, subtree: true });
  }

  // Defer slightly so built-in options (Resistor, Boards, Snippets) are populated first
  setTimeout(initCholoCustomSelects, 0);
});
