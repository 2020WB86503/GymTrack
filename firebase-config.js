
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDvV8bPudVm76U2guczG8FfvqORyPoYk_4",
  authDomain: "gym-registration-6ed5b.firebaseapp.com",
  projectId: "gym-registration-6ed5b",
  storageBucket: "gym-registration-6ed5b.firebasestorage.app",
  messagingSenderId: "179776597288",
  appId: "1:179776597288:web:15d5e4a44ace9a1d04341d"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };
