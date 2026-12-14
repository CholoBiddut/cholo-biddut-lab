// ==========================================
// 1. STATE & STORAGE (Non-repeating Q&A)
// ==========================================
const STORAGE_KEY = "cholo_biddut_progress_v1";

let state = {
  filter: "all",
  solvedIds: [],
  solvedCount: 0,
  correctCount: 0,
  streak: 0,
  currentQuestion: null,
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
// 2. INFINITE DYNAMIC QUESTION GENERATOR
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

function generateDynamicQuestion() {
  const generators = [
    // Dynamic 1: Ohm's Law Current Problem
    () => {
      const rOptions = [10, 20, 25, 50, 100, 200, 250, 500];
      const R = rOptions[randInt(0, rOptions.length - 1)];
      const I_mA = randInt(2, 40) * 10; // 20mA to 400mA
      const V = ((I_mA / 1000) * R).toFixed(2);
      const correctStr = `${I_mA} mA`;
      const distractors = [
        `${I_mA * 2} mA`,
        `${Math.max(5, Math.round(I_mA / 2))} mA`,
        `${(I_mA + 50)} mA`
      ];
      const opts = shuffleArray([correctStr, ...distractors]);
      return {
        id: "dyn_" + Date.now(),
        category: "dynamic",
        difficulty: "DYNAMIC MATH",
        question: `A ${R} Ω resistor is connected across a ${V} V DC supply. How much current flows through the resistor?`,
        code: "",
        options: opts,
        answer: opts.indexOf(correctStr),
        explanation: `By Ohm's Law: I = V / R = ${V} V / ${R} Ω = ${(I_mA / 1000).toFixed(3)} A = ${I_mA} mA.`
      };
    },

    // Dynamic 2: Voltage Divider Problem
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
      while (uniqueWrong.length < 3) uniqueWrong.push((parseFloat(Vout) + uniqueWrong.length + 1.1).toFixed(2) + " V");
      const opts = shuffleArray([correctStr, ...uniqueWrong.slice(0, 3)]);
      return {
        id: "dyn_" + Date.now(),
        category: "dynamic",
        difficulty: "DYNAMIC MATH",
        question: `In a voltage divider with Vin = ${Vin} V, R1 = ${R1} kΩ, and R2 = ${R2} kΩ, what is the output voltage across R2?`,
        code: "",
        options: opts,
        answer: opts.indexOf(correctStr),
        explanation: `Vout = Vin × [R2 / (R1 + R2)] = ${Vin} × [${R2} / (${R1} + ${R2})] = ${Vout} V.`
      };
    },

    // Dynamic 3: C/C++ Loop Output Problem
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
        id: "dyn_" + Date.now(),
        category: "dynamic",
        difficulty: "DYNAMIC C++",
        question: "Predict the exact output printed by this C++ snippet:",
        code: `int total = 0;\nfor (int i = ${start}; i &lt; ${end}; i += ${step}) {\n    total += i;\n}\ncout &lt;&lt; total;`,
        options: opts,
        answer: opts.indexOf(correctStr),
        explanation: `The loop starts at i = ${start}, increments by ${step} while i < ${end}, and adds each value of i into 'total', resulting in ${total}.`
      };
    },

    // Dynamic 4: C/C++ Bitwise & Modulo Problem
    () => {
      const a = randInt(6, 15);
      const mask = [1, 3, 7][randInt(0, 2)];
      const res = a & mask;
      const correctStr = `${res}`;
      const opts = shuffleArray([
        `${res}`,
        `${a | mask}`,
        `${a ^ mask}`,
        `${res + 2}`
      ]);
      return {
        id: "dyn_" + Date.now(),
        category: "dynamic",
        difficulty: "DYNAMIC C",
        question: "What is the result of this bitwise AND (&) operation in C?",
        code: `int a = ${a};\nint result = a &amp; ${mask};\nprintf("%d", result);`,
        options: opts,
        answer: opts.indexOf(correctStr),
        explanation: `Bitwise AND (&) keeps only the bits that are 1 in both numbers: ${a} (${a.toString(2)}) & ${mask} (${mask.toString(2)}) = ${res} (${res.toString(2)}).`
      };
    }
  ];

  const chosen = generators[randInt(0, generators.length - 1)];
  return chosen();
}

