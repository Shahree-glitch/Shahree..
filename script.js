/* Student Registration and Profile Display System (single-file version).
   Two "pages" (views) are switched using the URL hash: #form and #review. */

const STORAGE_KEY = "studentProfile";
const MAX_MARKS = 1200;
const MAX_CGPA = 4;
const FIELDS = ["studentName", "fatherName", "contact", "cnic", "email", "dob",
                "gender", "matricMarks", "interMarks", "cgpa", "address"];

/* ---------- Helpers ---------- */
const $ = (id) => document.getElementById(id);
const getValue = (id) => $(id).value.trim();

function showError(id, message) {
  const input = $(id);
  if (input) input.classList.add("invalid");
  $(id + "Error").textContent = message;
}
function clearError(id) {
  const input = $(id);
  if (input) input.classList.remove("invalid");
  $(id + "Error").textContent = "";
}

function formatCnic(raw) {
  const d = raw.replace(/\D/g, "").slice(0, 13);
  if (d.length > 12) return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
  if (d.length > 5) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return d;
}

function todayString() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
}

function formatDate(value) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function loadSaved() {
  try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY)); } catch (e) { return null; }
}

/* ---------- Validators (return an error message, or "" when valid) ---------- */
function validateMarks(id, label) {
  const v = getValue(id);
  if (v === "") return `${label} obtained marks are required.`;
  const n = Number(v);
  if (isNaN(n)) return "Marks must be a number.";
  if (n < 0) return "Marks cannot be negative.";
  if (n > MAX_MARKS) return `Marks cannot exceed ${MAX_MARKS}.`;
  return "";
}

const nameRule = /^[A-Za-z][A-Za-z\s.'-]{1,}$/;
const validators = {
  studentName() {
    const v = getValue("studentName");
    if (!v) return "Student name is required.";
    return nameRule.test(v) ? "" : "Name may contain letters and spaces only.";
  },
  fatherName() {
    const v = getValue("fatherName");
    if (!v) return "Father's name is required.";
    return nameRule.test(v) ? "" : "Name may contain letters and spaces only.";
  },
  contact() {
    const v = getValue("contact");
    if (!v) return "Contact number is required.";
    return /^(\+92|0)\d{10}$/.test(v.replace(/[\s-]/g, ""))
      ? "" : "Enter a valid number, e.g. 03XX-XXXXXXX or +923XXXXXXXXX.";
  },
  cnic() {
    const v = getValue("cnic");
    if (!v) return "CNIC number is required.";
    return /^\d{5}-?\d{7}-?\d$/.test(v) ? "" : "CNIC must be 13 digits (XXXXX-XXXXXXX-X).";
  },
  email() {
    const v = getValue("email");
    if (!v) return "Gmail address is required.";
    return /^[A-Za-z0-9._%+-]+@gmail\.com$/i.test(v) ? "" : "Enter a valid Gmail address (example@gmail.com).";
  },
  dob() {
    const v = getValue("dob");
    if (!v) return "Date of birth is required.";
    return v > todayString() ? "Date of birth cannot be in the future." : "";
  },
  gender() {
    return document.querySelector('input[name="gender"]:checked') ? "" : "Please select a gender.";
  },
  matricMarks() { return validateMarks("matricMarks", "Matriculation"); },
  interMarks() { return validateMarks("interMarks", "Intermediate"); },
  cgpa() {
    const v = getValue("cgpa");
    if (v === "") return "CGPA is required.";
    const n = Number(v);
    if (isNaN(n)) return "CGPA must be a number.";
    if (n < 0) return "CGPA cannot be negative.";
    if (n > MAX_CGPA) return "CGPA cannot exceed 4.00.";
    return "";
  },
  address() { return getValue("address") ? "" : "Complete address is required."; }
};

/* Validate one field, show/clear its error. Returns true when valid. */
function checkField(id) {
  const message = validators[id]();
  if (id === "gender") { $("genderError").textContent = message; return !message; }
  if (message) showError(id, message); else clearError(id);
  return !message;
}

/* ---------- Form view ---------- */
function fillFormFromSaved() {
  const saved = loadSaved();
  if (!saved) return;
  FIELDS.forEach((id) => {
    if (id === "gender") {
      const r = document.querySelector(`input[name="gender"][value="${saved.gender}"]`);
      if (r) r.checked = true;
    } else if (saved[id] !== undefined) {
      $(id).value = saved[id];
    }
  });
}

function setupForm() {
  $("dob").max = todayString();
  $("cnic").addEventListener("input", (e) => { e.target.value = formatCnic(e.target.value); });

  FIELDS.forEach((id) => {
    if (id === "gender") {
      document.querySelectorAll('input[name="gender"]').forEach((r) =>
        r.addEventListener("change", () => checkField("gender")));
    } else {
      const el = $(id);
      el.addEventListener("input", () => { if (el.classList.contains("invalid")) checkField(id); });
      el.addEventListener("blur", () => { if (el.value.trim() !== "") checkField(id); });
    }
  });

  $("studentForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const results = FIELDS.map(checkField); // validate all, don't stop at first error
    if (results.includes(false)) {
      const bad = document.querySelector(".invalid");
      if (bad) bad.focus();
      return; // stay on the form; entered data is preserved
    }
    const data = {};
    FIELDS.forEach((id) => {
      data[id] = id === "gender" ? document.querySelector('input[name="gender"]:checked').value : getValue(id);
    });
    data.cnic = formatCnic(data.cnic);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    window.location.hash = "review";
  });
}

/* ---------- Profile view ---------- */
function renderProfile() {
  const data = loadSaved();
  const complete = data && FIELDS.every((k) => data[k] !== undefined && data[k] !== "");
  $("emptyState").hidden = !!complete;
  $("profileCard").hidden = !complete;
  if (!complete) return;

  const display = {
    ...data,
    dob: formatDate(data.dob),
    matricMarks: `${data.matricMarks} / ${MAX_MARKS}`,
    interMarks: `${data.interMarks} / ${MAX_MARKS}`,
    cgpa: `${Number(data.cgpa).toFixed(2)} / 4.00`
  };
  // textContent (not innerHTML) so user input can never inject HTML
  document.querySelectorAll("[data-field]").forEach((el) => { el.textContent = display[el.dataset.field]; });
  $("avatar").textContent = data.studentName.charAt(0).toUpperCase();
}

/* ---------- View switching (hash router) ---------- */
function showView() {
  const isProfile = window.location.hash === "#review";
  $("formView").hidden = isProfile;
  $("profileView").hidden = !isProfile;
  if (isProfile) renderProfile(); else fillFormFromSaved();
  window.scrollTo(0, 0);
}

document.addEventListener("DOMContentLoaded", () => {
  setupForm();
  $("goFormBtn").addEventListener("click", () => { window.location.hash = "form"; });
  window.addEventListener("hashchange", showView);
  showView();
});
  
