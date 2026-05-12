// â”€â”€ analyser.js â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Handles: tab switching, PDF upload, text extraction, Groq analysis, results
 
function getGroqConfig() {
  return {
    apiKey: window.GROQ_API_KEY || "",
    url: window.GROQ_URL || "https://api.groq.com/openai/v1/chat/completions",
    model: window.GROQ_MODEL || "llama-3.3-70b-versatile"
  };
}
 
let extractedCVText = "";
let jdMode = "paste"; // "paste" or "title"
 
// â”€â”€ Tab switching (Build / Analyse) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
 
window.switchTab = function (tab) {
  if (tab === "admin" && !(window.isCurrentAdmin && window.isCurrentAdmin())) {
    alert("Admin access only. Please login with an admin account.");
    tab = "home";
  }
  const sections = {
    home: document.getElementById("homeTab"),
    build: document.getElementById("buildTab"),
    analyse: document.getElementById("analyseTab"),
    about: document.getElementById("aboutTab"),
    contact: document.getElementById("contactTab"),
    admin: document.getElementById("adminTab")
  };

  Object.entries(sections).forEach(([key, section]) => {
    if (section) section.style.display = key === tab ? "" : "none";
  });

  document.querySelectorAll(".side-nav-btn").forEach(button => {
    button.classList.toggle("active", button.dataset.section === tab);
  });

  document.body.classList.remove("sidebar-open");
  window.scrollTo({ top: 0, behavior: "smooth" });
};

const menuToggle = document.getElementById("menuToggle");
const sideClose = document.getElementById("sideClose");
const sideOverlay = document.getElementById("sideOverlay");
if (menuToggle) menuToggle.addEventListener("click", () => document.body.classList.add("sidebar-open"));
if (sideClose) sideClose.addEventListener("click", () => document.body.classList.remove("sidebar-open"));
if (sideOverlay) sideOverlay.addEventListener("click", () => document.body.classList.remove("sidebar-open"));
if (window.updateAdminAccess) window.updateAdminAccess();

const contactForm = document.getElementById("contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", event => {
    event.preventDefault();
    const message = {
      id: Date.now(),
      name: document.getElementById("contactName").value.trim(),
      email: document.getElementById("contactEmail").value.trim(),
      message: document.getElementById("contactMessage").value.trim(),
      createdAt: new Date().toISOString()
    };
    const messages = JSON.parse(localStorage.getItem("contactMessages") || "[]");
    messages.push(message);
    localStorage.setItem("contactMessages", JSON.stringify(messages));
    contactForm.reset();
    document.getElementById("contactStatus").textContent = "Message saved. We will get back to you soon.";
    document.getElementById("contactStatus").className = "auth-status success";
  });
}
 
// â”€â”€ JD tab switching (Paste / Title) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
 
window.switchJDTab = function (mode) {
  jdMode = mode;
  document.getElementById("jdPasteArea").style.display = mode === "paste" ? "" : "none";
  document.getElementById("jdTitleArea").style.display = mode === "title" ? "" : "none";
  document.getElementById("jdTabPaste").classList.toggle("active", mode === "paste");
  document.getElementById("jdTabTitle").classList.toggle("active", mode === "title");
};
 
// â”€â”€ File upload & drag-drop â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
 
const uploadZone = document.getElementById("uploadZone");
const cvUpload = document.getElementById("cvUpload");
 
uploadZone.addEventListener("dragover", e => {
  e.preventDefault();
  uploadZone.classList.add("drag-over");
});
 
uploadZone.addEventListener("dragleave", () => {
  uploadZone.classList.remove("drag-over");
});
 
uploadZone.addEventListener("drop", e => {
  e.preventDefault();
  uploadZone.classList.remove("drag-over");
  const file = e.dataTransfer.files[0];
  if (file && file.type === "application/pdf") handleFile(file);
  else alert("Please upload a PDF file.");
});
 
