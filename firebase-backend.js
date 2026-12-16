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
  getDocs,
  doc,
  getDoc,
  setDoc,
  query,
  orderBy,
  limit
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ==========================================
// 1. FIREBASE CONFIGURATION
// (Firebase Settings -> General থেকে নিচের ৩টি মান বসাও)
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

function escapeHTML(str) {
  return String(str || "Learner")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ==========================================
// 2. GOOGLE LOGIN & LOGOUT
// ==========================================
async function handleGoogleLogin() {
  try {
    await signInWithPopup(auth, provider);
  } catch (err) {
    console.error("Login Error:", err);
    alert("Login failed: " + err.message);
  }
}

async function handleGoogleLogout() {
  try {
    await signOut(auth);
  } catch (err) {
    console.error("Logout Error:", err);
  }
}

// ==========================================
// 3. SCORE SYNC & GLOBAL LEADERBOARD
// ==========================================
async function syncScoreToCloud(correctCount, solvedCount) {
  if (!currentUser) return;
  try {
    const userRef = doc(db, "leaderboard", currentUser.uid);
    await setDoc(
      userRef,
      {
        name: currentUser.displayName || "Cholo Biddut Learner",
        photo: currentUser.photoURL || "",
        correct: Number(correctCount) || 0,
        solved: Number(solvedCount) || 0,
        updatedAt: new Date().toISOString()
      },
      { merge: true }
    );
    await loadLeaderboard();
  } catch (err) {
    console.error("Score Sync Error:", err);
  }
}

async function mergeCloudAndLocalScore(user) {
  try {
    const userRef = doc(db, "leaderboard", user.uid);
    const snap = await getDoc(userRef);
    const localStats = window.getCholoStats ? window.getCholoStats() : { correct: 0, solved: 0 };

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

    if (bestSolved > 0 || !snap.exists()) {
      await syncScoreToCloud(bestCorrect, bestSolved);
    }
  } catch (err) {
    console.error("Merge Score Error:", err);
  }
}

async function loadLeaderboard() {
  const tbody = document.getElementById("leaderboardBody");
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="5" class="lb-empty mono">Loading rankings...</td></tr>`;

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
      const safeName = escapeHTML(data.name);
      const initial = safeName.charAt(0).toUpperCase();

      let rankBadge = `<span class="rank-num">#${rank}</span>`;
      if (rank === 1) rankBadge = `<span class="rank-badge rank-1">🥇 #1</span>`;
      else if (rank === 2) rankBadge = `<span class="rank-badge rank-2">🥈 #2</span>`;
      else if (rank === 3) rankBadge = `<span class="rank-badge rank-3">🥉 #3</span>`;

      const avatarHTML = data.photo
        ? `<img src="${escapeHTML(data.photo)}" alt="${safeName}" class="lb-avatar" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><span class="lb-avatar-fallback" style="display:none;">${initial}</span>`
        : `<span class="lb-avatar-fallback">${initial}</span>`;

      html += `
        <tr class="${isMe ? "lb-row-me" : ""}">
          <td>${rankBadge}</td>
          <td>
            <div class="lb-user">
              ${avatarHTML}
              <span class="lb-name">${safeName} ${isMe ? '<span class="you-tag">(You)</span>' : ""}</span>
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
    console.error("Leaderboard Load Error:", err);
    tbody.innerHTML = `<tr><td colspan="5" class="lb-empty">Check your firebaseConfig API key in firebase-backend.js to load Leaderboard.</td></tr>`;
  }
}

// ==========================================
// 4. LOAD EXTRA QUESTIONS FROM FIRESTORE (FOR ADMIN PANEL)
// ==========================================
async function loadDatabaseQuestions() {
  try {
    const snapshot = await getDocs(collection(db, "questions"));
    if (snapshot.empty) return;

    const dbQuestions = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    if (window.appendDatabaseQuestions) {
      window.appendDatabaseQuestions(dbQuestions);
    }
  } catch (err) {
    console.warn("DB Questions fetch skipped:", err.message);
  }
}

// ==========================================
// 5. AUTH UI RENDERING
// ==========================================
function renderAuthUI(user) {
  const desktopSlot = document.getElementById("authSlot");
  const mobileSlot = document.getElementById("mobileAuthSlot");
  const lbStatus = document.getElementById("lbUserStatus");

  if (user) {
    const firstName = escapeHTML((user.displayName || "User").split(" ")[0]);
    const isAdmin = user.email === ADMIN_EMAIL;
    const adminLink = isAdmin
      ? `<a href="admin.html" class="admin-pill mono" title="Admin Panel">Admin</a>`
      : "";

    if (desktopSlot) {
      desktopSlot.innerHTML = `
        <div class="user-chip">
          ${user.photoURL ? `<img src="${escapeHTML(user.photoURL)}" alt="${firstName}" class="nav-avatar" />` : ""}
          <span class="user-name">${firstName}</span>
          ${adminLink}
          <button id="logoutBtn" class="logout-mini" title="Sign Out">Logout</button>
        </div>
      `;
      document.getElementById("logoutBtn")?.addEventListener("click", handleGoogleLogout);
    }

    if (mobileSlot) {
      mobileSlot.innerHTML = `
        <div class="mobile-user-box">
          <span>Signed in as <strong>${escapeHTML(user.displayName || firstName)}</strong></span>
          <div>
            ${isAdmin ? `<a href="admin.html" class="admin-pill mono">Admin</a>` : ""}
            <button id="mobileLogoutBtn" class="logout-mini">Logout</button>
          </div>
        </div>
      `;
      document.getElementById("mobileLogoutBtn")?.addEventListener("click", handleGoogleLogout);
    }

    if (lbStatus) {
      lbStatus.innerHTML = `✅ Logged in as <strong>${escapeHTML(user.displayName)}</strong> — Your score updates automatically on the Global Leaderboard!`;
    }
  } else {
    const googleSVG = `<svg width="16" height="16" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"/><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"/><path fill="#FBBC05" d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.8s.2-2 .4-2.8L1.6 6.4C.6 8.3 0 10.1 0 12s.6 3.7 1.6 5.6l3.7-2.8z"/><path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 23 12 23z"/></svg>`;

    if (desktopSlot) {
      desktopSlot.innerHTML = `<button id="loginBtn" class="google-login-btn">${googleSVG}<span>Login</span></button>`;
      document.getElementById("loginBtn")?.addEventListener("click", handleGoogleLogin);
    }

    if (mobileSlot) {
      mobileSlot.innerHTML = `<button id="mobileLoginBtn" class="google-login-btn full-w">${googleSVG}<span>Sign in with Google</span></button>`;
      document.getElementById("mobileLoginBtn")?.addEventListener("click", handleGoogleLogin);
    }

    if (lbStatus) {
      lbStatus.innerHTML = `🔒 Sign in with Google to save your progress and appear on the Global Leaderboard!`;
    }
  }
}

// ==========================================
// 6. INITIALIZATION & GLOBAL BRIDGE
// ==========================================
window.CholoBackend = {
  syncScoreToCloud,
  loadLeaderboard
};

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("refreshLbBtn")?.addEventListener("click", loadLeaderboard);
  loadLeaderboard();
  loadDatabaseQuestions();
});

onAuthStateChanged(auth, async user => {
  currentUser = user;
  renderAuthUI(user);
  if (user) {
    await mergeCloudAndLocalScore(user);
  }
  await loadLeaderboard();
});
