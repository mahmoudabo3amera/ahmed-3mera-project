const STORAGE_KEY = "amira-gold-admin-data";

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

function readData() {
  try {
    return { ...defaultData, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
  } catch {
    return { ...defaultData };
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/`/g, "&#096;");
}

const data = readData();

for (const [key, value] of Object.entries(data.editables || {})) {
  const element = document.querySelector(`[data-editable="${key}"]`);
  if (element) element.textContent = value;
}

const servicesList = document.querySelector("#services-list");
if (servicesList) {
  servicesList.innerHTML = data.services
    .map((service) => `<li>${escapeHtml(service)}</li>`)
    .join("");
}

const phonesList = document.querySelector("#phones-list");
if (phonesList) {
  phonesList.innerHTML = data.phones
    .map((phone) => `<li><a href="tel:${escapeAttr(phone)}" data-phone="${escapeAttr(phone)}">${escapeHtml(phone)}</a></li>`)
    .join("");
}

const gallery = document.querySelector("#gallery");
if (gallery) {
  if (!data.gallery.length) {
    gallery.innerHTML = '<p class="gallery-empty">لا توجد صور مضافة حاليًا.</p>';
  } else {
    gallery.innerHTML = data.gallery.map((item) => `
      <figure class="gallery-item">
        <img src="${item.src}" alt="${escapeAttr(item.caption || "صورة من المعرض")}">
        ${item.caption ? `<figcaption>${escapeHtml(item.caption)}</figcaption>` : ""}
      </figure>
    `).join("");
  }
}
