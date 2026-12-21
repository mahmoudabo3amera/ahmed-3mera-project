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
  gallery: [],
  bullionImages: {},
  coinImages: {}
};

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

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/`/g, "&#096;");
}

function mergeData(value) {
  return {
    ...defaultData,
    ...value,
    editables: { ...defaultData.editables, ...(value.editables || {}) },
    bullionImages: { ...defaultData.bullionImages, ...(value.bullionImages || {}) },
    coinImages: { ...defaultData.coinImages, ...(value.coinImages || {}) }
  };
}

function applyData(data) {
  for (const image of document.querySelectorAll("[data-bullion-image]")) {
    const src = data.bullionImages[image.dataset.bullionImage];
    if (src) {
      image.src = src;
      image.hidden = false;
    }
  }

  for (const image of document.querySelectorAll("[data-coin-image]")) {
    const src = data.coinImages[image.dataset.coinImage];
    if (src) {
      image.src = src;
      image.hidden = false;
    }
  }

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
      const items = data.gallery.map((item) => `
        <figure class="gallery-item">
          <img src="${escapeAttr(item.src)}" alt="${escapeAttr(item.caption || "صورة من المعرض")}" loading="lazy">
          ${item.caption ? `<figcaption>${escapeHtml(item.caption)}</figcaption>` : ""}
        </figure>
      `).join("");
      gallery.innerHTML = `
        <div class="gallery-track">
          <div class="gallery-group">${items}</div>
        </div>
      `;

      const track = gallery.querySelector(".gallery-track");
      const originalGroup = track.querySelector(".gallery-group");
      const fillGalleryLoop = () => {
        track.querySelectorAll('.gallery-group[aria-hidden="true"]').forEach((group) => group.remove());
        track.style.removeProperty("--gallery-distance");
        if (window.matchMedia("(max-width: 600px)").matches) return;

        const groupWidth = originalGroup.getBoundingClientRect().width;
        if (!groupWidth) return;

        const groupCount = Math.max(2, Math.ceil(gallery.clientWidth / groupWidth) + 1);
        for (let index = 1; index < groupCount; index += 1) {
          const clone = originalGroup.cloneNode(true);
          clone.setAttribute("aria-hidden", "true");
          track.appendChild(clone);
        }
        track.style.setProperty("--gallery-distance", `${-groupWidth}px`);
      };

      fillGalleryLoop();
      window.addEventListener("resize", fillGalleryLoop);
    }
  }
}

fetch("/api/site-data", { cache: "no-store" })
  .then((response) => {
    if (!response.ok) throw new Error("تعذر تحميل بيانات الموقع المشتركة.");
    return response.json();
  })
  .then((remoteData) => applyData(mergeData(remoteData || {})))
  .catch((error) => {
    console.error(error);
    applyData(readData());
  });

const imageViewer = document.querySelector("#image-viewer");
const imageViewerImage = document.querySelector("#image-viewer-image");
if (imageViewer && imageViewerImage) {
  document.addEventListener("click", (event) => {
    const image = event.target.closest("[data-bullion-image], [data-coin-image]");
    if (!image || image.hidden || !image.src) return;

    const productName = image.closest(".product-name");
    imageViewerImage.src = image.src;
    imageViewerImage.alt = productName ? productName.textContent.trim() : "صورة السبيكة";
    imageViewer.showModal();
  });

  imageViewer.querySelector(".image-viewer-close").addEventListener("click", () => {
    imageViewer.close();
  });
  imageViewer.addEventListener("click", (event) => {
    if (event.target === imageViewer) imageViewer.close();
  });
  imageViewer.addEventListener("close", () => {
    imageViewerImage.removeAttribute("src");
  });
}
