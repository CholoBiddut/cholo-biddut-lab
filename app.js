// ==========================================
// 1. STATE & STORAGE (Bilingual + Non-repeating)
// ==========================================
const STORAGE_KEY = "cholo_biddut_progress_v2";

let state = {
  filter: "all",
  solvedIds: [],
  solvedCount: 0,
  correctCount: 0,
  streak: 0,
  currentQuestion: null,
  currentBankInfo: { en: "Bank status: ready", bn: "ব্যাংক স্ট্যাটাস: প্রস্তুত" },
  selectedOption: null,
  answered: false,
  lang: "en"
};

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved) {
      state.solvedIds = saved.solvedIds || [];
      state.solvedCount = saved.solvedCount || 0;
      state.correctCount = saved.correctCount || 0;
      state.streak = saved.streak || 0;
    }
  } catch (e) {
    console.warn("Storage unavailable:", e);
  }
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
        streak: state.streak
      })
    );
  } catch (e) {}
}

function updateStatsUI() {
  document.getElementById("statSolved").textContent = state.solvedCount;
  document.getElementById("statCorrect").textContent = state.correctCount;
  document.getElementById("statStreak").textContent = state.streak;
}

// ==========================================
// 2. INFINITE BILINGUAL DYNAMIC GENERATOR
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