cvUpload.addEventListener("change", () => {
  if (cvUpload.files[0]) handleFile(cvUpload.files[0]);
});
 
function handleFile(file) {
  document.getElementById("fileName").textContent = `${file.name}`;
  document.getElementById("fileInfo").style.display = "flex";
  uploadZone.style.display = "none";
  extractTextFromPDF(file);
}
 
window.removeFile = function () {
  extractedCVText = "";
  cvUpload.value = "";
  document.getElementById("fileInfo").style.display = "none";
  uploadZone.style.display = "";
  document.getElementById("results").style.display = "none";
  document.getElementById("analyseStatus").style.display = "none";
};
 
// â”€â”€ PDF Text Extraction (PDF.js) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
 
async function extractTextFromPDF(file) {
  const status = document.getElementById("analyseStatus");
  status.textContent = "Extracting text from PDF...";
  status.className = "analyse-status loading";
  status.style.display = "block";
 
  try {
    // Load PDF.js from CDN
    if (!window.pdfjsLib) {
      await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    }
 
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
 
    let fullText = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      fullText += content.items.map(item => item.str).join(" ") + "\n";
    }
 
    extractedCVText = fullText.trim();
    status.textContent = "PDF extracted successfully. Ready to analyse.";
    status.className = "analyse-status success";
  } catch (err) {
    console.error("PDF extraction error:", err);
    status.textContent = "Could not extract text from PDF. Try a text-based PDF.";
    status.className = "analyse-status error";
  }
}
 
// â”€â”€ Run Analysis â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
 
window.runAnalysis = async function () {
  const btn = document.getElementById("analyseBtn");
  const status = document.getElementById("analyseStatus");
  const { apiKey: GROQ_API_KEY, url: GROQ_URL, model: GROQ_MODEL } = getGroqConfig();
 
  if (!GROQ_API_KEY) {
    status.textContent = "Please add your Groq API key in js/config.js first.";
    status.className = "analyse-status error";
    status.style.display = "block";
    return;
  }

  if (!extractedCVText) {
    alert("Please upload a PDF first.");
    return;
  }
 
  const jobInput = jdMode === "paste"
    ? document.getElementById("jobDescription").value.trim()
    : document.getElementById("jobTitle").value.trim();
 
  if (!jobInput) {
    alert(jdMode === "paste" ? "Please paste the job description." : "Please enter a job title.");
    return;
  }
 
  btn.disabled = true;
  btn.textContent = "Analysing...";
  status.textContent = "Groq is analysing your CV";
  status.className = "analyse-status loading";
  status.style.display = "block";
  document.getElementById("results").style.display = "none";
 
  const prompt = buildAnalysisPrompt(extractedCVText, jobInput, jdMode);
 
  try {
    localStorage.setItem("aiRequests", String(Number(localStorage.getItem("aiRequests") || 0) + 1));
    const response = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          {
            role: "system",
            content: "You are an expert ATS and HR analyst. Return valid JSON only."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.4,
        max_completion_tokens: 1500
      })
    });
 
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || "Groq request failed");
    }

    const raw = data.choices?.[0]?.message?.content || "";
    if (!raw) {
      throw new Error("Groq returned an empty response.");
    }

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    const clean = (jsonMatch ? jsonMatch[0] : raw).replace(/```json|```/g, "").trim();
    const result = JSON.parse(clean);
 
    renderResults(result);
 
    status.textContent = "[ok] Analysis complete!";
    status.className = "analyse-status success";
  } catch (err) {
    console.error("Analysis error:", err);
    status.textContent = `Analysis failed: ${err.message}`;
    status.className = "analyse-status error";
  } finally {
    btn.disabled = false;
    btn.textContent = "Analyse My CV";
  }
};
 
