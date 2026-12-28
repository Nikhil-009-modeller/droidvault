/**
 * DroidVault Main Controller
 * Connects the APK Library / Importer with the Virtual Android Phone UI.
 */
(function () {
  "use strict";

  const Storage = window.DroidVaultStorage;
  const Apps = window.DroidVaultApps;
  const escapeHtml = Apps.escapeHtml;

  const PREFS_KEY = "droidvault-prefs-v1";
  const STREAM_KEY = "droidvault-stream-url-v1";

  const state = {
    apks: [],
    filter: "all",
    libraryQuery: "",
    phoneQuery: "",
    activeView: "home", // home | drawer | app | recents
    activeAppId: null,
    recents: [],
    logs: [],
    volume: 65,
    locked: false,
    shadeOpen: false,
    wifiOn: true,
    airplaneOn: false,
    wallpaper: "emerald",
    phoneTheme: "dark",
    pageTheme: "dark",
    streamUrl: "",
  };

  // Load saved UI preferences
  try {
    const savedPrefs = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
    if (savedPrefs.wallpaper) state.wallpaper = savedPrefs.wallpaper;
    if (savedPrefs.phoneTheme) state.phoneTheme = savedPrefs.phoneTheme;
    if (savedPrefs.pageTheme) state.pageTheme = savedPrefs.pageTheme;
    state.streamUrl = localStorage.getItem(STREAM_KEY) || "";
  } catch {
    // Ignore storage errors
  }

  function savePrefs() {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          wallpaper: state.wallpaper,
          phoneTheme: state.phoneTheme,
          pageTheme: state.pageTheme,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  function logEvent(level, message) {
    const ts = new Date().toLocaleTimeString([], { hour12: false });
    state.logs.push(`${ts} ${level}/DroidVault: ${message}`);
    if (state.logs.length > 150) state.logs.shift();
  }

  // DOM refs
  const els = {
    dropzone: document.getElementById("apk-dropzone"),
    fileInput: document.getElementById("apk-file-input"),
    btnImportTop: document.getElementById("btn-import-top"),
    btnThemeToggle: document.getElementById("btn-theme-toggle"),
    btnCloudConfig: document.getElementById("btn-cloud-config"),
    linkOpenCloud: document.getElementById("link-open-cloud"),
    filterTabs: document.querySelectorAll(".filter-tab"),
    librarySearch: document.getElementById("library-search"),
    libraryList: document.getElementById("library-list"),
    storageLabel: document.getElementById("storage-label"),
    apkCountLabel: document.getElementById("apk-count-label"),
    storageFill: document.getElementById("storage-fill"),

    deviceFrame: document.getElementById("device-frame"),
    deviceScreen: document.getElementById("device-screen"),
    statusBar: document.getElementById("status-bar"),
    statusClock: document.getElementById("status-clock"),
    statusNotifDot: document.getElementById("status-notif-dot"),
    statusWifi: document.getElementById("status-wifi"),
    homeDate: document.getElementById("home-date"),
    phoneSearch: document.getElementById("phone-search"),
    homeGrid: document.getElementById("home-grid"),
    homeDock: document.getElementById("home-dock"),
    drawerGrid: document.getElementById("drawer-grid"),
    btnOpenDrawer: document.getElementById("btn-open-drawer"),
    btnCloseDrawer: document.getElementById("btn-close-drawer"),

    viewHome: document.getElementById("view-home"),
    viewDrawer: document.getElementById("view-drawer"),
    viewApp: document.getElementById("view-app"),
    viewRecents: document.getElementById("view-recents"),

    activeAppTitle: document.getElementById("active-app-title"),
    activeAppActions: document.getElementById("active-app-actions"),
    activeAppBody: document.getElementById("active-app-body"),
    btnAppBack: document.getElementById("btn-app-back"),

    recentsList: document.getElementById("recents-list"),
    btnClearRecents: document.getElementById("btn-clear-recents"),

    shadeLayer: document.getElementById("shade-layer"),
    shadeTime: document.getElementById("shade-time"),
    shadeNotifs: document.getElementById("shade-notifs"),
    btnCloseShade: document.getElementById("btn-close-shade"),
    qsWifi: document.getElementById("qs-wifi"),
    qsAirplane: document.getElementById("qs-airplane"),
    qsDark: document.getElementById("qs-dark"),
    qsStream: document.getElementById("qs-stream"),
    qsBrightness: document.getElementById("qs-brightness"),
    brightnessDim: document.getElementById("brightness-dim"),

    lockLayer: document.getElementById("lock-layer"),
    lockTime: document.getElementById("lock-time"),
    lockDate: document.getElementById("lock-date"),
    btnUnlockPhone: document.getElementById("btn-unlock-phone"),

    hwVolUp: document.getElementById("hw-vol-up"),
    hwVolDown: document.getElementById("hw-vol-down"),
    hwPower: document.getElementById("hw-power"),
    volumeToast: document.getElementById("volume-toast"),
    volFill: document.getElementById("vol-fill"),

    navBack: document.getElementById("nav-back"),
    navHome: document.getElementById("nav-home"),
    navRecents: document.getElementById("nav-recents"),

    btnPhoneHome: document.getElementById("btn-phone-home"),
    btnPhoneShade: document.getElementById("btn-phone-shade"),
    btnPhoneStream: document.getElementById("btn-phone-stream"),
    btnPhonePower: document.getElementById("btn-phone-power"),

    cloudModal: document.getElementById("cloud-modal"),
    cloudStreamUrl: document.getElementById("cloud-stream-url"),
    btnCloseCloudModal: document.getElementById("btn-close-cloud-modal"),
    btnSaveCloudUrl: document.getElementById("btn-save-cloud-url"),
    btnClearCloudUrl: document.getElementById("btn-clear-cloud-url"),

    phoneToast: document.getElementById("phone-toast"),
    pageToast: document.getElementById("page-toast"),
  };

  let pageToastTimer = null;
  let phoneToastTimer = null;
  let volTimer = null;

  function showPageToast(msg) {
    els.pageToast.textContent = msg;
    els.pageToast.classList.add("show");
    clearTimeout(pageToastTimer);
    pageToastTimer = setTimeout(() => els.pageToast.classList.remove("show"), 2600);
  }

  function showPhoneToast(msg) {
    els.phoneToast.textContent = msg;
    els.phoneToast.classList.add("show");
    clearTimeout(phoneToastTimer);
    phoneToastTimer = setTimeout(() => els.phoneToast.classList.remove("show"), 2200);
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.pageTheme);
    els.deviceScreen.setAttribute("data-wallpaper", state.wallpaper);
    els.deviceScreen.setAttribute("data-phone-theme", state.phoneTheme);

    els.qsDark.classList.toggle("active", state.phoneTheme === "dark");
    els.qsDark.querySelector("small").textContent = state.phoneTheme === "dark" ? "On" : "Off";

    els.qsStream.classList.toggle("active", Boolean(state.streamUrl));
    els.qsStream.querySelector("small").textContent = state.streamUrl ? "Connected" : "Local";
  }

  function updateClock() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const dateStr = now.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
    els.statusClock.textContent = timeStr;
    els.shadeTime.textContent = timeStr;
    els.lockTime.textContent = timeStr;
    els.homeDate.textContent = dateStr;
    els.lockDate.textContent = dateStr;
  }

  function allApps() {
    return [...state.apks, ...Apps.BUILTIN_APPS];
  }

  function getAppById(id) {
    return allApps().find((a) => a.id === id) || null;
  }

  function iconMarkup(app) {
    if (app.iconDataUrl) {
      return `<img src="${app.iconDataUrl}" alt="${escapeHtml(app.name)}" />`;
    }
    if (app.iconSvg) {
      return app.iconSvg;
    }
    return escapeHtml((app.name || "A").charAt(0).toUpperCase());
  }

  function iconBackground(app) {
    if (app.iconDataUrl) return "#ffffff";
    if (app.color) return app.color;
    // Deterministic crisp gradient for imported APKs without embedded PNG icon
    const palette = [
      "linear-gradient(135deg, #1f9d68, #0f5f3f)",
      "linear-gradient(135deg, #2d73b8, #19446e)",
      "linear-gradient(135deg, #c97b36, #7a4618)",
      "linear-gradient(135deg, #3c8c8a, #1d4e4d)",
      "linear-gradient(135deg, #627082, #2d3540)",
    ];
    let hash = 0;
    const key = app.name || app.id;
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    return palette[hash % palette.length];
  }

  function renderLibrary() {
    const q = state.libraryQuery.trim().toLowerCase();
    const list = allApps().filter((app) => {
      if (state.filter === "apk" && app.type !== "apk") return false;
      if (state.filter === "builtin" && app.type !== "builtin") return false;
      if (!q) return true;
      return (
        (app.name || "").toLowerCase().includes(q) ||
        (app.packageName || "").toLowerCase().includes(q) ||
        (app.fileName || "").toLowerCase().includes(q)
      );
    });

    if (list.length === 0) {
      els.libraryList.innerHTML = `<div class="empty-state">${
        state.filter === "apk" && state.apks.length === 0
          ? "No APK files imported yet. Drop an <code>.apk</code> file above to install it onto your virtual phone."
          : "No apps match your search filter."
      }</div>`;
    } else {
      els.libraryList.innerHTML = list
        .map((app) => {
          const isApk = app.type === "apk";
          const metaLine = isApk
            ? `${Storage.formatBytes(app.size)} · ${app.packageName}${
                app.abis && app.abis.length ? ` · ${app.abis[0]}` : ""
              }`
            : app.packageName;
          return `
            <article class="app-card">
              <div class="app-card-main">
                <div class="app-card-icon" style="background:${iconBackground(app)}">${iconMarkup(app)}</div>
                <div class="app-card-info">
                  <div class="app-card-title-row">
                    <span class="app-card-title" title="${escapeHtml(app.name)}">${escapeHtml(app.name)}</span>
                    <span class="tag-badge ${isApk ? "tag-apk" : "tag-builtin"}">${isApk ? "APK" : "System"}</span>
                  </div>
                  <div class="app-card-meta" title="${escapeHtml(metaLine)}">${escapeHtml(metaLine)}</div>
                </div>
              </div>
              <div class="app-card-actions">
                <button type="button" class="mini-btn mini-btn-run" data-action="launch" data-id="${escapeHtml(app.id)}">
                  ${isApk ? "Open" : "Launch"}
                </button>
                ${
                  isApk
                    ? `
                      <button type="button" class="mini-btn" data-action="download" data-id="${escapeHtml(app.id)}" title="Download original APK file">Download</button>
                      <button type="button" class="mini-btn mini-btn-danger" data-action="remove" data-id="${escapeHtml(app.id)}" title="Remove APK">Delete</button>
                    `
                    : ""
                }
              </div>
            </article>
          `;
        })
        .join("");

      els.libraryList.querySelectorAll("[data-action]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const { action, id } = btn.dataset;
          if (action === "launch") openApp(id);
          else if (action === "download") handleDownloadApk(id);
          else if (action === "remove") handleRemoveApk(id);
        });
      });
    }

    const totalBytes = state.apks.reduce((sum, a) => sum + (a.size || 0), 0);
    const quotaBytes = 500 * 1024 * 1024; // 500 MB soft gauge
    const pct = Math.min(100, Math.round((totalBytes / quotaBytes) * 1000) / 10);
    els.storageLabel.textContent = `Vault storage: ${Storage.formatBytes(totalBytes)} used`;
    els.apkCountLabel.textContent = `${state.apks.length} APK${state.apks.length === 1 ? "" : "s"} saved`;
    els.storageFill.style.width = `${pct}%`;
  }

  function renderPhoneIcon(app) {
    return `
      <button type="button" class="phone-icon" data-phone-app="${escapeHtml(app.id)}" title="${escapeHtml(app.name)}">
        <span class="phone-icon-squircle" style="background:${iconBackground(app)}">${iconMarkup(app)}</span>
        <span class="phone-icon-label">${escapeHtml(app.name)}</span>
      </button>
    `;
  }

  function renderPhoneIcons() {
    const q = state.phoneQuery.trim().toLowerCase();
    const homeItems = allApps().filter((app) => {
      if (q) {
        return (
          (app.name || "").toLowerCase().includes(q) ||
          (app.packageName || "").toLowerCase().includes(q)
        );
      }
      return true;
    });

    els.homeGrid.innerHTML = homeItems.length
      ? homeItems.map(renderPhoneIcon).join("")
      : `<div style="grid-column:span 4;text-align:center;font-size:0.76rem;color:rgba(255,255,255,0.72);padding-top:24px;">No apps found</div>`;

    els.drawerGrid.innerHTML = allApps().map(renderPhoneIcon).join("");
    els.homeDock.innerHTML = Apps.BUILTIN_APPS.filter((a) => a.dock).map(renderPhoneIcon).join("");

    document.querySelectorAll("[data-phone-app]").forEach((btn) => {
      btn.addEventListener("click", () => openApp(btn.dataset.phoneApp));
    });
  }

  function setActiveView(view) {
    state.activeView = view;
    els.viewHome.classList.toggle("active", view === "home");
    els.viewDrawer.classList.toggle("active", view === "drawer");
    els.viewApp.classList.toggle("active", view === "app");
    els.viewRecents.classList.toggle("active", view === "recents");
    if (view === "recents") renderRecents();
  }

  function pushRecent(appId) {
    state.recents = [appId, ...state.recents.filter((id) => id !== appId)].slice(0, 8);
  }

  function renderRecents() {
    const items = state.recents.map(getAppById).filter(Boolean);
    if (!items.length) {
      els.recentsList.innerHTML = `<div style="text-align:center;padding:48px 12px;color:rgba(255,255,255,0.65);font-size:0.8rem;">No recent apps</div>`;
      return;
    }
    els.recentsList.innerHTML = items
      .map(
        (app) => `
          <div class="recent-card">
            <button type="button" class="recent-card-btn" data-resume="${escapeHtml(app.id)}">${escapeHtml(app.name)}</button>
            <button type="button" class="phone-icon-btn" data-dismiss="${escapeHtml(app.id)}" aria-label="Close ${escapeHtml(app.name)}">✕</button>
          </div>
        `
      )
      .join("");

    els.recentsList.querySelectorAll("[data-resume]").forEach((btn) => {
      btn.addEventListener("click", () => openApp(btn.dataset.resume));
    });
    els.recentsList.querySelectorAll("[data-dismiss]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.recents = state.recents.filter((id) => id !== btn.dataset.dismiss);
        renderRecents();
      });
    });
  }

  function openApp(id) {
    const app = getAppById(id);
    if (!app) return;

    if (state.locked) setLocked(false);
    setShadeOpen(false);
    state.activeAppId = id;
    pushRecent(id);
    setActiveView("app");

    els.activeAppTitle.textContent = app.name;
    els.activeAppActions.innerHTML = "";
    els.activeAppBody.innerHTML = "";

    const ctx = {
      apks: state.apks,
      wallpaper: state.wallpaper,
      phoneTheme: state.phoneTheme,
      streamUrl: state.streamUrl,
      triggerImport: () => els.fileInput.click(),
      launchApk: (apkId) => openApp(apkId),
      downloadApk: (apkId) => handleDownloadApk(apkId),
      onWallpaper: (wp) => {
        state.wallpaper = wp;
        savePrefs();
        applyTheme();
        showPhoneToast(`Wallpaper: ${wp}`);
      },
      onThemeToggle: () => {
        state.phoneTheme = state.phoneTheme === "dark" ? "light" : "dark";
        savePrefs();
        applyTheme();
        return state.phoneTheme;
      },
      onOpenCloudModal: openCloudModal,
      onOpenStream: () => openApp("stream"),
      isStillOpen: (expectedId) => state.activeView === "app" && state.activeAppId === expectedId,
    };

    if (app.type === "apk") {
      logEvent("I", `Opening APK inspector for ${app.packageName} (${app.fileName})`);
      Apps.renderApkSandbox(els.activeAppBody, app, ctx);
    } else if (id === "calc") {
      Apps.renderCalculator(els.activeAppBody);
    } else if (id === "notes") {
      Apps.renderNotes(els.activeAppBody, showPhoneToast);
    } else if (id === "files") {
      Apps.renderFiles(els.activeAppBody, ctx);
    } else if (id === "terminal") {
      Apps.renderLogcat(els.activeAppBody, state.logs);
    } else if (id === "settings") {
      Apps.renderSettings(els.activeAppBody, ctx);
    } else if (id === "stream") {
      Apps.renderCloudStream(els.activeAppBody, ctx);
    }
  }

  function addNotification(title, body) {
    els.statusNotifDot.hidden = false;
    const item = document.createElement("div");
    item.className = "notif-item";
    item.innerHTML = `<strong>${escapeHtml(title)}</strong><span>${escapeHtml(body)}</span>`;
    els.shadeNotifs.prepend(item);
    while (els.shadeNotifs.children.length > 4) {
      els.shadeNotifs.lastElementChild.remove();
    }
  }

  async function handleFilesImport(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    let imported = 0;
    let firstImportedId = null;

    for (const file of files) {
      const lower = (file.name || "").toLowerCase();
      const hasKnownExt =
        lower.endsWith(".apk") ||
        lower.endsWith(".xapk") ||
        lower.endsWith(".zip") ||
        lower.endsWith(".apks");
      const isZip = hasKnownExt ? true : await Storage.hasZipMagic(file);

      if (!isZip) {
        showPageToast(`Skipped ${file.name || "file"} (select an .apk, .xapk, or .zip file)`);
        continue;
      }

      try {
        showPhoneToast(`Importing ${file.name}...`);
        showPageToast(`Reading ${file.name}...`);
        const record = await Storage.parseApkFile(file);

        // Reset active search/filter so the newly imported APK is always visible
        state.filter = "all";
        state.libraryQuery = "";
        state.phoneQuery = "";
        els.librarySearch.value = "";
        els.phoneSearch.value = "";
        els.filterTabs.forEach((t) => {
          const active = t.dataset.filter === "all";
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", String(active));
        });

        // Update UI FIRST — never block display on IndexedDB!
        state.apks.unshift(record);
        if (!firstImportedId) firstImportedId = record.id;
        imported++;

        renderLibrary();
        renderPhoneIcons();
        logEvent(
          "I",
          `Installed ${record.fileName} | pkg=${record.packageName} | dex=${record.dexCount} | size=${Storage.formatBytes(record.size)}`
        );
        addNotification(
          `Installed ${record.name}`,
          `${record.packageName} (${Storage.formatBytes(record.size)}) ready in vault.`
        );

        // Persist in background so slow/blocked IndexedDB never freezes the screen
        Storage.saveApkRecord(record).catch((dbErr) => {
          logEvent("W", `Storage unavailable (${dbErr.message}); kept ${record.fileName} in session memory.`);
          showPageToast("Saved for this session (browser storage restricted).");
        });
      } catch (err) {
        logEvent("E", `Import failed for ${file.name}: ${err.message}`);
        showPageToast(`Could not import ${file.name}: ${err.message}`);
      }
    }

    if (imported > 0) {
      showPageToast(`Added ${imported} APK file${imported > 1 ? "s" : ""} to phone!`);
      showPhoneToast(`Installed ${imported} APK${imported > 1 ? "s" : ""}`);
      if (firstImportedId) {
        openApp(firstImportedId);
      }
      if (window.innerWidth <= 920 && els.deviceFrame) {
        setTimeout(() => {
          els.deviceFrame.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 80);
      }
    }
    els.fileInput.value = "";
  }

  function handleDownloadApk(id) {
    const apk = state.apks.find((a) => a.id === id);
    if (!apk) return;
    const ok = Storage.downloadApkBlob(apk);
    if (ok) {
      logEvent("I", `Downloaded ${apk.fileName}`);
      showPageToast(`Downloading ${apk.fileName}`);
      showPhoneToast("Download started");
    } else {
      showPageToast("File blob unavailable for download.");
    }
  }

  async function handleRemoveApk(id) {
    const apk = state.apks.find((a) => a.id === id);
    if (!apk) return;
    try {
      await Storage.deleteApkRecord(id);
      state.apks = state.apks.filter((a) => a.id !== id);
      state.recents = state.recents.filter((rid) => rid !== id);
      if (state.activeAppId === id) {
        state.activeAppId = null;
        setActiveView("home");
      }
      logEvent("W", `Removed ${apk.fileName} from vault`);
      renderLibrary();
      renderPhoneIcons();
      showPageToast(`Removed ${apk.name}`);
    } catch (err) {
      showPageToast(`Failed to delete: ${err.message}`);
    }
  }

  function setShadeOpen(open) {
    state.shadeOpen = open;
    els.shadeLayer.classList.toggle("open", open);
    els.shadeLayer.setAttribute("aria-hidden", String(!open));
    if (open) els.statusNotifDot.hidden = true;
  }

  function setLocked(locked) {
    state.locked = locked;
    els.lockLayer.classList.toggle("locked", locked);
    els.lockLayer.setAttribute("aria-hidden", String(!locked));
    els.btnPhonePower.textContent = locked ? "Unlock" : "Lock";
    if (locked) setShadeOpen(false);
  }

  function adjustVolume(delta) {
    state.volume = Math.max(0, Math.min(100, state.volume + delta));
    els.volFill.style.width = `${state.volume}%`;
    els.volumeToast.classList.add("show");
    clearTimeout(volTimer);
    volTimer = setTimeout(() => els.volumeToast.classList.remove("show"), 1300);
  }

  function openCloudModal() {
    els.cloudStreamUrl.value = state.streamUrl;
    els.cloudModal.hidden = false;
    setTimeout(() => els.cloudStreamUrl.focus(), 40);
  }

  function closeCloudModal() {
    els.cloudModal.hidden = true;
  }

  function sanitizeStreamUrl(raw) {
    const trimmed = (raw || "").trim();
    if (!trimmed) return "";
    try {
      const parsed = new URL(trimmed);
      if (
        parsed.protocol === "https:" ||
        (parsed.protocol === "http:" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1"))
      ) {
        return parsed.toString();
      }
      return null;
    } catch {
      return null;
    }
  }

  function bindEvents() {
    // Import triggers (native <label for="apk-file-input"> opens picker directly on iOS Safari)
    els.fileInput.addEventListener("change", (e) => handleFilesImport(e.target.files));

    ["dragenter", "dragover"].forEach((evt) => {
      els.dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.dropzone.classList.add("dragover");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      els.dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.dropzone.classList.remove("dragover");
      });
    });
    els.dropzone.addEventListener("drop", (e) => handleFilesImport(e.dataTransfer.files));

    // Theme toggle
    els.btnThemeToggle.addEventListener("click", () => {
      state.pageTheme = state.pageTheme === "dark" ? "light" : "dark";
      savePrefs();
      applyTheme();
    });

    // Filters & search
    els.filterTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        state.filter = tab.dataset.filter;
        els.filterTabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", String(active));
        });
        renderLibrary();
      });
    });
    els.librarySearch.addEventListener("input", (e) => {
      state.libraryQuery = e.target.value;
      renderLibrary();
    });
    els.phoneSearch.addEventListener("input", (e) => {
      state.phoneQuery = e.target.value;
      renderPhoneIcons();
    });

    // Phone controls
    els.btnOpenDrawer.addEventListener("click", () => setActiveView("drawer"));
    els.btnCloseDrawer.addEventListener("click", () => setActiveView("home"));
    els.btnAppBack.addEventListener("click", () => setActiveView("home"));
    els.btnClearRecents.addEventListener("click", () => {
      state.recents = [];
      renderRecents();
    });

    els.navBack.addEventListener("click", () => {
      if (state.shadeOpen) setShadeOpen(false);
      else if (state.activeView !== "home") setActiveView("home");
    });
    els.navHome.addEventListener("click", () => {
      setShadeOpen(false);
      setActiveView("home");
    });
    els.navRecents.addEventListener("click", () => {
      setShadeOpen(false);
      setActiveView(state.activeView === "recents" ? "home" : "recents");
    });

    // Top quick controls
    els.btnPhoneHome.addEventListener("click", () => {
      setLocked(false);
      setShadeOpen(false);
      setActiveView("home");
    });
    els.btnPhoneShade.addEventListener("click", () => setShadeOpen(!state.shadeOpen));
    els.btnPhoneStream.addEventListener("click", () => openApp("stream"));
    els.btnPhonePower.addEventListener("click", () => setLocked(!state.locked));

    // Hardware side buttons
    els.hwVolUp.addEventListener("click", () => adjustVolume(10));
    els.hwVolDown.addEventListener("click", () => adjustVolume(-10));
    els.hwPower.addEventListener("click", () => setLocked(!state.locked));
    els.btnUnlockPhone.addEventListener("click", () => setLocked(false));

    // Status bar & Quick Settings
    els.statusBar.addEventListener("click", () => {
      if (!state.locked) setShadeOpen(!state.shadeOpen);
    });
    els.btnCloseShade.addEventListener("click", () => setShadeOpen(false));
    els.qsWifi.addEventListener("click", () => {
      state.wifiOn = !state.wifiOn;
      els.qsWifi.classList.toggle("active", state.wifiOn);
      els.qsWifi.querySelector("small").textContent = state.wifiOn ? "DroidNet" : "Off";
      els.statusWifi.style.opacity = state.wifiOn ? "1" : "0.25";
    });
    els.qsAirplane.addEventListener("click", () => {
      state.airplaneOn = !state.airplaneOn;
      els.qsAirplane.classList.toggle("active", state.airplaneOn);
      els.qsAirplane.querySelector("small").textContent = state.airplaneOn ? "On" : "Off";
      if (state.airplaneOn) {
        state.wifiOn = false;
        els.qsWifi.classList.remove("active");
        els.qsWifi.querySelector("small").textContent = "Off";
        els.statusWifi.style.opacity = "0.25";
      }
    });
    els.qsDark.addEventListener("click", () => {
      state.phoneTheme = state.phoneTheme === "dark" ? "light" : "dark";
      savePrefs();
      applyTheme();
    });
    els.qsStream.addEventListener("click", () => {
      setShadeOpen(false);
      openApp("stream");
    });
    els.qsBrightness.addEventListener("input", (e) => {
      const val = Number(e.target.value);
      els.brightnessDim.style.opacity = String((100 - val) / 140);
    });

    // Cloud Modal
    els.btnCloudConfig.addEventListener("click", openCloudModal);
    els.linkOpenCloud.addEventListener("click", openCloudModal);
    els.btnCloseCloudModal.addEventListener("click", closeCloudModal);
    els.cloudModal.addEventListener("click", (e) => {
      if (e.target === els.cloudModal) closeCloudModal();
    });
    els.btnSaveCloudUrl.addEventListener("click", () => {
      const safe = sanitizeStreamUrl(els.cloudStreamUrl.value);
      if (safe === null) {
        showPageToast("Enter a valid https:// URL (or http://localhost).");
        return;
      }
      state.streamUrl = safe;
      localStorage.setItem(STREAM_KEY, safe);
      applyTheme();
      closeCloudModal();
      logEvent("I", safe ? `Connected cloud stream: ${safe}` : "Cloud stream disconnected");
      showPageToast(safe ? "Cloud stream URL saved" : "Cloud stream disconnected");
      if (safe) openApp("stream");
    });
    els.btnClearCloudUrl.addEventListener("click", () => {
      state.streamUrl = "";
      localStorage.removeItem(STREAM_KEY);
      els.cloudStreamUrl.value = "";
      applyTheme();
      closeCloudModal();
      showPageToast("Cloud stream disconnected");
    });
  }

  async function init() {
    applyTheme();
    updateClock();
    setInterval(updateClock, 15000);
    bindEvents();

    logEvent("I", "DroidVault virtual Android shell initialized.");
    state.apks = await Storage.loadAllApkRecords();
    if (state.apks.length) {
      logEvent("I", `Loaded ${state.apks.length} saved APK(s) from IndexedDB.`);
    }

    renderLibrary();
    renderPhoneIcons();
  }

  init();
})();
