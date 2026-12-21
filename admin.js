const STORAGE_KEY = "amira-gold-admin-data";
const SESSION_KEY = "amira-gold-admin-session";
const API_TOKEN_KEY = "amira-gold-admin-api-token";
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
const GOLD_COINS = [
  { key: "full", name: "جنيه ذهب (8 جرام)" },
  { key: "half", name: "نصف جنيه ذهب (4 جرام)" },
  { key: "quarter", name: "ربع جنيه ذهب (2 جرام)" }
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
  bullionImages: {},
  coinImages: {}
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

function readData() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      ...defaultData,
      ...stored,
      bullionImages: { ...defaultData.bullionImages, ...(stored.bullionImages || {}) },
      coinImages: { ...defaultData.coinImages, ...(stored.coinImages || {}) }
    };
  } catch {
    return { ...defaultData, bullionImages: {}, coinImages: {} };
  }
}

let data = readData();

function mergeData(value) {
  return {
    ...defaultData,
    ...value,
    editables: { ...defaultData.editables, ...(value.editables || {}) },
    bullionImages: { ...defaultData.bullionImages, ...(value.bullionImages || {}) },
    coinImages: { ...defaultData.coinImages, ...(value.coinImages || {}) }
  };
}

async function saveData() {
  $("#sync-status").textContent = "جارٍ حفظ التعديلات...";
  try {
    const response = await fetch("/api/site-data", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${sessionStorage.getItem(API_TOKEN_KEY) || ""}`
      },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.error || "تعذر حفظ التعديلات على السيرفر.");
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.warn("تعذر حذف النسخة المحلية القديمة.", error);
    }
    $("#site-preview").src = $("#site-preview").src;
    $("#sync-status").textContent = "تم حفظ التعديلات ومزامنتها.";
  } catch (error) {
    $("#sync-status").textContent = "تعذر الحفظ؛ راجع اتصال السيرفر وحاول مرة أخرى.";
    throw error;
  }
}

async function showAdmin() {
  const response = await fetch("/api/site-data", { cache: "no-store" });
  if (!response.ok) throw new Error("تعذر تحميل بيانات الموقع من السيرفر.");
  const remoteData = await response.json();
  if (remoteData) data = mergeData(remoteData);
  else await saveData();
  $("#login-page").hidden = true;
  $("#admin-page").hidden = false;
  $("#sync-status").textContent = "متصل بالسيرفر؛ التعديلات بتظهر لكل الزوار.";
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
  renderCoinImageList();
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
  renderProductImageList("#bullion-image-list", BULLION_WEIGHTS, "bullionImages", "bullionFile", "removeBullionImage");
}

function renderCoinImageList() {
  renderProductImageList("#coin-image-list", GOLD_COINS, "coinImages", "coinFile", "removeCoinImage");
}

function renderProductImageList(selector, products, collection, fileAttribute, removeAttribute) {
  const toDataAttribute = (name) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
  $(selector).innerHTML = products.map(({ key, name }) => {
    const image = data[collection][key];
    return `
      <div class="bullion-image-item">
          ${image ? `<img src="${image}" alt="">` : '<div class="bullion-image-placeholder">لا توجد صورة</div>'}
        <div class="bullion-image-info">
          <strong>${name}</strong>
          <span>${image ? "تم رفع صورة لهذا الوزن" : "لم تُرفع صورة بعد"}</span>
          <div class="bullion-image-actions">
            <label>اختيار صورة
              <input type="file" accept="image/*" data-${toDataAttribute(fileAttribute)}="${key}">
            </label>
            ${image ? `<button type="button" data-${toDataAttribute(removeAttribute)}="${key}">حذف الصورة</button>` : ""}
          </div>
        </div>
      </div>
    `;
  }).join("");
}

async function prepareMobileImage(file, maxDimension = 1600, quality = 0.82) {
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("يجب اختيار ملف صورة.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("تعذرت قراءة الصورة على هذا الهاتف. حاول اختيار صورة أخرى."));
      img.src = objectUrl;
    });

    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) throw new Error("تعذر تحديد حجم الصورة.");

    const scale = Math.min(1, maxDimension / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("هذا المتصفح لا يدعم معالجة الصور.");

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    return await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("تعذر ضغط الصورة."));
          return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("تعذرت قراءة الصورة المضغوطة."));
        reader.readAsDataURL(blob);
      }, "image/jpeg", quality);
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function addProductImage(input, collection, fileAttribute) {
  const file = input.files[0];
  const key = input.dataset[fileAttribute];
  if (!file) return;
  input.disabled = true;
  $("#sync-status").textContent = "جارٍ تجهيز الصورة...";

  try {
    const imageData = await prepareMobileImage(file);
    const previousImage = data[collection][key];
    data[collection][key] = imageData;
    try {
      await saveData();
    } catch (error) {
      if (previousImage) data[collection][key] = previousImage;
      else delete data[collection][key];
      alert(error.message);
    }
  } catch (error) {
    alert(error.message);
  } finally {
    input.value = "";
    input.disabled = false;
    if (collection === "bullionImages") renderBullionImageList();
    else renderCoinImageList();
  }
}

$("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = $("#username").value.trim();
  const password = $("#password").value;
  if (!username || !password) return;

  try {
    const response = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "تعذر تسجيل الدخول.");

    sessionStorage.setItem(API_TOKEN_KEY, result.token);
    sessionStorage.setItem(SESSION_KEY, "authenticated");
    await showAdmin();
  } catch (error) {
    console.error("تعذر إكمال تسجيل الدخول.", error);
    sessionStorage.removeItem(API_TOKEN_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    $("#login-help").textContent = error.message || "تعذر الاتصال بالسيرفر. حاول مرة أخرى.";
  }
});

$("#logout").addEventListener("click", () => {
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(API_TOKEN_KEY);
  location.reload();
});

$("#save-text").addEventListener("click", async () => {
  $$("[data-edit-key]").forEach((input) => {
    data.editables[input.dataset.editKey] = input.value.trim();
  });
  try {
    await saveData();
  } catch (error) {
    alert(error.message);
  }
});

$("#save-services").addEventListener("click", async () => {
  data.services = $("#services-input").value.split("\n").map((item) => item.trim()).filter(Boolean);
  try {
    await saveData();
  } catch (error) {
    alert(error.message);
  }
});

$("#save-phones").addEventListener("click", async () => {
  data.phones = $("#phones-input").value.split("\n").map((item) => item.replace(/[^\d+]/g, "").trim()).filter(Boolean);
  try {
    await saveData();
  } catch (error) {
    alert(error.message);
  }
});

$("#bullion-image-list").addEventListener("change", (event) => {
  const input = event.target.closest("[data-bullion-file]");
  if (input) addProductImage(input, "bullionImages", "bullionFile");
});

$("#coin-image-list").addEventListener("change", (event) => {
  const input = event.target.closest("[data-coin-file]");
  if (input) addProductImage(input, "coinImages", "coinFile");
});

async function removeProductImage(button, collection, attribute, render) {
  const key = button.dataset[attribute];
  const previousImage = data[collection][key];
  delete data[collection][key];
  try {
    await saveData();
  } catch (error) {
    data[collection][key] = previousImage;
    alert(error.message);
  }
  render();
}

$("#bullion-image-list").addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-bullion-image]");
  if (!button) return;
  removeProductImage(button, "bullionImages", "removeBullionImage", renderBullionImageList);
});

$("#coin-image-list").addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-coin-image]");
  if (!button) return;
  removeProductImage(button, "coinImages", "removeCoinImage", renderCoinImageList);
});

$("#add-photo").addEventListener("click", async () => {
  const input = $("#photo-file");
  const file = input.files[0];
  if (!file) {
    alert("اختر صورة أولًا.");
    return;
  }
  const button = $("#add-photo");
  button.disabled = true;
  $("#sync-status").textContent = "جارٍ تجهيز الصورة وإضافتها...";

  try {
    const imageData = await prepareMobileImage(file);
    data.gallery.push({ src: imageData, caption: $("#photo-caption").value.trim() });
    try {
      await saveData();
      renderPhotoList();
      input.value = "";
      $("#photo-caption").value = "";
    } catch (error) {
      data.gallery.pop();
      alert(error.message);
    }
  } catch (error) {
    alert(error.message);
  } finally {
    button.disabled = false;
  }
});

$("#photo-list").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-remove-photo]");
  if (!button) return;
  const index = Number(button.dataset.removePhoto);
  const [removedPhoto] = data.gallery.splice(index, 1);
  try {
    await saveData();
  } catch (error) {
    data.gallery.splice(index, 0, removedPhoto);
    alert(error.message);
  }
  renderPhotoList();
});

$("#reset-site").addEventListener("click", async () => {
  if (!confirm("هل تريد مسح جميع تعديلات الموقع وإرجاع الأصل؟")) return;
  const previousData = data;
  data = { ...defaultData, bullionImages: {}, coinImages: {} };
  fillControls();
  try {
    await saveData();
  } catch (error) {
    data = previousData;
    fillControls();
    alert(error.message);
  }
});

async function restoreAdminSession() {
  const token = sessionStorage.getItem(API_TOKEN_KEY);
  if (sessionStorage.getItem(SESSION_KEY) !== "authenticated" || !token) return;

  try {
    const response = await fetch("/api/session", {
      cache: "no-store",
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (response.status === 401) {
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(API_TOKEN_KEY);
      $("#login-help").textContent = "انتهت جلسة الدخول؛ سجّل الدخول مرة أخرى.";
      return;
    }
    if (!response.ok) throw new Error("تعذر استعادة جلسة الإدارة.");
    await showAdmin();
  } catch (error) {
    console.error("تعذر استعادة جلسة الإدارة.", error);
    $("#login-help").textContent = error.message || "تعذر الاتصال بالسيرفر. حاول مرة أخرى.";
  }
}

restoreAdminSession();
