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
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  query,
  orderBy,
  limit,
  where,
  increment,
  runTransaction
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ==========================================
// 1. FIREBASE CONFIGURATION
// (নিচের ৩টি জায়গায় তোমার আসল মান বসাও)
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

const hasValidConfig =
  Boolean(firebaseConfig.apiKey) &&
  !firebaseConfig.apiKey.includes("PASTE_YOUR_") &&
  Boolean(firebaseConfig.messagingSenderId) &&
  !firebaseConfig.messagingSenderId.includes("PASTE_YOUR_") &&
  Boolean(firebaseConfig.appId) &&
  !firebaseConfig.appId.includes("PASTE_YOUR_");

let app = null;
let auth = null;
let db = null;
let provider = null;
let initErrorMsg = "";

if (hasValidConfig) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    provider = new GoogleAuthProvider();
  } catch (err) {
    initErrorMsg = err.message || "Firebase initialization failed";
    console.error("Firebase Init Error:", err);
  }
}

let currentUser = null;
let cachedNotices = [];
let cachedProjects = [];
let activeProjectFilter = "all";
let projectViewMode = "carousel";
let backendInitialized = false;

// Fact/Myth Likes state
const factLikeCounts = new Map();
const userLikedFacts = new Set();
const likeInFlight = new Set();

// Opinions & Likes state
let cachedOpinions = [];
let opinionRequireApproval = false;
const opinionLikeCounts = new Map();
const userLikedOpinions = new Set();
const opLikeInFlight = new Set();
let activeOpFilter = "all"; // "all" | "latest" | "REVIEW" | "SUGGESTION" | "BUG"
let selectedOpRating = 0;
let allOpVisibleLimit = 10;
const CAROUSEL_MAX_OPINIONS = 12;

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

function extractYouTubeId(rawUrl) {
  const str = String(rawUrl || "").trim();
  if (!str) return "";
  try {
    const parsed = new URL(str);
    const host = parsed.hostname.replace(/^www\.|^m\./i, "").toLowerCase();
    if (host === "youtu.be") {
      const id = parsed.pathname.replace(/^\/+/, "").split("/")[0];
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : "";
    }
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const vParam = parsed.searchParams.get("v");
      if (vParam && /^[A-Za-z0-9_-]{11}$/.test(vParam)) return vParam;
      const parts = parsed.pathname.split("/").filter(Boolean);
      const markerIdx = parts.findIndex(p => ["embed", "shorts", "live", "v"].includes(p));
      if (markerIdx !== -1 && parts[markerIdx + 1] && /^[A-Za-z0-9_-]{11}$/.test(parts[markerIdx + 1])) {
        return parts[markerIdx + 1];
      }
    }
  } catch (e) {
    const m = str.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : "";
  }
  return "";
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
  if (!auth || !provider) {
    window.showCholoToast?.("Firebase apiKey/appId বসানো হয়নি!");
    return;
  }
  try {
    await signInWithPopup(auth, provider);
    window.showCholoToast?.(getLang() === "bn" ? "সফলভাবে লগইন হয়েছে!" : "Signed in successfully!", "success");
  } catch (err) {
    window.showCholoToast?.("Login failed: " + err.message);
  }
}

async function handleGoogleLogout() {
  if (!auth) return;
  try {
    await signOut(auth);
    window.closeCholoAccountSheet?.();
    window.showCholoToast?.(getLang() === "bn" ? "সফলভাবে লগ আউট হয়েছে।" : "Signed out successfully.");
  } catch (err) {
    window.showCholoToast?.("Logout failed: " + err.message);
  }
}

// ==========================================
// 2. FACTS / MYTHS CLOUD LOADER & ATOMIC LIKES
// ==========================================
function getFactLikeState(factId) {
  return {
    count: Math.max(0, Number(factLikeCounts.get(factId)) || 0),
    liked: userLikedFacts.has(factId)
  };
}

async function loadCloudFactsAndLikes() {
  if (!db) return;
  try {
    const [factsSnap, statsSnap] = await Promise.all([
      getDocs(collection(db, "facts")),
      getDocs(collection(db, "fact_stats"))
    ]);

    factLikeCounts.clear();
    statsSnap.forEach(d => {
      factLikeCounts.set(d.id, Math.max(0, Number(d.data()?.count) || 0));
    });

    if (window.registerCloudFacts) {
      const items = factsSnap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
      window.registerCloudFacts(items);
    }

    window.updateCholoFactLikeUI?.(false);
  } catch (err) {
    console.warn("Facts/Likes load warning:", err.message);
  }
}

async function loadUserFactLikes(user) {
  userLikedFacts.clear();
  if (!user || !db) {
    window.updateCholoFactLikeUI?.(false);
    return;
  }
  try {
    const q = query(collection(db, "fact_likes"), where("uid", "==", user.uid));
    const snap = await getDocs(q);
    snap.forEach(d => {
      const fid = d.data()?.factId;
      if (fid) userLikedFacts.add(fid);
    });
  } catch (err) {
    console.warn("User fact likes load warning:", err.message);
  }
  window.updateCholoFactLikeUI?.(false);
}

async function toggleFactLike(factId) {
  if (!db || !factId || typeof factId !== "string") return;

  if (!currentUser) {
    window.showCholoToast?.(
      getLang() === "bn" ? "লাইক করতে Google দিয়ে লগইন করুন।" : "Sign in with Google to like this Fact/Myth."
    );
    await handleGoogleLogin();
    return;
  }

  if (likeInFlight.has(factId)) return;
  likeInFlight.add(factId);

  const prevLiked = userLikedFacts.has(factId);
  const prevCount = Math.max(0, Number(factLikeCounts.get(factId)) || 0);
  const nextOptLiked = !prevLiked;
  const nextOptCount = Math.max(0, prevCount + (nextOptLiked ? 1 : -1));

  if (nextOptLiked) userLikedFacts.add(factId);
  else userLikedFacts.delete(factId);
  factLikeCounts.set(factId, nextOptCount);
  window.updateCholoFactLikeUI?.(nextOptLiked);

  const uid = currentUser.uid;
  const likeRef = doc(db, "fact_likes", `${factId}__${uid}`);
  const statsRef = doc(db, "fact_stats", factId);

  try {
    const serverState = await runTransaction(db, async tx => {
      const [likeSnap, statsSnap] = await Promise.all([tx.get(likeRef), tx.get(statsRef)]);
      const currentCount = statsSnap.exists() ? Math.floor(Math.max(0, Number(statsSnap.data()?.count) || 0)) : 0;

      if (likeSnap.exists()) {
        tx.delete(likeRef);
        const newCount = Math.max(0, currentCount - 1);
        if (statsSnap.exists() && currentCount > 0) {
          tx.update(statsRef, { count: newCount });
        }
        return { liked: false, count: newCount };
      } else {
        tx.set(likeRef, { factId, uid, createdAt: new Date().toISOString() });
        const newCount = currentCount + 1;
        if (statsSnap.exists()) tx.update(statsRef, { count: newCount });
        else tx.set(statsRef, { count: 1 });
        return { liked: true, count: newCount };
      }
    });

    if (serverState.liked) userLikedFacts.add(factId);
    else userLikedFacts.delete(factId);
    factLikeCounts.set(factId, serverState.count);
    window.updateCholoFactLikeUI?.(false);
  } catch (err) {
    if (prevLiked) userLikedFacts.add(factId);
    else userLikedFacts.delete(factId);
    factLikeCounts.set(factId, prevCount);
    window.updateCholoFactLikeUI?.(false);
    window.showCholoToast?.("Like failed: " + err.message);
  } finally {
    likeInFlight.delete(factId);
  }
}

