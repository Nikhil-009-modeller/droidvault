/**
 * DroidVault APK Parser & IndexedDB Storage Engine
 * Pure JavaScript, zero external dependencies.
 * Hardened for iPhone / iOS Safari (no hangs on IndexedDB, bounds-checked AXML,
 * ZIP magic-byte detection, and non-blocking SHA-256).
 */
(function (global) {
  "use strict";

  const DB_NAME = "droidvault-db";
  const DB_VERSION = 1;
  const STORE_NAME = "apks";
  const HASH_LIMIT_BYTES = 30 * 1024 * 1024; // Keep iPhone Safari snappy
  const DB_TIMEOUT_MS = 2500;

  const DENSITY_SCORE = {
    xxxhdpi: 6,
    xxhdpi: 5,
    xhdpi: 4,
    hdpi: 3,
    mdpi: 2,
    ldpi: 1,
    anydpi: 4,
  };

  function withTimeout(promise, ms, label) {
    let timer = null;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label || "Operation"} timed out`)), ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
  }

  function openDB() {
    const p = new Promise((resolve, reject) => {
      if (!global.indexedDB) {
        reject(new Error("IndexedDB is unavailable in this browser."));
        return;
      }
      let req;
      try {
        req = global.indexedDB.open(DB_NAME, DB_VERSION);
      } catch (err) {
        reject(err);
        return;
      }
      req.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("Failed to open IndexedDB."));
      req.onblocked = () => reject(new Error("IndexedDB is blocked."));
    });
    return withTimeout(p, DB_TIMEOUT_MS, "IndexedDB open");
  }

  async function saveApkRecord(record) {
    const db = await openDB();
    const p = new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve(record);
        tx.onerror = () => reject(tx.error || new Error("Failed to save APK."));
        tx.onabort = () => reject(tx.error || new Error("Save transaction aborted."));
      } catch (err) {
        reject(err);
      }
    });
    return withTimeout(p, 5000, "IndexedDB save");
  }

  async function loadAllApkRecords() {
    try {
      const db = await openDB();
      const p = new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => {
          const items = (req.result || []).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
          resolve(items);
        };
        req.onerror = () => reject(req.error);
      });
      return await withTimeout(p, DB_TIMEOUT_MS, "IndexedDB load");
    } catch {
      return [];
    }
  }

  async function deleteApkRecord(id) {
    const db = await openDB();
    const p = new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return withTimeout(p, DB_TIMEOUT_MS, "IndexedDB delete");
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const value = bytes / Math.pow(1024, i);
    return `${value >= 10 || i === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[i]}`;
  }

  function decodeUtf8(bytes) {
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  }

  function readUint16LE(view, offset) {
    if (offset < 0 || offset + 2 > view.byteLength) return 0;
    return view.getUint16(offset, true);
  }

  function readUint32LE(view, offset) {
    if (offset < 0 || offset + 4 > view.byteLength) return 0;
    return view.getUint32(offset, true);
  }

  async function hasZipMagic(file) {
    try {
      if (!file || file.size < 4) return false;
      const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
      return head[0] === 0x50 && head[1] === 0x4b && (head[2] === 0x03 || head[2] === 0x05 || head[2] === 0x07);
    } catch {
      return false;
    }
  }

  function findEOCD(tailBytes) {
    for (let i = tailBytes.length - 22; i >= 0; i--) {
      if (
        tailBytes[i] === 0x50 &&
        tailBytes[i + 1] === 0x4b &&
        tailBytes[i + 2] === 0x05 &&
        tailBytes[i + 3] === 0x06
      ) {
        return i;
      }
    }
    return -1;
  }

  async function readZipEntries(file) {
    const tailLen = Math.min(file.size, 65557);
    const tailBuf = await file.slice(file.size - tailLen, file.size).arrayBuffer();
    const tailBytes = new Uint8Array(tailBuf);
    const eocdOffset = findEOCD(tailBytes);
    if (eocdOffset === -1) {
      throw new Error("Not a valid ZIP/APK archive (EOCD header missing).");
    }

    const tailView = new DataView(tailBuf);
    const totalEntries = readUint16LE(tailView, eocdOffset + 10);
    const cdSize = readUint32LE(tailView, eocdOffset + 12);
    const cdOffset = readUint32LE(tailView, eocdOffset + 16);

    if (cdSize === 0 || cdOffset + cdSize > file.size || cdOffset === 0xffffffff) {
      throw new Error("Archive uses ZIP64 or truncated central directory.");
    }

    const cdBuf = await file.slice(cdOffset, cdOffset + cdSize).arrayBuffer();
    const cdView = new DataView(cdBuf);
    const cdBytes = new Uint8Array(cdBuf);

    const entries = [];
    let pos = 0;
    const maxEntries = Math.min(totalEntries, 20000);
    for (let i = 0; i < maxEntries && pos + 46 <= cdBytes.length; i++) {
      if (readUint32LE(cdView, pos) !== 0x02014b50) break;
      const method = readUint16LE(cdView, pos + 10);
      const compSize = readUint32LE(cdView, pos + 20);
      const uncompSize = readUint32LE(cdView, pos + 24);
      const nameLen = readUint16LE(cdView, pos + 28);
      const extraLen = readUint16LE(cdView, pos + 30);
      const commentLen = readUint16LE(cdView, pos + 32);
      const localHeaderOffset = readUint32LE(cdView, pos + 42);
      if (pos + 46 + nameLen > cdBytes.length) break;
      const name = decodeUtf8(cdBytes.subarray(pos + 46, pos + 46 + nameLen));

      entries.push({
        name,
        method,
        compSize,
        uncompSize,
        localHeaderOffset,
      });

      pos += 46 + nameLen + extraLen + commentLen;
    }

    return entries;
  }

  async function extractEntryBytes(file, entry) {
    if (!entry || entry.compSize > 10 * 1024 * 1024) return null;
    try {
      const hdrBuf = await file
        .slice(entry.localHeaderOffset, entry.localHeaderOffset + 30)
        .arrayBuffer();
      const hdrView = new DataView(hdrBuf);
      if (readUint32LE(hdrView, 0) !== 0x04034b50) return null;
      const nameLen = readUint16LE(hdrView, 26);
      const extraLen = readUint16LE(hdrView, 28);
      const dataStart = entry.localHeaderOffset + 30 + nameLen + extraLen;
      const rawBuf = await file.slice(dataStart, dataStart + entry.compSize).arrayBuffer();

      if (entry.method === 0) {
        return new Uint8Array(rawBuf);
      }
      if (entry.method === 8 && typeof global.DecompressionStream === "function") {
        const ds = new global.DecompressionStream("deflate-raw");
        const stream = new Response(rawBuf).body.pipeThrough(ds);
        const out = await withTimeout(new Response(stream).arrayBuffer(), 3000, "Decompress");
        return new Uint8Array(out);
      }
    } catch {
      return null;
    }
    return null;
  }

  function parseAxmlStrings(bytes) {
    if (!bytes || bytes.length < 36) return { strings: [], permissions: [], packageName: "" };
    try {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      if (readUint16LE(view, 0) !== 0x0003) {
        return { strings: [], permissions: [], packageName: "" };
      }
      const headerSize = readUint16LE(view, 2);
      if (headerSize + 28 > bytes.length) {
        return { strings: [], permissions: [], packageName: "" };
      }
      const chunkType = readUint16LE(view, headerSize);
      if (chunkType !== 0x0001) {
        return { strings: [], permissions: [], packageName: "" };
      }

      const stringCount = readUint32LE(view, headerSize + 8);
      const flags = readUint32LE(view, headerSize + 16);
      const stringsStart = headerSize + readUint32LE(view, headerSize + 20);
      const isUtf8 = (flags & (1 << 8)) !== 0;

      const offsetsBase = headerSize + 28;
      const maxStrings = Math.min(stringCount, 600);
      const strings = [];

      for (let i = 0; i < maxStrings; i++) {
        if (offsetsBase + i * 4 + 4 > bytes.length) break;
        const strOffset = stringsStart + readUint32LE(view, offsetsBase + i * 4);
        if (strOffset < 0 || strOffset + 2 >= bytes.length) continue;

        if (isUtf8) {
          let p = strOffset;
          const b1 = bytes[p++];
          if (b1 & 0x80) p++;
          if (p >= bytes.length) continue;
          let len = bytes[p++];
          if (len & 0x80) {
            if (p >= bytes.length) continue;
            len = ((len & 0x7f) << 8) | bytes[p++];
          }
          if (p + len <= bytes.length) {
            strings.push(decodeUtf8(bytes.subarray(p, p + len)));
          }
        } else {
          let p = strOffset;
          if (p + 2 > bytes.length) continue;
          let charLen = readUint16LE(view, p);
          p += 2;
          if (charLen & 0x8000) {
            if (p + 2 > bytes.length) continue;
            charLen = ((charLen & 0x7fff) << 16) | readUint16LE(view, p);
            p += 2;
          }
          const byteLen = charLen * 2;
          if (p + byteLen <= bytes.length && byteLen < 4096) {
            const slice = bytes.subarray(p, p + byteLen);
            strings.push(new TextDecoder("utf-16le").decode(slice));
          }
        }
      }

      const permSet = new Set();
      let packageName = "";
      for (const s of strings) {
        if (!s) continue;
        if (s.startsWith("android.permission.") || s.startsWith("com.google.android.gms.permission.")) {
          permSet.add(s);
        } else if (
          !packageName &&
          /^[a-z][a-z0-9_]*(\.[a-z0-9_]+){2,}$/.test(s) &&
          !s.startsWith("android.") &&
          !s.startsWith("androidx.") &&
          !s.startsWith("http") &&
          !s.includes("xmlpull")
        ) {
          packageName = s;
        }
      }

      return {
        strings,
        permissions: Array.from(permSet).slice(0, 40),
        packageName,
      };
    } catch {
      return { strings: [], permissions: [], packageName: "" };
    }
  }

  function pickBestIconEntry(entries) {
    const candidates = entries.filter((e) => {
      const lower = e.name.toLowerCase();
      if (!/\.(png|webp)$/.test(lower)) return false;
      if (!lower.startsWith("res/")) return false;
      if (lower.includes("round") || lower.includes("background") || lower.includes("foreground")) {
        return false;
      }
      return (
        lower.includes("ic_launcher") ||
        lower.includes("app_icon") ||
        (lower.includes("mipmap") && lower.includes("icon"))
      );
    });

    if (candidates.length === 0) return null;

    candidates.sort((a, b) => {
      const score = (item) => {
        const lower = item.name.toLowerCase();
        let s = lower.includes("ic_launcher.") ? 10 : 0;
        if (lower.includes("mipmap")) s += 4;
        for (const [k, v] of Object.entries(DENSITY_SCORE)) {
          if (lower.includes(k)) s += v;
        }
        return s;
      };
      return score(b) - score(a);
    });

    return candidates[0];
  }

  function bytesToDataUrl(bytes, filename) {
    const ext = filename.toLowerCase().endsWith(".webp") ? "image/webp" : "image/png";
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return `data:${ext};base64,${btoa(binary)}`;
  }

  function deriveDisplayName(filename, packageName) {
    const base = (filename || "")
      .replace(/\.(apk|xapk|zip)$/i, "")
      .replace(/[-_]+/g, " ")
      .trim();
    if (base.length >= 2) {
      return base
        .split(" ")
        .filter(Boolean)
        .slice(0, 4)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
    }
    if (packageName) {
      const parts = packageName.split(".");
      const last = parts[parts.length - 1];
      return last.charAt(0).toUpperCase() + last.slice(1);
    }
    return "Android App";
  }

  async function computeSha256(file) {
    if (!global.crypto || !global.crypto.subtle) {
      return "Unavailable (requires HTTPS / localhost)";
    }
    if (file.size > HASH_LIMIT_BYTES) {
      return "Skipped (> 30 MB — fast mobile mode)";
    }
    try {
      const p = file.arrayBuffer().then((buf) => global.crypto.subtle.digest("SHA-256", buf));
      const digest = await withTimeout(p, 4000, "SHA-256");
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    } catch {
      return "Skipped (device limit)";
    }
  }

  async function parseApkFile(file) {
    let entries = [];
    let isValidZip = true;
    try {
      entries = await readZipEntries(file);
    } catch {
      isValidZip = false;
    }

    const abiSet = new Set();
    const dexFiles = [];
    const signatures = [];
    let hasManifest = false;
    let hasResources = false;
    let totalUncompressed = 0;

    for (const e of entries) {
      totalUncompressed += e.uncompSize || 0;
      if (e.name === "AndroidManifest.xml") hasManifest = true;
      if (e.name === "resources.arsc") hasResources = true;
      if (/^classes\d*\.dex$/.test(e.name)) dexFiles.push(e.name);
      if (/^META-INF\/.+\.(RSA|DSA|EC|SF)$/i.test(e.name)) signatures.push(e.name);
      const abiMatch = e.name.match(/^lib\/([^/]+)\//);
      if (abiMatch) abiSet.add(abiMatch[1]);
    }

    let permissions = [];
    let packageName = "";
    let iconDataUrl = null;

    if (isValidZip) {
      const manifestEntry = entries.find((e) => e.name === "AndroidManifest.xml");
      if (manifestEntry) {
        const manifestBytes = await extractEntryBytes(file, manifestEntry);
        const axml = parseAxmlStrings(manifestBytes);
        permissions = axml.permissions;
        packageName = axml.packageName;
      }

      const iconEntry = pickBestIconEntry(entries);
      if (iconEntry) {
        const iconBytes = await extractEntryBytes(file, iconEntry);
        if (iconBytes && iconBytes.length > 0 && iconBytes.length < 2 * 1024 * 1024) {
          iconDataUrl = bytesToDataUrl(iconBytes, iconEntry.name);
        }
      }
    }

    const sha256 = await computeSha256(file);
    const id = `apk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const sampleEntries = entries
      .slice(0, 120)
      .map((e) => ({ name: e.name, size: e.uncompSize || e.compSize || 0 }));

    return {
      id,
      type: "apk",
      name: deriveDisplayName(file.name, packageName),
      fileName: file.name || "app.apk",
      packageName: packageName || "com.imported.package",
      size: file.size || 0,
      totalUncompressed,
      entryCount: entries.length,
      dexCount: dexFiles.length,
      hasManifest,
      hasResources,
      signed: signatures.length > 0,
      abis: Array.from(abiSet),
      permissions,
      iconDataUrl,
      sha256,
      isValidZip,
      entries: sampleEntries,
      addedAt: Date.now(),
      blob: file,
    };
  }

  function downloadApkBlob(apkRecord) {
    if (!apkRecord || !apkRecord.blob) {
      return false;
    }
    const url = URL.createObjectURL(apkRecord.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = apkRecord.fileName || `${apkRecord.name}.apk`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  }

  global.DroidVaultStorage = {
    saveApkRecord,
    loadAllApkRecords,
    deleteApkRecord,
    parseApkFile,
    hasZipMagic,
    downloadApkBlob,
    formatBytes,
  };
})(window);
