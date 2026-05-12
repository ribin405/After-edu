
import { steps } from "./steps.js";
import { getCurrentStep, formData } from "./state.js";
import { enhanceWithAI, downloadPDF, printCV } from "./pdf.js";
 
export function renderStep() {
  const container = document.getElementById("stepContent");
 
  updateProgress();
  updateControls();
 
  switch (steps[getCurrentStep()]) {
    case "personal":
      container.innerHTML = `
        <h2>Personal Details</h2>

        <div class="photo-upload-section">
          <label for="photoUpload">Upload Photo (Optional)</label>
          <input type="file" id="photoUpload" accept="image/*" placeholder="Upload your photo">
          ${formData.photo ? `<div class="photo-preview"><img src="${formData.photo}" alt="Profile photo preview"><button type="button" id="removePhotoBtn" class="remove-photo">Remove Photo</button></div>` : ""}
        </div>
 
        <div class="form-grid">
          <input id="name" placeholder="Full Name" value="${formData.name}">
          <input id="email" placeholder="Email" value="${formData.email}">
        </div>
 
        <div class="form-grid">
          <input id="phone" placeholder="Phone" value="${formData.phone}">
          <input id="location" placeholder="Location" value="${formData.location}">
        </div>
 
        <input id="linkedin" placeholder="LinkedIn / Portfolio URL" value="${formData.linkedin}">
        <textarea id="summary" placeholder="Professional Summary">${formData.summary}</textarea>
      `;
      
      // Handle photo upload
      document.getElementById("photoUpload").addEventListener("change", function(e) {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = function(event) {
            formData.photo = event.target.result;
            renderStep();
          };
          reader.readAsDataURL(file);
        }
      });
      
      // Handle remove photo
      if (formData.photo) {
        const removeBtn = document.getElementById("removePhotoBtn");
        if (removeBtn) {
          removeBtn.addEventListener("click", function() {
            formData.photo = "";
            renderStep();
          });
        }
      }
      break;
 
    case "experience":
      container.innerHTML = `
        <h2>Work Experience</h2>
        <div id="experienceList"></div>
        <button id="addExpBtn" type="button">+ Add Experience</button>
      `;
 
      renderExperiences();
      document.getElementById("addExpBtn").onclick = window.addExperience;
      break;
 
    case "education":
      container.innerHTML = `
        <h2>Education</h2>
        <div id="educationList"></div>
        <button id="addEduBtn" type="button">+ Add Education</button>
      `;
 
      renderEducation();
      document.getElementById("addEduBtn").onclick = window.addEducation;
      break;
 
    case "projects":
      container.innerHTML = `
        <h2>Projects</h2>
        <div id="projectsList"></div>
        <button id="addProjectBtn" type="button">+ Add Project</button>
      `;
 
      renderProjects();
      document.getElementById("addProjectBtn").onclick = window.addProject;
      break;
 
    case "skills":
      container.innerHTML = `
        <h2>Skills</h2>
        <textarea id="skills" placeholder="Example: JavaScript, React, UI Design, Communication, Problem Solving">${formData.skills}</textarea>
      `;
      break;
 
    case "preview":
      container.innerHTML = `
        <h2>Your CV</h2>
 
        <div class="preview-actions">
          <button id="enhanceBtn" type="button">Enhance with AI</button>
          <button id="downloadBtn" type="button">Download PDF</button>
          <button id="printBtn" type="button" class="btn-secondary">Print</button>
        </div>
 
        <div id="aiStatus" class="ai-status" style="display:none"></div>
        <div id="aiTip" class="ai-tip" style="display:none"></div>
 
        <div id="cvPreview"></div>
      `;
 
      document.getElementById("cvPreview").innerHTML = generateCV();
 
      document.getElementById("enhanceBtn").onclick = async () => {
        document.getElementById("aiStatus").style.display = "block";
        await enhanceWithAI();
      };
 
      document.getElementById("downloadBtn").onclick = downloadPDF;
      document.getElementById("printBtn").onclick = printCV;
      break;
  }
}
 