// ==========================================
// 3. OPINIONS / COMMENTS (SWIPE CAROUSEL + BROWSER MODAL + LIKES)
// ==========================================
function opCategoryLabel(cat) {
  const isBn = getLang() === "bn";
  const map = {
    REVIEW: isBn ? "রিভিউ" : "REVIEW",
    SUGGESTION: isBn ? "পরামর্শ" : "IDEA",
    PRAISE: isBn ? "প্রশংসা" : "PRAISE",
    BUG: isBn ? "সমস্যা" : "BUG"
  };
  return map[String(cat || "REVIEW").toUpperCase()] || (isBn ? "মতামত" : "REVIEW");
}

function updateOpinionModeNote() {
  const noteEl = document.getElementById("opModeNote");
  if (!noteEl) return;
  const isBn = getLang() === "bn";
  if (!currentUser) {
    noteEl.textContent = isBn
      ? "🔒 মতামত পোস্ট করতে সাবমিটের সময় Google দিয়ে সাইন ইন করতে হবে।"
      : "🔒 You will be asked to sign in with Google when posting.";
  } else if (opinionRequireApproval) {
    noteEl.textContent = isBn
      ? "🛡️ অ্যাডমিন অনুমোদনের পর আপনার মতামতটি সবার জন্য লাইভ হবে।"
      : "🛡️ New opinions appear publicly after Admin approval.";
  } else {
    noteEl.textContent = isBn
      ? "✅ পোস্ট করার সাথে সাথেই আপনার মতামতটি লাইভ দেখাবে।"
      : "✅ Your opinion will go live immediately after posting.";
  }
}

function setStarRatingUI(val) {
  selectedOpRating = Number(val) || 0;
  document.querySelectorAll("#opStarPicker .op-star-btn").forEach(btn => {
    const s = Number(btn.dataset.star);
    btn.classList.toggle("active", s <= selectedOpRating);
  });
  const lbl = document.getElementById("opRatingLabel");
  const clearBtn = document.getElementById("opStarClearBtn");
  const isBn = getLang() === "bn";
  if (lbl) {
    lbl.textContent = selectedOpRating > 0
      ? `${selectedOpRating} / 5`
      : (isBn ? "রেটিং দেওয়া হয়নি" : "No rating");
  }
  clearBtn?.classList.toggle("hidden", selectedOpRating === 0);
}

function openWriteOpinionModal() {
  updateOpinionModeNote();
  document.getElementById("writeOpinionModal")?.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeWriteOpinionModal() {
  document.getElementById("writeOpinionModal")?.classList.add("hidden");
  const allOpen = !document.getElementById("allOpinionsModal")?.classList.contains("hidden");
  if (!allOpen) document.body.style.overflow = "";
}

function openAllOpinionsModal() {
  allOpVisibleLimit = 10;
  renderAllOpinionsModalList();
  document.getElementById("allOpinionsModal")?.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeAllOpinionsModal() {
  document.getElementById("allOpinionsModal")?.classList.add("hidden");
  const writeOpen = !document.getElementById("writeOpinionModal")?.classList.contains("hidden");
  if (!writeOpen) document.body.style.overflow = "";
}

function getVisibleOpinionsSorted(filterMode) {
  const arr = [...cachedOpinions].filter(o =>
    o.status === "approved" || (currentUser && o.uid === currentUser.uid && o.status === "pending")
  );

  const byCategory = (filterMode === "REVIEW" || filterMode === "SUGGESTION" || filterMode === "PRAISE" || filterMode === "BUG")
    ? arr.filter(o => String(o.category || "REVIEW").toUpperCase() === filterMode)
    : arr;

  byCategory.sort((a, b) => {
    // Pinned always first
    if (Boolean(b.isPinned) !== Boolean(a.isPinned)) return b.isPinned ? 1 : -1;
    // Own pending stays visible early for author
    const aMinePending = currentUser && a.uid === currentUser.uid && a.status === "pending";
    const bMinePending = currentUser && b.uid === currentUser.uid && b.status === "pending";
    if (aMinePending !== bMinePending) return aMinePending ? -1 : 1;

    if (filterMode === "latest") {
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    }
    const diffLikes = (Number(opinionLikeCounts.get(b.id)) || 0) - (Number(opinionLikeCounts.get(a.id)) || 0);
    if (diffLikes !== 0) return diffLikes;
    return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
  });

  return byCategory;
}

function updateOpinionSummaryStats() {
  const approved = cachedOpinions.filter(o => o.status === "approved");
  const totalCount = approved.length;
  const rated = approved.filter(o => Number(o.rating) >= 1 && Number(o.rating) <= 5);
  const avg = rated.length > 0
    ? (rated.reduce((sum, o) => sum + Number(o.rating), 0) / rated.length).toFixed(1)
    : "—";
  const totalLikes = approved.reduce((sum, o) => sum + Math.max(0, Number(opinionLikeCounts.get(o.id)) || 0), 0);

  const avgEl = document.getElementById("opAvgRating");
  const cntEl = document.getElementById("opTotalCount");
  const likeEl = document.getElementById("opTotalLikes");
  const btnCntEl = document.getElementById("allOpBtnCount");
  if (avgEl) avgEl.textContent = avg;
  if (cntEl) cntEl.textContent = String(totalCount);
  if (likeEl) likeEl.textContent = String(totalLikes);
  if (btnCntEl) btnCntEl.textContent = String(totalCount);
}

function updateOpinionLikeButtonsInDOM(opinionId) {
  const count = Math.max(0, Number(opinionLikeCounts.get(opinionId)) || 0);
  const liked = userLikedOpinions.has(opinionId);
  document.querySelectorAll(`.op-like-btn[data-op-id="${opinionId}"]`).forEach(btn => {
    btn.classList.toggle("liked", liked);
    btn.setAttribute("aria-pressed", String(liked));
    const span = btn.querySelector(".op-like-num");
    if (span) span.textContent = String(count);
  });
  updateOpinionSummaryStats();
}

function buildOpinionCardElement(op, isCompactCarousel) {
  const isBn = getLang() === "bn";
  const card = document.createElement("article");
  const isPendingMine = op.status === "pending";
  card.className = `op-card ${op.isPinned ? "is-pinned" : ""} ${isPendingMine ? "is-pending" : ""}`;

  const name = op.authorName || "Learner";
  const safeName = escapeHTML(name);
  const initial = escapeHTML(name.charAt(0).toUpperCase() || "U");
  const photo = safeUrl(op.authorPhoto);
  const cat = String(op.category || "REVIEW").toUpperCase();
  const catClass = `cat-${cat.toLowerCase()}`;
  const rating = Math.max(0, Math.min(5, Math.floor(Number(op.rating) || 0)));
  const starsHtml = rating > 0
    ? `<div class="op-stars-display" aria-label="${rating} out of 5 stars">${"★".repeat(rating)}<span class="op-stars-empty">${"★".repeat(5 - rating)}</span></div>`
    : "";

  const likeCount = Math.max(0, Number(opinionLikeCounts.get(op.id)) || 0);
  const liked = userLikedOpinions.has(op.id);
  const isOwner = Boolean(currentUser && op.uid === currentUser.uid);

  const avatarHtml = photo
    ? `<img src="${escapeHTML(photo)}" alt="${safeName}" class="op-avatar" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><span class="op-avatar-fallback" style="display:none;">${initial}</span>`
    : `<span class="op-avatar-fallback">${initial}</span>`;

  const replyText = String(op.adminReply || "").trim();
  const replyHtml = replyText
    ? `<div class="op-admin-reply">
         <div class="op-admin-reply-head">✓ Cholo Biddut Lab</div>
         <div class="op-admin-reply-body">${escapeHTML(replyText).replace(/\n/g, "<br />")}</div>
       </div>`
    : "";

  const statusTag = op.isPinned
    ? `<span class="op-status-mini">★ ${isBn ? "পিন করা" : "PINNED"}</span>`
    : (isPendingMine ? `<span class="op-status-mini">⏳ ${isBn ? "রিভিউতে আছে" : "PENDING"}</span>` : "");

  const isLongText = String(op.text || "").length > 140 || String(op.text || "").includes("\n");

  card.innerHTML = `
    <div class="op-card-top">
      <div class="op-author-wrap">
        ${avatarHtml}
        <div class="op-author-info">
          <span class="op-author-name">${safeName}</span>
          <span class="op-date">${escapeHTML(formatDateLabel(op.createdAt))}</span>
        </div>
      </div>
      <div class="op-card-tags">
        <span class="op-type-pill ${escapeHTML(catClass)}">${escapeHTML(opCategoryLabel(cat))}</span>
        ${statusTag}
      </div>
    </div>
    ${starsHtml}
    <p class="op-text">${escapeHTML(op.text || "").replace(/\n/g, "<br />")}</p>
    ${isCompactCarousel && isLongText ? `<button type="button" class="op-read-more-link">${isBn ? "পুরোটা পড়ুন →" : "Read full →"}</button>` : ""}
    ${replyHtml}
    <div class="op-card-footer">
      <button type="button" class="op-like-btn ${liked ? "liked" : ""}" data-op-id="${escapeHTML(op.id)}" aria-pressed="${String(liked)}" ${isPendingMine ? "disabled" : ""}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
        </svg>
        <span class="op-like-num">${likeCount}</span>
      </button>
      ${isOwner ? `<button type="button" class="op-owner-del-btn">${isBn ? "মুছুন" : "Delete"}</button>` : ""}
    </div>
  `;

  card.querySelector(".op-read-more-link")?.addEventListener("click", openAllOpinionsModal);
  card.querySelector(".op-like-btn")?.addEventListener("click", async e => {
    const btn = e.currentTarget;
    btn.classList.add("is-busy");
    await toggleOpinionLike(op.id);
    btn.classList.remove("is-busy");
  });
  card.querySelector(".op-owner-del-btn")?.addEventListener("click", () => deleteOwnOpinion(op.id));

  return card;
}

function updateOpCarouselState() {
  const track = document.getElementById("opinionsTrack");
  const controls = document.getElementById("opCarouselControls");
  const prevBtn = document.getElementById("opPrevBtn");
  const nextBtn = document.getElementById("opNextBtn");
  const counterEl = document.getElementById("opCounter");
  const dotsEl = document.getElementById("opDots");
  if (!track || !controls) return;

  const slides = [...track.querySelectorAll(".op-card, .op-more-slide-card")];
  const total = slides.length;
  const showUI = total > 1;

  controls.classList.toggle("hidden", !showUI);
  prevBtn?.classList.toggle("hidden", !showUI);
  nextBtn?.classList.toggle("hidden", !showUI);
  if (!showUI) return;

  const step = slides.length > 1 ? Math.max(120, slides[1].offsetLeft - slides[0].offsetLeft) : track.clientWidth;
  let activeIdx = Math.round(track.scrollLeft / step);
  if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 8) activeIdx = total - 1;
  activeIdx = Math.max(0, Math.min(total - 1, activeIdx));

  if (counterEl) counterEl.textContent = `${activeIdx + 1} / ${total}`;
  if (prevBtn) prevBtn.disabled = track.scrollLeft <= 4;
  if (nextBtn) nextBtn.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;

  if (dotsEl) {
    dotsEl.querySelectorAll(".proj-dot").forEach((dot, i) => {
      dot.classList.toggle("active", i === activeIdx);
    });
  }
}

function buildOpCarouselDots(total) {
  const dotsEl = document.getElementById("opDots");
  const track = document.getElementById("opinionsTrack");
  if (!dotsEl || !track) return;
  dotsEl.innerHTML = "";
  if (total > 13) return;
  for (let i = 0; i < total; i++) {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = `proj-dot ${i === 0 ? "active" : ""}`;
    dot.setAttribute("aria-label", `Go to opinion ${i + 1}`);
    dot.addEventListener("click", () => {
      const slides = track.querySelectorAll(".op-card, .op-more-slide-card");
      if (!slides[i] || !slides[0]) return;
      track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: "smooth" });
    });
    dotsEl.appendChild(dot);
  }
}

