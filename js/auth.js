const AUTH_USERS_KEY = "authUsers";
const AUTH_SESSION_KEY = "currentUser";
const AUTH_PENDING_KEY = "pendingOtp";
const ADMIN_IDENTITIES = ["mribin405@gmail.com", "8111816146", "8075216948"];

let loginType = "email";

const loginShell = document.getElementById("loginShell");
const authStatus = document.getElementById("authStatus");
const loginName = document.getElementById("loginName");
const loginIdentity = document.getElementById("loginIdentity");
const loginIdentityLabel = document.getElementById("loginIdentityLabel");
const otpPanel = document.getElementById("otpPanel");
const otpInput = document.getElementById("otpInput");
const currentUserLabel = document.getElementById("currentUserLabel");

function getUsers() {
  return JSON.parse(localStorage.getItem(AUTH_USERS_KEY) || "[]");
}

function normalizeIdentity(identity) {
  return identity.toLowerCase().replace(/[\s-]/g, "");
}

function getUserRole(identity) {
  return ADMIN_IDENTITIES.includes(normalizeIdentity(identity)) ? "admin" : "user";
}

window.getCurrentUser = function () {
  return JSON.parse(localStorage.getItem(AUTH_SESSION_KEY) || "null");
};

window.isCurrentAdmin = function () {
  return window.getCurrentUser()?.role === "admin";
};

window.updateAdminAccess = function () {
  document.body.classList.toggle("is-admin", window.isCurrentAdmin());
};

function saveUsers(users) {
  localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
}

function setStatus(message, type = "") {
  authStatus.className = `auth-status ${type}`.trim();
  authStatus.innerHTML = message;
}

function validateIdentity(value) {
  if (loginType === "email") {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }
  return /^\+?\d{10,15}$/.test(value.replace(/[\s-]/g, ""));
}

function showApp(user) {
  loginShell.style.display = "none";
  document.body.classList.remove("auth-locked");
  document.body.classList.add("auth-ready");
  user.role = user.role || getUserRole(user.identity);
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(user));
  currentUserLabel.textContent = `Logged in as ${user.name || user.identity}${user.role === "admin" ? " (Admin)" : ""}`;
  window.updateAdminAccess();
  if (typeof renderAdmin === "function") renderAdmin();
}

function showLogin() {
  document.body.classList.add("auth-locked");
  document.body.classList.remove("auth-ready");
  document.body.classList.remove("is-admin");
  loginShell.style.display = "flex";
}

function storeVerifiedUser(name, identity, type) {
  const now = new Date().toISOString();
  const users = getUsers();
  const existing = users.find(user => user.identity === identity);
  const user = existing || {
    id: Date.now(),
    name,
    identity,
    type,
    firstLoginAt: now,
    loginCount: 0,
    role: getUserRole(identity)
  };

  user.name = name;
  user.type = type;
  user.role = getUserRole(identity);
  user.lastLoginAt = now;
  user.loginCount = (user.loginCount || 0) + 1;

  if (!existing) users.push(user);
  saveUsers(users);
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(user));
  localStorage.removeItem(AUTH_PENDING_KEY);
  window.dispatchEvent(new CustomEvent("auth:users-updated"));
  return user;
}

document.querySelectorAll(".auth-tab").forEach(button => {
  button.addEventListener("click", () => {
    loginType = button.dataset.loginType;
    document.querySelectorAll(".auth-tab").forEach(tab => tab.classList.toggle("active", tab === button));
    loginIdentityLabel.textContent = loginType === "email" ? "Email address" : "Phone number";
    loginIdentity.placeholder = loginType === "email" ? "name@example.com" : "+91 9876543210";
    loginIdentity.value = "";
    otpInput.value = "";
    otpPanel.style.display = "none";
    setStatus("");
  });
});

document.getElementById("sendOtpBtn").addEventListener("click", () => {
  const name = loginName.value.trim();
  const identity = loginIdentity.value.trim();

  if (!name) {
    setStatus("Please enter your name.", "error");
    return;
  }

  if (!validateIdentity(identity)) {
    setStatus(loginType === "email" ? "Enter a valid email address." : "Enter a valid phone number with 10 to 15 digits.", "error");
    return;
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  localStorage.setItem(AUTH_PENDING_KEY, JSON.stringify({ name, identity, type: loginType, otp, createdAt: Date.now() }));
  otpPanel.style.display = "block";
  otpInput.focus();
  setStatus(`Demo OTP sent. Use <span class="demo-otp">${otp}</span>`, "success");
});

document.getElementById("verifyOtpBtn").addEventListener("click", () => {
  const pending = JSON.parse(localStorage.getItem(AUTH_PENDING_KEY) || "null");
  const entered = otpInput.value.trim();

  if (!pending) {
    setStatus("Please request an OTP first.", "error");
    return;
  }

  if (Date.now() - pending.createdAt > 5 * 60 * 1000) {
    localStorage.removeItem(AUTH_PENDING_KEY);
    setStatus("OTP expired. Please request a new one.", "error");
    return;
  }

  if (entered !== pending.otp) {
    setStatus("Incorrect OTP. Try again.", "error");
    return;
  }

  const user = storeVerifiedUser(pending.name, pending.identity, pending.type);
  showApp(user);
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem(AUTH_SESSION_KEY);
  document.body.classList.remove("is-admin");
  otpPanel.style.display = "none";
  otpInput.value = "";
  setStatus("You have logged out.");
  showLogin();
});

const currentUser = JSON.parse(localStorage.getItem(AUTH_SESSION_KEY) || "null");
if (currentUser) {
  showApp(currentUser);
} else {
  showLogin();
}



