const STORAGE_KEY = "amira-gold-admin-data";
const ACCOUNT_KEY = "amira-gold-admin-account";
const SESSION_KEY = "amira-gold-admin-session";
const CREDENTIALS_VERSION_KEY = "amira-gold-admin-credentials-version";
const CREDENTIALS_VERSION = "4";
const DEFAULT_USERNAME = "admin";
const DEFAULT_PASSWORD = "admin";
const BULLION_WEIGHTS = [
  { key: "1g", name: "سبيكة 1 جرام" },
  { key: "2.5g", name: "سبيكة 2.5 جرام" },
  { key: "5g", name: "سبيكة 5 جرام" },
  { key: "10g", name: "سبيكة 10 جرام" },
  { key: "20g", name: "سبيكة 20 جرام" },
  { key: "31.1g", name: "سبيكة 31.1 جرام (أوقية)" },
  { key: "50g", name: "سبيكة 50 جرام" },
  { key: "100g", name: "سبيكة 100 جرام" },
  { key: "1kg", name: "سبيكة 1 كيلو" }
];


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
  gallery: [],
  bullionImages: {}
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

function readData() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      ...defaultData,
      ...stored,
      bullionImages: { ...defaultData.bullionImages, ...(stored.bullionImages || {}) }
    };
  } catch {
    return { ...defaultData, bullionImages: {} };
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
  renderBullionImageList();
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

function renderBullionImageList() {
  $("#bullion-image-list").innerHTML = BULLION_WEIGHTS.map(({ key, name }) => {
    const image = data.bullionImages[key];
    return `
      <div class="bullion-image-item">
          ${image ? `<img src="${image}" alt="">` : '<div class="bullion-image-placeholder">لا توجد صورة</div>'}
        <div class="bullion-image-info">
          <strong>${name}</strong>
          <span>${image ? "تم رفع صورة لهذا الوزن" : "لم تُرفع صورة بعد"}</span>
          <div class="bullion-image-actions">
            <label>اختيار صورة
              <input type="file" accept="image/*" data-bullion-file="${key}">
            </label>
            ${image ? `<button type="button" data-remove-bullion-image="${key}">حذف الصورة</button>` : ""}
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function addBullionImage(input) {
  const file = input.files[0];
  const key = input.dataset.bullionFile;
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    alert("يجب اختيار ملف صورة.");
    input.value = "";
    return;
  }

  const reader = new FileReader();
  reader.addEventListener("error", () => {
    alert("تعذرت قراءة الصورة. حاول اختيار صورة أخرى.");
    input.value = "";
  });
  reader.addEventListener("load", () => {
    const previousImage = data.bullionImages[key];
    data.bullionImages[key] = String(reader.result);
    try {
      saveData();
    } catch {
      if (previousImage) data.bullionImages[key] = previousImage;
      else delete data.bullionImages[key];
      alert("الصورة كبيرة جدًا للتخزين المحلي. استخدم صورة أصغر.");
    }
    renderBullionImageList();
  });
  reader.readAsDataURL(file);
}

$("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = $("#username").value.trim();
  const password = $("#password").value;
  if (!username || !password) return;

  try {
    if (username === DEFAULT_USERNAME && password === DEFAULT_PASSWORD) {
      sessionStorage.setItem(SESSION_KEY, "authenticated");
      showAdmin();
      return;
    }

    await ensureDefaultAccount();
    const account = JSON.parse(localStorage.getItem(ACCOUNT_KEY) || "null");
    const passwordHash = await hashText(`${username}\n${password}`);

    if (account && account.username === username && account.passwordHash === passwordHash) {
      sessionStorage.setItem(SESSION_KEY, "authenticated");
      showAdmin();
    } else {
      $("#login-help").textContent = "اسم المستخدم أو الباسورد غير صحيح.";
    }
  } catch (error) {
    console.error("تعذر إكمال تسجيل الدخول.", error);
    $("#login-help").textContent = "تعذر تسجيل الدخول بسبب منع التخزين في المتصفح. فعّل التخزين للموقع ثم أعد المحاولة.";
  }
});

$("#reset-login").addEventListener("click", async () => {
  try {
    localStorage.removeItem(ACCOUNT_KEY);
    localStorage.removeItem(CREDENTIALS_VERSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    await ensureDefaultAccount();
    $("#username").value = DEFAULT_USERNAME;
    $("#password").value = DEFAULT_PASSWORD;
    $("#login-help").textContent = "تمت استعادة الدخول الافتراضي. اضغط دخول.";
  } catch (error) {
    console.error("تعذرت استعادة بيانات الدخول.", error);
    $("#login-help").textContent = "تعذرت الاستعادة. اسمح للمتصفح بالتخزين المحلي ثم أعد المحاولة.";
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

$("#bullion-image-list").addEventListener("change", (event) => {
  const input = event.target.closest("[data-bullion-file]");
  if (input) addBullionImage(input);
});

$("#bullion-image-list").addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-bullion-image]");
  if (!button) return;

  const key = button.dataset.removeBullionImage;
  const previousImage = data.bullionImages[key];
  delete data.bullionImages[key];
  try {
    saveData();
  } catch {
    data.bullionImages[key] = previousImage;
    alert("تعذر حفظ التعديل. مساحة التخزين ممتلئة.");
  }
  renderBullionImageList();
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
  data = { ...defaultData, bullionImages: {} };
  fillControls();
  saveData();
});

if (sessionStorage.getItem(SESSION_KEY) === "authenticated") {
  showAdmin();
}
