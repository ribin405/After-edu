const ADMIN_KEY = "adminPanelData";
const sampleData = {
  users: [
    { id: 1, name: "Anu Mathew", email: "anu@example.com", status: "active", role: "Student" },
    { id: 2, name: "Rahul Nair", email: "rahul@example.com", status: "active", role: "Job Seeker" },
    { id: 3, name: "Maya Thomas", email: "maya@example.com", status: "banned", role: "Recruiter" },
    { id: 4, name: "Dev Iyer", email: "dev@example.com", status: "active", role: "Student" }
  ],
  resumes: [
    { id: 101, owner: "Anu Mathew", title: "Frontend Developer CV", risk: "low", reason: "Clean structure and normal keyword density" },
    { id: 102, owner: "Unknown User", title: "FREE JOB GUARANTEED", risk: "high", reason: "Spam terms and suspicious title" },
    { id: 103, owner: "Rahul Nair", title: "Data Analyst Resume", risk: "medium", reason: "Missing contact details" }
  ],
  content: {
    questions: ["Tell me about a project where you solved a real user problem.", "How do you handle feedback on your resume or portfolio?"],
    templates: ["Modern", "Classic", "Compact ATS"],
    skillCategories: ["Frontend", "Data Analysis", "Communication"]
  },
  traffic: [{ label: "Today", value: 128 }, { label: "This week", value: 860 }, { label: "This month", value: 3410 }],
  usage: [{ label: "Build CV", value: 72 }, { label: "Analyse CV", value: 48 }, { label: "PDF Export", value: 31 }, { label: "AI Enhance", value: 24 }]
};