function renderOpinionsUI() {
  const track = document.getElementById("opinionsTrack");
  updateOpinionSummaryStats();
  updateOpinionModeNote();
  if (!track) return;

  const isBn = getLang() === "bn";
  const allVisible = getVisibleOpinionsSorted(activeOpFilter);

  if (allVisible.length === 0) {
    track.dataset.count = "0";
    track.innerHTML = `
      <div class="op-empty-card">
        <p style="color:var(--text-muted); margin-bottom:10px;">
          ${isBn ? "এখনো কোনো মতামত শেয়ার করা হয়নি। প্রথম মতামতটি আপনিই লিখুন!" : "No opinions shared yet. Be the first to share your thoughts!"}
        </p>
        <button type="button" id="emptyWriteOpBtn" class="btn-primary op-write-btn">
          ${isBn ? "+ প্রথম মতামত লিখুন" : "+ Write First Opinion"}
        </button>
      </div>
    `;
    document.getElementById("emptyWriteOpBtn")?.addEventListener("click", openWriteOpinionModal);
    updateOpCarouselState();
    return;
  }

  const slice = allVisible.slice(0, CAROUSEL_MAX_OPINIONS);
  const hasMore = allVisible.length > CAROUSEL_MAX_OPINIONS;
  track.dataset.count = String(slice.length + (hasMore ? 1 : 0));
  track.innerHTML = "";

  slice.forEach(op => track.appendChild(buildOpinionCardElement(op, true)));

  if (hasMore) {
    const moreCard = document.createElement("button");
    moreCard.type = "button";
    moreCard.className = "op-more-slide-card";
    moreCard.innerHTML = `
      <span style="font-size:1.8rem;">⊞</span>
      <span>${isBn ? `আরও ${allVisible.length - slice.length}টি মতামত দেখুন` : `View All ${allVisible.length} Opinions`}</span>
      <span class="mono" style="font-size:0.76rem; color:var(--text-muted);">${isBn ? "সার্চ ও ফিল্টারসহ →" : "With search & filters →"}</span>
    `;
    moreCard.addEventListener("click", openAllOpinionsModal);
    track.appendChild(moreCard);
  }

  track.scrollLeft = 0;
  buildOpCarouselDots(slice.length + (hasMore ? 1 : 0));
  requestAnimationFrame(updateOpCarouselState);

  if (!document.getElementById("allOpinionsModal")?.classList.contains("hidden")) {
    renderAllOpinionsModalList();
  }
}

