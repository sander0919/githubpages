(() => {
  "use strict";

  const SECTIONS = [
    { id: "alexander", label: "Alexander Loaiza" },
    { id: "mariana", label: "Mariana Álvarez" },
    { id: "jorge", label: "Jorge Gutiérrez" },
  ];

  const STORAGE_PREFIX = "comunicacion_espacio_";
  const TOPICS_STORAGE_KEY = "comunicacion_tematicas_v1";

  // Estado de navegación
  let activeSection = "alexander";
  let showAllSections = false;

  // Referencias de navegación
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const panels = Array.from(document.querySelectorAll(".topic-section"));
  const viewStatus = document.getElementById("view-status");
  const btnVerTodos = document.getElementById("btn-ver-todos");
  const btnPrev = document.getElementById("btn-prev");
  const btnNext = document.getElementById("btn-next");
  const btnInicio = document.getElementById("btn-inicio");
  const menuToggle = document.getElementById("menu-toggle");
  const mainNav = document.getElementById("nav-apartados");
  const btnExportSummary = document.getElementById("btn-export-summary");

  function getSectionLabel(id) {
    const found = SECTIONS.find((item) => item.id === id);
    return found ? found.label : "";
  }

  function closeMobileMenu() {
    mainNav.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
  }

  function updateView(scrollTarget = false) {
    navLinks.forEach((btn) => {
      const isCurrent = !showAllSections && btn.dataset.section === activeSection;
      btn.classList.toggle("is-active", isCurrent);
      btn.setAttribute("aria-selected", String(isCurrent));
    });

    panels.forEach((panel) => {
      const shouldShow = showAllSections || panel.dataset.panel === activeSection;
      panel.hidden = !shouldShow;
    });

    btnVerTodos.classList.toggle("is-active", showAllSections);
    btnVerTodos.textContent = showAllSections
      ? "Mostrar de uno en uno"
      : "Ver los 3 integrantes juntos";

    viewStatus.innerHTML = showAllSections
      ? "Mostrando: <strong>los 3 integrantes juntos</strong>"
      : `Mostrando apartado: <strong>${getSectionLabel(activeSection)}</strong>`;

    if (scrollTarget) {
      const targetPanel = document.getElementById(`panel-${activeSection}`);
      if (targetPanel) {
        targetPanel.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }

  function selectSection(sectionId, shouldScroll = true) {
    showAllSections = false;
    activeSection = sectionId;
    updateView(shouldScroll);
    closeMobileMenu();
  }

  navLinks.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectSection(btn.dataset.section, true);
    });
  });

  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectSection(btn.dataset.jump, true);
    });
  });

  btnVerTodos.addEventListener("click", () => {
    showAllSections = !showAllSections;
    updateView(false);
  });

  btnInicio.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    closeMobileMenu();
  });

  btnPrev.addEventListener("click", () => {
    const idx = SECTIONS.findIndex((s) => s.id === activeSection);
    const prevIdx = (idx - 1 + SECTIONS.length) % SECTIONS.length;
    selectSection(SECTIONS[prevIdx].id, false);
  });

  btnNext.addEventListener("click", () => {
    const idx = SECTIONS.findIndex((s) => s.id === activeSection);
    const nextIdx = (idx + 1) % SECTIONS.length;
    selectSection(SECTIONS[nextIdx].id, false);
  });

  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  updateView(false);

  // =========================================================================
  // Persistencia de espacios de texto (Introducción, Reto, Integrantes)
  // =========================================================================

  function safeStorageGet(key, fallback = "") {
    try {
      const value = window.localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch {
      return fallback;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Silencioso si el navegador restringe localStorage
    }
  }

  function updateSpaceBadge(badgeEl, hasContent) {
    if (!badgeEl) return;
    badgeEl.classList.toggle("is-filled", hasContent);
    badgeEl.textContent = hasContent ? "Guardado en navegador" : "Espacio listo para completar";
  }

  const editableFields = Array.from(document.querySelectorAll("[data-storage-key]"));
  editableFields.forEach((field) => {
    const storageKey = STORAGE_PREFIX + field.dataset.storageKey;
    const badgeEl = document.getElementById(field.dataset.statusId || "");
    const saved = safeStorageGet(storageKey, "");
    if (saved) {
      field.value = saved;
    }
    updateSpaceBadge(badgeEl, field.value.trim().length > 0);

    field.addEventListener("input", () => {
      safeStorageSet(storageKey, field.value);
      updateSpaceBadge(badgeEl, field.value.trim().length > 0);
    });
  });

  // =========================================================================
  // Temática vista en formación (espacios dinámicos)
  // =========================================================================

  const topicsListEl = document.getElementById("topics-list");
  const btnAddTopic = document.getElementById("btn-add-topic");

  function createEmptyTopicSlot() {
    return {
      id: createId("tema"),
      title: "",
      notes: "",
    };
  }

  function loadTopicSlots() {
    try {
      const raw = window.localStorage.getItem(TOPICS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Usar espacios iniciales vacíos
    }
    return [createEmptyTopicSlot(), createEmptyTopicSlot(), createEmptyTopicSlot()];
  }

  let topicSlots = loadTopicSlots();

  function saveTopicSlots() {
    safeStorageSet(TOPICS_STORAGE_KEY, JSON.stringify(topicSlots));
  }

  function renderTopicSlots() {
    topicsListEl.innerHTML = topicSlots
      .map((slot, index) => {
        const filled = slot.title.trim().length > 0 || slot.notes.trim().length > 0;
        const removeBtn =
          topicSlots.length > 1
            ? `<button type="button" class="btn-danger-ghost" data-remove-topic="${escapeHtml(slot.id)}">Quitar</button>`
            : "";

        return `
          <li class="topic-slot-item">
            <article class="space-card topic-slot-card">
              <header class="space-header">
                <h3>Tema ${index + 1}</h3>
                <output class="save-badge ${filled ? "is-filled" : ""}" data-topic-badge="${escapeHtml(slot.id)}">
                  ${filled ? "Guardado en navegador" : "Espacio listo para completar"}
                </output>
              </header>

              <label class="field-group">
                <span>Nombre del tema</span>
                <input
                  type="text"
                  class="space-input"
                  data-topic-title="${escapeHtml(slot.id)}"
                  value="${escapeHtml(slot.title)}"
                  maxlength="100"
                  placeholder="[Espacio para el título del tema ${index + 1}...]"
                />
              </label>

              <label class="field-group">
                <span>Ideas principales vistas en formación</span>
                <textarea
                  class="space-textarea"
                  rows="4"
                  data-topic-notes="${escapeHtml(slot.id)}"
                  placeholder="[Espacio para agregar conceptos, actividades o apuntes del tema ${index + 1}...]"
                >${escapeHtml(slot.notes)}</textarea>
              </label>

              <footer class="topic-slot-meta">
                <small class="file-details">Sesión / Unidad ${index + 1}</small>
                ${removeBtn}
              </footer>
            </article>
          </li>
        `;
      })
      .join("");
  }

  topicsListEl.addEventListener("input", (e) => {
    const titleInput = e.target.closest("[data-topic-title]");
    const notesInput = e.target.closest("[data-topic-notes]");
    const target = titleInput || notesInput;
    if (!target) return;

    const id = titleInput ? titleInput.dataset.topicTitle : notesInput.dataset.topicNotes;
    const slot = topicSlots.find((item) => item.id === id);
    if (!slot) return;

    if (titleInput) slot.title = titleInput.value;
    if (notesInput) slot.notes = notesInput.value;
    saveTopicSlots();

    const badge = topicsListEl.querySelector(`[data-topic-badge="${id}"]`);
    const filled = slot.title.trim().length > 0 || slot.notes.trim().length > 0;
    updateSpaceBadge(badge, filled);
  });

  topicsListEl.addEventListener("click", (e) => {
    const removeBtn = e.target.closest("[data-remove-topic]");
    if (!removeBtn || topicSlots.length <= 1) return;
    const id = removeBtn.dataset.removeTopic;
    topicSlots = topicSlots.filter((item) => item.id !== id);
    saveTopicSlots();
    renderTopicSlots();
  });

  btnAddTopic.addEventListener("click", () => {
    topicSlots.push(createEmptyTopicSlot());
    saveTopicSlots();
    renderTopicSlots();
  });

  // =========================================================================
  // Utilidades, IndexedDB (archivos, imágenes y evidencias de integrantes)
  // =========================================================================

  const DB_NAME = "comunicacion_recursos_db";
  const DB_VERSION = 2;
  const STORE_FILES = "files";
  const STORE_IMAGES = "images";
  const STORE_EVIDENCE = "memberEvidence";

  const fileInput = document.getElementById("file-input");
  const fileDropzone = document.getElementById("file-dropzone");
  const fileNoteInput = document.getElementById("file-note-input");
  const fileListEl = document.getElementById("file-list");
  const fileCountEl = document.getElementById("file-count");
  const fileStatusEl = document.getElementById("file-status");
  const btnClearUploadedFiles = document.getElementById("btn-clear-uploaded-files");

  const imageUploadForm = document.getElementById("image-upload-form");
  const imageInput = document.getElementById("image-input");
  const imageDropzone = document.getElementById("image-dropzone");
  const imageCaptionInput = document.getElementById("image-caption-input");
  const imageUrlInput = document.getElementById("image-url-input");
  const imageGalleryEl = document.getElementById("image-gallery");
  const imageCountEl = document.getElementById("image-count");
  const imageStatusEl = document.getElementById("image-status");

  const imageModal = document.getElementById("image-modal");
  const modalImage = document.getElementById("modal-image");
  const modalCaption = document.getElementById("modal-caption");
  const modalClose = document.getElementById("modal-close");

  let dbInstance = null;
  let uploadedFiles = [];
  let galleryImages = [];
  let memberEvidences = [];
  let activeObjectUrls = [];

  const SAMPLE_FILES = [
    {
      id: "sample-file-1",
      name: "Guia_comunicacion_asertiva.txt",
      note: "Material de apoyo de ejemplo para probar descargas.",
      createdAt: "Recurso base",
      isSample: true,
      blob: new Blob(
        [
          "GUIA BREVE DE COMUNICACION ASERTIVA\n" +
            "===================================\n\n" +
            "1. Describe el hecho concreto sin juzgar ni etiquetar.\n" +
            "2. Expresa como te afecta usando primera persona ('Yo siento / necesito...').\n" +
            "3. Formula una peticion clara, respetuosa y realizable.\n" +
            "4. Practica escucha activa: parafrasea para confirmar comprension.\n",
        ],
        { type: "text/plain;charset=utf-8" }
      ),
    },
    {
      id: "sample-file-2",
      name: "Tipos_de_comunicacion_guia.txt",
      note: "Resumen base sobre comunicación verbal, no verbal y escrita.",
      createdAt: "Recurso base",
      isSample: true,
      blob: new Blob(
        [
          "TIPOS DE COMUNICACION - APUNTES BASE\n" +
            "====================================\n\n" +
            "- Comunicacion verbal (oral y escrita).\n" +
            "- Comunicacion no verbal (gestos, postura, mirada, proxemica).\n" +
            "- Comunicacion paraverbal (tono, ritmo, volumen).\n" +
            "- Estilos: pasivo, agresivo y asertivo.\n",
        ],
        { type: "text/plain;charset=utf-8" }
      ),
    },
  ];

  function createSvgBlob(svgMarkup) {
    return new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
  }

  const SAMPLE_IMAGES = [
    {
      id: "sample-img-1",
      name: "esquema-circuito-comunicacion.svg",
      caption: "Ilustración base: Circuito de la comunicación",
      createdAt: "Ejemplo visual",
      isSample: true,
      blob: createSvgBlob(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 380">
          <rect width="640" height="380" fill="#faf7f2"/>
          <rect x="24" y="24" width="592" height="332" rx="18" fill="#ffffff" stroke="#dfd6c8" stroke-width="2"/>
          <text x="48" y="68" font-family="Georgia, serif" font-size="24" font-weight="bold" fill="#161d29">Circuito de la Comunicación</text>
          <text x="48" y="94" font-family="Segoe UI, sans-serif" font-size="14" fill="#515b6d">Emisor, mensaje, canal y retroalimentación continua</text>
          <rect x="48" y="145" width="120" height="68" rx="12" fill="#161d29"/>
          <text x="108" y="185" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="16" font-weight="bold" fill="#ffffff">Emisor</text>
          <rect x="260" y="145" width="120" height="68" rx="12" fill="#c2492d"/>
          <text x="320" y="185" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="16" font-weight="bold" fill="#ffffff">Mensaje</text>
          <rect x="472" y="145" width="120" height="68" rx="12" fill="#1b6b5c"/>
          <text x="532" y="185" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="16" font-weight="bold" fill="#ffffff">Receptor</text>
          <path d="M174 179 L252 179" stroke="#515b6d" stroke-width="3" stroke-linecap="round"/>
          <path d="M386 179 L464 179" stroke="#515b6d" stroke-width="3" stroke-linecap="round"/>
          <path d="M532 225 C532 285, 108 285, 108 225" fill="none" stroke="#c2492d" stroke-width="3" stroke-dasharray="7 6"/>
          <rect x="220" y="258" width="200" height="34" rx="17" fill="#fae7e2"/>
          <text x="320" y="280" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="14" font-weight="bold" fill="#9c361f">Retroalimentación</text>
        </svg>`
      ),
    },
  ];

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function getFileExtension(name) {
    const parts = String(name).split(".");
    if (parts.length < 2) return "ARCH";
    return parts.pop().slice(0, 5).toUpperCase();
  }

  function formatNow() {
    return new Date().toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function createId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function setStatus(el, message, isError = false) {
    el.textContent = message;
    el.classList.toggle("is-error", isError);
  }

  function isValidHttpUrl(url) {
    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }

  function registerObjectUrl(blob) {
    const url = URL.createObjectURL(blob);
    activeObjectUrls.push(url);
    return url;
  }

  function openDatabase() {
    if (!("indexedDB" in window)) return Promise.resolve(null);
    return new Promise((resolve) => {
      try {
        const request = window.indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = (event) => {
          const db = event.target.result;
          if (!db.objectStoreNames.contains(STORE_FILES)) {
            db.createObjectStore(STORE_FILES, { keyPath: "id" });
          }
          if (!db.objectStoreNames.contains(STORE_IMAGES)) {
            db.createObjectStore(STORE_IMAGES, { keyPath: "id" });
          }
          if (!db.objectStoreNames.contains(STORE_EVIDENCE)) {
            db.createObjectStore(STORE_EVIDENCE, { keyPath: "id" });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  function dbGetAll(storeName) {
    if (!dbInstance) return Promise.resolve([]);
    return new Promise((resolve) => {
      const tx = dbInstance.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  function dbPut(storeName, record) {
    if (!dbInstance) return Promise.resolve();
    return new Promise((resolve) => {
      const tx = dbInstance.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  function dbDelete(storeName, id) {
    if (!dbInstance) return Promise.resolve();
    return new Promise((resolve) => {
      const tx = dbInstance.transaction(storeName, "readwrite");
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  function setupDropzone(dropzoneEl, onFiles) {
    ["dragenter", "dragover"].forEach((evt) => {
      dropzoneEl.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzoneEl.classList.add("is-dragover");
      });
    });

    ["dragleave", "drop"].forEach((evt) => {
      dropzoneEl.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzoneEl.classList.remove("is-dragover");
      });
    });

    dropzoneEl.addEventListener("drop", (e) => {
      const files = e.dataTransfer ? Array.from(e.dataTransfer.files) : [];
      if (files.length > 0) onFiles(files);
    });
  }

  function revokeAndRebuildMedia() {
    activeObjectUrls.forEach((url) => URL.revokeObjectURL(url));
    activeObjectUrls = [];
    renderAllMemberEvidence();
    renderFiles();
    renderGallery();
  }

  // =========================================================================
  // Evidencias por integrante
  // =========================================================================

  function renderMemberEvidence(memberId) {
    const listEl = document.getElementById(`ev-list-${memberId}`);
    const countEl = document.getElementById(`ev-count-${memberId}`);
    if (!listEl || !countEl) return;

    const items = memberEvidences.filter((item) => item.memberId === memberId);
    countEl.textContent = `${items.length} ${items.length === 1 ? "evidencia" : "evidencias"}`;

    if (items.length === 0) {
      listEl.innerHTML = `<li class="empty-state">Aún no hay evidencias adjuntas para este integrante. Usa el formulario superior para agregar enlaces o archivos.</li>`;
      return;
    }

    listEl.innerHTML = items
      .map((item) => {
        const safeTitle = escapeHtml(item.title);
        const safeFileName = escapeHtml(item.fileName || "evidencia");
        const actions = [];

        if (item.url) {
          actions.push(
            `<li><a class="action-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">Abrir enlace</a></li>`
          );
        }
        if (item.blob) {
          const objUrl = registerObjectUrl(item.blob);
          if (item.fileType && item.fileType.startsWith("image/")) {
            actions.push(
              `<li><button type="button" class="chip-btn" data-preview-src="${objUrl}" data-preview-caption="${safeTitle}">Ver imagen</button></li>`
            );
          }
          actions.push(
            `<li><a class="action-link" href="${objUrl}" download="${safeFileName}">Descargar</a></li>`
          );
        }
        actions.push(
          `<li><button type="button" class="btn-danger-ghost" data-delete-evidence="${escapeHtml(item.id)}">Quitar</button></li>`
        );

        const metaParts = [escapeHtml(item.createdAt)];
        if (item.fileName) {
          metaParts.push(`${safeFileName} (${formatBytes(item.blob ? item.blob.size : 0)})`);
        }

        return `
          <li class="evidence-item">
            <article class="file-card">
              <section class="file-info">
                <span class="file-badge">${escapeHtml(item.fileName ? getFileExtension(item.fileName) : "LINK")}</span>
                <section class="file-meta">
                  <strong class="file-name">${safeTitle}</strong>
                  <p class="file-details">${metaParts.join(" · ")}</p>
                </section>
              </section>
              <menu class="file-actions">
                ${actions.join("")}
              </menu>
            </article>
          </li>
        `;
      })
      .join("");
  }

  function renderAllMemberEvidence() {
    SECTIONS.forEach((s) => renderMemberEvidence(s.id));
  }

  document.querySelectorAll("[data-member-evidence-form]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const memberId = form.dataset.memberEvidenceForm;
      const titleInput = form.querySelector('input[name="title"]');
      const urlInput = form.querySelector('input[name="url"]');
      const fileInputMember = form.querySelector('input[name="file"]');

      const title = titleInput.value.trim();
      const url = urlInput.value.trim();
      const file = fileInputMember.files && fileInputMember.files[0];

      if (!title) return;
      if (url && !isValidHttpUrl(url)) {
        urlInput.setCustomValidity("El enlace debe comenzar por https:// o http://");
        urlInput.reportValidity();
        return;
      }
      urlInput.setCustomValidity("");

      const record = {
        id: createId("ev"),
        memberId,
        title,
        url: url || "",
        fileName: file ? file.name : "",
        fileType: file ? file.type : "",
        blob: file || null,
        createdAt: formatNow(),
        timestamp: Date.now(),
      };

      memberEvidences.unshift(record);
      await dbPut(STORE_EVIDENCE, record);
      form.reset();
      revokeAndRebuildMedia();
    });
  });

  document.addEventListener("click", async (e) => {
    const deleteEvBtn = e.target.closest("[data-delete-evidence]");
    if (deleteEvBtn) {
      const id = deleteEvBtn.dataset.deleteEvidence;
      memberEvidences = memberEvidences.filter((item) => item.id !== id);
      await dbDelete(STORE_EVIDENCE, id);
      revokeAndRebuildMedia();
      return;
    }

    const previewBtn = e.target.closest("[data-preview-src]");
    if (previewBtn) {
      modalImage.src = previewBtn.dataset.previewSrc;
      modalImage.alt = previewBtn.dataset.previewCaption || "Vista previa";
      modalCaption.textContent = previewBtn.dataset.previewCaption || "";
      if (typeof imageModal.showModal === "function") {
        imageModal.showModal();
      }
    }
  });

  // =========================================================================
  // Repositorio general de archivos y galería de imágenes
  // =========================================================================

  function renderFiles() {
    const allFiles = [...uploadedFiles, ...SAMPLE_FILES];
    fileCountEl.textContent = `${allFiles.length} ${allFiles.length === 1 ? "archivo" : "archivos"}`;

    if (allFiles.length === 0) {
      fileListEl.innerHTML = `<li class="empty-state">No hay archivos todavía. Sube uno para comenzar.</li>`;
      return;
    }

    fileListEl.innerHTML = allFiles
      .map((item) => {
        const downloadUrl = registerObjectUrl(item.blob);
        const safeName = escapeHtml(item.name);
        const safeNote = item.note ? `<p class="file-note">${escapeHtml(item.note)}</p>` : "";
        const removeButton = item.isSample
          ? ""
          : `<li><button type="button" class="btn-danger-ghost" data-delete-file="${escapeHtml(item.id)}">Eliminar</button></li>`;

        return `
          <li class="file-item">
            <article class="file-card">
              <section class="file-info">
                <span class="file-badge">${escapeHtml(getFileExtension(item.name))}</span>
                <section class="file-meta">
                  <strong class="file-name">${safeName}</strong>
                  <p class="file-details">${formatBytes(item.blob.size)} · ${escapeHtml(item.createdAt)}</p>
                  ${safeNote}
                </section>
              </section>
              <menu class="file-actions">
                <li>
                  <a class="action-link" href="${downloadUrl}" download="${safeName}">Descargar</a>
                </li>
                ${removeButton}
              </menu>
            </article>
          </li>
        `;
      })
      .join("");
  }

  function renderGallery() {
    const allImages = [...galleryImages, ...SAMPLE_IMAGES];
    imageCountEl.textContent = `${allImages.length} ${allImages.length === 1 ? "imagen" : "imágenes"}`;

    if (allImages.length === 0) {
      imageGalleryEl.innerHTML = `<li class="empty-state">Aún no hay imágenes en la galería.</li>`;
      return;
    }

    imageGalleryEl.innerHTML = allImages
      .map((item) => {
        const src = item.blob ? registerObjectUrl(item.blob) : item.url;
        const safeCaption = escapeHtml(item.caption || item.name);
        const safeName = escapeHtml(item.name || "imagen");
        const downloadAction = item.blob
          ? `<li><a class="action-link" href="${src}" download="${safeName}">Descargar</a></li>`
          : "";
        const deleteAction = item.isSample
          ? ""
          : `<li><button type="button" class="btn-danger-ghost" data-delete-image="${escapeHtml(item.id)}">Quitar</button></li>`;

        return `
          <li class="gallery-card">
            <figure class="gallery-figure">
              <img src="${src}" alt="${safeCaption}" loading="lazy" />
              <figcaption class="gallery-caption">
                <strong>${safeCaption}</strong>
                <small>${escapeHtml(item.createdAt)}${item.blob ? ` · ${formatBytes(item.blob.size)}` : " · Enlace externo"}</small>
              </figcaption>
              <menu class="gallery-actions">
                <li>
                  <button
                    type="button"
                    class="chip-btn"
                    data-preview-src="${src}"
                    data-preview-caption="${safeCaption}"
                  >
                    Ampliar
                  </button>
                </li>
                ${downloadAction}
                ${deleteAction}
              </menu>
            </figure>
          </li>
        `;
      })
      .join("");
  }

  async function handleFileUpload(files) {
    if (!files.length) return;
    const note = fileNoteInput.value.trim();

    for (const file of files) {
      const record = {
        id: createId("file"),
        name: file.name,
        note,
        createdAt: formatNow(),
        timestamp: Date.now(),
        blob: file,
      };
      uploadedFiles.unshift(record);
      await dbPut(STORE_FILES, record);
    }

    fileNoteInput.value = "";
    fileInput.value = "";
    revokeAndRebuildMedia();
    setStatus(
      fileStatusEl,
      `${files.length === 1 ? "Archivo añadido" : `${files.length} archivos añadidos`} y listo para descargar.`
    );
  }

  async function handleImageFiles(files) {
    const validImages = files.filter((file) => file.type.startsWith("image/"));
    if (validImages.length === 0) {
      setStatus(imageStatusEl, "Selecciona archivos de imagen válidos (PNG, JPG, WEBP, GIF o SVG).", true);
      return;
    }

    const customCaption = imageCaptionInput.value.trim();
    for (const file of validImages) {
      const record = {
        id: createId("img"),
        name: file.name,
        caption: customCaption || file.name.replace(/\.[^.]+$/, ""),
        createdAt: formatNow(),
        timestamp: Date.now(),
        blob: file,
      };
      galleryImages.unshift(record);
      await dbPut(STORE_IMAGES, record);
    }

    imageCaptionInput.value = "";
    imageInput.value = "";
    revokeAndRebuildMedia();
    setStatus(
      imageStatusEl,
      `${validImages.length === 1 ? "Imagen añadida" : `${validImages.length} imágenes añadidas`} a la galería.`
    );
  }

  fileInput.addEventListener("change", () => {
    handleFileUpload(Array.from(fileInput.files || []));
  });

  setupDropzone(fileDropzone, handleFileUpload);

  fileListEl.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-delete-file]");
    if (!btn) return;
    const id = btn.dataset.deleteFile;
    uploadedFiles = uploadedFiles.filter((item) => item.id !== id);
    await dbDelete(STORE_FILES, id);
    revokeAndRebuildMedia();
    setStatus(fileStatusEl, "Archivo eliminado del repositorio.");
  });

  btnClearUploadedFiles.addEventListener("click", async () => {
    if (uploadedFiles.length === 0) {
      setStatus(fileStatusEl, "No hay archivos subidos por eliminar.");
      return;
    }
    const ids = uploadedFiles.map((item) => item.id);
    uploadedFiles = [];
    await Promise.all(ids.map((id) => dbDelete(STORE_FILES, id)));
    revokeAndRebuildMedia();
    setStatus(fileStatusEl, "Se eliminaron todos los archivos subidos.");
  });

  imageInput.addEventListener("change", () => {
    handleImageFiles(Array.from(imageInput.files || []));
  });

  setupDropzone(imageDropzone, handleImageFiles);

  imageUploadForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const url = imageUrlInput.value.trim();
    if (!url) {
      setStatus(imageStatusEl, "Introduce una URL de imagen o sube un archivo desde tu dispositivo.", true);
      return;
    }
    if (!isValidHttpUrl(url)) {
      setStatus(imageStatusEl, "La URL debe comenzar por https:// o http://.", true);
      return;
    }

    const caption = imageCaptionInput.value.trim() || "Imagen externa sobre comunicación";
    const record = {
      id: createId("img"),
      name: caption,
      caption,
      url,
      createdAt: formatNow(),
      timestamp: Date.now(),
    };
    galleryImages.unshift(record);
    await dbPut(STORE_IMAGES, record);

    imageUrlInput.value = "";
    imageCaptionInput.value = "";
    revokeAndRebuildMedia();
    setStatus(imageStatusEl, "Imagen añadida desde enlace.");
  });

  imageGalleryEl.addEventListener("click", async (e) => {
    const deleteBtn = e.target.closest("[data-delete-image]");
    if (!deleteBtn) return;
    const id = deleteBtn.dataset.deleteImage;
    galleryImages = galleryImages.filter((item) => item.id !== id);
    await dbDelete(STORE_IMAGES, id);
    revokeAndRebuildMedia();
    setStatus(imageStatusEl, "Imagen eliminada de la galería.");
  });

  modalClose.addEventListener("click", () => imageModal.close());
  imageModal.addEventListener("click", (e) => {
    if (e.target === imageModal) imageModal.close();
  });

  // Exportar resumen de los espacios completados
  btnExportSummary.addEventListener("click", () => {
    const val = (id) => {
      const el = document.getElementById(id);
      return el && el.value.trim() ? el.value.trim() : "[Pendiente por completar]";
    };

    const topicsText = topicSlots
      .map(
        (t, idx) =>
          `Tema ${idx + 1}: ${t.title.trim() || "[Sin título]"}\n${t.notes.trim() || "[Pendiente por completar]"}`
      )
      .join("\n\n");

    const membersText = SECTIONS.map((member) => {
      const evItems = memberEvidences.filter((item) => item.memberId === member.id);
      const evListText =
        evItems.length > 0
          ? evItems.map((ev) => `  - ${ev.title}${ev.url ? ` (${ev.url})` : ""}${ev.fileName ? ` [${ev.fileName}]` : ""}`).join("\n")
          : "  [Sin archivos/enlaces adjuntos]";

      return [
        `--- ${member.label.toUpperCase()} ---`,
        `Descripción del integrante:\n${val(`input-desc-${member.id}`)}`,
        `Evidencia de trabajos (resumen):\n${val(`input-ev-note-${member.id}`)}`,
        `Evidencias adjuntas:\n${evListText}`,
        `Reflexión de cierre de trimestre:\n${val(`input-refl-${member.id}`)}`,
      ].join("\n\n");
    }).join("\n\n========================================\n\n");

    const content = [
      "PORTAFOLIO DE COMUNICACIÓN",
      "Integrantes: Alexander Loaiza, Mariana Álvarez y Jorge Gutiérrez",
      "========================================",
      "",
      "1. INTRODUCCIÓN (EN SUS PALABRAS)",
      val("input-introduccion"),
      "",
      "2. TEMÁTICA VISTA EN FORMACIÓN",
      topicsText,
      "",
      "3. REFLEXIÓN DEL RETO: TIPOS DE COMUNICACIÓN",
      `Descripción del reto:\n${val("input-reto-desc")}`,
      `Tipos de comunicación trabajados:\n${val("input-reto-tipos")}`,
      `Reflexión sobre el reto:\n${val("input-reto-reflexion")}`,
      "",
      "4. INTEGRANTES, EVIDENCIAS Y REFLEXIÓN TRIMESTRAL",
      membersText,
    ].join("\n\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Portafolio_Comunicacion.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  async function initApp() {
    renderTopicSlots();
    dbInstance = await openDatabase();
    const [savedFiles, savedImages, savedEvidence] = await Promise.all([
      dbGetAll(STORE_FILES),
      dbGetAll(STORE_IMAGES),
      dbGetAll(STORE_EVIDENCE),
    ]);
    uploadedFiles = savedFiles.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    galleryImages = savedImages.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    memberEvidences = savedEvidence.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    revokeAndRebuildMedia();
  }

  initApp();
})();
