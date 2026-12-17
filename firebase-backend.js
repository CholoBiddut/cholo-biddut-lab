import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  doc,
  getDoc,
  setDoc,
  query,
  orderBy,
  limit,
  increment
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ==========================================
// 1. FIREBASE CONFIGURATION
// (তোমার আগের ৩টি মান এখানে বসাও)
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyB5JJwIRV1OKL2jiN_0p_-G_RaBwhd5LgI",
  authDomain: "cholo-biddut-lab.firebaseapp.com",
  projectId: "cholo-biddut-lab",
  storageBucket: "cholo-biddut-lab.firebasestorage.app",
  messagingSenderId: "740482071215",
  appId: "1:740482071215:web:13d451d019c8949cec325a"
};

const ADMIN_EMAIL = "a.sufian.pi@gmail.com";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

let currentUser = null;
let cachedNotices = [];

window.getCholoCurrentUserName = () => (currentUser ? currentUser.displayName : null);

function getLang() {
  return window.getCholoLang ? window.getCholoLang() : "en";
}

function escapeHTML(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeUrl(url) {
  const trimmed = String(url || "").trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : "";
}

function formatDateLabel(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString(getLang() === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

async function handleGoogleLogin() {
  try {
    await signInWithPopup(auth, provider);
    window.showCholoToast?.(getLang() === "bn" ? "সফলভাবে লগইন হয়েছে!" : "Signed in successfully!", "success");
  } catch (err) {
    window.showCholoToast?.("Login failed: " + err.message);
  }
}

async function handleGoogleLogout() {
  try {
    await signOut(auth);
    window.closeCholoAccountSheet?.();
    window.showCholoToast?.(getLang() === "bn" ? "সফলভাবে লগ আউট হয়েছে।" : "Signed out successfully.");
  } catch (err) {}
}

// ==========================================
// 2. USER TRACKING (PRIVATE 'users' COLLECTION) + LEADERBOARD SYNC
// ==========================================
async function recordUserProfile(user, correctCount, solvedCount, badges = []) {
  if (!user) return;
  try {
    const userRef = doc(db, "users", user.uid);
    const snap = await getDoc(userRef);
    const nowIso = new Date().toISOString();
    const sessionKey = `cb_logged_session_${user.uid}`;
    const isNewSession = !sessionStorage.getItem(sessionKey);

    const payload = {
      uid: user.uid,
      name: user.displayName || "Cholo Biddut Learner",
      email: user.email || "",
      photo: user.photoURL || "",
      lastLoginAt: nowIso,
      correct: Number(correctCount) || 0,
      solved: Number(solvedCount) || 0,
      badges: Array.isArray(badges) ? badges : []
    };

    if (!snap.exists()) {
      payload.firstLoginAt = nowIso;
      payload.loginCount = 1;
      sessionStorage.setItem(sessionKey, "1");
    } else if (isNewSession) {
      payload.loginCount = increment(1);
      sessionStorage.setItem(sessionKey, "1");
    }

    await setDoc(userRef, payload, { merge: true });
  } catch (err) {
    console.warn("User profile sync warning:", err.message);
  }
}

async function syncScoreToCloud(correctCount, solvedCount, badges = []) {
  if (!currentUser) return;
  try {
    const nowIso = new Date().toISOString();
    const safeBadges = Array.isArray(badges) ? badges : [];

    await Promise.all([
      setDoc(
        doc(db, "leaderboard", currentUser.uid),
        {
          name: currentUser.displayName || "Cholo Biddut Learner",
          photo: currentUser.photoURL || "",
          correct: Number(correctCount) || 0,
          solved: Number(solvedCount) || 0,
          badges: safeBadges,
          updatedAt: nowIso
        },
        { merge: true }
      ),
      setDoc(
        doc(db, "users", currentUser.uid),
        {
          correct: Number(correctCount) || 0,
          solved: Number(solvedCount) || 0,
          badges: safeBadges,
          lastLoginAt: nowIso
        },
        { merge: true }
      )
    ]);

    await loadLeaderboard();
  } catch (err) {
    console.error("Score Sync Error:", err);
  }
}

async function mergeCloudAndLocalScore(user) {
  try {
    const lbRef = doc(db, "leaderboard", user.uid);
    const snap = await getDoc(lbRef);
    const localStats = window.getCholoStats ? window.getCholoStats() : { correct: 0, solved: 0, badges: [] };

    let bestCorrect = localStats.correct;
    let bestSolved = localStats.solved;

    if (snap.exists()) {
      const cloudData = snap.data();
      bestCorrect = Math.max(localStats.correct, Number(cloudData.correct) || 0);
      bestSolved = Math.max(localStats.solved, Number(cloudData.solved) || 0);
    }

    if (window.syncCholoStatsFromCloud) {
      window.syncCholoStatsFromCloud(bestCorrect, bestSolved);
    }

    const updatedStats = window.getCholoStats ? window.getCholoStats() : localStats;
    await recordUserProfile(user, bestCorrect, bestSolved, updatedStats.badges);
    await syncScoreToCloud(bestCorrect, bestSolved, updatedStats.badges);
  } catch (err) {
    console.error("Merge Error:", err);
  }
}

async function loadLeaderboard() {
  const tbody = document.getElementById("leaderboardBody");
  if (!tbody) return;

  try {
    const q = query(collection(db, "leaderboard"), orderBy("correct", "desc"), limit(15));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      tbody.innerHTML = `<tr><td colspan="5" class="lb-empty">No scores yet. Login with Google and solve questions to claim #1!</td></tr>`;
      return;
    }

    let html = "";
    let rank = 1;

    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      const isMe = currentUser && docSnap.id === currentUser.uid;
      const correct = Number(data.correct) || 0;
      const solved = Number(data.solved) || 0;
      const accuracy = solved > 0 ? Math.round((correct / solved) * 100) : 0;
      const safeName = escapeHTML(data.name || "Learner");
      const initial = safeName.charAt(0).toUpperCase();
      const badges = Array.isArray(data.badges) ? data.badges : [];

      let rankBadge = `<span class="rank-num">#${rank}</span>`;
      if (rank === 1) rankBadge = `<span class="rank-badge rank-1">🥇 #1</span>`;
      else if (rank === 2) rankBadge = `<span class="rank-badge rank-2">🥈 #2</span>`;
      else if (rank === 3) rankBadge = `<span class="rank-badge rank-3">🥉 #3</span>`;

      const avatarHTML = data.photo
        ? `<img src="${escapeHTML(data.photo)}" alt="${safeName}" class="lb-avatar" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><span class="lb-avatar-fallback" style="display:none;">${initial}</span>`
        : `<span class="lb-avatar-fallback">${initial}</span>`;

      const badgesHTML = badges.length
        ? `<div class="lb-badges-mini">${badges.map(b => `<span class="lb-mini-badge">${escapeHTML(b)}</span>`).join("")}</div>`
        : "";

      html += `
        <tr class="${isMe ? "lb-row-me" : ""}">
          <td>${rankBadge}</td>
          <td>
            <div class="lb-user">
              ${avatarHTML}
              <div>
                <span class="lb-name">${safeName} ${isMe ? '<span class="you-tag">(You)</span>' : ""}</span>
                ${badgesHTML}
              </div>
            </div>
          </td>
          <td class="mono accent"><strong>${correct}</strong></td>
          <td class="mono">${solved}</td>
          <td class="mono">${accuracy}%</td>
        </tr>
      `;
      rank++;
    });

    tbody.innerHTML = html;
  } catch (err) {
    console.error("Leaderboard Error:", err);
  }
}