function renderAllOpinionsModalList() {
  const listEl = document.getElementById("allOpinionsList");
  const loadWrap = document.getElementById("allOpLoadMoreWrap");
  const loadBtn = document.getElementById("allOpLoadMoreBtn");
  if (!listEl) return;

  const isBn = getLang() === "bn";
  const qText = (document.getElementById("allOpSearchInput")?.value || "").trim().toLowerCase();
  const catFilter = document.getElementById("allOpCategoryFilter")?.value || "all";
  const sortMode = document.getElementById("allOpSortSelect")?.value || "likes";

  let items = [...cachedOpinions].filter(o =>
    o.status === "approved" || (currentUser && o.uid === currentUser.uid && o.status === "pending")
  );
  if (catFilter !== "all") {
    items = items.filter(o => String(o.category || "REVIEW").toUpperCase() === catFilter);
  }
  if (qText) {
    items = items.filter(o =>
      `${o.authorName || ""} ${o.text || ""} ${o.adminReply || ""}`.toLowerCase().includes(qText)
    );
  }

  items.sort((a, b) => {
    if (Boolean(b.isPinned) !== Boolean(a.isPinned)) return b.isPinned ? 1 : -1;
    if (sortMode === "newest") return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    if (sortMode === "oldest") return String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
    const dLikes = (Number(opinionLikeCounts.get(b.id)) || 0) - (Number(opinionLikeCounts.get(a.id)) || 0);
    if (dLikes !== 0) return dLikes;
    return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
  });

  if (!items.length) {
    listEl.innerHTML = `<div class="op-empty-card"><p style="color:var(--text-muted);">${isBn ? "কোনো মতামত পাওয়া যায়নি।" : "No matching opinions found."}</p></div>`;
    loadWrap?.classList.add("hidden");
    return;
  }

  listEl.innerHTML = "";
  const shown = items.slice(0, allOpVisibleLimit);
  shown.forEach(op => listEl.appendChild(buildOpinionCardElement(op, false)));

  const remaining = items.length - shown.length;
  if (remaining > 0 && loadWrap && loadBtn) {
    loadBtn.textContent = isBn ? `আরও দেখুন (${remaining}টি বাকি)` : `Load More (${remaining} left)`;
    loadWrap.classList.remove("hidden");
  } else {
    loadWrap?.classList.add("hidden");
  }
}

async function loadOpinionSettings() {
  if (!db) return;
  try {
    const snap = await getDoc(doc(db, "site_settings", "opinions"));
    opinionRequireApproval = snap.exists() && snap.data()?.requireApproval === true;
    updateOpinionModeNote();
  } catch (err) {
    console.warn("Opinion settings read warning:", err.message);
  }
}

async function loadOpinions() {
  const track = document.getElementById("opinionsTrack");
  if (!db) {
    if (track) track.innerHTML = `<div class="op-empty-card"><p style="color:var(--text-muted);">firebase-backend.js-এ তোমার আসল apiKey, messagingSenderId ও appId বসাও।</p></div>`;
    return;
  }

  try {
    const jobs = [
      getDocs(query(collection(db, "opinions"), where("status", "==", "approved"))),
      getDocs(collection(db, "opinion_stats"))
    ];
    if (currentUser) {
      jobs.push(getDocs(query(collection(db, "opinions"), where("uid", "==", currentUser.uid))));
    }

    const results = await Promise.allSettled(jobs);
    const mergedMap = new Map();

    if (results[0].status === "fulfilled") {
      results[0].value.forEach(d => mergedMap.set(d.id, { id: d.id, ...d.data() }));
    }
    if (results[1].status === "fulfilled") {
      opinionLikeCounts.clear();
      results[1].value.forEach(d => {
        opinionLikeCounts.set(d.id, Math.max(0, Number(d.data()?.count) || 0));
      });
    }
    if (results[2] && results[2].status === "fulfilled") {
      results[2].value.forEach(d => mergedMap.set(d.id, { id: d.id, ...d.data() }));
    }

    cachedOpinions = [...mergedMap.values()];
    renderOpinionsUI();
  } catch (err) {
    console.warn("Opinions load warning:", err.message);
    if (track) track.innerHTML = `<div class="op-empty-card"><p style="color:var(--text-muted);">Opinions load failed: ${escapeHTML(err.message)}</p></div>`;
  }
}

async function loadUserOpinionLikes(user) {
  userLikedOpinions.clear();
  if (!user || !db) {
    renderOpinionsUI();
    return;
  }
  try {
    const q = query(collection(db, "opinion_likes"), where("uid", "==", user.uid));
    const snap = await getDocs(q);
    snap.forEach(d => {
      const oid = d.data()?.opinionId;
      if (oid) userLikedOpinions.add(oid);
    });
  } catch (err) {
    console.warn("User opinion likes warning:", err.message);
  }
  cachedOpinions.forEach(o => updateOpinionLikeButtonsInDOM(o.id));
}

async function toggleOpinionLike(opinionId) {
  if (!db || !opinionId) return;

  if (!currentUser) {
    window.showCholoToast?.(getLang() === "bn" ? "লাইক করতে Google দিয়ে লগইন করুন।" : "Sign in with Google to like opinions.");
    await handleGoogleLogin();
    return;
  }

  if (opLikeInFlight.has(opinionId)) return;
  opLikeInFlight.add(opinionId);

  const prevLiked = userLikedOpinions.has(opinionId);
  const prevCount = Math.max(0, Number(opinionLikeCounts.get(opinionId)) || 0);
  const nextLiked = !prevLiked;
  const nextCount = Math.max(0, prevCount + (nextLiked ? 1 : -1));

  if (nextLiked) userLikedOpinions.add(opinionId);
  else userLikedOpinions.delete(opinionId);
  opinionLikeCounts.set(opinionId, nextCount);
  updateOpinionLikeButtonsInDOM(opinionId);

  const uid = currentUser.uid;
  const likeRef = doc(db, "opinion_likes", `${opinionId}__${uid}`);
  const statsRef = doc(db, "opinion_stats", opinionId);

  try {
    const serverState = await runTransaction(db, async tx => {
      const [likeSnap, statsSnap] = await Promise.all([tx.get(likeRef), tx.get(statsRef)]);
      const currentCount = statsSnap.exists() ? Math.floor(Math.max(0, Number(statsSnap.data()?.count) || 0)) : 0;

      if (likeSnap.exists()) {
        tx.delete(likeRef);
        const newCount = Math.max(0, currentCount - 1);
        if (statsSnap.exists() && currentCount > 0) tx.update(statsRef, { count: newCount });
        return { liked: false, count: newCount };
      } else {
        tx.set(likeRef, { opinionId, uid, createdAt: new Date().toISOString() });
        const newCount = currentCount + 1;
        if (statsSnap.exists()) tx.update(statsRef, { count: newCount });
        else tx.set(statsRef, { count: 1 });
        return { liked: true, count: newCount };
      }
    });

    if (serverState.liked) userLikedOpinions.add(opinionId);
    else userLikedOpinions.delete(opinionId);
    opinionLikeCounts.set(opinionId, serverState.count);
    updateOpinionLikeButtonsInDOM(opinionId);
  } catch (err) {
    if (prevLiked) userLikedOpinions.add(opinionId);
    else userLikedOpinions.delete(opinionId);
    opinionLikeCounts.set(opinionId, prevCount);
    updateOpinionLikeButtonsInDOM(opinionId);
    window.showCholoToast?.("Like failed: " + err.message);
  } finally {
    opLikeInFlight.delete(opinionId);
  }
}