function generateDynamicQuestion(preferredCategory = "all") {
  const elGenerators = [
    // Dynamic Electronics 1: Ohm's Law Current
    () => {
      const rOptions = [10, 20, 25, 50, 100, 200, 250, 500];
      const R = rOptions[randInt(0, rOptions.length - 1)];
      const I_mA = randInt(2, 40) * 10;
      const V = ((I_mA / 1000) * R).toFixed(2);
      const correctStr = `${I_mA} mA`;
      const opts = shuffleArray([
        correctStr,
        `${I_mA * 2} mA`,
        `${Math.max(5, Math.round(I_mA / 2))} mA`,
        `${I_mA + 50} mA`
      ]);
      return {
        id: "dyn_el_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "DYNAMIC ELECTRONICS", bn: "ডাইনামিক ইলেকট্রনিক্স" },
        question: {
          en: `A ${R} Ω resistor is connected across a ${V} V DC supply. How much current flows through the resistor?`,
          bn: `একটি ${R} Ω রেজিস্টরকে ${V} V ডিসি সাপ্লাইয়ের সাথে যুক্ত করলে এর ভেতর দিয়ে কত কারেন্ট প্রবাহিত হবে?`
        },
        code: "",
        options: { en: opts, bn: opts },
        answer: opts.indexOf(correctStr),
        explanation: {
          en: `By Ohm's Law: I = V / R = ${V} V / ${R} Ω = ${(I_mA / 1000).toFixed(3)} A = ${I_mA} mA.`,
          bn: `ওহমের সূত্র অনুযায়ী: I = V / R = ${V} V / ${R} Ω = ${(I_mA / 1000).toFixed(3)} A = ${I_mA} mA।`
        }
      };
    },

    // Dynamic Electronics 2: Voltage Divider
    () => {
      const Vin = [5, 9, 12, 15, 24][randInt(0, 4)];
      const R1 = [1, 2, 3, 4][randInt(0, 3)];
      const R2 = [1, 2, 3, 4][randInt(0, 3)];
      const Vout = ((Vin * R2) / (R1 + R2)).toFixed(2);
      const correctStr = `${Vout} V`;
      const wrong1 = ((Vin * R1) / (R1 + R2)).toFixed(2) + " V";
      const wrong2 = (Vin / 2).toFixed(2) + " V";
      const wrong3 = (Vin * 0.75).toFixed(2) + " V";
      const uniqueWrong = [...new Set([wrong1, wrong2, wrong3])].filter(x => x !== correctStr);
      while (uniqueWrong.length < 3) {
        uniqueWrong.push((parseFloat(Vout) + uniqueWrong.length + 1.1).toFixed(2) + " V");
      }
      const opts = shuffleArray([correctStr, ...uniqueWrong.slice(0, 3)]);
      return {
        id: "dyn_el_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "DYNAMIC ELECTRONICS", bn: "ডাইনামিক ইলেকট্রনিক্স" },
        question: {
          en: `In a voltage divider with Vin = ${Vin} V, R1 = ${R1} kΩ, and R2 = ${R2} kΩ, what is the output voltage across R2?`,
          bn: `একটি ভোল্টেজ ডিভাইডার সার্কিটে Vin = ${Vin} V, R1 = ${R1} kΩ এবং R2 = ${R2} kΩ হলে R2-এর আড়াআড়িতে আউটপুট ভোল্টেজ (Vout) কত হবে?`
        },
        code: "",
        options: { en: opts, bn: opts },
        answer: opts.indexOf(correctStr),
        explanation: {
          en: `Vout = Vin × [R2 / (R1 + R2)] = ${Vin} × [${R2} / (${R1} + ${R2})] = ${Vout} V.`,
          bn: `সূত্র: Vout = Vin × [R2 / (R1 + R2)] = ${Vin} × [${R2} / (${R1} + ${R2})] = ${Vout} V।`
        }
      };
    }
  ];

  const cppGenerators = [
    // Dynamic C++ Loop Output
    () => {
      const start = randInt(1, 3);
      const end = randInt(5, 8);
      const step = randInt(1, 2);
      let total = 0;
      for (let i = start; i < end; i += step) {
        total += i;
      }
      const correctStr = `${total}`;
      const opts = shuffleArray([
        `${total}`,
        `${total + end}`,
        `${Math.max(1, total - start)}`,
        `${total + step + 2}`
      ]);
      return {
        id: "dyn_cpp_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "DYNAMIC C++", bn: "ডাইনামিক C++" },
        question: {
          en: "Predict the exact output printed by this C++ snippet:",
          bn: "নিচের C++ কোডটি রান করলে আউটপুটে কত প্রিন্ট হবে?"
        },
        code: `int total = 0;\nfor (int i = ${start}; i &lt; ${end}; i += ${step}) {\n    total += i;\n}\ncout &lt;&lt; total;`,
        options: { en: opts, bn: opts },
        answer: opts.indexOf(correctStr),
        explanation: {
          en: `The loop starts at i = ${start}, increments by ${step} while i < ${end}, and adds each value of i into 'total', giving ${total}.`,
          bn: `লুপটি i = ${start} থেকে শুরু হয়ে i < ${end} পর্যন্ত প্রতিবার ${step} করে বাড়ে এবং total-এর সাথে যোগ হয়ে ফলাফল ${total} দেয়।`
        }
      };
    }
  ];

  const pyGenerators = [
    // Dynamic Python Loop & Modulo
    () => {
      const limit = randInt(5, 9);
      const mult = randInt(2, 4);
      let ans = 0;
      for (let n = 1; n <= limit; n++) {
        if (n % 2 === 0) ans += n * mult;
      }
      const correctStr = `${ans}`;
      const opts = shuffleArray([
        `${ans}`,
        `${ans + mult}`,
        `${Math.max(2, ans - mult * 2)}`,
        `${limit * mult}`
      ]);
      return {
        id: "dyn_py_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "DYNAMIC PYTHON", bn: "ডাইনামিক PYTHON" },
        question: {
          en: "What will be the output of this Python code?",
          bn: "নিচের Python কোডটির আউটপুট কত হবে?"
        },
        code: `ans = 0\nfor n in range(1, ${limit + 1}):\n    if n % 2 == 0:\n        ans += n * ${mult}\nprint(ans)`,
        options: { en: opts, bn: opts },
        answer: opts.indexOf(correctStr),
        explanation: {
          en: `The loop checks numbers from 1 to ${limit}. For each even number (n % 2 == 0), it adds (n × ${mult}) to 'ans', resulting in ${ans}.`,
          bn: `লুপটি 1 থেকে ${limit} পর্যন্ত প্রতিটি জোড় সংখ্যাকে (n % 2 == 0) ${mult} দিয়ে গুণ করে ans-এর সাথে যোগ করে, যার মোট মান ${ans}।`
        }
      };
    }
  ];

  let pool = [...elGenerators, ...cppGenerators, ...pyGenerators];
  if (preferredCategory === "electronics") pool = elGenerators;
  else if (preferredCategory === "cpp") pool = cppGenerators;
  else if (preferredCategory === "python") pool = pyGenerators;

  const chosen = pool[randInt(0, pool.length - 1)];
  return chosen();
}