// ==========================================
// 3. NOTICES & STUDY NOTES (LIVE FROM ADMIN)
// ==========================================
function renderNoticesUI() {
  const listEl = document.getElementById("noticesList");
  const bannerEl = document.getElementById("topNoticeBanner");
  const lang = getLang();

  const activeNotices = cachedNotices
    .filter(n => n.isActive !== false)
    .sort((a, b) => {
      if (Boolean(b.isPinned) !== Boolean(a.isPinned)) return b.isPinned ? 1 : -1;
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });

  // Top Pinned Banner
  if (bannerEl) {
    const pinned = activeNotices.find(n => n.isPinned);
    const isDismissed = pinned ? sessionStorage.getItem(`cb_dismissed_notice_${pinned.id}`) : true;
    if (pinned && !isDismissed) {
      const badge = document.getElementById("topNoticeBadge");
      const typeKey = String(pinned.type || "notice").toLowerCase();
      badge.className = `notice-pill ${typeKey}`;
      badge.textContent = String(pinned.type || "NOTICE").toUpperCase();
      document.getElementById("topNoticeTitle").textContent = pinned.title || "";
      bannerEl.dataset.noticeId = pinned.id;
      bannerEl.classList.remove("hidden");
    } else {
      bannerEl.classList.add("hidden");
    }
  }

  // Full Notices & Study Notes Board
  if (!listEl) return;
  if (activeNotices.length === 0) {
    listEl.innerHTML = `
      <div class="notice-card" style="grid-column: 1 / -1; text-align:center;">
        <p style="color:var(--text-muted);">${lang === "bn" ? "এই মুহূর্তে কোনো নোটিশ বা স্টাডি নোট নেই।" : "No notices or study notes published yet."}</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = activeNotices
    .map(n => {
      const typeKey = String(n.type || "notice").toLowerCase();
      const bodyFormatted = escapeHTML(n.body || "").replace(/\n/g, "<br />");
      const url = safeUrl(n.linkUrl);
      const linkLabel = escapeHTML(n.linkLabel || (lang === "bn" ? "বিস্তারিত দেখুন" : "Open Link"));

      return `
        <article class="notice-card ${n.isPinned ? "pinned" : ""}">
          <div class="notice-meta-row">
            <div class="notice-badges-left">
              <span class="notice-pill ${escapeHTML(typeKey)}">${escapeHTML(String(n.type || "NOTICE").toUpperCase())}</span>
              ${n.isPinned ? `<span class="notice-pill">📌 ${lang === "bn" ? "পিন করা" : "PINNED"}</span>` : ""}
            </div>
            <span class="notice-date">${escapeHTML(formatDateLabel(n.createdAt))}</span>
          </div>
          <h3 class="notice-title">${escapeHTML(n.title || "")}</h3>
          <div class="notice-body">${bodyFormatted}</div>
          ${url ? `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" class="notice-action-btn">${linkLabel} ↗</a>` : ""}
        </article>
      `;
    })
    .join("");
}

async function loadNotices() {
  try {
    const snap = await getDocs(collection(db, "notices"));
    cachedNotices = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderNoticesUI();
  } catch (err) {
    console.warn("Notices load info:", err.message);
    const listEl = document.getElementById("noticesList");
    if (listEl) {
      listEl.innerHTML = `<div class="notice-card"><p style="color:var(--text-muted);">Notices could not be loaded right now.</p></div>`;
    }
  }
}

// ==========================================
// 4. LOAD DYNAMIC CLOUD CONTENT
// ==========================================
async function loadAllCloudContent() {
  try {
    const [qSnap, calcSnap, boardSnap, snipSnap] = await Promise.all([
      getDocs(collection(db, "questions")),
      getDocs(collection(db, "custom_calculators")),
      getDocs(collection(db, "custom_boards")),
      getDocs(collection(db, "custom_snippets"))
    ]);

    if (!qSnap.empty && window.appendDatabaseQuestions) {
      window.appendDatabaseQuestions(qSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    }
    if (!calcSnap.empty && window.registerCloudCalculators) {
      window.registerCloudCalculators(calcSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    }
    if (!boardSnap.empty && window.registerCloudBoards) {
      window.registerCloudBoards(boardSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    }
    if (!snipSnap.empty && window.registerCloudSnippets) {
      window.registerCloudSnippets(snipSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    }
  } catch (err) {
    console.warn("Cloud content load info:", err.message);
  }
}

// ==========================================
// 5. COMMUNITY USER QUESTION SUBMISSION
// ==========================================
function initUserSubmissionForm() {
  const form = document.getElementById("userSubmitQForm");
  if (!form) return;

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!currentUser) {
      window.showCholoToast?.("Please sign in with Google first to submit a question!");
      await handleGoogleLogin();
      return;
    }

    const btn = document.getElementById("submitUserQBtn");
    btn.disabled = true;
    btn.textContent = "Submitting...";

    try {
      const qEn = document.getElementById("subQEn").value.trim();
      const qBn = document.getElementById("subQBn").value.trim() || qEn;
      const rawCode = document.getElementById("subCode").value.trim();
      const safeCode = rawCode ? escapeHTML(rawCode) : "";
      const opts = [0, 1, 2, 3].map(i => document.getElementById(`subOpt${i}`).value.trim());
      const answer = Number(document.getElementById("subAnswer").value);
      const exp = document.getElementById("subExp").value.trim();

      await addDoc(collection(db, "pending_questions"), {
        category: document.getElementById("subCategory").value,
        difficulty: { en: "COMMUNITY", bn: "কমিউনিটি" },
        question: { en: qEn, bn: qBn },
        code: safeCode,
        options: { en: opts, bn: opts },
        answer,
        explanation: { en: exp, bn: exp },
        submittedBy: currentUser.displayName || "Learner",
        submitterEmail: currentUser.email || "",
        createdAt: new Date().toISOString()
      });

      form.reset();
      document.getElementById("submitQModal").classList.add("hidden");
      window.showCholoToast?.("✅ Submitted! Your question is now awaiting Admin review.", "success");
    } catch (err) {
      window.showCholoToast?.("Submission failed: " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Submit Question for Admin Approval";
    }
  });
}

// ==========================================
// 6. AUTH UI (DESKTOP + MOBILE DRAWER + ACCOUNT SHEET)
// ==========================================
function renderAccountSheet(user) {
  const sheetBody = document.getElementById("accountSheetBody");
  if (!sheetBody) return;

  const lang = getLang();
  const solved = Number(document.getElementById("statSolved")?.textContent || 0);
  const correct = Number(document.getElementById("statCorrect")?.textContent || 0);
  const streak = Number(document.getElementById("statStreak")?.textContent || 0);

  const statsHTML = `
    <div class="sheet-stats-grid mono">
      <div class="sheet-stat-box">
        <span class="sheet-stat-num">${solved}</span>
        <span class="sheet-stat-lbl">${lang === "bn" ? "সমাধান" : "SOLVED"}</span>
      </div>
      <div class="sheet-stat-box">
        <span class="sheet-stat-num">${correct}</span>
        <span class="sheet-stat-lbl">${lang === "bn" ? "সঠিক" : "CORRECT"}</span>
      </div>
      <div class="sheet-stat-box">
        <span class="sheet-stat-num">${streak}</span>
        <span class="sheet-stat-lbl">${lang === "bn" ? "ধারা" : "STREAK"}</span>
      </div>
    </div>
  `;

  if (user) {
    const safeName = escapeHTML(user.displayName || "Learner");
    const safeEmail = escapeHTML(user.email || "");
    const initial = safeName.charAt(0).toUpperCase();
    const isAdmin = user.email === ADMIN_EMAIL;

    const avatarHTML = user.photoURL
      ? `<img src="${escapeHTML(user.photoURL)}" alt="${safeName}" class="sheet-avatar" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><span class="sheet-avatar-fallback" style="display:none;">${initial}</span>`
      : `<span class="sheet-avatar-fallback">${initial}</span>`;

    sheetBody.innerHTML = `
      <div class="sheet-profile-card">
        ${avatarHTML}
        <div style="min-width:0;">
          <div class="sheet-user-name">${safeName}</div>
          <div class="sheet-user-email">${safeEmail}</div>
        </div>
      </div>

      ${statsHTML}

      <div class="sheet-actions">
        ${isAdmin ? `<a href="admin.html" class="sheet-link-btn sheet-admin-btn"><span>🛠 ${lang === "bn" ? "অ্যাডমিন প্যানেল" : "Admin Control Center"}</span><span>→</span></a>` : ""}
        <a href="#notices" id="sheetNoticesLink" class="sheet-link-btn"><span>📢 ${lang === "bn" ? "নোটিশ ও স্টাডি নোট" : "Notices & Study Notes"}</span><span>→</span></a>
        <a href="#leaderboard" id="sheetLbLink" class="sheet-link-btn"><span>🏆 ${lang === "bn" ? "গ্লোবাল লিডারবোর্ড" : "Global Leaderboard"}</span><span>→</span></a>
        <button type="button" id="sheetSubmitBtn" class="sheet-link-btn"><span>➕ ${lang === "bn" ? "নতুন প্রশ্ন পাঠান" : "Submit a Question"}</span><span>→</span></button>
        <button type="button" id="sheetLogoutBtn" class="sheet-logout-btn">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          <span>${lang === "bn" ? "লগ আউট করুন" : "Sign Out (Logout)"}</span>
        </button>
      </div>
    `;

    document.getElementById("sheetLogoutBtn")?.addEventListener("click", handleGoogleLogout);
  } else {
    const googleSVG = `<svg width="18" height="18" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"/><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"/><path fill="#FBBC05" d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.8s.2-2 .4-2.8L1.6 6.4C.6 8.3 0 10.1 0 12s.6 3.7 1.6 5.6l3.7-2.8z"/><path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 23 12 23z"/></svg>`;

    sheetBody.innerHTML = `
      <p style="color:var(--text-muted); font-size:0.92rem; margin-bottom:14px;">
        ${lang === "bn" ? "স্কোর সেভ করতে, ব্যাজ আনলক করতে এবং লিডারবোর্ডে নাম দেখতে Google দিয়ে লগইন করুন।" : "Sign in with Google to save your progress, unlock badges, and join the Global Leaderboard."}
      </p>

      ${statsHTML}

      <div class="sheet-actions">
        <button type="button" id="sheetLoginBtn" class="google-login-btn full-w" style="min-height:46px;">
          ${googleSVG}
          <span>${lang === "bn" ? "Google দিয়ে লগইন করুন" : "Sign in with Google"}</span>
        </button>
        <a href="#notices" id="sheetNoticesLink" class="sheet-link-btn"><span>📢 ${lang === "bn" ? "নোটিশ ও স্টাডি নোট" : "Notices & Study Notes"}</span><span>→</span></a>
        <a href="#leaderboard" id="sheetLbLink" class="sheet-link-btn"><span>🏆 ${lang === "bn" ? "গ্লোবাল লিডারবোর্ড" : "Global Leaderboard"}</span><span>→</span></a>
        <button type="button" id="sheetSubmitBtn" class="sheet-link-btn"><span>➕ ${lang === "bn" ? "নতুন প্রশ্ন পাঠান" : "Submit a Question"}</span><span>→</span></button>
      </div>
    `;

    document.getElementById("sheetLoginBtn")?.addEventListener("click", handleGoogleLogin);
  }

  document.getElementById("sheetNoticesLink")?.addEventListener("click", () => {
    window.closeCholoAccountSheet?.();
  });
  document.getElementById("sheetLbLink")?.addEventListener("click", () => {
    window.closeCholoAccountSheet?.();
  });
  document.getElementById("sheetSubmitBtn")?.addEventListener("click", () => {
    window.closeCholoAccountSheet?.();
    document.getElementById("submitQModal")?.classList.remove("hidden");
  });
}

function renderAuthUI(user) {
  const desktopSlot = document.getElementById("authSlot");
  const mobileSlot = document.getElementById("mobileAuthSlot");
  const lbStatus = document.getElementById("lbUserStatus");
  const bottomAuthDot = document.getElementById("bottomAuthDot");
  const lang = getLang();

  if (bottomAuthDot) {
    bottomAuthDot.classList.toggle("hidden", !user);
  }

  if (user) {
    const safeFullName = escapeHTML(user.displayName || "User");
    const firstName = escapeHTML((user.displayName || "User").split(" ")[0]);
    const initial = safeFullName.charAt(0).toUpperCase();
    const isAdmin = user.email === ADMIN_EMAIL;
    const adminLink = isAdmin
      ? `<a href="admin.html" class="admin-pill mono" title="Admin Control Center">Admin</a>`
      : "";

    if (desktopSlot) {
      desktopSlot.innerHTML = `
        <div class="user-chip" id="navUserChip" title="${safeFullName}">
          ${user.photoURL ? `<img src="${escapeHTML(user.photoURL)}" alt="${firstName}" class="nav-avatar" />` : `<span class="lb-avatar-fallback" style="width:28px;height:28px;font-size:0.8rem;">${initial}</span>`}
          <span class="user-name">${firstName}</span>
          ${adminLink}
          <button id="logoutBtn" class="logout-mini">${lang === "bn" ? "লগ আউট" : "Logout"}</button>
        </div>
      `;
      document.getElementById("logoutBtn")?.addEventListener("click", e => {
        e.stopPropagation();
        handleGoogleLogout();
      });
      document.getElementById("navUserChip")?.addEventListener("click", e => {
        if (window.innerWidth <= 768 && !e.target.closest("a, button")) {
          window.openCholoAccountSheet?.();
        }
      });
    }

    if (mobileSlot) {
      mobileSlot.innerHTML = `
        <div class="mobile-user-box">
          <div class="mobile-user-meta">
            ${user.photoURL ? `<img src="${escapeHTML(user.photoURL)}" alt="${firstName}" class="nav-avatar" />` : `<span class="lb-avatar-fallback" style="width:30px;height:30px;font-size:0.8rem;">${initial}</span>`}
            <span>${lang === "bn" ? "লগইন:" : "Signed in:"} <strong>${safeFullName}</strong></span>
          </div>
          <div class="mobile-user-actions">
            ${isAdmin ? `<a href="admin.html" class="admin-pill mono">Admin</a>` : ""}
            <button id="mobileLogoutBtn" class="mobile-logout-btn">${lang === "bn" ? "লগ আউট" : "Logout"}</button>
          </div>
        </div>
      `;
      document.getElementById("mobileLogoutBtn")?.addEventListener("click", handleGoogleLogout);
    }

    if (lbStatus) {
      lbStatus.innerHTML = `✅ Logged in as <strong>${safeFullName}</strong> — Your score & badges sync automatically!`;
    }
  } else {
    const googleSVG = `<svg width="16" height="16" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"/><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"/><path fill="#FBBC05" d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.8s.2-2 .4-2.8L1.6 6.4C.6 8.3 0 10.1 0 12s.6 3.7 1.6 5.6l3.7-2.8z"/><path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 23 12 23z"/></svg>`;

    if (desktopSlot) {
      desktopSlot.innerHTML = `<button id="loginBtn" class="google-login-btn">${googleSVG}<span>${lang === "bn" ? "লগইন" : "Login"}</span></button>`;
      document.getElementById("loginBtn")?.addEventListener("click", handleGoogleLogin);
    }

    if (mobileSlot) {
      mobileSlot.innerHTML = `<button id="mobileLoginBtn" class="google-login-btn full-w">${googleSVG}<span>${lang === "bn" ? "Google দিয়ে লগইন করুন" : "Sign in with Google"}</span></button>`;
      document.getElementById("mobileLoginBtn")?.addEventListener("click", handleGoogleLogin);
    }

    if (lbStatus) {
      lbStatus.innerHTML = `🔒 Sign in with Google to save your progress, unlock badges, and appear on the Leaderboard!`;
    }
  }

  renderAccountSheet(user);
}

window.CholoBackend = {
  syncScoreToCloud,
  loadLeaderboard,
  loadNotices,
  refreshAuthUI: () => {
    renderAuthUI(currentUser);
    renderNoticesUI();
  }
};

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("refreshLbBtn")?.addEventListener("click", loadLeaderboard);
  document.getElementById("refreshNoticesBtn")?.addEventListener("click", loadNotices);
  document.getElementById("dismissTopNoticeBtn")?.addEventListener("click", () => {
    const banner = document.getElementById("topNoticeBanner");
    if (banner?.dataset.noticeId) {
      sessionStorage.setItem(`cb_dismissed_notice_${banner.dataset.noticeId}`, "1");
    }
    banner?.classList.add("hidden");
  });

  initUserSubmissionForm();
  loadLeaderboard();
  loadNotices();
  loadAllCloudContent();
});

onAuthStateChanged(auth, async user => {
  currentUser = user;
  renderAuthUI(user);
  if (user) {
    await mergeCloudAndLocalScore(user);
  }
  await loadLeaderboard();
});