async function deleteOwnOpinion(opinionId) {
  if (!db || !currentUser) return;
  const msg = getLang() === "bn" ? "আপনার এই মতামতটি মুছে ফেলবেন?" : "Delete your opinion?";
  if (!confirm(msg)) return;
  try {
    await deleteDoc(doc(db, "opinions", opinionId));
    cachedOpinions = cachedOpinions.filter(o => o.id !== opinionId);
    renderOpinionsUI();
    window.showCholoToast?.(getLang() === "bn" ? "মতামত মুছে ফেলা হয়েছে।" : "Opinion deleted.");
  } catch (err) {
    window.showCholoToast?.("Delete failed: " + err.message);
  }
}

function initOpinionsUI() {
  document.getElementById("openWriteOpinionBtn")?.addEventListener("click", openWriteOpinionModal);
  document.getElementById("modalWriteOpBtn")?.addEventListener("click", openWriteOpinionModal);
  document.getElementById("closeWriteOpinionBtn")?.addEventListener("click", closeWriteOpinionModal);
  document.getElementById("writeOpinionModal")?.addEventListener("click", e => {
    if (e.target.id === "writeOpinionModal") closeWriteOpinionModal();
  });

  document.getElementById("openAllOpinionsBtn")?.addEventListener("click", openAllOpinionsModal);
  document.getElementById("closeAllOpinionsBtn")?.addEventListener("click", closeAllOpinionsModal);
  document.getElementById("allOpinionsModal")?.addEventListener("click", e => {
    if (e.target.id === "allOpinionsModal") closeAllOpinionsModal();
  });

  document.querySelectorAll("#opStarPicker .op-star-btn").forEach(btn => {
    btn.addEventListener("click", () => setStarRatingUI(Number(btn.dataset.star)));
  });
  document.getElementById("opStarClearBtn")?.addEventListener("click", () => setStarRatingUI(0));

  const textInput = document.getElementById("opTextInput");
  const charCount = document.getElementById("opCharCount");
  textInput?.addEventListener("input", () => {
    if (charCount) charCount.textContent = `${textInput.value.length} / 400`;
  });

  document.querySelectorAll("#opinionFilters .op-filter").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#opinionFilters .op-filter").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activeOpFilter = btn.dataset.opFilter || "all";
      renderOpinionsUI();
    });
  });

  const track = document.getElementById("opinionsTrack");
  const slideOpBy = dir => {
    if (!track) return;
    const slides = track.querySelectorAll(".op-card, .op-more-slide-card");
    const step = slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth * 0.85;
    track.scrollBy({ left: dir * step, behavior: "smooth" });
  };
  document.getElementById("opPrevBtn")?.addEventListener("click", () => slideOpBy(-1));
  document.getElementById("opNextBtn")?.addEventListener("click", () => slideOpBy(1));

  if (track) {
    let opRaf = false;
    track.addEventListener("scroll", () => {
      if (opRaf) return;
      opRaf = true;
      requestAnimationFrame(() => {
        updateOpCarouselState();
        opRaf = false;
      });
    }, { passive: true });
  }

  document.getElementById("allOpSearchInput")?.addEventListener("input", () => {
    allOpVisibleLimit = 10;
    renderAllOpinionsModalList();
  });
  document.getElementById("allOpCategoryFilter")?.addEventListener("change", () => {
    allOpVisibleLimit = 10;
    renderAllOpinionsModalList();
  });
  document.getElementById("allOpSortSelect")?.addEventListener("change", () => {
    allOpVisibleLimit = 10;
    renderAllOpinionsModalList();
  });
  document.getElementById("allOpLoadMoreBtn")?.addEventListener("click", () => {
    allOpVisibleLimit += 10;
    renderAllOpinionsModalList();
  });

  document.getElementById("writeOpinionForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    if (!db) {
      window.showCholoToast?.("Firebase config missing!");
      return;
    }
    if (!currentUser) {
      window.showCholoToast?.(getLang() === "bn" ? "মতামত দিতে Google দিয়ে লগইন করুন।" : "Please sign in with Google to post your opinion.");
      await handleGoogleLogin();
      if (!currentUser) return;
    }

    const txt = (document.getElementById("opTextInput")?.value || "").trim();
    if (txt.length < 3) {
      window.showCholoToast?.(getLang() === "bn" ? "অন্তত ৩ অক্ষরের মতামত লিখুন।" : "Please write at least 3 characters.");
      return;
    }

    const btn = document.getElementById("submitOpinionBtn");
    btn.disabled = true;
    const origText = btn.textContent;
    btn.textContent = getLang() === "bn" ? "পোস্ট হচ্ছে..." : "Posting...";

    try {
      // Check latest Admin moderation setting before writing
      await loadOpinionSettings();
      const statusVal = opinionRequireApproval ? "pending" : "approved";
      const nowIso = new Date().toISOString();

      const newDoc = {
        uid: currentUser.uid,
        authorName: currentUser.displayName || "Cholo Biddut Learner",
        authorPhoto: currentUser.photoURL || "",
        category: document.getElementById("opCategorySelect")?.value || "REVIEW",
        rating: Math.max(0, Math.min(5, Math.floor(selectedOpRating))),
        text: txt,
        status: statusVal,
        isPinned: false,
        adminReply: "",
        adminReplyAt: "",
        createdAt: nowIso,
        updatedAt: nowIso
      };

      const ref = await addDoc(collection(db, "opinions"), newDoc);
      cachedOpinions.unshift({ id: ref.id, ...newDoc });

      e.target.reset();
      setStarRatingUI(0);
      if (charCount) charCount.textContent = "0 / 400";
      closeWriteOpinionModal();
      renderOpinionsUI();

      window.showCholoToast?.(
        statusVal === "pending"
          ? (getLang() === "bn" ? "✅ ধন্যবাদ! অ্যাডমিন অনুমোদনের পর এটি সবার জন্য দেখাবে।" : "✅ Submitted! It will appear publicly after Admin approval.")
          : (getLang() === "bn" ? "✅ আপনার মতামত প্রকাশিত হয়েছে!" : "✅ Your opinion is now live!"),
        "success"
      );
    } catch (err) {
      window.showCholoToast?.("Failed to post: " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      if (!document.getElementById("writeOpinionModal")?.classList.contains("hidden")) {
        closeWriteOpinionModal();
      } else if (!document.getElementById("allOpinionsModal")?.classList.contains("hidden")) {
        closeAllOpinionsModal();
      }
    }
  });
}

// ==========================================
// 4. USER TRACKING + LEADERBOARD SYNC
// ==========================================
async function recordUserProfile(user, correctCount, solvedCount, badges = []) {
  if (!user || !db) return;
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
  if (!currentUser || !db) return;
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
  if (!db) return;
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
  if (!db) {
    tbody.innerHTML = `<tr><td colspan="5" class="lb-empty">firebase-backend.js-এ তোমার আসল apiKey, messagingSenderId ও appId বসাও।</td></tr>`;
    return;
  }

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
    tbody.innerHTML = `<tr><td colspan="5" class="lb-empty">Leaderboard load failed: ${escapeHTML(err.message)}</td></tr>`;
  }
}

// ==========================================
// 5. PROJECTS, SWIPE CAROUSEL & YOUTUBE VIDEOS
// ==========================================
function closeProjectModal() {
  const modal = document.getElementById("projectDetailModal");
  const embedWrap = document.getElementById("projModalEmbed");
  if (embedWrap) {
    embedWrap.innerHTML = "";
    embedWrap.classList.add("hidden");
  }
  modal?.classList.add("hidden");
  document.body.style.overflow = "";
}