// ==========================================
// 3. QUESTION SELECTION & BILINGUAL RENDERING
// ==========================================
function pickNextQuestion() {
  state.answered = false;
  state.selectedOption = null;
  document.getElementById("explanationBox").classList.add("hidden");

  // Trigger dynamic question on Dynamic tab OR 30% chance in other tabs
  if (state.filter === "dynamic" || Math.random() < 0.3) {
    const dynQ = generateDynamicQuestion(state.filter);
    state.currentQuestion = dynQ;
    state.currentBankInfo = {
      en: "Infinite Generator Active (Brand-new problem)",
      bn: "অসীম জেনারেটর চালু (সম্পূর্ণ নতুন অঙ্ক/কোড)"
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

  const shuffled = shuffleArray(unseen);
  const selected = shuffled[0];
  state.currentQuestion = selected;

  const remaining = unseen.length - 1;
  state.currentBankInfo = {
    en: `Curated Bank: ${pool.length} questions (${remaining} unseen left in cycle)`,
    bn: `প্রশ্নব্যাংক: মোট ${pool.length}টি প্রশ্ন (এই সাইকেলে আরও ${remaining}টি নতুন প্রশ্ন বাকি)`
  };
  renderQuestion();
}

function renderQuestion() {
  const q = state.currentQuestion;
  if (!q) return;
  const lang = state.lang;

  document.getElementById("qBadge").textContent = `${q.id.toUpperCase()} // ${q.category.toUpperCase()}`;
  document.getElementById("qDifficulty").textContent = q.difficulty[lang] || q.difficulty.en;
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

  document.getElementById("expText").textContent = q.explanation[lang] || q.explanation.en;
  document.getElementById("explanationBox").classList.remove("hidden");
}

// ==========================================
// 4. ELECTRICAL & ELECTRONICS CALCULATORS
// ==========================================
function clearInputs(ids, resultId) {
  ids.forEach(id => (document.getElementById(id).value = ""));
  document.getElementById(resultId).textContent =
    state.lang === "bn" ? "মুছে ফেলা হয়েছে। নতুন মান দিন।" : "Cleared. Enter new values.";
}

function calcOhmsLaw() {
  const v = parseFloat(document.getElementById("ohmV").value);
  const i = parseFloat(document.getElementById("ohmI").value);
  const r = parseFloat(document.getElementById("ohmR").value);
  const out = document.getElementById("ohmResult");

  const hasV = !isNaN(v);
  const hasI = !isNaN(i);
  const hasR = !isNaN(r);

  if (hasV && hasI && i !== 0) {
    const calcR = v / i;
    const p = v * i;
    out.textContent = `R = ${calcR.toFixed(2)} Ω | Power P = ${p.toFixed(2)} W`;
  } else if (hasV && hasR && r !== 0) {
    const calcI = v / r;
    const p = v * calcI;
    out.textContent = `I = ${calcI.toFixed(4)} A (${(calcI * 1000).toFixed(1)} mA) | P = ${p.toFixed(2)} W`;
  } else if (hasI && hasR) {
    const calcV = i * r;
    const p = calcV * i;
    out.textContent = `V = ${calcV.toFixed(2)} V | Power P = ${p.toFixed(2)} W`;
  } else {
    out.textContent =
      state.lang === "bn"
        ? "যেকোনো ২টি সঠিক মান ইনপুট দিন।"
        : "Please enter any 2 valid non-zero values.";
  }
}

function calcLedResistor() {
  const vs = parseFloat(document.getElementById("ledVs").value);
  const vf = parseFloat(document.getElementById("ledVf").value);
  const ifMa = parseFloat(document.getElementById("ledIf").value);
  const out = document.getElementById("ledResult");

  if (isNaN(vs) || isNaN(vf) || isNaN(ifMa) || ifMa <= 0) {
    out.textContent = "Enter valid voltage and current (> 0 mA).";
    return;
  }
  if (vs <= vf) {
    out.textContent =
      state.lang === "bn"
        ? "সাপ্লাই ভোল্টেজ Vs অবশ্যই LED Vf-এর চেয়ে বেশি হতে হবে!"
        : "Supply voltage Vs must be greater than LED Vf!";
    return;
  }

  const rExact = (vs - vf) / (ifMa / 1000);
  const standardE24 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82, 100, 120, 150, 180, 220, 270, 330, 390, 470, 560, 680, 820, 1000, 1500, 2200, 3300, 4700, 10000];
  const nearest = standardE24.find(val => val >= rExact) || Math.ceil(rExact);
  const powerMw = (vs - vf) * ifMa;

  out.textContent = `Exact: ${rExact.toFixed(1)} Ω → Use ${nearest} Ω (${powerMw.toFixed(0)} mW)`;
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
  const vout = (vin * r2) / (r1 + r2);
  const currentMa = (vin / (r1 + r2)) * 1000;
  out.textContent = `Vout = ${vout.toFixed(2)} V | Current = ${currentMa.toFixed(2)} mA`;
}

function calcResistorNetwork() {
  const raw = document.getElementById("resList").value;
  const out = document.getElementById("resNetResult");
  const values = raw
    .split(",")
    .map(s => parseFloat(s.trim()))
    .filter(n => !isNaN(n) && n > 0);

  if (values.length < 2) {
    out.textContent = "Enter at least 2 positive numbers separated by commas.";
    return;
  }
  const series = values.reduce((acc, v) => acc + v, 0);
  const invSum = values.reduce((acc, v) => acc + 1 / v, 0);
  const parallel = 1 / invSum;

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
  const freq = 1.44 / ((r1 + 2 * r2) * c);
  const duty = ((r1 + r2) / (r1 + 2 * r2)) * 100;
  out.textContent = `Freq: ${freq.toFixed(2)} Hz | Duty Cycle: ${duty.toFixed(2)}%`;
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
  const ratio = vp / vs;
  const ip = (vs * is) / vp;
  const va = vs * is;
  out.textContent = `Ratio: ${ratio.toFixed(2)}:1 | Ip: ${ip.toFixed(3)} A | Power: ${va.toFixed(1)} VA`;
}

// ==========================================
// 5. EVENT LISTENERS (Filters, Mobile Menu, Theme, Language)
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  loadProgress();
  pickNextQuestion();

  // Filter buttons
  document.querySelectorAll(".filter-pill").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-pill").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.filter = btn.dataset.filter;
      pickNextQuestion();
    });
  });

  // Next Question button
  document.getElementById("nextQuestionBtn").addEventListener("click", pickNextQuestion);

  // Reset Progress button
  document.getElementById("resetProgressBtn").addEventListener("click", () => {
    state.solvedIds = [];
    state.solvedCount = 0;
    state.correctCount = 0;
    state.streak = 0;
    saveProgress();
    updateStatsUI();
    pickNextQuestion();
  });

  // Mobile Menu Drawer Toggle
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileNav = document.getElementById("mobileNav");
  const menuIcon = document.getElementById("menuIcon");

  mobileMenuBtn.addEventListener("click", () => {
    const isHidden = mobileNav.classList.toggle("hidden");
    menuIcon.textContent = isHidden ? "☰" : "✕";
    mobileMenuBtn.setAttribute("aria-expanded", String(!isHidden));
  });

  // Close mobile drawer when any mobile link is clicked
  document.querySelectorAll(".mobile-link").forEach(link => {
    link.addEventListener("click", () => {
      mobileNav.classList.add("hidden");
      menuIcon.textContent = "☰";
      mobileMenuBtn.setAttribute("aria-expanded", "false");
    });
  });

  // Dark / Light Theme toggle
  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");
  themeToggle.addEventListener("click", () => {
    const html = document.documentElement;
    const isDark = html.getAttribute("data-theme") === "dark";
    html.setAttribute("data-theme", isDark ? "light" : "dark");
    themeIcon.textContent = isDark ? "☾" : "☀";
  });

  // English / বাংলা Language toggle (Translates UI + Current Question)
  const langToggle = document.getElementById("langToggle");
  langToggle.addEventListener("click", () => {
    state.lang = state.lang === "en" ? "bn" : "en";
    langToggle.textContent = state.lang === "en" ? "🌐 বাংলা" : "🌐 EN";

    document.querySelectorAll("[data-en]").forEach(el => {
      el.textContent = el.getAttribute(`data-${state.lang}`);
    });

    // Re-render current question immediately in the selected language
    renderQuestion();
  });
});