// ==========================================
// 3. QUESTION SELECTION & RENDERING
// ==========================================
function pickNextQuestion() {
  state.answered = false;
  document.getElementById("explanationBox").classList.add("hidden");

  // If user selected Dynamic filter OR 35% chance on "all" filter
  if (state.filter === "dynamic" || (state.filter === "all" && Math.random() < 0.35)) {
    const dynQ = generateDynamicQuestion();
    state.currentQuestion = dynQ;
    renderQuestion(dynQ, "Infinite Generator Active (Brand-new problem)");
    return;
  }

  let pool = QUESTION_BANK.filter(q =>
    state.filter === "all" ? true : q.category === state.filter
  );

  let unseen = pool.filter(q => !state.solvedIds.includes(q.id));

  // If all questions in this category were solved, recycle the category pool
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
  renderQuestion(
    selected,
    `Curated Bank: ${pool.length} questions (${remaining} unseen left in cycle)`
  );
}

function renderQuestion(q, bankStatusText) {
  document.getElementById("qBadge").textContent = `${q.id.toUpperCase()} // ${q.category.toUpperCase()}`;
  document.getElementById("qDifficulty").textContent = q.difficulty;
  document.getElementById("qText").textContent = q.question;
  document.getElementById("bankInfo").textContent = bankStatusText;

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

  q.options.forEach((optText, idx) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.innerHTML = `<span class="opt-key">${letters[idx]}.</span><span>${optText}</span>`;
    btn.onclick = () => handleAnswer(idx, btn);
    optionsGrid.appendChild(btn);
  });
}

function handleAnswer(selectedIndex, clickedBtn) {
  if (state.answered) return;
  state.answered = true;

  const q = state.currentQuestion;
  const allButtons = document.querySelectorAll(".option-btn");
  allButtons.forEach(b => (b.disabled = true));

  const isCorrect = selectedIndex === q.answer;
  allButtons[q.answer].classList.add("correct");

  const expStatus = document.getElementById("expStatus");
  if (isCorrect) {
    state.correctCount++;
    state.streak++;
    expStatus.textContent = "✓ CORRECT";
    expStatus.style.color = "var(--success)";
  } else {
    clickedBtn.classList.add("wrong");
    state.streak = 0;
    expStatus.textContent = "✕ INCORRECT";
    expStatus.style.color = "var(--danger)";
  }

  state.solvedCount++;
  if (!q.id.startsWith("dyn_") && !state.solvedIds.includes(q.id)) {
    state.solvedIds.push(q.id);
  }

  saveProgress();
  updateStatsUI();

  document.getElementById("expText").textContent = q.explanation;
  document.getElementById("explanationBox").classList.remove("hidden");
}

// ==========================================
// 4. ELECTRICAL & ELECTRONICS CALCULATORS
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
    out.textContent = "Please enter any 2 valid non-zero values.";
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
    out.textContent = "Supply voltage Vs must be greater than LED Vf!";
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
// 5. EVENT LISTENERS (Filters, Theme, Language)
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

  // Dark / Light Theme toggle
  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");
  themeToggle.addEventListener("click", () => {
    const html = document.documentElement;
    const isDark = html.getAttribute("data-theme") === "dark";
    html.setAttribute("data-theme", isDark ? "light" : "dark");
    themeIcon.textContent = isDark ? "☾" : "☀";
  });

  // English / বাংলা toggle
  const langToggle = document.getElementById("langToggle");
  langToggle.addEventListener("click", () => {
    state.lang = state.lang === "en" ? "bn" : "en";
    langToggle.textContent = state.lang === "en" ? "বাংলা" : "EN";

    document.querySelectorAll("[data-en]").forEach(el => {
      el.textContent = el.getAttribute(`data-${state.lang}`);
    });
  });
});