function openProjectModal(proj) {
  const modal = document.getElementById("projectDetailModal");
  if (!modal || !proj) return;

  const lang = getLang();
  const ytUrl = safeUrl(proj.youtubeUrl);
  const ytId = extractYouTubeId(ytUrl);
  const customThumb = safeUrl(proj.thumbnailUrl);
  const codeUrl = safeUrl(proj.codeUrl);
  const typeUpper = String(proj.type || "PROJECT").toUpperCase();

  document.getElementById("projModalBadges").innerHTML = `
    <span class="proj-type-pill ${typeUpper.toLowerCase()}">${escapeHTML(typeUpper)}</span>
    ${proj.isPinned ? `<span class="proj-pinned-pill">★ ${lang === "bn" ? "ফিচার্ড" : "FEATURED"}</span>` : ""}
  `;
  document.getElementById("projModalTitle").textContent = proj.title || "";
  document.getElementById("projModalDate").textContent = formatDateLabel(proj.createdAt);

  const fullText = proj.description || proj.summary || "";
  document.getElementById("projModalDesc").innerHTML = escapeHTML(fullText).replace(/\n/g, "<br />");

  const embedWrap = document.getElementById("projModalEmbed");
  if (ytId) {
    embedWrap.innerHTML = `<iframe src="https://www.youtube.com/embed/${ytId}?rel=0" title="${escapeHTML(proj.title || "YouTube Video")}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe>`;
    embedWrap.classList.remove("hidden");
  } else if (customThumb) {
    embedWrap.innerHTML = `<img src="${escapeHTML(customThumb)}" alt="${escapeHTML(proj.title || "Project")}" />`;
    embedWrap.classList.remove("hidden");
  } else {
    embedWrap.innerHTML = "";
    embedWrap.classList.add("hidden");
  }

  const comps = Array.isArray(proj.components)
    ? proj.components
    : String(proj.components || "").split(",").map(s => s.trim()).filter(Boolean);
  const compWrap = document.getElementById("projModalComponentsWrap");
  const compEl = document.getElementById("projModalComponents");
  if (comps.length > 0) {
    compEl.innerHTML = comps.map(c => `<span class="proj-chip">${escapeHTML(c)}</span>`).join("");
    compWrap.classList.remove("hidden");
  } else {
    compWrap.classList.add("hidden");
  }

  const linksEl = document.getElementById("projModalLinks");
  let linksHtml = "";
  if (ytUrl) {
    linksHtml += `<a href="${escapeHTML(ytUrl)}" target="_blank" rel="noopener noreferrer" class="yt-watch-btn" style="padding:10px 16px;">▶ ${lang === "bn" ? "YouTube-এ দেখুন" : "Watch on YouTube"}</a>`;
  }
  if (codeUrl) {
    const label = escapeHTML(proj.codeLabel || (lang === "bn" ? "কোড / ফাইল দেখুন" : "Open Code / Docs"));
    linksHtml += `<a href="${escapeHTML(codeUrl)}" target="_blank" rel="noopener noreferrer" class="btn-primary" style="min-height:40px; padding:8px 16px;">${label} ↗</a>`;
  }
  linksEl.innerHTML = linksHtml;

  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function updateProjViewToggleText() {
  const btn = document.getElementById("projViewToggleBtn");
  const label = document.getElementById("projViewToggleLabel");
  if (!btn || !label) return;
  const lang = getLang();
  const isList = projectViewMode === "list";

  btn.classList.toggle("is-list", isList);
  btn.setAttribute("aria-pressed", String(isList));
  label.setAttribute("data-en", isList ? "⇆ Swipe View" : "⊞ View All");
  label.setAttribute("data-bn", isList ? "⇆ সোয়াইপ ভিউ" : "⊞ সবগুলো");
  label.textContent = lang === "bn" ? label.getAttribute("data-bn") : label.getAttribute("data-en");
}

function updateProjCarouselState() {
  const grid = document.getElementById("projectsGrid");
  const controls = document.getElementById("projCarouselControls");
  const prevBtn = document.getElementById("projPrevBtn");
  const nextBtn = document.getElementById("projNextBtn");
  const counterEl = document.getElementById("projCounter");
  const dotsEl = document.getElementById("projDots");
  if (!grid || !controls) return;

  const cards = [...grid.querySelectorAll(".project-card")];
  const total = cards.length;
  const showCarouselUI = projectViewMode === "carousel" && total > 1;

  controls.classList.toggle("hidden", !showCarouselUI);
  prevBtn?.classList.toggle("hidden", !showCarouselUI);
  nextBtn?.classList.toggle("hidden", !showCarouselUI);

  if (!showCarouselUI) return;

  const step = cards.length > 1 ? Math.max(120, cards[1].offsetLeft - cards[0].offsetLeft) : grid.clientWidth;
  let activeIdx = Math.round(grid.scrollLeft / step);
  if (grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 8) activeIdx = total - 1;
  activeIdx = Math.max(0, Math.min(total - 1, activeIdx));

  if (counterEl) counterEl.textContent = `${activeIdx + 1} / ${total}`;
  if (prevBtn) prevBtn.disabled = grid.scrollLeft <= 4;
  if (nextBtn) nextBtn.disabled = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 8;

  if (dotsEl) {
    dotsEl.querySelectorAll(".proj-dot").forEach((dot, i) => {
      dot.classList.toggle("active", i === activeIdx);
    });
  }
}

function buildProjCarouselDots(total) {
  const dotsEl = document.getElementById("projDots");
  const grid = document.getElementById("projectsGrid");
  if (!dotsEl || !grid) return;

  dotsEl.innerHTML = "";
  if (total > 12) return;

  for (let i = 0; i < total; i++) {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = `proj-dot ${i === 0 ? "active" : ""}`;
    dot.setAttribute("aria-label", `Go to slide ${i + 1}`);
    dot.addEventListener("click", () => {
      const cards = grid.querySelectorAll(".project-card");
      if (!cards[i] || !cards[0]) return;
      grid.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: "smooth" });
    });
    dotsEl.appendChild(dot);
  }
}

