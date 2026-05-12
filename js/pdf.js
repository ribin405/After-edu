import { formData } from "./state.js";
import { generateCV } from "./render.js";

// â”€â”€ AI Enhancement (Groq) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function getGroqConfig() {
  return {
    apiKey: window.GROQ_API_KEY || "",
    url: window.GROQ_URL || "https://api.groq.com/openai/v1/chat/completions",
    model: window.GROQ_MODEL || "llama-3.3-70b-versatile"
  };
}

export async function enhanceWithAI() {
  const btn = document.getElementById("enhanceBtn");
  const status = document.getElementById("aiStatus");
  const { apiKey: GROQ_API_KEY, url: GROQ_URL, model: GROQ_MODEL } = getGroqConfig();

  if (!GROQ_API_KEY) {
    status.textContent = "Please add your Groq API key in js/config.js first.";
    status.className = "ai-status error";
    btn.disabled = false;
    return;
  }

  btn.disabled = true;
  btn.textContent = "Enhancing...";
  status.textContent = "Groq is polishing your CV...";
  status.className = "ai-status loading";

  const prompt = buildPrompt();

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
            content: "You are a professional CV writer. Return valid JSON only."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        max_completion_tokens: 1000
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

    // Strip possible ```json fences
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    const clean = (jsonMatch ? jsonMatch[0] : raw).replace(/```json|```/g, "").trim();
    const enhanced = JSON.parse(clean);

    applyEnhancements(enhanced);

    status.textContent = "[ok] CV enhanced! Scroll down to see the changes.";
    status.className = "ai-status success";
  } catch (err) {
    console.error("AI enhancement error:", err);
    status.textContent = "[x] Enhancement failed. Check your connection and try again.";
    status.className = "ai-status error";
  } finally {
    btn.disabled = false;
    btn.textContent = "Enhance with AI";
  }
}

function buildPrompt() {
  return `You are a professional CV writer. Analyse the candidate's CV data below and return ONLY a JSON object (no markdown, no extra text) with these four keys:

{
  "summary": "<rewritten professional summary â€” 3â€“4 punchy sentences, confident tone>",
  "experiences": [
    {
      "index": 0,
      "description": "<improved description â€” achievement-focused, start with action verbs, quantify where possible>"
    }
  ],
  "suggestedSkills": ["skill1", "skill2", "skill3"],
  "note": "<one short coaching tip for this candidate>"
}

Rules:
- Keep suggestedSkills to 3â€“5 skills genuinely missing from their profile based on their experience and role.
- Do NOT invent job titles, companies, or dates.
- experiences array must have one entry per experience in the input, with the same inde?.
- Return valid JSON only. No markdown. No extra text.

Candidate CV Data:
Name: ${formData.name}
Summary: ${formData.summary || "(none provided)"}
Skills: ${formData.skills || "(none provided)"}

Experiences:
${formData.experiences.map((e, i) => `[${i}] ${e.role} at ${e.company} (${e.from}â€“${e.to}): ${e.description || "(no description)"}`).join("\n")}

Education:
${formData.educationEntries.map(e => `${e.level} â€” ${e.course} from ${e.institution} (${e.year})`).join("\n")}

Projects:
${formData.projects.map(p => `${p.title}: ${p.description}`).join("\n")}`;
}

function applyEnhancements(enhanced) {
  // Rewrite summary
  if (enhanced.summary) {
    formData.summary = enhanced.summary;
  }

  // Improve experience descriptions
  if (Array.isArray(enhanced.experiences)) {
    enhanced.experiences.forEach(({ index, description }) => {
      if (formData.experiences[index] && description) {
        formData.experiences[index].description = description;
      }
    });
  }

  // Append suggested skills (avoid duplicates)
  if (Array.isArray(enhanced.suggestedSkills) && enhanced.suggestedSkills.length) {
    const existing = formData.skills.toLowerCase();
    const newSkills = enhanced.suggestedSkills.filter(
      s => !existing.includes(s.toLowerCase())
    );
    if (newSkills.length) {
      formData.skills = formData.skills
        ? `${formData.skills}, ${newSkills.join(", ")}`
        : newSkills.join(", ");
    }
  }

  // Show coaching tip if present
  if (enhanced.note) {
    const tipEl = document.getElementById("aiTip");
    if (tipEl) {
      tipEl.textContent = `> ${enhanced.note}`;
      tipEl.style.display = "block";
    }
  }

  // Re-render the CV preview with updated data
  const preview = document.getElementById("cvPreview");
  if (preview) preview.innerHTML = generateCV();
}

// â”€â”€ PDF Download â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export async function downloadPDF() {
  const btn = document.getElementById("downloadBtn");
  btn.disabled = true;
  btn.textContent = "Generating PDF...";

  try {
    await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
    await loadScript("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");

    const { jsPDF } = window.jspdf;
    const cvEl = document.getElementById("cvPreview");

    const canvas = await html2canvas(cvEl, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff"
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let y = 0;
    while (y < imgHeight) {
      if (y > 0) pdf.addPage();
      pdf.addImage(imgData, "PNG", 0, -y, imgWidth, imgHeight);
      y += pageHeight;
    }

    const filename = `${formData.name.replace(/\s+/g, "_") || "CV"}_CV.pdf`;
    pdf.save(filename);
    localStorage.setItem("resumesGenerated", String(Number(localStorage.getItem("resumesGenerated") || 0) + 1));
  } catch (err) {
    console.error("PDF generation error:", err);
    alert("PDF generation failed. Try the Print option instead.");
  } finally {
    btn.disabled = false;
    btn.textContent = "Download PDF";
  }
}

// â”€â”€ Print â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export function printCV() {
  localStorage.setItem("resumesGenerated", String(Number(localStorage.getItem("resumesGenerated") || 0) + 1));
  const cvHTML = document.getElementById("cvPreview").innerHTML;
  const win = window.open("", "_blank");

  win.document.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${formData.name || "CV"} - CV</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: "Segoe UI", Arial, sans-serif;
          font-size: 13px;
          color: #111827;
          padding: 32px 40px;
          line-height: 1.6;
        }
        h1 { font-size: 26px; margin-bottom: 4px; }
        h2 {
          font-size: 13px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: #2563eb;
          margin-top: 18px;
          margin-bottom: 8px;
          padding-bottom: 4px;
          border-bottom: 1.5px solid #dbe3ef;
        }
        p { margin-bottom: 6px; color: #374151; }
        a { color: #2563eb; text-decoration: none; }
        strong { color: #111827; }
        @media print {
          body { padding: 20px 28px; }
        }
      </style>
    </head>
    <body>${cvHTML}</body>
    </html>
  `);

  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); win.close(); }, 500);
}

// â”€â”€ Helper â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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




