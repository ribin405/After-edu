import { steps } from "./steps.js";

let currentStep = 0;

export function getCurrentStep() {
  return currentStep;
}

export function nextStep() {
  currentStep = Math.min(currentStep + 1, steps.length - 1);
}

export function prevStep() {
  currentStep = Math.max(currentStep - 1, 0);
}

export function saveToStorage() {
  localStorage.setItem("cvData", JSON.stringify(formData));
}

export function loadFromStorage() {
  const saved = localStorage.getItem("cvData");

  if (saved) {
    Object.assign(formData, JSON.parse(saved));
  }
}

export const formData = {
  name: "",
  email: "",
  // education: "",
  educationEntries: [
    {
      level: "Plus Two / Higher Secondary",
      course: "",
      institution: "",
      year: ""
    },
    {
      level: "UG",
      course: "",
      institution: "",
      year: ""
    }
  ],
  experiences: [
    {
      company: "",
      role: "",
      from: "",
      to: "",
      description: ""
    }
  ],
  projects: [
    {
      title: "",
      description: "",
      date: "",
      link: ""
    }
  ],
  skills: "",
  template: "modern",
  phone: "",
  location: "",
  linkedin: "",
  summary: "",
  photo: ""
};