function updateProgress() {
  document.querySelectorAll(".step").forEach((step, index) => {
    step.classList.toggle("active", index <= getCurrentStep());
  });
}
 
function renderExperiences() {
  const list = document.getElementById("experienceList");
 
  list.innerHTML = "";
 
  formData.experiences.forEach((exp, index) => {
    list.innerHTML += `
      <div class="exp-card">
        <h4>Experience ${index + 1}</h4>
 
        <input placeholder="Company" value="${exp.company}" data-index="${index}" data-field="company">
        <input placeholder="Role" value="${exp.role}" data-index="${index}" data-field="role">
 
        <div class="form-grid">
          <input placeholder="From" value="${exp.from}" data-index="${index}" data-field="from">
          <input placeholder="To" value="${exp.to}" data-index="${index}" data-field="to">
        </div>
 
        <textarea placeholder="Describe your impact, projects, and achievements" data-index="${index}" data-field="description">${exp.description}</textarea>
 
        <button type="button" onclick="removeExperience(${index})">Remove</button>
      </div>
    `;
  });
 
  list.querySelectorAll("[data-field]").forEach(input => {
    input.addEventListener("input", () => {
      const index = input.dataset.index;
      const field = input.dataset.field;
 
      formData.experiences[index][field] = input.value;
    });
  });
}
 
function renderEducation() {
  const list = document.getElementById("educationList");
 
  list.innerHTML = "";
 
  formData.educationEntries.forEach((edu, index) => {
    list.innerHTML += `
      <div class="edu-card">
        <h4>Education ${index + 1}</h4>
 
        <div class="education-grid">
          <select data-index="${index}" data-edu-field="level">
            <option ${edu.level === "SSLC / 10th" ? "selected" : ""}>SSLC / 10th</option>
            <option ${edu.level === "Plus Two / Higher Secondary" ? "selected" : ""}>Plus Two / Higher Secondary</option>
            <option ${edu.level === "Diploma" ? "selected" : ""}>Diploma</option>
            <option ${edu.level === "UG" ? "selected" : ""}>UG</option>
            <option ${edu.level === "PG" ? "selected" : ""}>PG</option>
            <option ${edu.level === "Masters" ? "selected" : ""}>Masters</option>
            <option ${edu.level === "PhD" ? "selected" : ""}>PhD</option>
            <option ${edu.level === "Other" ? "selected" : ""}>Other</option>
          </select>
 
          <input placeholder="Course" value="${edu.course}" data-index="${index}" data-edu-field="course">
          <input placeholder="Institution / University" value="${edu.institution}" data-index="${index}" data-edu-field="institution">
          <input placeholder="Year" value="${edu.year}" data-index="${index}" data-edu-field="year">
        </div>
 
        <button type="button" onclick="removeEducation(${index})">Remove</button>
      </div>
    `;
  });
 
  list.querySelectorAll("[data-edu-field]").forEach(input => {
    input.addEventListener("input", () => {
      const index = input.dataset.index;
      const field = input.dataset.eduField;
 
      formData.educationEntries[index][field] = input.value;
    });
 
    input.addEventListener("change", () => {
      const index = input.dataset.index;
      const field = input.dataset.eduField;
 
      formData.educationEntries[index][field] = input.value;
    });
  });
}
 
function renderProjects() {
  const list = document.getElementById("projectsList");
 
  list.innerHTML = "";
 
  formData.projects.forEach((project, index) => {
    list.innerHTML += `
      <div class="project-card">
        <h4>Project ${index + 1}</h4>
 
        <input placeholder="Title" value="${project.title}" data-index="${index}" data-project-field="title">
        <textarea placeholder="Description" data-index="${index}" data-project-field="description">${project.description}</textarea>
        <input placeholder="Date" value="${project.date}" data-index="${index}" data-project-field="date">
        <input placeholder="Link" value="${project.link}" data-index="${index}" data-project-field="link">
 
        <button type="button" onclick="removeProject(${index})">Remove</button>
      </div>
    `;
  });
 
  list.querySelectorAll("[data-project-field]").forEach(input => {
    input.addEventListener("input", () => {
      const index = input.dataset.index;
      const field = input.dataset.projectField;
 
      formData.projects[index][field] = input.value;
    });
  });
}
 