function renderProjectsUI() {
  const grid = document.getElementById("projectsGrid");
  if (!grid) return;
  const lang = getLang();

  grid.classList.toggle("is-carousel", projectViewMode === "carousel");
  grid.classList.toggle("is-compact-list", projectViewMode === "list");
  updateProjViewToggleText();

  const visible = cachedProjects
    .filter(p => p.isActive !== false)
    .filter(p => activeProjectFilter === "all" || String(p.type || "PROJECT").toUpperCase() === activeProjectFilter)
    .sort((a, b) => {
      if (Boolean(b.isPinned) !== Boolean(a.isPinned)) return b.isPinned ? 1 : -1;
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });

  grid.dataset.count = String(visible.length);

  if (!visible.length) {
    grid.innerHTML = `
      <div class="project-empty-card">
        <p style="color:var(--text-muted); margin-bottom:12px;">
          ${lang === "bn" ? "এই ক্যাটাগরিতে এখনো কোনো প্রজেক্ট বা ভিডিও যুক্ত করা হয়নি।" : "No projects, experiments, or videos published in this category yet."}
        </p>
        <a href="https://youtube.com/@cholobiddut?si=h1rgq0c96xgEDLVs" target="_blank" rel="noopener noreferrer" class="yt-watch-btn">
          ▶ ${lang === "bn" ? "YouTube চ্যানেল ভিজিট করুন" : "Visit @cholobiddut on YouTube"}
        </a>
      </div>
    `;
    updateProjCarouselState();
    return;
  }

  const useLightThumb = projectViewMode === "list" && window.innerWidth <= 640;
  grid.innerHTML = "";

  visible.forEach(p => {
    const typeUpper = String(p.type || "PROJECT").toUpperCase();
    const ytUrl = safeUrl(p.youtubeUrl);
    const ytId = extractYouTubeId(ytUrl);
    const customThumb = safeUrl(p.thumbnailUrl);
    const primaryThumb = customThumb || (
      ytId ? `https://img.youtube.com/vi/${ytId}/${useLightThumb ? "mqdefault" : "maxresdefault"}.jpg` : ""
    );
    const fallbackThumb = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : "";

    const comps = Array.isArray(p.components)
      ? p.components
      : String(p.components || "").split(",").map(s => s.trim()).filter(Boolean);

    const card = document.createElement("article");
    card.className = `project-card ${p.isPinned ? "pinned" : ""}`;

    const thumbBox = document.createElement("div");
    thumbBox.className = "proj-thumb-media";

    const fallbackIcon = typeUpper === "VIDEO" ? "🎬" : typeUpper === "EXPERIMENT" ? "🔬" : "⚡";
    const fallbackArt = document.createElement("div");
    fallbackArt.className = "proj-fallback-art";
    fallbackArt.innerHTML = `<span class="proj-fb-icon">${fallbackIcon}</span><span>CHOLO BIDDUT // ${escapeHTML(typeUpper)}</span>`;
    thumbBox.appendChild(fallbackArt);

    if (primaryThumb) {
      const img = document.createElement("img");
      img.className = "proj-thumb-img";
      img.src = primaryThumb;
      img.alt = p.title || "Project thumbnail";
      img.loading = "lazy";
      img.decoding = "async";
      if (fallbackThumb && primaryThumb !== fallbackThumb) img.dataset.fallback = fallbackThumb;
      img.addEventListener("error", () => {
        if (img.dataset.fallback && !img.dataset.fbUsed) {
          img.dataset.fbUsed = "1";
          img.src = img.dataset.fallback;
        } else {
          img.remove();
          fallbackArt.style.display = "flex";
        }
      });
      img.addEventListener("load", () => {
        if (img.dataset.fallback && !img.dataset.fbUsed && img.naturalWidth <= 120) {
          img.dataset.fbUsed = "1";
          img.src = img.dataset.fallback;
        }
      });
      fallbackArt.style.display = "none";
      thumbBox.appendChild(img);
    }

    if (ytId) {
      const playBtn = document.createElement("div");
      playBtn.className = "proj-play-btn";
      playBtn.setAttribute("aria-hidden", "true");
      thumbBox.appendChild(playBtn);
    }

    thumbBox.addEventListener("click", () => openProjectModal(p));
    card.appendChild(thumbBox);

    const body = document.createElement("div");
    body.className = "proj-body";

    const metaRow = document.createElement("div");
    metaRow.className = "proj-body-meta";
    metaRow.innerHTML = `
      <span class="proj-type-pill ${typeUpper.toLowerCase()}">${typeUpper === "VIDEO" ? "▶ VIDEO" : escapeHTML(typeUpper)}</span>
      ${p.isPinned ? `<span class="proj-pinned-pill">★ ${lang === "bn" ? "ফিচার্ড" : "FEATURED"}</span>` : (p.createdAt ? `<span class="notice-date">${escapeHTML(formatDateLabel(p.createdAt))}</span>` : "")}
    `;
    body.appendChild(metaRow);

    const titleEl = document.createElement("h3");
    titleEl.className = "proj-title";
    titleEl.textContent = p.title || "Untitled Project";
    titleEl.addEventListener("click", () => openProjectModal(p));
    body.appendChild(titleEl);

    if (p.summary || p.description) {
      const sumEl = document.createElement("p");
      sumEl.className = "proj-summary";
      sumEl.textContent = p.summary || p.description;
      body.appendChild(sumEl);
    }

    if (comps.length > 0) {
      const chipsWrap = document.createElement("div");
      chipsWrap.className = "proj-chips";
      chipsWrap.innerHTML = comps.slice(0, 3).map(c => `<span class="proj-chip">${escapeHTML(c)}</span>`).join("");
      body.appendChild(chipsWrap);
    }

    const footer = document.createElement("div");
    footer.className = "proj-footer";

    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "proj-open-btn";
    openBtn.textContent = ytId
      ? (lang === "bn" ? "▶ দেখুন" : "▶ Watch & Details")
      : (lang === "bn" ? "বিস্তারিত →" : "View Details →");
    openBtn.addEventListener("click", () => openProjectModal(p));
    footer.appendChild(openBtn);

    if (ytUrl) {
      const ytLink = document.createElement("a");
      ytLink.className = "proj-yt-mini-link";
      ytLink.href = ytUrl;
      ytLink.target = "_blank";
      ytLink.rel = "noopener noreferrer";
      ytLink.textContent = "YouTube ↗";
      footer.appendChild(ytLink);
    }

    body.appendChild(footer);
    card.appendChild(body);
    grid.appendChild(card);
  });

  grid.scrollLeft = 0;
  buildProjCarouselDots(visible.length);
  requestAnimationFrame(updateProjCarouselState);
}

async function loadProjects() {
  const grid = document.getElementById("projectsGrid");
  if (!db) {
    if (grid) grid.innerHTML = `<div class="project-empty-card"><p style="color:var(--text-muted);">firebase-backend.js-এ তোমার আসল apiKey, messagingSenderId ও appId বসাও।</p></div>`;
    return;
  }
  try {
    const snap = await getDocs(collection(db, "projects"));
    cachedProjects = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderProjectsUI();
  } catch (err) {
    console.warn("Projects load info:", err.message);
    if (grid) grid.innerHTML = `<div class="project-empty-card"><p style="color:var(--text-muted);">Projects load failed: ${escapeHTML(err.message)}</p></div>`;
  }
}

// ==========================================
// 6. NOTICES & STUDY NOTES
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
  const listEl = document.getElementById("noticesList");
  if (!db) {
    if (listEl) listEl.innerHTML = `<div class="notice-card"><p style="color:var(--text-muted);">firebase-backend.js-এ তোমার আসল apiKey, messagingSenderId ও appId বসাও।</p></div>`;
    return;
  }
  try {
    const snap = await getDocs(collection(db, "notices"));
    cachedNotices = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderNoticesUI();
  } catch (err) {
    console.warn("Notices load info:", err.message);
    if (listEl) listEl.innerHTML = `<div class="notice-card"><p style="color:var(--text-muted);">Notices load failed: ${escapeHTML(err.message)}</p></div>`;
  }
}

