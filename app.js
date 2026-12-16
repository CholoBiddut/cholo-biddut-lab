// ==========================================
// 1. STATE & STORAGE (Bilingual + Cloud Sync)
// ==========================================
const STORAGE_KEY = "cholo_biddut_progress_v3";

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
  lang: "en",
  recentDynamicIndices: [],
  resistorBands: 4,
  activeBoard: "uno"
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

// Expose helpers for firebase-backend.js
window.getCholoStats = () => ({
  correct: state.correctCount,
  solved: state.solvedCount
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
// 2. DIVERSE BILINGUAL DYNAMIC GENERATOR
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
          en: `A ${bits}-bit ADC divides ${vref}V into ${levels - 1} steps (0 to ${levels - 1}). Voltage = (${adcVal} / ${levels - 1}) × ${vref}V = ${measuredV}V.`,
          bn: `একটি ${bits}-বিট ADC মোট ${vref}V-কে ${levels - 1} ভাগে ভাগ করে। সূত্র: ভোল্টেজ = (${adcVal} / ${levels - 1}) × ${vref}V = ${measuredV}V।`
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
          en: `An N-Channel MOSFET with Rds(on) = ${rds_mOhm} mΩ (${rds} Ω) carries a continuous motor current of ${current} A. How much heat power (I² × Rds) does the MOSFET dissipate?`,
          bn: `একটি N-Channel MOSFET-এর অন-রেজিস্ট্যান্স Rds(on) = ${rds_mOhm} mΩ (${rds} Ω) এবং এর ভেতর দিয়ে ${current} A মোটর কারেন্ট প্রবাহিত হচ্ছে। MOSFET-টিতে কত ওয়াট তাপ (I² × Rds) উৎপন্ন হবে?`
        },
        code: "",
        options: { en: opts, bn: opts },
        answer: opts.indexOf(correctStr),
        explanation: {
          en: `MOSFET conduction heat loss is P = I² × Rds(on) = ${current}² × ${rds} = ${lossW} W. Anything above ~1.5W in a TO-220 package requires a heatsink to prevent thermal burnout.`,
          bn: `MOSFET-এ তাপ অপচয়ের সূত্র P = I² × Rds(on) = ${current}² × ${rds} = ${lossW} W। সাধারণ TO-220 প্যাকেজে 1.5W-এর বেশি তাপ উৎপন্ন হলে হিটসিঙ্ক লাগানো জরুরি, নতুবা MOSFET পুড়ে যাবে।`
        }
      };
    },
    () => {
      const R_k = [10, 22, 47, 100][randInt(0, 3)];
      const C_uF = [1, 2, 5, 10][randInt(0, 3)];
      const tau_ms = R_k * C_uF;
      const correctStr = `${tau_ms} ms`;
      const opts = uniqueOptions(correctStr, [
        `${tau_ms * 5} ms`,
        `${(tau_ms / 10).toFixed(1)} ms`,
        `${R_k + C_uF} ms`
      ]);
      return {
        id: "dyn_el_rc_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "RC TIMING", bn: "RC টাইমিং" },
        question: {
          en: `In a hardware push-button debounce circuit, a ${R_k} kΩ resistor charges a ${C_uF} μF capacitor. What is the RC time constant (τ = R × C) to reach ~63.2% voltage?`,
          bn: `একটি হার্ডওয়্যার বাটন ডিবাউন্স সার্কিটে ${R_k} kΩ রেজিস্টরের মাধ্যমে একটি ${C_uF} μF ক্যাপাসিটর চার্জ হচ্ছে। ৬৩.২% ভোল্টেজে পৌঁছাতে RC টাইম কনস্ট্যান্ট (τ = R × C) কত হবে?`
        },
        code: "",
        options: { en: opts, bn: opts },
        answer: opts.indexOf(correctStr),
        explanation: {
          en: `Time constant τ = R × C = (${R_k} × 10³ Ω) × (${C_uF} × 10⁻⁶ F) = ${tau_ms} ms. Without an RC filter or software debounce, mechanical switch bounce causes multiple false triggers.`,
          bn: `টাইম কনস্ট্যান্ট τ = R × C = (${R_k} × 10³ Ω) × (${C_uF} × 10⁻⁶ F) = ${tau_ms} ms। ডিবাউন্স সার্কিট বা কোড না থাকলে বাটন একবার চাপলে মেকানিক্যাল স্প্রিংয়ের কম্পনে মাইক্রোকন্ট্রোলার একাধিকবার সিগন্যাল রিড করে।`
        }
      };
    },
    () => {
      const cap = [1000, 1500, 2000, 2500, 3000][randInt(0, 4)];
      const load = [50, 100, 200, 250, 500][randInt(0, 4)];
      const hours = (cap / load).toFixed(1);
      const correctStr = `${hours} hours`;
      const opts = uniqueOptions(correctStr, [
        `${(hours * 2).toFixed(1)} hours`,
        `${(hours / 2).toFixed(1)} hours`,
        `${(cap / 1000).toFixed(1)} hours`
      ]);
      return {
        id: "dyn_el_bat_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "POWER BUDGET", bn: "পাওয়ার বাজেট" },
        question: {
          en: `An ESP32 IoT node draws an average current of ${load} mA from a ${cap} mAh Li-ion battery. Approximately how long will the battery run (ignoring converter losses)?`,
          bn: `একটি ESP32 প্রজেক্ট ${cap} mAh লিথিয়াম ব্যাটারি থেকে গড়ে ${load} mA কারেন্ট খরচ করে। ব্যাটারিটি আনুমানিক কত ঘণ্টা চলবে?`
        },
        code: "",
        options: { en: opts, bn: opts },
        answer: opts.indexOf(correctStr),
        explanation: {
          en: `Runtime = Battery Capacity (mAh) / Load Current (mA) = ${cap} / ${load} = ${hours} hours. Using Deep Sleep in ESP32 can drop current to ~10 μA and extend battery life to months!`,
          bn: `সূত্র: সময় = ব্যাটারি ক্যাপাসিটি (mAh) / লোড কারেন্ট (mA) = ${cap} / ${load} = ${hours} ঘণ্টা। ESP32-তে Deep Sleep মোড ব্যবহার করলে কারেন্ট খরচ মাইক্রো-অ্যাম্পিয়ারে নেমে আসে এবং ব্যাটারি কয়েক মাস চলে।`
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
      const opts = uniqueOptions(correctStr, [
        `${initial | (1 << bit)}`,
        `${1 << bit}`,
        `${initial - 1}`
      ]);
      return {
        id: "dyn_cpp_bit_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "BITWISE REGISTER", bn: "বিটওয়াইজ রেজিস্টার" },
        question: {
          en: "In embedded C, clearing a specific bit uses 'reg &= ~(1 << bit)'. What decimal value does 'reg' hold after this line runs?",
          bn: "এম্বেডেড C-তে নির্দিষ্ট একটি বিট বন্ধ (0) করতে 'reg &= ~(1 << bit)' লেখা হয়। নিচের কোডটির পর 'reg'-এর দশমিক মান কত হবে?"
        },
        code: `uint8_t reg = 15;      // binary 00001111\nreg &amp;= ~(1 &lt;&lt; ${bit});   // clear bit ${bit}\nprintf("%d", reg);`,
        options: { en: opts, bn: opts },
        answer: opts.indexOf(correctStr),
        explanation: {
          en: `Line-by-line: 'reg' starts at 15 (00001111). '(1 << ${bit})' creates ${1 << bit} (bit ${bit} = 1), '~' inverts it so only bit ${bit} is 0, and '&=' clears bit ${bit} while keeping other bits intact → ${result}.`,
          bn: `লাইন-বাই-লাইন ব্যাখ্যা: 'reg' শুরুতে 15 (বাইনারি 00001111)। '(1 << ${bit})' দিয়ে ${bit} নম্বর বিট চিহ্নিত করে '~' দিয়ে উল্টে দেওয়া হয়েছে, ফলে '&=' অপারেশনে বাকি বিট ঠিক থেকে শুধু ${bit} নম্বর বিট 0 হয়ে মান ${result} হয়।`
        }
      };
    },
    () => {
      const start = randInt(250, 254);
      const add = randInt(4, 9);
      const wrapped = (start + add) % 256;
      const correctStr = `${wrapped}`;
      const opts = uniqueOptions(correctStr, [
        `${start + add}`,
        `255`,
        `0`
      ]);
      return {
        id: "dyn_cpp_ovf_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "INTEGER OVERFLOW", bn: "ইন্টিজার ওভারফ্লো" },
        question: {
          en: "An 8-bit unsigned integer (uint8_t) can only hold values from 0 to 255. What happens when this C++ code overflows past 255?",
          bn: "একটি 8-বিট unsigned integer (uint8_t) সর্বোচ্চ 0 থেকে 255 পর্যন্ত মান রাখতে পারে। নিচের C++ কোডে 255 ছাড়িয়ে গেলে আউটপুট কত হবে?"
        },
        code: `uint8_t pwm = ${start};\npwm = pwm + ${add};\ncout &lt;&lt; (int)pwm;`,
        options: { en: opts, bn: opts },
        answer: opts.indexOf(correctStr),
        explanation: {
          en: `Line-by-line: 'uint8_t' wraps around modulo 256 when exceeding 255. (${start} + ${add}) = ${start + add}, which wraps past 255 → 0 and lands on ${wrapped}.`,
          bn: `লাইন-বাই-লাইন ব্যাখ্যা: 'uint8_t'-এর সর্বোচ্চ সীমা 255। (${start} + ${add}) = ${start + add} হওয়ায় এটি 255 পার হয়ে আবার 0 থেকে গণনা শুরু করে এবং ফলাফল ${wrapped} হয়।`
        }
      };
    },
    () => {
      const base = randInt(2, 5) * 10;
      const step = randInt(1, 3);
      const arr = [base, base + 5, base + 10, base + 15];
      const correctStr = `${arr[step]}`;
      const opts = uniqueOptions(correctStr, [
        `${arr[0] + step}`,
        `${arr[0]}`,
        `${arr[(step + 1) % 4]}`
      ]);
      return {
        id: "dyn_cpp_ptr_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "POINTER ARITHMETIC", bn: "পয়েন্টার লজিক" },
        question: {
          en: "Predict the exact output printed by this C pointer arithmetic snippet:",
          bn: "নিচের C পয়েন্টার অ্যারিথমেটিক কোডটি রান করলে কত প্রিন্ট হবে?"
        },
        code: `int data[] = {${arr.join(", ")}};\nint *ptr = data;\nprintf("%d", *(ptr + ${step}));`,
        options: { en: opts, bn: opts },
        answer: opts.indexOf(correctStr),
        explanation: {
          en: `Line-by-line: Line 2 points 'ptr' to data[0] (${arr[0]}). Line 3 advances 'ptr' by ${step} integer elements to data[${step}] (${arr[step]}) and dereferences it with '*'.`,
          bn: `লাইন-বাই-লাইন ব্যাখ্যা: লাইন ২-এ 'ptr' অ্যারের প্রথম উপাদান (${arr[0]})-কে নির্দেশ করে। লাইন ৩-এ (ptr + ${step}) মেমোরিতে ${step} ঘর এগিয়ে data[${step}] অর্থাৎ ${arr[step]} প্রিন্ট করে।`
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
          en: `Line-by-line: Line 1 defines a 5-element list. In Python, negative indices count from the end (-1 is 'MOSI', -2 is 'SCL', -3 is 'SDA'), so pins[-${negIdx}] returns '${ans}'.`,
          bn: `লাইন-বাই-লাইন ব্যাখ্যা: লাইন ১-এ ৫টি পিনের লিস্ট আছে। Python-এ নেগেটিভ ইনডেক্স শেষ দিক থেকে গণনা করে (-1 মানে শেষ উপাদান), তাই pins[-${negIdx}] থেকে '${ans}' প্রিন্ট হবে।`
        }
      };
    },
    () => {
      const temp = randInt(24, 35);
      const fallback = randInt(50, 70);
      const askMissing = Math.random() < 0.6;
      const ans = askMissing ? `${fallback}` : `${temp}`;
      const opts = uniqueOptions(ans, [`${temp}`, `${fallback}`, "None", "0"]);
      return {
        id: "dyn_py_dict_" + Date.now(),
        category: "dynamic",
        difficulty: { en: "PYTHON DICTIONARY", bn: "PYTHON ডিকশনারি" },
        question: {
          en: "What does this Python dictionary .get() call print?",
          bn: "নিচের Python ডিকশনারি .get() ফাংশনটি আউটপুটে কত প্রিন্ট করবে?"
        },
        code: `reading = {"temp": ${temp}}\nprint(reading.get("${askMissing ? "humidity" : "temp"}", ${fallback}))`,
        options: { en: opts, bn: opts },
        answer: opts.indexOf(ans),
        explanation: {
          en: `Line-by-line: Line 1 stores only the key "temp": ${temp}. Line 2 safely looks up "${askMissing ? "humidity" : "temp"}"; ${askMissing ? `since "humidity" is missing, .get() returns the fallback value ${fallback} without raising KeyError.` : `since "temp" exists, it returns ${temp}.`}`,
          bn: `লাইন-বাই-লাইন ব্যাখ্যা: লাইন ১-এ ডিকশনারিতে শুধু "temp": ${temp} আছে। লাইন ২-এ .get() ব্যবহার করায় কী না থাকলেও প্রোগ্রাম ক্র্যাশ (KeyError) না করে নিরাপদে ফলাফল ${ans} রিটার্ন করে।`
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
          en: `Line-by-line: Line 2 filters 'voltages' keeping only values strictly greater than ${thresh} (${nums.filter(n => n > thresh).join(", ")}) and multiplies each by 2, producing ${ans}.`,
          bn: `লাইন-বাই-লাইন ব্যাখ্যা: লাইন ২-এ প্রথমে 'if v > ${thresh}' শর্তে ${thresh}-এর চেয়ে বড় সংখ্যাগুলো নেওয়া হয়েছে এবং তারপর প্রতিটি সংখ্যাকে 2 দিয়ে গুণ করে ${ans} তৈরি হয়েছে।`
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
    const alternatives = pool.map((_, i) => i).filter(i => !state.recentDynamicIndices.includes(i));
    if (alternatives.length > 0) {
      idx = alternatives[randInt(0, alternatives.length - 1)];
    }
  }
  state.recentDynamicIndices.push(idx);
  if (state.recentDynamicIndices.length > Math.max(1, pool.length - 1)) {
    state.recentDynamicIndices.shift();
  }

  return pool[idx]();
}

// ==========================================
// 3. QUESTION SELECTION & BILINGUAL RENDERING
// ==========================================
function pickNextQuestion() {
  state.answered = false;
  state.selectedOption = null;
  document.getElementById("explanationBox").classList.add("hidden");

  if (state.filter === "dynamic" || Math.random() < 0.25) {
    const dynQ = generateDynamicQuestion(state.filter);
    state.currentQuestion = dynQ;
    state.currentBankInfo = {
      en: "Dynamic Concept Engine (10 engineering & code patterns)",
      bn: "ডাইনামিক কনসেপ্ট ইঞ্জিন (১০টি ভিন্ন ইঞ্জিনিয়ারিং ও কোড প্যাটার্ন)"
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
    en: `Curated Bank: ${pool.length} questions (${remaining} unseen left before cycle reset)`,
    bn: `প্রশ্নব্যাংক: মোট ${pool.length}টি প্রশ্ন (আরও ${remaining}টি নতুন প্রশ্ন বাকি)`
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

  if (window.CholoBackend && window.CholoBackend.syncScoreToCloud) {
    window.CholoBackend.syncScoreToCloud(state.correctCount, state.solvedCount);
  }

  document.getElementById("expText").textContent = q.explanation[lang] || q.explanation.en;
  document.getElementById("explanationBox").classList.remove("hidden");
}

// ==========================================
// 4. VISUAL RESISTOR COLOR CODE CALCULATOR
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
      if (c.digit > 0) {
        b1.add(new Option(`${c.digit} - ${c.name}`, idx));
      }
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

  // Default: Brown (1), Black (0), Black (0), Red (×100), Gold (±5%) -> 1 kΩ ±5%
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
  const minOhms = ohms * (1 - tolPct / 100);
  const maxOhms = ohms * (1 + tolPct / 100);

  document.getElementById("resColorValue").textContent = `${formatOhms(ohms)} ±${tolPct}%`;
  document.getElementById("resColorRange").textContent = `Range: ${formatOhms(minOhms)} – ${formatOhms(maxOhms)}`;
}

// ==========================================
// 5. ALL 9 ELECTRICAL & ELECTRONICS CALCULATORS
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

// NEW Calc 7: Battery Backup & Inverter Load
function calcBatteryBackup() {
  const v = parseFloat(document.getElementById("batV").value);
  const ah = parseFloat(document.getElementById("batAh").value);
  const loadW = parseFloat(document.getElementById("batLoad").value);
  const out = document.getElementById("batResult");

  if (isNaN(v) || isNaN(ah) || isNaN(loadW) || v <= 0 || ah <= 0 || loadW <= 0) {
    out.textContent = "Enter valid positive Voltage, Ah, and Load Watts.";
    return;
  }
  const efficiency = 0.85;
  const usableWh = v * ah * efficiency;
  const hours = usableWh / loadW;
  const wholeHrs = Math.floor(hours);
  const mins = Math.round((hours - wholeHrs) * 60);
  const dcCurrent = loadW / (v * efficiency);

  out.textContent = `Backup: ${hours.toFixed(2)} hrs (${wholeHrs}h ${mins}m) | Draw: ${dcCurrent.toFixed(2)} A`;
}

// NEW Calc 8: Capacitor Charge & Discharge (RC)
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

  const tauLabel = tauSec < 1 ? `${(tauSec * 1000).toFixed(1)} ms` : `${tauSec.toFixed(2)} s`;
  const fullLabel = fullSec < 1 ? `${(fullSec * 1000).toFixed(1)} ms` : `${fullSec.toFixed(2)} s`;

  out.textContent = `τ = ${tauLabel} | Full (5τ) = ${fullLabel} | ${energyMj.toFixed(2)} mJ`;
}

// NEW Calc 9: LM317 / 7805 Voltage Regulator
function applyRegPreset() {
  const val = document.getElementById("regPreset").value;
  const [r1, r2] = val.split(",");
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
    out.textContent = "Enter valid positive values for Vin, R1, R2, and Load.";
    return;
  }
  const vout = 1.25 * (1 + r2 / r1);
  if (vin < vout + 1.5) {
    out.textContent = `Vout = ${vout.toFixed(2)} V (Warning: Vin needs ≥ ${(vout + 2).toFixed(1)} V dropout!)`;
    return;
  }
  const heatW = (vin - vout) * iload;
  const heatsinkNote = heatW >= 1.5 ? " (Heatsink!)" : " (Safe)";
  out.textContent = `Vout: ${vout.toFixed(2)} V | Heat: ${heatW.toFixed(2)} W${heatsinkNote}`;
}

// ==========================================
// 6. ARDUINO & ESP32 PINOUT REFERENCE
// ==========================================
const BOARD_DATA = {
  uno: {
    specs: {
      en: "MCU: <strong>ATmega328P (16 MHz)</strong> • Logic: <strong>5V</strong> • Max Pin Current: <strong>20 mA (40 mA abs)</strong> • Flash: <strong>32 KB</strong>",
      bn: "চিপ: <strong>ATmega328P (16 MHz)</strong> • লজিক: <strong>5V</strong> • সর্বোচ্চ পিন কারেন্ট: <strong>20 mA</strong> • ফ্ল্যাশ: <strong>32 KB</strong>"
    },
    rows: [
      { bus: "I2C (OLED, MPU6050)", pins: "A4 (SDA), A5 (SCL)", noteEn: "Requires 4.7kΩ pull-ups if module lacks them", noteBn: "মডিউলে না থাকলে 4.7kΩ Pull-up রেজিস্টর লাগে" },
      { bus: "SPI (SD Card, NRF24)", pins: "D11 (MOSI), D12 (MISO), D13 (SCK), D10 (SS)", noteEn: "D13 is also connected to the built-in LED", noteBn: "D13 পিনটি অনবোর্ড LED-এর সাথেও যুক্ত থাকে" },
      { bus: "UART Serial", pins: "D0 (RX), D1 (TX)", noteEn: "Shared with USB; disconnect sensors during upload", noteBn: "USB-এর সাথে শেয়ার করা; কোড আপলোডের সময় খুলে রাখুন" },
      { bus: "PWM (~ Analog Out)", pins: "D3, D5, D6, D9, D10, D11", noteEn: "8-bit PWM (0–255) for motor speed & LED dimming", noteBn: "8-বিট PWM (0–255), মোটর স্পিড ও LED কন্ট্রোলের জন্য" },
      { bus: "ADC (Analog In)", pins: "A0 – A5 (10-bit: 0–1023)", noteEn: "0–5V range; ~4.88 mV resolution per step", noteBn: "0–5V ইনপুট রেঞ্জ; প্রতি ধাপে ~4.88 mV সূক্ষ্মতা" },
      { bus: "External Interrupts", pins: "D2 (INT0), D3 (INT1)", noteEn: "Best for rotary encoders & IR speed sensors", noteBn: "রোটারি এনকোডার ও স্পিড সেন্সরের জন্য সেরা পিন" }
    ]
  },
  nano: {
    specs: {
      en: "MCU: <strong>ATmega328P (16 MHz)</strong> • Logic: <strong>5V</strong> • Breadboard Friendly • Extra Analog: <strong>A6, A7 (Input Only)</strong>",
      bn: "চিপ: <strong>ATmega328P (16 MHz)</strong> • লজিক: <strong>5V</strong> • ব্রেডবোর্ড ফ্রেন্ডলি • অতিরিক্ত অ্যানালগ: <strong>A6, A7 (শুধু ইনপুট)</strong>"
    },
    rows: [
      { bus: "I2C (OLED, RTC)", pins: "A4 (SDA), A5 (SCL)", noteEn: "Same hardware I2C pins as Arduino UNO", noteBn: "Arduino UNO-এর মতোই A4 এবং A5 পিন" },
      { bus: "SPI Bus", pins: "D11 (MOSI), D12 (MISO), D13 (SCK), D10 (CS)", noteEn: "High-speed bus for TFT displays & RF modules", noteBn: "TFT ডিসপ্লে ও RF মডিউলের জন্য হাই-স্পিড বাস" },
      { bus: "UART Serial", pins: "D0 (RX), D1 (TX)", noteEn: "Uses CH340 or FT232 USB-to-Serial chip", noteBn: "CH340 বা FT232 চিপের মাধ্যমে কম্পিউটারে যুক্ত হয়" },
      { bus: "PWM (~)", pins: "D3, D5, D6, D9, D10, D11", noteEn: "Use analogWrite(pin, 0..255)", noteBn: "analogWrite(pin, 0..255) ফাংশন দিয়ে ব্যবহৃত হয়" },
      { bus: "ADC (Analog In)", pins: "A0 – A7 (8 Channels)", noteEn: "A6 & A7 CANNOT be used as digitalWrite() pins!", noteBn: "সতর্কতা: A6 ও A7 পিনে digitalWrite() কাজ করে না!" },
      { bus: "Power Input", pins: "VIN (7–12V), 5V, 3.3V", noteEn: "3.3V pin is weak (~50mA max from USB chip)", noteBn: "3.3V পিনে সর্বোচ্চ ~50mA পাওয়া যায় (ESP8266 চালাবেন না)" }
    ]
  },
  esp32: {
    specs: {
      en: "MCU: <strong>Dual-Core Xtensa 240 MHz</strong> • Logic: <strong>3.3V ONLY (Not 5V Tolerant!)</strong> • Wi-Fi + Bluetooth • <strong>12-bit ADC</strong>",
      bn: "চিপ: <strong>ডুয়াল-কোর 240 MHz</strong> • লজিক: <strong>শুধুমাত্র 3.3V (5V দেবেন না!)</strong> • Wi-Fi + Bluetooth • <strong>12-বিট ADC</strong>"
    },
    rows: [
      { bus: "Default I2C", pins: "GPIO 21 (SDA), GPIO 22 (SCL)", noteEn: "Can be remapped to almost any GPIO via Wire.begin(SDA, SCL)", noteBn: "Wire.begin(SDA, SCL) দিয়ে যেকোনো পিনে সেট করা যায়" },
      { bus: "VSPI (Default SPI)", pins: "GPIO 23 (MOSI), 19 (MISO), 18 (SCK), 5 (CS)", noteEn: "Fast hardware SPI up to 40+ MHz", noteBn: "খুবই দ্রুতগতির হার্ডওয়্যার SPI বাস" },
      { bus: "UART Serial", pins: "UART0 (GPIO 1/3), UART2 (GPIO 16/17)", noteEn: "Use GPIO 16 (RX2) & 17 (TX2) for GPS / GSM modules", noteBn: "GPS বা GSM মডিউলের জন্য GPIO 16 ও 17 ব্যবহার করুন" },
      { bus: "ADC1 (Safe with Wi-Fi)", pins: "GPIO 32, 33, 34, 35, 36, 39", noteEn: "ADC2 pins fail when Wi-Fi is ON; always prefer ADC1!", noteBn: "Wi-Fi চালু থাকলে ADC2 কাজ করে না; সবসময় ADC1 পিন ব্যবহার করুন!" },
      { bus: "Input-Only Pins", pins: "GPIO 34, 35, 36 (VP), 39 (VN)", noteEn: "No internal pull-up/pull-down resistors on these 4 pins", noteBn: "এই ৪টি পিনে ভেতরে Pull-up/Pull-down রেজিস্টর নেই" },
      { bus: "Strapping / Boot Pins", pins: "GPIO 0, GPIO 2, GPIO 12, GPIO 15", noteEn: "Avoid heavy loads here; pulling GPIO 12 HIGH breaks boot", noteBn: "বুট হওয়ার সময় GPIO 12 HIGH থাকলে ESP32 চালু হবে না" }
    ]
  }
};

function renderBoardPinout() {
  const data = BOARD_DATA[state.activeBoard];
  if (!data) return;
  const lang = state.lang;

  document.getElementById("boardSpecBox").innerHTML = data.specs[lang] || data.specs.en;

  const tbody = document.getElementById("boardPinTableBody");
  tbody.innerHTML = data.rows
    .map(
      row => `
      <tr>
        <td><strong>${row.bus}</strong></td>
        <td class="mono accent">${row.pins}</td>
        <td>${lang === "bn" ? row.noteBn : row.noteEn}</td>
      </tr>
    `
    )
    .join("");
}

function initCheatSheet() {
  document.querySelectorAll(".board-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".board-tab").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.activeBoard = btn.dataset.board;
      renderBoardPinout();
    });
  });

  document.querySelectorAll(".copy-code-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const targetEl = document.getElementById(btn.dataset.target);
      if (!targetEl) return;
      try {
        await navigator.clipboard.writeText(targetEl.textContent);
        btn.classList.add("copied");
        btn.textContent = state.lang === "bn" ? "✓ কপি হয়েছে!" : "✓ Copied!";
        setTimeout(() => {
          btn.classList.remove("copied");
          btn.textContent = btn.getAttribute(`data-${state.lang}`) || "Copy";
        }, 1800);
      } catch (err) {
        alert("Copy failed. Please select and copy manually.");
      }
    });
  });

  renderBoardPinout();
}

// ==========================================
// 7. EVENT LISTENERS (Filters, Mobile Menu, Theme, Language)
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  loadProgress();
  pickNextQuestion();
  initResistorDecoder();
  initCheatSheet();

  document.querySelectorAll(".filter-pill:not(.board-tab)").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-pill:not(.board-tab)").forEach(b => b.classList.remove("active"));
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
  });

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

  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");
  themeToggle.addEventListener("click", () => {
    const html = document.documentElement;
    const isDark = html.getAttribute("data-theme") === "dark";
    html.setAttribute("data-theme", isDark ? "light" : "dark");
    themeIcon.textContent = isDark ? "☾" : "☀";
  });

  const langToggle = document.getElementById("langToggle");
  langToggle.addEventListener("click", () => {
    state.lang = state.lang === "en" ? "bn" : "en";
    langToggle.textContent = state.lang === "en" ? "🌐 বাংলা" : "🌐 EN";

    document.querySelectorAll("[data-en]").forEach(el => {
      el.textContent = el.getAttribute(`data-${state.lang}`);
    });

    renderQuestion();
    renderBoardPinout();
  });
});