function updateControls() {
  const currentStep = getCurrentStep();
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
 
  prevBtn.disabled = currentStep === 0;
 
  // Hide Next on preview step â€” actions are inside the step itself
  if (currentStep === steps.length - 1) {
    nextBtn.style.display = "none";
  } else {
    nextBtn.style.display = "";
    nextBtn.textContent = "Next";
  }
}
 
window.addExperience = function () {
  formData.experiences.push({ company: "", role: "", from: "", to: "", description: "" });
  renderExperiences();
};
 
window.removeExperience = function (index) {
  formData.experiences.splice(index, 1);
  renderExperiences();
};
 
window.addProject = function () {
  formData.projects.push({ title: "", description: "", date: "", link: "" });
  renderProjects();
};
 
window.removeProject = function (index) {
  formData.projects.splice(index, 1);
  renderProjects();
};
 
window.addEducation = function () {
  formData.educationEntries.push({ level: "UG", course: "", institution: "", year: "" });
  renderEducation();
};
 
window.removeEducation = function (index) {
  formData.educationEntries.splice(index, 1);
  renderEducation();
};
 
export function generateCV() {
  return `
    <div class="cv">
      ${formData.photo ? `<div class="cv-photo"><img src="${formData.photo}" alt="Profile Photo"></div>` : ""}
      <h1>${formData.name || "Your Name"}</h1>
      <p class="cv-contact">${[formData.email, formData.phone, formData.location].filter(Boolean).join(" | ")}</p>
      ${formData.linkedin ? `<p><a href="${formData.linkedin}" target="_blank">${formData.linkedin}</a></p>` : ""}
      ${formData.summary ? `<p class="cv-summary">${formData.summary}</p>` : ""}
 
      ${formData.educationEntries.length ? `
        <h2>Education</h2>
        <div class="cv-education">
          ${formData.educationEntries.map(edu => `
            <p><strong>${edu.course || edu.level}</strong>${edu.institution ? ` - ${edu.institution}` : ""}${edu.year ? ` (${edu.year})` : ""}</p>
          `).join("")}
        </div>
      ` : ""}
 
      ${formData.experiences.length ? `
        <h2>Experience</h2>
        <div class="cv-experience">
          ${formData.experiences.map(exp => `
            <div class="cv-exp-item">
              <p><strong>${exp.role || "Role"}${exp.company ? ` - ${exp.company}` : ""}</strong></p>
              ${(exp.from || exp.to) ? `<p class="cv-dates">${[exp.from, exp.to].filter(Boolean).join(" - ")}</p>` : ""}
              ${exp.description ? `<p>${exp.description}</p>` : ""}
            </div>
          `).join("")}
        </div>
      ` : ""}
 
      ${formData.projects.length && formData.projects.some(p => p.title) ? `
        <h2>Projects</h2>
        <div class="cv-projects">
          ${formData.projects.filter(p => p.title).map(project => `
            <div class="cv-project-item">
              <p><strong>${project.title}</strong>${project.date ? ` (${project.date})` : ""}</p>
              ${project.description ? `<p>${project.description}</p>` : ""}
              ${project.link ? `<p><a href="${project.link}" target="_blank">${project.link}</a></p>` : ""}
            </div>
          `).join("")}
        </div>
      ` : ""}
 
      ${formData.skills ? `
        <h2>Skills</h2>
        <div class="cv-skills">
          <p>${formData.skills}</p>
        </div>
      ` : ""}
    </div>
  `;
}