// ==========================================
// 7. LOAD DYNAMIC CLOUD QUESTIONS & CALCULATORS
// ==========================================
async function loadAllCloudContent() {
  if (!db) return;
  try {
    const [qSnap, calcSnap] = await Promise.all([
      getDocs(collection(db, "questions")),
      getDocs(collection(db, "custom_calculators"))
    ]);

    if (!qSnap.empty && window.appendDatabaseQuestions) {
      window.appendDatabaseQuestions(qSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    }
    if (!calcSnap.empty && window.registerCloudCalculators) {
      window.registerCloudCalculators(calcSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    }
  } catch (err) {
    console.warn("Cloud content load info:", err.message);
  }
}

// ==========================================
// 8. COMMUNITY USER QUESTION SUBMISSION
// ==========================================
function initUserSubmissionForm() {
  const form = document.getElementById("userSubmitQForm");
  if (!form) return;

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!db) {
      window.showCholoToast?.("Firebase config missing!");
      return;
    }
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
// 9. AUTH UI (DESKTOP + MOBILE DRAWER + ACCOUNT SHEET)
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
        <a href="#projects" id="sheetProjectsLink" class="sheet-link-btn"><span>🚀 ${lang === "bn" ? "প্রজেক্ট ও ভিডিও" : "Projects & Videos"}</span><span>→</span></a>
        <a href="#notices" id="sheetNoticesLink" class="sheet-link-btn"><span>📢 ${lang === "bn" ? "নোটিশ ও স্টাডি নোট" : "Notices & Study Notes"}</span><span>→</span></a>
        <a href="#opinions" id="sheetOpinionsLink" class="sheet-link-btn"><span>💬 ${lang === "bn" ? "সবার মতামত ও রিভিউ" : "User Opinions"}</span><span>→</span></a>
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
        ${lang === "bn" ? "স্কোর সেভ করতে, ব্যাজ আনলক করতে, লাইক ও মতামত দিতে Google দিয়ে লগইন করুন।" : "Sign in with Google to save your progress, like facts, share opinions, and join the Leaderboard."}
      </p>

      ${statsHTML}

      <div class="sheet-actions">
        <button type="button" id="sheetLoginBtn" class="google-login-btn full-w" style="min-height:46px;">
          ${googleSVG}
          <span>${lang === "bn" ? "Google দিয়ে লগইন করুন" : "Sign in with Google"}</span>
        </button>
        <a href="#projects" id="sheetProjectsLink" class="sheet-link-btn"><span>🚀 ${lang === "bn" ? "প্রজেক্ট ও ভিডিও" : "Projects & Videos"}</span><span>→</span></a>
        <a href="#notices" id="sheetNoticesLink" class="sheet-link-btn"><span>📢 ${lang === "bn" ? "নোটিশ ও স্টাডি নোট" : "Notices & Study Notes"}</span><span>→</span></a>
        <a href="#opinions" id="sheetOpinionsLink" class="sheet-link-btn"><span>💬 ${lang === "bn" ? "সবার মতামত ও রিভিউ" : "User Opinions"}</span><span>→</span></a>
        <a href="#leaderboard" id="sheetLbLink" class="sheet-link-btn"><span>🏆 ${lang === "bn" ? "গ্লোবাল লিডারবোর্ড" : "Global Leaderboard"}</span><span>→</span></a>
        <button type="button" id="sheetSubmitBtn" class="sheet-link-btn"><span>➕ ${lang === "bn" ? "নতুন প্রশ্ন পাঠান" : "Submit a Question"}</span><span>→</span></button>
      </div>
    `;

    document.getElementById("sheetLoginBtn")?.addEventListener("click", handleGoogleLogin);
  }

  ["sheetProjectsLink", "sheetNoticesLink", "sheetOpinionsLink", "sheetLbLink"].forEach(id => {
    document.getElementById(id)?.addEventListener("click", () => {
      window.closeCholoAccountSheet?.();
    });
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

  if (bottomAuthDot) bottomAuthDot.classList.toggle("hidden", !user);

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
      lbStatus.innerHTML = initErrorMsg
        ? `⚠️ Firebase init error: ${escapeHTML(initErrorMsg)}`
        : `🔒 Sign in with Google to save your progress, unlock badges, and appear on the Leaderboard!`;
    }
  }

  renderAccountSheet(user);
  updateOpinionModeNote();
}

// ==========================================
// 10. SAFE INITIALIZATION & GLOBAL BRIDGE
// ==========================================
window.CholoBackend = {
  syncScoreToCloud,
  loadLeaderboard,
  loadNotices,
  loadProjects,
  loadOpinions,
  loadCloudFactsAndLikes,
  getFactLikeState,
  toggleFactLike,
  toggleOpinionLike,
  openWriteOpinionModal,
  openAllOpinionsModal,
  refreshAuthUI: () => {
    renderAuthUI(currentUser);
    renderNoticesUI();
    renderProjectsUI();
    renderOpinionsUI();
    setStarRatingUI(selectedOpRating);
    window.updateCholoFactLikeUI?.(false);
  }
};

function initBackend() {
  if (backendInitialized) return;
  backendInitialized = true;

  renderAuthUI(currentUser);
  initOpinionsUI();

  document.getElementById("refreshLbBtn")?.addEventListener("click", loadLeaderboard);
  document.getElementById("refreshNoticesBtn")?.addEventListener("click", loadNotices);
  document.getElementById("refreshProjectsBtn")?.addEventListener("click", loadProjects);

  document.getElementById("dismissTopNoticeBtn")?.addEventListener("click", () => {
    const banner = document.getElementById("topNoticeBanner");
    if (banner?.dataset.noticeId) {
      sessionStorage.setItem(`cb_dismissed_notice_${banner.dataset.noticeId}`, "1");
    }
    banner?.classList.add("hidden");
  });

  document.querySelectorAll("#projectFilters .proj-filter").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#projectFilters .proj-filter").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activeProjectFilter = btn.dataset.projFilter || "all";
      renderProjectsUI();
    });
  });

  document.getElementById("projViewToggleBtn")?.addEventListener("click", () => {
    projectViewMode = projectViewMode === "carousel" ? "list" : "carousel";
    renderProjectsUI();
  });

  const pGridEl = document.getElementById("projectsGrid");
  const slideProjBy = dir => {
    if (!pGridEl) return;
    const cards = pGridEl.querySelectorAll(".project-card");
    const step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : pGridEl.clientWidth * 0.85;
    pGridEl.scrollBy({ left: dir * step, behavior: "smooth" });
  };
  document.getElementById("projPrevBtn")?.addEventListener("click", () => slideProjBy(-1));
  document.getElementById("projNextBtn")?.addEventListener("click", () => slideProjBy(1));

  if (pGridEl) {
    let projRaf = false;
    pGridEl.addEventListener("scroll", () => {
      if (projRaf || projectViewMode !== "carousel") return;
      projRaf = true;
      requestAnimationFrame(() => {
        updateProjCarouselState();
        projRaf = false;
      });
    }, { passive: true });
  }

  document.getElementById("closeProjectModalBtn")?.addEventListener("click", closeProjectModal);
  document.getElementById("projectDetailModal")?.addEventListener("click", e => {
    if (e.target.id === "projectDetailModal") closeProjectModal();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !document.getElementById("projectDetailModal")?.classList.contains("hidden")) {
      closeProjectModal();
    }
  });

  initUserSubmissionForm();
  loadLeaderboard();
  loadProjects();
  loadNotices();
  loadOpinionSettings();
  loadOpinions();
  loadCloudFactsAndLikes();
  loadAllCloudContent();

  if (auth) {
    onAuthStateChanged(auth, async user => {
      currentUser = user;
      renderAuthUI(user);
      await Promise.allSettled([
        loadUserFactLikes(user),
        loadUserOpinionLikes(user),
        loadOpinions()
      ]);
      if (user) {
        await mergeCloudAndLocalScore(user);
      }
      await loadLeaderboard();
    });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initBackend);
} else {
  initBackend();
}
