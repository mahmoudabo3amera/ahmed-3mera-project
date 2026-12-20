const STORAGE_KEY = "amira-gold-admin-data";
const ACCOUNT_KEY = "amira-gold-admin-account";
const SESSION_KEY = "amira-gold-admin-session";
const CREDENTIALS_VERSION_KEY = "amira-gold-admin-credentials-version";
const CREDENTIALS_VERSION = "2";
const DEFAULT_USERNAME = "admin";
const DEFAULT_PASSWORD = "Admin@2026";


const defaultData = {
  editables: {
    "site-title": "أحمد أبو عميرة",
    "site-subtitle": "لتجارة الذهب الكسر والسبائك",
    "gallery-title": "معرض الصور",
    "address": "مكتب الحاج احمد عميره -ام خنام -جيزه",
    "hours": "من ١ ظهرًا إلى ٣ صباحًا",
    "footer": "أحمد أبو عميرة لتجارة الذهب الكسر والسبائك"
  },
  services: [
    "نشتري الذهب الكسر والمشغولات الذهبية.",
    "نشتري بأعلى الأسعار.",
    "نبيع بأقل الأسعار إن شاء الله."
  ],
  phones: ["0236708666", "01005221870", "01559891870", "01111121670"],
  gallery: []
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

function readData() {
  try {
    return { ...defaultData, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
  } catch {
    return { ...defaultData };
  }
}

let data = readData();

async function hashText(text) {
  if (window.crypto && crypto.subtle) {
    const bytes = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  let hash = 0;
  for (const char of text) hash = ((hash << 5) - hash + char.charCodeAt(0)) | 0;
  return `fallback-${Math.abs(hash)}`;
}

async function ensureDefaultAccount() {
  if (localStorage.getItem(CREDENTIALS_VERSION_KEY) === CREDENTIALS_VERSION &&
      localStorage.getItem(ACCOUNT_KEY)) return;

  const passwordHash = await hashText(`${DEFAULT_USERNAME}\n${DEFAULT_PASSWORD}`);
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify({
    username: DEFAULT_USERNAME,
    passwordHash
  }));
  localStorage.setItem(CREDENTIALS_VERSION_KEY, CREDENTIALS_VERSION);
  sessionStorage.removeItem(SESSION_KEY);
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  $("#site-preview").src = $("#site-preview").src;
}

function showAdmin() {
  $("#login-page").hidden = true;
  $("#admin-page").hidden = false;
  fillControls();
}

function fillControls() {
  $$("[data-edit-key]").forEach((input) => {
    input.value = data.editables[input.dataset.editKey] || "";
  });
  $("#services-input").value = data.services.join("\n");
  $("#phones-input").value = data.phones.join("\n");
  renderPhotoList();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function renderPhotoList() {
  $("#photo-list").innerHTML = data.gallery.map((item, index) => `
    <div class="photo-item">
      <img src="${item.src}" alt="${escapeHtml(item.caption || "صورة")}">
      <button type="button" data-remove-photo="${index}" aria-label="حذف الصورة">×</button>
    </div>
  `).join("");
}

$("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = $("#username").value.trim();
  const password = $("#password").value;
  if (!username || !password) return;

  await ensureDefaultAccount();
  const account = JSON.parse(localStorage.getItem(ACCOUNT_KEY) || "null");
  const passwordHash = await hashText(`${username}\n${password}`);

  if (account && account.username === username && account.passwordHash === passwordHash) {
    sessionStorage.setItem(SESSION_KEY, "authenticated");
    showAdmin();
  } else {
    $("#login-help").textContent = "اسم المستخدم أو الباسورد غير صحيح.";
  }
});

$("#logout").addEventListener("click", () => {
  sessionStorage.removeItem(SESSION_KEY);
  location.reload();
});

$("#save-text").addEventListener("click", () => {
  $$("[data-edit-key]").forEach((input) => {
    data.editables[input.dataset.editKey] = input.value.trim();
  });
  saveData();
});

$("#save-services").addEventListener("click", () => {
  data.services = $("#services-input").value.split("\n").map((item) => item.trim()).filter(Boolean);
  saveData();
});

$("#save-phones").addEventListener("click", () => {
  data.phones = $("#phones-input").value.split("\n").map((item) => item.replace(/[^\d+]/g, "").trim()).filter(Boolean);
  saveData();
});

$("#add-photo").addEventListener("click", () => {
  const input = $("#photo-file");
  const file = input.files[0];
  if (!file) {
    alert("اختر صورة أولًا.");
    return;
  }
  if (!file.type.startsWith("image/")) {
    alert("يجب اختيار ملف صورة.");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    data.gallery.push({ src: String(reader.result), caption: $("#photo-caption").value.trim() });
    try {
      saveData();
      renderPhotoList();
      input.value = "";
      $("#photo-caption").value = "";
    } catch {
      data.gallery.pop();
      alert("الصورة كبيرة جدًا للتخزين المحلي. استخدم صورة أصغر.");
    }
  };
  reader.readAsDataURL(file);
});

$("#photo-list").addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-photo]");
  if (!button) return;
  data.gallery.splice(Number(button.dataset.removePhoto), 1);
  saveData();
  renderPhotoList();
});

$("#reset-site").addEventListener("click", () => {
  if (!confirm("هل تريد مسح جميع تعديلات الموقع وإرجاع الأصل؟")) return;
  localStorage.removeItem(STORAGE_KEY);
  data = { ...defaultData };
  fillControls();
  saveData();
});

if (sessionStorage.getItem(SESSION_KEY) === "authenticated") {
  showAdmin();
} else {
  ensureDefaultAccount();
}
