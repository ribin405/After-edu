import { nextStep, prevStep } from "./state.js";
import { renderStep } from "./render.js";
import { formData } from "./state.js";

function saveData() {
  const name = document.getElementById("name");
  if (name) formData.name = name.value;

  const email = document.getElementById("email");
  if (email) formData.email = email.value;

  const education = document.getElementById("education");
  if (education) formData.education = education.value;

  const skills = document.getElementById("skills");
  if (skills) formData.skills = skills.value;

  const phone = document.getElementById("phone");
  if (phone) formData.phone = phone.value;

  const location = document.getElementById("location");
  if (location) formData.location = location.value;

  const linkedin = document.getElementById("linkedin");
  if (linkedin) formData.linkedin = linkedin.value;

  const summary = document.getElementById("summary");
  if (summary) formData.summary = summary.value;

  document.querySelectorAll("[data-field]").forEach(input => {
    const index = input.dataset.index;
    const field = input.dataset.field;

    formData.experiences[index][field] = input.value;
  });

  document.querySelectorAll("[data-edu-field]").forEach(input => {
    const index = input.dataset.index;
    const field = input.dataset.eduField;

    formData.educationEntries[index][field] = input.value;
  });
}

document.getElementById("nextBtn").onclick = () => {
  saveData();
  nextStep();
  renderStep();
};

document.getElementById("prevBtn").onclick = () => {
  saveData();
  prevStep();
  renderStep();
};

renderStep();
