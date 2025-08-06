import { auth, db } from './firebase-config.js';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import {
  doc, setDoc, getDoc, updateDoc, collection, getDocs
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";

// ===== Register/Login/Logout (Unchanged) =====

window.register = async function () {
  console.log("Register clicked");
  try {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const role = document.getElementById('roleSelect')?.value;

    if (!email || !password || !role) {
      alert("Please fill all fields including role.");
      return;
    }

    const userCred = await createUserWithEmailAndPassword(auth, email, password);
    await setDoc(doc(db, "users", userCred.user.uid), {
      email,
      role,
      schedule: {
        Monday: "", Tuesday: "", Wednesday: "", Thursday: "", Friday: "", Saturday: "", Sunday: ""
      },
      measurements: []
    });

    alert("Registered Successfully. Please log in.");
  } catch (error) {
    console.error("Registration Error:", error);
    alert("Registration Error: " + error.message);
  }
};

window.login = async function () {
  console.log("Login clicked");
  try {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    if (!email || !password) {
      alert("Please enter email and password.");
      return;
    }

    const userCred = await signInWithEmailAndPassword(auth, email, password);
    const userEmail = userCred.user.email;

    if (userEmail === "admin@gmail.com") {
      window.location.href = "admin.html";
      return;
    }

    const docSnap = await getDoc(doc(db, "users", userCred.user.uid));
    const role = docSnap.data().role;
    window.location.href = role === "trainer" ? "trainer.html" : "user.html";
  } catch (error) {
    console.error("Login Error:", error);
    alert("Login Error: " + error.message);
  }
};

window.logout = function () {
  signOut(auth).then(() => location.href = "login.html");
};

// ===== Custom Registration (Free Trial Plan) =====

window.customRegister = function () {
  const name = document.getElementById("regName").value.trim();
  const phone = document.getElementById("regPhone").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const password = document.getElementById("regPassword").value;
  const confirm = document.getElementById("regConfirm").value;
  const role = document.getElementById("regRole").value;

  if (!name || !phone || !email || !password || !confirm || !role) {
    alert("Please fill all fields.");
    return;
  }
  if (password !== confirm) {
    alert("Passwords do not match.");
    return;
  }

  createUserWithEmailAndPassword(auth, email, password)
    .then((userCredential) => {
      const uid = userCredential.user.uid;

      const trialExpiry = new Date();
      trialExpiry.setDate(trialExpiry.getDate() + 7);

      return setDoc(doc(db, "users", uid), {
        name,
        phone,
        email,
        role,
        schedule: {},
        plan: "Free Trial",
        planExpiry: trialExpiry.toISOString(),
        measurements: [],
        createdAt: new Date().toISOString()
      });
    })
    .then(() => {
      alert("Registration successful!");
      document.getElementById("registerModal").style.display = "none";
    })
    .catch((error) => {
      console.error("Registration Error:", error);
      alert("Registration failed: " + error.message);
    });
};

// ===== Auth State and Dashboard Updates =====

onAuthStateChanged(auth, async user => {
  if (user) {
    const userRef = doc(db, "users", user.uid);
    const snap = await getDoc(userRef);
    const data = snap.data();

    // User Dashboard
    if (location.pathname.includes("user.html")) {
      document.getElementById("username").textContent = data.name || "User";
      document.getElementById("userFullName").textContent = data.name || "N/A";
      document.getElementById("userPhone").textContent = data.phone || "N/A";
      document.getElementById("userJoinDate").textContent = data.createdAt ? new Date(data.createdAt).toLocaleDateString() : "N/A";
      document.getElementById("userPlan").textContent = data.plan || "N/A";
      document.getElementById("userExpiry").textContent = data.planExpiry ? new Date(data.planExpiry).toLocaleDateString() : "N/A";

      const last = data.measurements?.slice(-1)[0];
      document.getElementById("lastMeasurement").innerText = last ?
        `Height: ${last.height}, Weight: ${last.weight}` : "No records yet";

      const schedule = data.schedule;
      const tbody = document.getElementById("scheduleBody");
      for (const [day, activity] of Object.entries(schedule)) {
        const row = document.createElement("tr");
        row.innerHTML = `<td>${day}</td><td>${activity}</td>`;
        tbody.appendChild(row);
      }
    }

    // Trainer Dashboard
    if (location.pathname.includes("trainer.html")) {
      // Trainer's own info
      document.getElementById("trainerName").textContent = data.name || "N/A";
      document.getElementById("trainerPhone").textContent = data.phone || "N/A";
      document.getElementById("trainerJoinDate").textContent = data.createdAt ? new Date(data.createdAt).toLocaleDateString() : "N/A";

      // Populate user dropdown
      const usersSnap = await getDocs(collection(db, "users"));
      const userSelect = document.getElementById("userSelect");
      usersSnap.forEach(docu => {
        if (docu.data().role === "user") {
          const opt = document.createElement("option");
          opt.value = docu.id;
          opt.textContent = docu.data().email;
          userSelect.appendChild(opt);
        }
      });

      // Show selected user's plan/expiry on change
      document.getElementById("userSelect").addEventListener("change", async function () {
        const userId = this.value;
        const snap = await getDoc(doc(db, "users", userId));
        const userData = snap.data();

        document.getElementById("plan").textContent = userData.plan || "N/A";
        document.getElementById("expiryDate").textContent = userData.planExpiry
          ? new Date(userData.planExpiry).toLocaleDateString()
          : "N/A";
      });
    }

    // Admin Dashboard
    if (location.pathname.includes("admin.html")) {
      const usersSnap = await getDocs(collection(db, "users"));
      let userCount = 0, trainerCount = 0;
      usersSnap.forEach(docu => {
        const role = docu.data().role;
        if (role === "user") userCount++;
        if (role === "trainer") trainerCount++;
      });
      document.getElementById("totalUsers").textContent = userCount;
      document.getElementById("totalTrainers").textContent = trainerCount;
    }
  }
});

// ===== Update Measurement =====

window.updateMeasurement = async function () {
  const userId = document.getElementById("userSelect").value;
  const height = document.getElementById("height").value;
  const weight = document.getElementById("weight").value;
  const ref = doc(db, "users", userId);
  const snap = await getDoc(ref);
  const prev = snap.data().measurements || [];
  prev.push({ height, weight, date: new Date().toISOString() });
  await updateDoc(ref, { measurements: prev });
  alert("Updated");
};

// ===== Update Schedule =====
window.updateSchedule = async function () {
  const userId = document.getElementById("userSelect").value;
  const schedule = {};
  document.querySelectorAll("#trainerScheduleTable select").forEach(select => {
    schedule[select.dataset.day] = select.value;
  });
  await updateDoc(doc(db, "users", userId), { schedule });
  alert("Schedule Updated");
};


// ===== Renew Membership =====

window.renewMembership = async function () {
  const userId = document.getElementById("userSelect").value;
  const plan = document.getElementById("planSelect").value;

  let expiryDate = new Date();
  if (plan === "Monthly") expiryDate.setMonth(expiryDate.getMonth() + 1);
  else if (plan === "Quarterly") expiryDate.setMonth(expiryDate.getMonth() + 3);
  else if (plan === "Yearly") expiryDate.setFullYear(expiryDate.getFullYear() + 1);

  await updateDoc(doc(db, "users", userId), {
    plan,
    planExpiry: expiryDate.toISOString()
  });

  document.getElementById("plan").textContent = plan;
  document.getElementById("expiryDate").textContent = expiryDate.toLocaleDateString();
  document.getElementById("renewMsg").textContent = `Plan updated to ${plan}, valid till ${expiryDate.toLocaleDateString()}`;
};