function buildAnalysisPrompt(cvText, jobInput, mode) {
  const jobSection = mode === "paste"
    ? `Job Description:\n${jobInput}`
    : `Target Job Title: ${jobInput} (infer typical requirements for this role)`;
 
  return `You are an expert ATS (Applicant Tracking System) and HR analyst. Analyse the CV below against the job requirements and return ONLY a JSON object (no markdown, no extra text).
 
Return this exact structure:
{
  "atsScore": <number 0-100>,
  "atsVerdict": "<one sentence verdict on ATS compatibility>",
  "jobMatch": <number 0-100>,
  "matchNote": "<one sentence on how well the candidate fits the role>",
  "missingSkills": ["skill1", "skill2", "skill3"],
  "grammarFixes": [
    { "original": "<original phrase>", "fix": "<corrected phrase>", "reason": "<why>" }
  ],
  "suggestions": ["suggestion1", "suggestion2", "suggestion3"]
}
 
Rules:
- atsScore: based on keyword match, formatting, section presence, and readability
- jobMatch: based on skills, experience, and education alignment with the job
- missingSkills: 3â€“8 skills the job needs but the CV lacks
- grammarFixes: up to 5 real grammar/language issues found in the CV text
- suggestions: 3â€“5 actionable improvements
- Return valid JSON only. No markdown. No preamble.
 
CV Text:
${cvText.slice(0, 3000)}
 
${jobSection}`;
}
 
// â”€â”€ Render Results â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
 
function renderResults(result) {
  // ATS Score ring animation
  const score = Math.min(100, Math.max(0, result.atsScore || 0));
  const circumference = 314;
  const offset = circumference - (score / 100) * circumference;
 
  document.getElementById("atsScore").textContent = score;
  document.getElementById("atsVerdict").textContent = result.atsVerdict || "";
 
  const arc = document.getElementById("scoreArc");
  arc.style.transition = "stroke-dashoffset 1.2s ease";
  setTimeout(() => { arc.style.strokeDashoffset = offset; }, 100);
 
  // Job Match bar
  const match = Math.min(100, Math.max(0, result.jobMatch || 0));
  document.getElementById("jobMatch").textContent = `${match}%`;
  document.getElementById("matchNote").textContent = result.matchNote || "";
  const bar = document.getElementById("matchBar");
  bar.style.transition = "width 1.2s ease";
  setTimeout(() => { bar.style.width = `${match}%`; }, 100);
 
  // Score color
  const color = score >= 75 ? "#14b8a6" : score >= 50 ? "#f97316" : "#ef4444";
  arc.style.stroke = color;
  bar.style.background = `linear-gradient(90deg, #2563eb, ${color})`;
 
  // Missing skills tags
  const skillsEl = document.getElementById("missingSkills");
  skillsEl.innerHTML = (result.missingSkills || [])
    .map(s => `<span class="tag">${s}</span>`)
    .join("");
 
  // Grammar fixes
  const grammarEl = document.getElementById("grammarFixes");
  if (result.grammarFixes && result.grammarFixes.length) {
    grammarEl.innerHTML = result.grammarFixes.map(f => `
      <li class="fix-item">
        <span class="fix-original">[x] ${f.original}</span>
        <span class="fix-arrow">-&gt;</span>
        <span class="fix-corrected">[ok] ${f.fix}</span>
        <span class="fix-reason">${f.reason}</span>
      </li>
    `).join("");
  } else {
    grammarEl.innerHTML = "<li class='fix-item'>No major grammar issues found.</li>";
  }
 
  // Suggestions
  const suggestEl = document.getElementById("suggestions");
  suggestEl.innerHTML = (result.suggestions || [])
    .map(s => `<li class="fix-item">-> ${s}</li>`)
    .join("");
 
  document.getElementById("results").style.display = "block";
  document.getElementById("results").scrollIntoView({ behavior: "smooth" });
}
 
// â”€â”€ Helper â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
 
function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`Failed to load: ${src}`));
    document.head.appendChild(s);
  });
}








