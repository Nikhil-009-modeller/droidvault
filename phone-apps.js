/**
 * Built-in virtual Android apps & APK Runtime Sandbox renderer
 */
(function (global) {
  "use strict";

  const WALLPAPERS = [
    { id: "emerald", label: "Emerald", swatch: "linear-gradient(135deg, #1b9f69, #0c2627)" },
    { id: "dusk", label: "Dusk", swatch: "linear-gradient(135deg, #d97a4a, #284b6e)" },
    { id: "sage", label: "Sage", swatch: "linear-gradient(135deg, #7aad8c, #243831)" },
    { id: "graphite", label: "Graphite", swatch: "linear-gradient(135deg, #5d6975, #14181c)" },
  ];

  const BUILTIN_APPS = [
    {
      id: "files",
      type: "builtin",
      name: "Files",
      packageName: "com.droidvault.files",
      color: "linear-gradient(135deg, #1e8f61, #0d543a)",
      dock: true,
      iconSvg:
        '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>',
    },
    {
      id: "stream",
      type: "builtin",
      name: "Cloud OS",
      packageName: "com.droidvault.cloudstream",
      color: "linear-gradient(135deg, #2b6cb0, #1a365d)",
      dock: true,
      iconSvg:
        '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>',
    },
    {
      id: "calc",
      type: "builtin",
      name: "Calculator",
      packageName: "com.droidvault.calculator",
      color: "linear-gradient(135deg, #d97724, #9c4a12)",
      dock: false,
      iconSvg:
        '<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="3"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="8.01" y2="11"/><line x1="12" y1="11" x2="12.01" y2="11"/><line x1="16" y1="11" x2="16.01" y2="11"/><line x1="8" y1="15" x2="8.01" y2="15"/><line x1="12" y1="15" x2="12.01" y2="15"/><line x1="16" y1="15" x2="16" y2="18"/></svg>',
    },
    {
      id: "notes",
      type: "builtin",
      name: "Notes",
      packageName: "com.droidvault.notes",
      color: "linear-gradient(135deg, #c2912b, #855e14)",
      dock: false,
      iconSvg:
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>',
    },
    {
      id: "terminal",
      type: "builtin",
      name: "Logcat",
      packageName: "com.droidvault.logcat",
      color: "linear-gradient(135deg, #2d3748, #12171d)",
      dock: true,
      iconSvg:
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#7de3b0" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
    },
    {
      id: "settings",
      type: "builtin",
      name: "Settings",
      packageName: "com.android.settings",
      color: "linear-gradient(135deg, #4b5563, #1f2933)",
      dock: true,
      iconSvg:
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
    },
  ];

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderCalculator(container) {
    let expr = "";
    let current = "0";

    container.innerHTML = `
      <div class="calc-display">
        <div class="calc-expr" id="calc-expr"></div>
        <div class="calc-val" id="calc-val">0</div>
      </div>
      <div class="calc-grid">
        <button class="calc-key op" data-k="C">C</button>
        <button class="calc-key op" data-k="DEL">⌫</button>
        <button class="calc-key op" data-k="%">%</button>
        <button class="calc-key op" data-k="/">÷</button>
        <button class="calc-key" data-k="7">7</button>
        <button class="calc-key" data-k="8">8</button>
        <button class="calc-key" data-k="9">9</button>
        <button class="calc-key op" data-k="*">×</button>
        <button class="calc-key" data-k="4">4</button>
        <button class="calc-key" data-k="5">5</button>
        <button class="calc-key" data-k="6">6</button>
        <button class="calc-key op" data-k="-">−</button>
        <button class="calc-key" data-k="1">1</button>
        <button class="calc-key" data-k="2">2</button>
        <button class="calc-key" data-k="3">3</button>
        <button class="calc-key op" data-k="+">+</button>
        <button class="calc-key" data-k="0" style="grid-column: span 2;">0</button>
        <button class="calc-key" data-k=".">.</button>
        <button class="calc-key eq" data-k="=">=</button>
      </div>
    `;

    const exprEl = container.querySelector("#calc-expr");
    const valEl = container.querySelector("#calc-val");

    const update = () => {
      exprEl.textContent = expr;
      valEl.textContent = current;
    };

    const safeEval = (raw) => {
      if (!/^[0-9+\-*/.%()\s]+$/.test(raw)) return "Error";
      try {
        const result = Function(`"use strict"; return (${raw});`)();
        if (!Number.isFinite(result)) return "Error";
        return String(Number(result.toPrecision(12)));
      } catch {
        return "Error";
      }
    };

    container.querySelectorAll(".calc-key").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.k;
        if (k === "C") {
          expr = "";
          current = "0";
        } else if (k === "DEL") {
          current = current.length > 1 ? current.slice(0, -1) : "0";
        } else if (k === "=") {
          const full = expr + current;
          expr = full + " =";
          current = safeEval(full);
          expr = "";
        } else if (["+", "-", "*", "/", "%"].includes(k)) {
          expr = current + " " + k + " ";
          current = "0";
        } else {
          if (current === "0" && k !== ".") current = k;
          else if (k === "." && current.includes(".")) return;
          else current += k;
        }
        update();
      });
    });
  }

  function renderNotes(container, onToast) {
    const STORAGE_KEY = "droidvault-notes-v1";
    const loadNotes = () => {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      } catch {
        return [];
      }
    };
    const saveNotes = (notes) => localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));

    const draw = () => {
      const notes = loadNotes();
      container.innerHTML = `
        <div class="p-card">
          <textarea class="note-textarea" id="note-input" placeholder="Write a quick note..."></textarea>
          <button type="button" class="p-btn p-btn-primary" id="btn-add-note">Save Note</button>
        </div>
        <div id="notes-list" style="display:flex;flex-direction:column;gap:8px;">
          ${
            notes.length === 0
              ? `<div class="p-card" style="font-size:0.78rem;color:var(--p-muted);text-align:center;">No saved notes yet.</div>`
              : notes
                  .map(
                    (n) => `
                  <div class="p-card">
                    <div style="font-size:0.8rem;white-space:pre-wrap;word-break:break-word;">${escapeHtml(n.text)}</div>
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.68rem;color:var(--p-muted);">
                      <span>${escapeHtml(n.time)}</span>
                      <button type="button" class="phone-text-btn" data-del="${escapeHtml(n.id)}" style="color:#e25c5c;">Delete</button>
                    </div>
                  </div>
                `
                  )
                  .join("")
          }
        </div>
      `;

      container.querySelector("#btn-add-note").addEventListener("click", () => {
        const val = container.querySelector("#note-input").value.trim();
        if (!val) return;
        const next = [
          {
            id: String(Date.now()),
            text: val,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
          ...loadNotes(),
        ];
        saveNotes(next);
        onToast("Note saved");
        draw();
      });

      container.querySelectorAll("[data-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const next = loadNotes().filter((n) => n.id !== btn.dataset.del);
          saveNotes(next);
          draw();
        });
      });
    };

    draw();
  }

  function renderFiles(container, ctx) {
    const { apks, triggerImport, launchApk, downloadApk } = ctx;
    const fmt = global.DroidVaultStorage.formatBytes;

    container.innerHTML = `
      <div class="p-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <strong style="font-size:0.82rem;">Imported APKs (${apks.length})</strong>
          <label for="apk-file-input" class="p-btn p-btn-primary" id="phone-import-btn" style="height:28px;font-size:0.72rem;cursor:pointer;">+ Import</label>
        </div>
        <span style="font-size:0.72rem;color:var(--p-muted);">Stored locally in your browser's IndexedDB vault.</span>
      </div>
      ${
        apks.length === 0
          ? `<div class="p-card" style="text-align:center;color:var(--p-muted);font-size:0.78rem;padding:24px 12px;">No APK files imported yet. Tap Import to add an <code>.apk</code> from your device.</div>`
          : apks
              .map(
                (a) => `
              <div class="p-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <div style="min-width:0;">
                    <div style="font-size:0.8rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(a.fileName)}</div>
                    <div style="font-size:0.69rem;color:var(--p-muted);font-family:var(--font-mono);">${fmt(a.size)} · ${a.entryCount} files</div>
                  </div>
                </div>
                <div class="p-btn-row">
                  <button type="button" class="p-btn p-btn-primary" data-launch="${escapeHtml(a.id)}" style="height:29px;font-size:0.72rem;flex:1;">Open</button>
                  <button type="button" class="p-btn" data-dl="${escapeHtml(a.id)}" style="height:29px;font-size:0.72rem;">Download</button>
                </div>
              </div>
            `
              )
              .join("")
      }
    `;

    container.querySelectorAll("[data-launch]").forEach((btn) => {
      btn.addEventListener("click", () => launchApk(btn.dataset.launch));
    });
    container.querySelectorAll("[data-dl]").forEach((btn) => {
      btn.addEventListener("click", () => downloadApk(btn.dataset.dl));
    });
  }

  function renderLogcat(container, logs) {
    const content = logs.length
      ? logs.join("\n")
      : "I/DroidVault: System ready. Import an APK to inspect logs.";
    container.innerHTML = `<div class="terminal-box">${escapeHtml(content)}</div>`;
  }

  function renderSettings(container, ctx) {
    const { wallpaper, phoneTheme, streamUrl, onWallpaper, onThemeToggle, onOpenCloudModal } = ctx;
    container.innerHTML = `
      <div class="p-card">
        <strong style="font-size:0.8rem;">Wallpaper</strong>
        <div class="swatch-row">
          ${WALLPAPERS.map(
            (w) =>
              `<button type="button" class="swatch ${w.id === wallpaper ? "active" : ""}" data-wp="${w.id}" title="${w.label}" style="background:${w.swatch};"></button>`
          ).join("")}
        </div>
      </div>

      <div class="p-card" style="flex-direction:row;align-items:center;justify-content:space-between;">
        <div>
          <strong style="font-size:0.8rem;display:block;">Phone Theme</strong>
          <small style="font-size:0.7rem;color:var(--p-muted);">Current: ${phoneTheme === "dark" ? "Dark" : "Light"}</small>
        </div>
        <button type="button" class="p-btn" id="p-theme-btn">Toggle</button>
      </div>

      <div class="p-card">
        <strong style="font-size:0.8rem;">Cloud Android Stream</strong>
        <span style="font-size:0.72rem;color:var(--p-muted);word-break:break-all;">${
          streamUrl ? escapeHtml(streamUrl) : "Not connected (using local APK inspector)"
        }</span>
        <button type="button" class="p-btn p-btn-primary" id="p-cloud-btn">${
          streamUrl ? "Manage Stream URL" : "Connect Emulator URL"
        }</button>
      </div>

      <div class="p-card">
        <strong style="font-size:0.8rem;">Virtual Device Specs</strong>
        <div class="p-meta-grid">
          <div class="p-stat"><small>Model</small><strong>DroidVault Pixel</strong></div>
          <div class="p-stat"><small>Runtime</small><strong>Browser Vault</strong></div>
          <div class="p-stat"><small>Storage</small><strong>IndexedDB</strong></div>
          <div class="p-stat"><small>ABI Info</small><strong>Multi-ABI Parser</strong></div>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-wp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        onWallpaper(btn.dataset.wp);
        renderSettings(container, { ...ctx, wallpaper: btn.dataset.wp });
      });
    });
    container.querySelector("#p-theme-btn").addEventListener("click", () => {
      const next = onThemeToggle();
      renderSettings(container, { ...ctx, phoneTheme: next });
    });
    container.querySelector("#p-cloud-btn").addEventListener("click", onOpenCloudModal);
  }

  function renderCloudStream(container, ctx) {
    const { streamUrl, onOpenCloudModal } = ctx;
    if (streamUrl) {
      container.innerHTML = `
        <iframe
          class="stream-iframe"
          src="${escapeHtml(streamUrl)}"
          title="Cloud Android Emulator Stream"
          allow="clipboard-read; clipboard-write; fullscreen"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        ></iframe>
        <button type="button" class="p-btn" id="btn-edit-stream">Change Stream URL</button>
      `;
      container.querySelector("#btn-edit-stream").addEventListener("click", onOpenCloudModal);
      return;
    }

    container.innerHTML = `
      <div class="p-card">
        <strong style="font-size:0.86rem;">No Cloud Stream Connected</strong>
        <p style="margin:0;font-size:0.75rem;color:var(--p-muted);line-height:1.45;">
          Browsers cannot natively execute Android <code>.apk</code> bytecode (Dalvik/ART). To run real Android apps live inside this frame, connect an HTTPS stream URL from:
        </p>
        <ul style="margin:0;padding-left:16px;font-size:0.74rem;color:var(--p-text);display:flex;flex-direction:column;gap:4px;">
          <li><strong>Appetize.io</strong> embed URL</li>
          <li><strong>Redroid</strong> (Docker Android) + <code>ws-scrcpy</code></li>
          <li><strong>Docker-Android</strong> + noVNC URL</li>
        </ul>
        <button type="button" class="p-btn p-btn-primary" id="btn-setup-stream">Connect Cloud URL</button>
      </div>
    `;
    container.querySelector("#btn-setup-stream").addEventListener("click", onOpenCloudModal);
  }

  function renderApkSandbox(container, apk, ctx) {
    const fmt = global.DroidVaultStorage.formatBytes;
    const { downloadApk, onOpenCloudModal, onOpenStream } = ctx;

    // Brief realistic boot animation before revealing real parsed APK inspector
    container.innerHTML = `
      <div class="boot-splash">
        <div class="apk-hero-icon" style="width:64px;height:64px;">
          ${
            apk.iconDataUrl
              ? `<img src="${apk.iconDataUrl}" alt="${escapeHtml(apk.name)}" />`
              : escapeHtml((apk.name || "A").charAt(0).toUpperCase())
          }
        </div>
        <div class="spinner"></div>
        <div style="font-size:0.8rem;color:var(--p-muted);">Parsing ${escapeHtml(apk.fileName)}...</div>
      </div>
    `;

    setTimeout(() => {
      if (!container.isConnected) return;
      if (typeof ctx.isStillOpen === "function" && !ctx.isStillOpen(apk.id)) return;
      const abis = apk.abis && apk.abis.length ? apk.abis : ["Universal / Pure DEX"];
      const perms = apk.permissions || [];
      const entries = apk.entries || [];

      container.innerHTML = `
        <div class="p-card">
          <div class="apk-hero">
            <div class="apk-hero-icon">
              ${
                apk.iconDataUrl
                  ? `<img src="${apk.iconDataUrl}" alt="${escapeHtml(apk.name)}" />`
                  : escapeHtml((apk.name || "A").charAt(0).toUpperCase())
              }
            </div>
            <div style="min-width:0;">
              <h3>${escapeHtml(apk.name)}</h3>
              <p>${escapeHtml(apk.packageName)}</p>
            </div>
          </div>

          <div class="p-btn-row">
            <button type="button" class="p-btn p-btn-primary" id="sandbox-dl-btn" style="flex:1;">Download .APK</button>
            <button type="button" class="p-btn" id="sandbox-cloud-btn">${ctx.streamUrl ? "Open Cloud OS" : "Run in Cloud"}</button>
          </div>
        </div>

        <div class="p-card" style="border-color:rgba(224,166,66,0.35);">
          <strong style="font-size:0.76rem;color:#e0a642;">Browser Runtime Notice</strong>
          <span style="font-size:0.72rem;color:var(--p-muted);line-height:1.4;">
            This APK is parsed, stored, and downloadable inside DroidVault. Executing native Android bytecode requires a cloud emulator backend (Appetize.io / Redroid).
          </span>
        </div>

        <div class="p-card">
          <strong style="font-size:0.78rem;">Package Details</strong>
          <div class="p-meta-grid">
            <div class="p-stat"><small>File Size</small><strong>${fmt(apk.size)}</strong></div>
            <div class="p-stat"><small>Archive Files</small><strong>${apk.entryCount}</strong></div>
            <div class="p-stat"><small>DEX Files</small><strong>${apk.dexCount}</strong></div>
            <div class="p-stat"><small>Signed</small><strong>${apk.signed ? "Yes (META-INF)" : "No"}</strong></div>
          </div>
          <div class="p-stat">
            <small>SHA-256</small>
            <strong style="font-size:0.65rem;">${escapeHtml(apk.sha256)}</strong>
          </div>
        </div>

        <div class="p-card">
          <strong style="font-size:0.78rem;">Native ABIs</strong>
          <div class="p-pill-list">
            ${abis.map((a) => `<span class="p-pill">${escapeHtml(a)}</span>`).join("")}
          </div>
        </div>

        ${
          perms.length
            ? `
            <div class="p-card">
              <strong style="font-size:0.78rem;">Permissions (${perms.length})</strong>
              <div class="p-pill-list">
                ${perms
                  .slice(0, 18)
                  .map((p) => `<span class="p-pill">${escapeHtml(p.replace("android.permission.", ""))}</span>`)
                  .join("")}
              </div>
            </div>
          `
            : ""
        }

        <div class="p-card">
          <strong style="font-size:0.78rem;">Archive Contents (${entries.length}${apk.entryCount > entries.length ? ` of ${apk.entryCount}` : ""})</strong>
          <div class="p-entry-list">
            ${
              entries.length
                ? entries
                    .map(
                      (e) =>
                        `<div class="p-entry-row"><span title="${escapeHtml(e.name)}">${escapeHtml(e.name)}</span><span>${fmt(e.size)}</span></div>`
                    )
                    .join("")
                : `<div class="p-entry-row"><span>No ZIP entries detected</span><span>—</span></div>`
            }
          </div>
        </div>
      `;

      container.querySelector("#sandbox-dl-btn").addEventListener("click", () => downloadApk(apk.id));
      container.querySelector("#sandbox-cloud-btn").addEventListener("click", () => {
        if (ctx.streamUrl) onOpenStream();
        else onOpenCloudModal();
      });
    }, 360);
  }

  global.DroidVaultApps = {
    BUILTIN_APPS,
    WALLPAPERS,
    escapeHtml,
    renderCalculator,
    renderNotes,
    renderFiles,
    renderLogcat,
    renderSettings,
    renderCloudStream,
    renderApkSandbox,
  };
})(window);