let adminData = loadAdminData();
function cloneData(data) { return JSON.parse(JSON.stringify(data)); }
function loadAdminData() { const saved = localStorage.getItem(ADMIN_KEY); return saved ? JSON.parse(saved) : cloneData(sampleData); }
function saveAdminData() { localStorage.setItem(ADMIN_KEY, JSON.stringify(adminData)); }
function getMetric(name) { return Number(localStorage.getItem(name) || 0); }
function getAuthUsers() { return JSON.parse(localStorage.getItem("authUsers") || "[]"); }
function renderAdmin() {
  if (!(window.isCurrentAdmin && window.isCurrentAdmin())) return;
  renderMetrics();
  renderSkills();
  renderTraffic();
  renderUsers();
  renderResumes();
  renderAnalytics();
  renderContent();
}
function renderMetrics() {
  const loginUsers = getAuthUsers();
  const activeUsers = adminData.users.filter(user => user.status === "active").length + loginUsers.length;
  const totalUsers = adminData.users.length + loginUsers.length;
  const generated = getMetric("resumesGenerated");
  const aiRequests = getMetric("aiRequests");
  const metrics = [
    { label: "Total users", value: totalUsers, trend: `${loginUsers.length} verified login users` },
    { label: "Active users", value: activeUsers, trend: `${activeUsers} currently allowed` },
    { label: "Resumes generated", value: generated + 124, trend: `${generated} from this browser` },
    { label: "Uploaded resumes", value: adminData.resumes.length, trend: "Moderation queue" }
  ];
  document.getElementById("adminMetrics").innerHTML = metrics.map(metric => `<article class="metric-card"><div class="metric-label">${metric.label}</div><div class="metric-value">${metric.value}</div><div class="metric-trend">${metric.trend}</div></article>`).join("");
  document.getElementById("aiRequestCount").textContent = aiRequests + 42;
}
function renderSkills() { const savedCV = JSON.parse(localStorage.getItem("cvData") || "{}"); const userSkills = String(savedCV.skills || "").split(",").map(skill => skill.trim()).filter(Boolean); const skills = [...new Set(["JavaScript", "React", "Communication", "Excel", "Python", "Leadership", ...userSkills])]; document.getElementById("skillCloud").innerHTML = skills.map(skill => `<span class="skill-pill">${skill}</span>`).join(""); }
function renderTraffic() { const max = Math.max(...adminData.traffic.map(item => item.value)); document.getElementById("trafficStats").innerHTML = adminData.traffic.map(item => `<div class="traffic-row"><span>${item.label}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.round((item.value / max) * 100)}%"></div></div><strong>${item.value}</strong></div>`).join(""); }
function renderUsers() {
  const loginUsers = getAuthUsers().map(user => ({
    id: user.id,
    name: user.name,
    email: user.identity,
    status: "active",
    role: user.role === "admin" ? "Admin" : (user.type === "phone" ? "Phone login" : "Email login"),
    source: "auth"
  }));
  const allUsers = [...adminData.users, ...loginUsers];
  document.getElementById("userCount").textContent = `${allUsers.length} users`;
  document.getElementById("usersTable").innerHTML = allUsers.map(user => {
    const actions = user.source === "auth"
      ? `<button type="button" class="action-btn danger-btn" onclick="deleteStoredUser(${user.id})">Delete</button>`
      : `<button type="button" class="action-btn plain-btn" onclick="editUser(${user.id})">Edit</button><button type="button" class="action-btn" onclick="toggleBan(${user.id})">${user.status === "banned" ? "Unban" : "Ban"}</button><button type="button" class="action-btn danger-btn" onclick="deleteUser(${user.id})">Delete</button>`;
    return `<tr><td>${user.name}</td><td>${user.email}</td><td><span class="status-badge status-${user.status}">${user.status}</span></td><td>${user.role}</td><td>${actions}</td></tr>`;
  }).join("");
}
function detectResumeRisk(title, owner) { const text = `${title} ${owner}`.toLowerCase(); const spamWords = ["free", "guaranteed", "urgent", "fake", "money", "winner"]; if (spamWords.some(word => text.includes(word))) return { risk: "high", reason: "Spam-like keywords detected" }; if (!owner.trim() || !title.trim() || title.length < 8) return { risk: "medium", reason: "Incomplete uploader or resume details" }; return { risk: "low", reason: "No obvious spam signals" }; }
function renderResumes() { document.getElementById("resumeList").innerHTML = adminData.resumes.map(resume => `<article class="resume-item"><div><div class="resume-title">${resume.title}</div><div class="resume-meta">Uploaded by ${resume.owner} - ${resume.reason}</div></div><div><span class="status-badge risk-${resume.risk}">${resume.risk} risk</span><button type="button" class="action-btn danger-btn" onclick="deleteResume(${resume.id})">Delete</button></div></article>`).join(""); }
function renderAnalytics() { const generated = getMetric("resumesGenerated"); const aiRequests = getMetric("aiRequests"); const usage = adminData.usage.map(item => item.label === "PDF Export" ? { ...item, value: item.value + generated } : item.label === "AI Enhance" ? { ...item, value: item.value + aiRequests } : item); const max = Math.max(...usage.map(item => item.value)); document.getElementById("usageChart").innerHTML = usage.map(item => `<div class="chart-row"><span>${item.label}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.round((item.value / max) * 100)}%"></div></div><strong>${item.value}</strong></div>`).join(""); }
function renderContent() { renderContentList("questionList", adminData.content.questions, "questions"); renderContentList("templateList", adminData.content.templates, "templates"); renderContentList("skillCategoryList", adminData.content.skillCategories, "skillCategories"); }
function renderContentList(elementId, items, type) { document.getElementById(elementId).innerHTML = items.map((item, index) => `<li><span>${item}</span><button type="button" class="mini-remove" onclick="removeContentItem('${type}', ${index})">Remove</button></li>`).join(""); }
document.querySelectorAll(".admin-nav-btn").forEach(button => { button.addEventListener("click", () => { const view = button.dataset.adminView; document.querySelectorAll(".admin-nav-btn").forEach(item => item.classList.toggle("active", item === button)); document.querySelectorAll(".admin-view").forEach(section => section.classList.remove("active")); document.getElementById(`admin${view[0].toUpperCase()}${view.slice(1)}`).classList.add("active"); }); });
document.getElementById("seedAdminData").addEventListener("click", () => { adminData = cloneData(sampleData); saveAdminData(); renderAdmin(); });
document.getElementById("addResumeUpload").addEventListener("click", () => { const owner = document.getElementById("resumeOwner").value.trim() || "Unknown User"; const title = document.getElementById("resumeTitle").value.trim() || "Untitled resume"; const scan = detectResumeRisk(title, owner); adminData.resumes.unshift({ id: Date.now(), owner, title, ...scan }); saveAdminData(); document.getElementById("resumeOwner").value = ""; document.getElementById("resumeTitle").value = ""; renderAdmin(); });
[["addQuestion", "questionInput", "questions"], ["addTemplate", "templateInput", "templates"], ["addSkillCategory", "skillCategoryInput", "skillCategories"]].forEach(([buttonId, inputId, type]) => { document.getElementById(buttonId).addEventListener("click", () => { const input = document.getElementById(inputId); const value = input.value.trim(); if (!value) return; adminData.content[type].push(value); input.value = ""; saveAdminData(); renderAdmin(); }); });
window.editUser = function (id) { const user = adminData.users.find(item => item.id === id); if (!user) return; const name = prompt("Edit user name", user.name); if (name === null) return; const email = prompt("Edit user email", user.email); if (email === null) return; const role = prompt("Edit user role", user.role); if (role === null) return; user.name = name.trim() || user.name; user.email = email.trim() || user.email; user.role = role.trim() || user.role; saveAdminData(); renderAdmin(); };
window.toggleBan = function (id) { const user = adminData.users.find(item => item.id === id); if (!user) return; user.status = user.status === "banned" ? "active" : "banned"; saveAdminData(); renderAdmin(); };
window.deleteUser = function (id) { adminData.users = adminData.users.filter(user => user.id !== id); saveAdminData(); renderAdmin(); };
window.deleteResume = function (id) { adminData.resumes = adminData.resumes.filter(resume => resume.id !== id); saveAdminData(); renderAdmin(); };
window.deleteStoredUser = function (id) { const users = getAuthUsers().filter(user => user.id !== id); localStorage.setItem("authUsers", JSON.stringify(users)); const current = JSON.parse(localStorage.getItem("currentUser") || "null"); if (current && current.id === id) { localStorage.removeItem("currentUser"); if (window.updateAdminAccess) window.updateAdminAccess(); if (window.switchTab) window.switchTab("home"); } renderAdmin(); };
window.removeContentItem = function (type, index) { adminData.content[type].splice(index, 1); saveAdminData(); renderAdmin(); };
window.addEventListener("auth:users-updated", renderAdmin);
renderAdmin();




