// 1. Firebase CDN থেকে প্রয়োজনীয় মডিউল ইমপোর্ট করা
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, doc, setDoc, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// 2. তোমার Firebase প্রজেক্টের কনফিগারেশন (নিজের তথ্য বসাবে)
const firebaseConfig = {
  apiKey: "AIzaSyB5JJwIRV1OKL2jiN_0p_-G_RaBwhd5LgI",
  authDomain: "cholo-biddut-lab.firebaseapp.com",
  projectId: "cholo-biddut-lab",
  storageBucket: "cholo-biddut-lab.firebasestorage.app",
  messagingSenderId: "740482071215",
  appId: "1:740482071215:web:13d451d019c8949cec325a",
  measurementId: "G-NXP2H5DGWS"
};
// 3. Firebase অ্যাপ, অথেনটিকেশন ও ডাটাবেস চালু করা
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

// 4. Google দিয়ে লগইন ও লগআউট ফাংশন
export async function loginWithGoogle() {
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function logoutUser() {
  await signOut(auth);
}

// 5. ইউজারের স্কোর Leaderboard-এ সেভ করার ফাংশন
export async function saveUserScore(user, correctCount, solvedCount) {
  if (!user) return;
  const userRef = doc(db, "leaderboard", user.uid);
  await setDoc(userRef, {
    name: user.displayName,
    photo: user.photoURL,
    correct: correctCount,
    solved: solvedCount,
    updatedAt: new Date().toISOString()
  }, { merge: true });
}

// 6. টপ ১০ ইউজারের Leaderboard ডাটা নিয়ে আসার ফাংশন
export async function getTopLeaderboard() {
  const q = query(collection(db, "leaderboard"), orderBy("correct", "desc"), limit(10));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => d.data());
}

// 7. ডাটাবেস থেকে নতুন প্রশ্ন লোড করার ফাংশন
export async function fetchQuestionsFromDB() {
  const snapshot = await getDocs(collection(db, "questions"));
  return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
}

// 8. লগইন অবস্থা পর্যবেক্ষণ করা
export function watchAuthState(callback) {
  onAuthStateChanged(auth, callback);
}