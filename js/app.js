// app.js: the whole app. Data lives in data.js, loaded before this file.
// Sections: state, save import, rendering, popups, wiring.


// ======================================================================
// State and localStorage
// ======================================================================

const STORAGE_KEY = "sea-of-sorrow-fishing:v1";
const FILTER_IDS = ["all", "missing", "caught", "standard", "lava", "lifeblood", "sea", "base"];

function defaultState() {
  return {
    caught: [],
    mappingCorrections: {},
    view: "spot",
    filter: "all",
    guideChecks: [],
    hintDismissed: false,
    lastImport: null,
  };
}

// Stored data is untrusted (old versions, hand edits), so every field is
// validated and anything unknown falls back to the default.
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return {
      caught: Array.isArray(parsed.caught) ? parsed.caught.filter((id) => FISH_BY_ID.has(id)) : [],
      mappingCorrections:
        parsed.mappingCorrections && typeof parsed.mappingCorrections === "object"
          ? parsed.mappingCorrections : {},
      view: parsed.view === "journal" ? "journal" : "spot",
      filter: FILTER_IDS.includes(parsed.filter) ? parsed.filter : "all",
      guideChecks: Array.isArray(parsed.guideChecks)
        ? parsed.guideChecks.filter((id) => typeof id === "string") : [],
      hintDismissed: parsed.hintDismissed === true,
      lastImport: parsed.lastImport || null,
    };
  } catch {
    return defaultState();
  }
}

// The shared store. state is persisted; the rest is session-only UI state
// (search text, phone search, undo snapshot) that should not survive reload.
const store = {
  state: loadState(),
  search: "",
  phoneSearchOpen: false,
  undoCaught: null,
};

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store.state));
  } catch {
    // Private mode or full storage: the session still works, ticks just
    // do not persist. Failing silently beats crashing the checklist.
  }
}

const caughtSet = () => new Set(store.state.caught);


// ======================================================================
// Save file import
// ======================================================================

// Shown in the import dialog so players can find their save.
const SAVE_PATH = "\"%USERPROFILE%\\AppData\\LocalLow\\Team Cherry\\Hollow Knight Silksong\"";
const AES = (() => {
  const exp = new Uint8Array(512), log = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    exp[i] = x; log[x] = i;
    x ^= (x << 1) ^ (x & 0x80 ? 0x1b : 0); x &= 0xff;
    // multiply by generator 3
    const x2 = ((exp[i] << 1) ^ (exp[i] & 0x80 ? 0x1b : 0)) & 0xff;
    x = x2 ^ exp[i];
  }
  for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
  const mul = (a, b) => (a && b ? exp[log[a] + log[b]] : 0);
  const sbox = new Uint8Array(256), invSbox = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    const inv = i === 0 ? 0 : exp[255 - log[i]];
    let s = inv;
    for (let r = 1; r <= 4; r++) s ^= ((inv << r) | (inv >> (8 - r))) & 0xff;
    s = (s ^ 0x63) & 0xff;
    sbox[i] = s; invSbox[s] = i;
  }
  const rcon = [1, 2, 4, 8, 16, 32, 64];
  function expandKey(key) {
    const w = new Uint8Array(240);
    w.set(key);
    for (let i = 8; i < 60; i++) {
      let t = [w[(i - 1) * 4], w[(i - 1) * 4 + 1], w[(i - 1) * 4 + 2], w[(i - 1) * 4 + 3]];
      if (i % 8 === 0) {
        t = [sbox[t[1]] ^ rcon[i / 8 - 1], sbox[t[2]], sbox[t[3]], sbox[t[0]]];
      } else if (i % 8 === 4) {
        t = t.map((b) => sbox[b]);
      }
      for (let j = 0; j < 4; j++) w[i * 4 + j] = w[(i - 8) * 4 + j] ^ t[j];
    }
    return w;
  }
  function decryptBlock(block, w) {
    const s = new Uint8Array(block);
    const addRound = (round) => {
      for (let i = 0; i < 16; i++) s[i] ^= w[round * 16 + i];
    };
    addRound(14);
    for (let round = 13; round >= 1; round--) {
      // InvShiftRows + InvSubBytes
      const t = new Uint8Array(s);
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 4; c++)
          s[c * 4 + r] = invSbox[t[((c - r + 4) % 4) * 4 + r]];
      addRound(round);
      // InvMixColumns
      for (let c = 0; c < 4; c++) {
        const a = s.slice(c * 4, c * 4 + 4);
        s[c * 4]     = mul(a[0], 14) ^ mul(a[1], 11) ^ mul(a[2], 13) ^ mul(a[3], 9);
        s[c * 4 + 1] = mul(a[0], 9)  ^ mul(a[1], 14) ^ mul(a[2], 11) ^ mul(a[3], 13);
        s[c * 4 + 2] = mul(a[0], 13) ^ mul(a[1], 9)  ^ mul(a[2], 14) ^ mul(a[3], 11);
        s[c * 4 + 3] = mul(a[0], 11) ^ mul(a[1], 13) ^ mul(a[2], 9)  ^ mul(a[3], 14);
      }
    }
    const t = new Uint8Array(s);
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++)
        s[c * 4 + r] = invSbox[t[((c - r + 4) % 4) * 4 + r]];
    addRound(0);
    return s;
  }
  return {
    decryptEcb(data, keyBytes) {
      if (data.length % 16 !== 0) throw new Error("bad length");
      const w = expandKey(keyBytes);
      const out = new Uint8Array(data.length);
      for (let i = 0; i < data.length; i += 16) {
        out.set(decryptBlock(data.slice(i, i + 16), w), i);
      }
      const pad = out[out.length - 1];
      if (pad < 1 || pad > 16) throw new Error("bad padding");
      return out.slice(0, out.length - pad);
    },
  };
})();

/* ---------- Save import ----------
   PC save: 22-byte header, 7-bit length, base64 of AES-256-ECB JSON.
   Fishing state uses internal codenames in ReelbugsDeposited (delivered
   to Scratch) and Collectables Reelbug entries with Amount > 0 (in bag).
   Everything happens in this browser. Nothing is uploaded. */
const SAVE_KEY = "UKu52ePUBwetZ9wNX88o54dnfKRu0T1l";

function decryptDat(bytes) {
  let pos = 22, length = 0, shift = 0;
  for (;;) {
    if (pos >= bytes.length) throw new Error("short");
    const b = bytes[pos++];
    length |= (b & 0x7f) << shift; shift += 7;
    if ((b & 0x80) === 0) break;
    if (shift > 35) throw new Error("header");
  }
  const b64 = new TextDecoder("ascii").decode(bytes.slice(pos, pos + length));
  const encrypted = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const key = new TextEncoder().encode(SAVE_KEY);
  const plain = AES.decryptEcb(encrypted, key);
  return JSON.parse(new TextDecoder("utf-8").decode(plain));
}
function unwrapToPlayerData(root) {
  let current = root;
  for (let depth = 0; depth < 5; depth++) {
    if (!current || typeof current !== "object" || Array.isArray(current)) break;
    if (current.playerData && typeof current.playerData === "object") return current.playerData;
    if (typeof current.data === "string") {
      current = decryptDat(Uint8Array.from(atob(current.data), (c) => c.charCodeAt(0)));
      continue;
    }
    if (current.saveGameData !== undefined) {
      current = typeof current.saveGameData === "string"
        ? JSON.parse(current.saveGameData) : current.saveGameData;
      continue;
    }
    break;
  }
  throw new Error("No playerData found. Is this a Silksong save file?");
}
function parseSaveBytes(bytes, fileName, mappingCorrections = {}) {
  let root;
  const head = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(0, 4096));
  if (head.trimStart().startsWith("{")) {
    try { root = JSON.parse(new TextDecoder("utf-8").decode(bytes)); }
    catch { throw new Error("That JSON file could not be parsed."); }
  } else {
    try { root = decryptDat(bytes); }
    catch {
      throw new Error("Could not decrypt that file. Pick a user1.dat to user4.dat save, a restore point, or a decrypted JSON export.");
    }
  }
  const pd = unwrapToPlayerData(root);
  const warnings = [];
  const entries = [];
  const seen = new Set();
  const push = (codename, status, amount) => {
    if (seen.has(codename)) return;
    seen.add(codename);
    const corrected = mappingCorrections[codename];
    const mapped = CODENAME_MAP[codename];
    entries.push({
      codename, status, amount,
      fishId: corrected && FISH_BY_ID.has(corrected) ? corrected : mapped ? mapped[0] : null,
      confidence: corrected ? "confident" : mapped ? mapped[1] : "unmapped",
    });
  };
  const list = (container) =>
    container && Array.isArray(container.savedData) ? container.savedData : [];
  for (const e of list(pd.ReelbugsDeposited)) {
    if (typeof e.Name === "string") push(e.Name.replace(/^Reelbug\s+/, ""), "deposited", 1);
  }
  for (const e of list(pd.Collectables)) {
    if (typeof e.Name !== "string" || !e.Name.startsWith("Reelbug ")) continue;
    const amount = e.Data && typeof e.Data.Amount === "number" ? e.Data.Amount : 0;
    if (amount > 0) push(e.Name.replace(/^Reelbug\s+/, ""), "held", amount);
  }
  if (entries.length === 0) {
    const blob = JSON.stringify(pd).toLowerCase();
    for (const fish of FISH) {
      if (blob.includes(fish.name.toLowerCase())) {
        entries.push({ codename: fish.name, status: "held", amount: 1, fishId: fish.id, confidence: "probable" });
      }
    }
    if (entries.length > 0) {
      warnings.push("No Reelbug fields found, matched fish names in the file instead. Check the list before applying.");
    }
  }
  const version = typeof pd.version === "string" ? pd.version : null;
  if (entries.length === 0) {
    warnings.push(version && version.startsWith("1.0")
      ? "This save predates the Sea of Sorrow DLC, so it has no fishing data. Pick your current save slot."
      : "No caught Reelbugs found in this save yet.");
  }
  const slotMatch = /user(\d)/i.exec(fileName);
  return {
    slotLabel: slotMatch ? `Slot ${slotMatch[1]} (${fileName})` : fileName,
    playHours: typeof pd.playTime === "number" ? pd.playTime / 3600 : null,
    version,
    completion: typeof pd.completionPercentage === "number" ? pd.completionPercentage : null,
    hasLavaLure: pd.hasLavaLure === true,
    entries,
    depositedCount: entries.filter((e) => e.status === "deposited").length,
    heldCount: entries.filter((e) => e.status === "held").length,
    warnings,
  };
}


// ======================================================================
// Rendering
// ======================================================================

// Inline SVG icons (Lucide-style paths), so the site needs no icon font.
const ICONS = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/>',
  book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  expand: '<path d="m21 21-6-6m6 0v-4.8m0 4.8h-4.8"/><path d="M3 16.2V21m0 0h4.8M3 21l6-6"/><path d="M21 7.8V3m0 0h-4.8M21 3l-6 6"/><path d="m3 7.8V3m0 0h4.8M3 3l6 6"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"/>',
};
function icon(name, cls) {
  return `<svg class="icon ${cls || ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// One badge per lure. Three fish list two lures because guides disagree.
function lureBadgesHtml(fish, iconSize) {
  return fish.lures.map((lure) => `<span class="lure-badge">
    <img src="${LURE_ICON[lure]}" alt="" aria-hidden="true" width="${iconSize}" height="${iconSize}" loading="lazy">
    ${LURE_BADGE[lure]}</span>`).join("");
}

function matchesFilter(fish, filter, caught) {
  if (filter === "all") return true;
  if (filter === "missing") return !caught.has(fish.id);
  if (filter === "caught") return caught.has(fish.id);
  if (filter === "sea" || filter === "base") return fish.area === filter;
  return fish.lures.includes(filter);
}
function visibleFish() {
  const caught = caughtSet();
  const q = store.search.trim().toLowerCase().replace(/^#/, "");
  return FISH.filter((fish) => {
    if (!matchesFilter(fish, store.state.filter, caught)) return false;
    if (!q) return true;
    return `${fish.name} ${fish.spot} ${fish.location} ${fish.num} #${fish.num}`.toLowerCase().includes(q);
  });
}
function lastImportLine() {
  if (!store.state.lastImport) return "";
  const date = new Date(store.state.lastImport.at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  return `Last import: ${store.state.lastImport.slot}, ${store.state.lastImport.count} fish, ${date}.`;
}

/* ---------- Rendering ---------- */

function threadHtml(caughtCount, compact) {
  const percent = (caughtCount / 60) * 100;
  const next = MILESTONES.find((m) => caughtCount < m.count);
  const knots = MILESTONES.map((m) => {
    const hit = caughtCount >= m.count;
    const cls = hit ? "knot hit" : next && next.count === m.count ? "knot next" : "knot";
    const labelCls = `knot-label${hit ? " hit" : ""}${m.count === 60 ? " last" : ""}`;
    return `<span class="${cls}" title="${m.count}: ${esc(m.reward)}" style="left:${(m.count / 60) * 100}%"></span>
      <span class="${labelCls}" aria-hidden="true" style="left:${(m.count / 60) * 100}%">${m.count}</span>`;
  }).join("");
  return `<div class="thread-wrap${compact ? " compact" : ""}">
    <div class="thread" role="progressbar" aria-valuenow="${caughtCount}" aria-valuemin="0" aria-valuemax="60" aria-label="${caughtCount} of 60 Reelbugs caught">
      <div class="thread-fill" style="width:${percent}%"></div>${knots}
    </div></div>`;
}
function progressPanelHtml(caughtCount) {
  const percent = Math.round((caughtCount / 60) * 100);
  const left = 60 - caughtCount;
  const next = MILESTONES.find((m) => caughtCount < m.count);
  const rows = MILESTONES.map((m) => {
    const hit = caughtCount >= m.count;
    const isNext = next && next.count === m.count;
    const stateHtml = hit
      ? `<span class="m-state done">${icon("check")}Done</span>`
      : isNext ? `<span class="m-state todo">${m.count - caughtCount} to go</span>` : "";
    return `<li class="milestone${hit ? " hit" : ""}${isNext ? " next" : ""}" title="${esc(m.reward)}">
      <span class="diamond" aria-hidden="true"></span>
      <span class="m-count">${m.count}</span>
      <span class="m-name">${esc(m.short)}</span>${stateHtml}</li>`;
  }).join("");
  return `<section class="panel progress-panel" aria-label="Fishing progress">
    <div class="progress-top">
      <div><p class="progress-eyebrow">Reelbugs caught</p>
      <p class="progress-count">${caughtCount}<small>/60</small></p></div>
      <div class="progress-right"><p class="progress-percent">${percent}%</p>
      <p class="progress-left">${left} left</p></div>
    </div>
    ${threadHtml(caughtCount, false)}
    <ul class="milestones">${rows}</ul>
  </section>`;
}
function progressCompactHtml(caughtCount) {
  const percent = Math.round((caughtCount / 60) * 100);
  const next = MILESTONES.find((m) => caughtCount < m.count);
  const nextHtml = next
    ? `<p class="progress-compact-next">Next ${next.count}: ${esc(next.short)} · ${next.count - caughtCount} to go</p>`
    : `<p class="progress-compact-next done">Rite complete</p>`;
  return `<section aria-label="Fishing progress">
    <div class="progress-compact-row">
      <p class="progress-compact-count">${caughtCount}<small>/60</small></p>
      <p class="progress-compact-pct">${percent}%</p>
      <p class="progress-compact-left">${60 - caughtCount} left</p>
      ${nextHtml}
    </div>${threadHtml(caughtCount, true)}
  </section>`;
}
const FILTERS = [
  ["all", "All"], ["missing", "Missing"], ["caught", "Caught"],
  ["standard", "Standard"], ["lava", "Lava"], ["lifeblood", "Lifeblood"],
  ["sea", "Sea"], ["base", "Base"],
];
function filterButtonHtml(id, label) {
  const caught = caughtSet();
  const count = FISH.filter((f) => matchesFilter(f, id, caught)).length;
  const lureImg = LURE_ICON[id]
    ? `<img src="${LURE_ICON[id]}" alt="" aria-hidden="true" width="20" height="20" loading="lazy">` : "";
  return `<button type="button" class="filter-btn" data-filter="${id}" aria-pressed="${store.state.filter === id}">
    ${lureImg}<span class="f-label">${label}</span><span class="f-count">${count}</span></button>`;
}
function viewToggleHtml(phone) {
  const modes = phone ? [["journal", "Journal"], ["spot", "By spot"]] : [["journal", "Journal order"], ["spot", "Group by spot"]];
  return `<div class="view-toggle${phone ? " view-toggle-phone" : ""}" role="group" aria-label="View">
    ${modes.map(([mode, label]) => `<button type="button" data-view="${mode}" aria-pressed="${store.state.view === mode}">${label}</button>`).join("")}
  </div>`;
}
function filterPanelHtml(showing) {
  return `<section class="panel filter-panel" aria-label="Fish filters">
    <div class="filter-head"><h2>Filter the journal</h2>
    <p class="filter-showing" aria-live="polite">Showing ${showing} of 60</p></div>
    <div class="filter-grid" role="group" aria-label="Filter fish">
      ${FILTERS.map(([id, label]) => filterButtonHtml(id, label)).join("")}
    </div>
    <p class="view-label">View</p>${viewToggleHtml(false)}
  </section>`;
}
function phoneFilterHtml() {
  return `<div class="phone-filter-row">
    <div class="chip-row" role="group" aria-label="Filter fish">
      ${FILTERS.map(([id, label]) => filterButtonHtml(id, label)).join("")}
    </div>${viewToggleHtml(true)}
  </div>`;
}
function alcoveHtml(fish, caught, summary) {
  const habitat = `<img class="habitat" src="${fishShot(fish)}" alt="" aria-hidden="true" loading="lazy" decoding="async" width="640" height="360">`
  return `<span class="arch alcove${summary ? " summary-alcove" : ""}">
    ${habitat}<span class="wash" aria-hidden="true"></span>
    <img class="fish-icon" src="${fishIcon(fish)}" alt="${esc(fish.name)} Reelbug" loading="lazy" decoding="async" width="128" height="128">
    ${summary ? "" : `<span class="expand-badge" aria-hidden="true">${icon("expand")}</span>
    <span class="alcove-diamond" aria-hidden="true"></span>`}
  </span>`;
}
function fishCardHtml(fish, caught) {
  return `<article class="panel${caught ? "-gold caught" : ""} fish-card" data-card="${fish.id}">
    <button type="button" class="card-toggle" data-toggle="${fish.id}" aria-pressed="${caught}"
      aria-label="${caught ? "Untick" : "Tick"} ${esc(fish.name)} as caught"></button>
    <button type="button" class="card-picture" data-open="${fish.id}"
      aria-label="Open guide for ${esc(fish.name)}: map, spot and lure">
      ${alcoveHtml(fish, caught, false)}
      <span class="map-label">${icon("pin")}Map</span>
    </button>
    <div class="card-body">
      <p class="card-top"><span class="card-num">#${fish.num}</span>
      ${caught ? `<span class="card-caught">${icon("check")}Caught</span>` : ""}</p>
      <h3 class="card-name">${esc(fish.name)}</h3>
      <p class="card-location">${icon("pin")}<span>${esc(fish.location)}</span></p>
      <p class="card-badges">${lureBadgesHtml(fish, 16)}</p>
      ${fish.unconfirmed ? `<p class="card-note" title="${esc(fish.unconfirmed)}">${esc(fish.unconfirmed)}</p>` : ""}
    </div>
    <span class="card-checkbox" aria-hidden="true">${icon("check")}</span>
  </article>`;
}
function fishZoneHtml() {
  const caught = caughtSet();
  const visible = visibleFish();
  let html = "";
  if (!store.state.hintDismissed && visible.length > 0) {
    html += `<div class="panel hint">
      <p>Tap a fish picture for its map and guide. Tap the rest of the card to tick it caught.</p>
      <button type="button" class="btn btn-ghost btn-icon" data-action="dismiss-hint" aria-label="Dismiss hint">${icon("x")}</button>
    </div>`;
  }
  if (visible.length === 0) {
    html += `<div class="panel-gold corner-diamonds empty">
      <img src="images/ui/hornet.webp" alt="" aria-hidden="true" width="142" height="134">
      <h2>Nothing bites here.</h2>
      <p>No fish for that store.search and filter. Clear them to see all 60 Reelbugs.</p>
      <button type="button" class="btn" data-action="show-all">Show all fish</button>
    </div>`;
  } else {
    let groups;
    if (store.state.view === "journal") {
      groups = [{ spot: "Journal order", fish: visible }];
    } else {
      const bySpot = new Map();
      for (const fish of visible) {
        if (!bySpot.has(fish.spot)) bySpot.set(fish.spot, []);
        bySpot.get(fish.spot).push(fish);
      }
      groups = [...bySpot.entries()].map(([spot, fish]) => ({ spot, fish }));
    }
    for (const group of groups) {
      const spotFish = store.state.view === "spot" ? FISH.filter((f) => f.spot === group.spot) : group.fish;
      const spotGot = spotFish.filter((f) => caught.has(f.id)).length;
      const clear = spotGot === spotFish.length && spotFish.length > 0;
      html += `<section aria-label="${esc(group.spot)} fish">
        <h2 class="spot-head"><span>${esc(group.spot)}</span>
        <span class="spot-count">${spotGot}/${spotFish.length} here</span>
        ${clear ? `<span class="spot-clear">${icon("check")}Spot clear</span>` : ""}
        <span class="spot-thread" aria-hidden="true"><span class="thread-line"></span><span class="diamond"></span></span></h2>
        <div class="fish-grid">${group.fish.map((f) => fishCardHtml(f, caught.has(f.id))).join("")}</div>
      </section>`;
    }
  }
  const line = lastImportLine();
  html += `<footer class="phone-footer">
    <p class="credit">Fan-made. Not affiliated with Team Cherry.</p>
    ${line ? `<p class="last-import">${esc(line)}</p>` : ""}
  </footer>`;
  return html;
}
function searchFieldHtml(id) {
  return `<div class="search-wrap">
    ${icon("store.search")}
    <input class="search-input" id="${id}" type="store.search" value="${esc(store.search)}"
      placeholder="Search fish, place, or number" aria-label="Search fish, place, or number">
    <kbd class="search-kbd" aria-hidden="true">/</kbd>
  </div>`;
}

function renderShell() {
  const caughtCount = store.state.caught.length;
  const showing = visibleFish().length;
  const line = lastImportLine();
  return `
  <div class="shell">
    <header class="topbar">
      <div class="topbar-desktop">
        <div class="brand">
          <img src="images/ui/hornet-art.webp" alt="" aria-hidden="true" width="343" height="256">
          <div><p class="eyebrow">Sea of Sorrow</p><h1>Reeler&rsquo;s Rite</h1></div>
        </div>
        <div class="search-desktop">${searchFieldHtml("fish-search")}</div>
        <button type="button" class="btn btn-save" data-action="open-import"
          aria-label="Read my save: import caught fish from your Silksong save file"
          title="Import caught fish from your save file, locally">
          <span class="save-tile" aria-hidden="true">${icon("save")}</span>
          <span class="save-lines"><strong>Read my save</strong><span>Import from user1.dat</span></span>
        </button>
        <button type="button" class="btn btn-outline" data-action="open-guide"
          aria-label="Open the fishing guide" title="Unlock, how to fish, best order, tips">
          ${icon("book")}Guide
        </button>
      </div>
      <div class="topbar-phone">
        <div class="topbar-phone-row">
          <img src="images/ui/hornet-art.webp" alt="" aria-hidden="true" width="343" height="256">
          <div class="phone-brand"><p class="eyebrow">Sea of Sorrow</p><h1>Reeler&rsquo;s Rite</h1></div>
          <button type="button" class="btn btn-outline btn-icon" data-action="toggle-phone-search"
            aria-label="${store.phoneSearchOpen ? "Close store.search" : "Search fish, place, or number"}"
            aria-expanded="${store.phoneSearchOpen}">${icon(store.phoneSearchOpen ? "x" : "store.search")}</button>
          <button type="button" class="btn btn-save-phone" data-action="open-import"
            aria-label="Read my save: import caught fish from your Silksong save file">
            <span class="save-tile" aria-hidden="true">${icon("save")}</span>Read my save
          </button>
          <button type="button" class="btn btn-outline btn-icon" data-action="open-guide"
            aria-label="Open the fishing guide">${icon("book")}</button>
        </div>
        ${store.phoneSearchOpen ? `<div class="phone-search">${searchFieldHtml("fish-search-phone")}</div>` : ""}
      </div>
    </header>
    <div class="layout">
      <aside class="rail" aria-label="Progress and filters">
        ${progressPanelHtml(caughtCount)}
        ${filterPanelHtml(showing)}
        <section class="panel lure-legend" aria-label="Lure legend">
          <ul>
            <li><img src="${LURE_ICON.standard}" alt="" aria-hidden="true" width="28" height="28" loading="lazy">Standard, from Scratch</li>
            <li><img src="${LURE_ICON.lava}" alt="" aria-hidden="true" width="28" height="28" loading="lazy">Lava, at 22 species</li>
            <li><img src="${LURE_ICON.lifeblood}" alt="" aria-hidden="true" width="28" height="28" loading="lazy">Lifeblood, at 36 species</li>
          </ul>
        </section>
        <footer class="rail-footer">
          <p class="credit">Fan-made. Not affiliated with Team Cherry.</p>
          ${line ? `<p class="last-import">${esc(line)}</p>` : ""}
        </footer>
      </aside>
      <main class="main-col" id="main-content">
        <div class="phone-controls">
          ${progressCompactHtml(caughtCount)}
          ${phoneFilterHtml()}
        </div>
        <div class="fish-scroll" id="fish-scroll">${fishZoneHtml()}</div>
      </main>
    </div>
    ${store.undoCaught !== null ? `
    <div class="panel-gold corner-diamonds undo-toast" role="status">
      <p>Progress reset. ${store.undoCaught.length} tick${store.undoCaught.length === 1 ? "" : "s"} cleared.</p>
      <button type="button" class="btn" data-action="undo-reset">${icon("undo")}Undo</button>
      <button type="button" class="btn btn-ghost btn-icon" data-action="dismiss-undo" aria-label="Dismiss">${icon("x")}</button>
    </div>` : ""}
  </div>
  <dialog class="app-dialog fish-dialog" id="fish-dialog" aria-label="Fish guide"></dialog>
  <dialog class="app-dialog guide-dialog" id="guide-dialog" aria-label="Guide and tips"></dialog>
  <dialog class="app-dialog import-dialog" id="import-dialog" aria-label="Read my save"></dialog>
  <dialog class="app-dialog reset-dialog" id="reset-dialog" aria-label="Reset all progress"></dialog>`;
}


// ======================================================================
// Popups
// ======================================================================

let callbacks = { onToggleFish() {}, onRerender() {} };
function initDialogs(injected) { callbacks = injected; }

// Which fish the map dialog is showing; prev/next walk journal order.
let selectedId = null;

function openFishDialog(id) {
  selectedId = id;
  renderFishDialog();
  const dialog = document.getElementById("fish-dialog");
  if (!dialog.open) dialog.showModal();
}
function renderFishDialog() {
  const fish = FISH_BY_ID.get(selectedId);
  const dialog = document.getElementById("fish-dialog");
  if (!fish || !dialog) return;
  const caught = store.state.caught.includes(fish.id);
  dialog.innerHTML = `<div class="fish-dialog-inner">
    <div class="fish-nav">
      <button type="button" class="btn btn-outline btn-icon" data-nav="-1" aria-label="Previous fish">${icon("left")}</button>
      <p class="nav-count">#${fish.num} <span>of 60</span></p>
      <button type="button" class="btn btn-outline btn-icon" data-nav="1" aria-label="Next fish">${icon("right")}</button>
      <p class="nav-spot">${esc(fish.spot)}</p>
      <button type="button" class="btn btn-ghost btn-icon dialog-close" data-close aria-label="Close">${icon("x")}</button>
    </div>
    <div class="fish-dialog-grid">
      <figure class="fish-map-figure">
        <div class="fish-map-frame">
          <img src="${fishMap(fish)}" width="640" height="360"
            alt="Spot panel showing where to catch ${esc(fish.name)}: ${esc(fish.location)}">
        </div>
        <figcaption>
          <p class="map-caption-title"><span class="diamond" aria-hidden="true"></span>
            Where to catch ${esc(fish.name)}: ${esc(fish.spot)}</p>
          <p class="map-caption-text">The circled pin marks the spot in the panel. Cast the ${fish.lures.map((lure) => LURE_BADGE[lure].toLowerCase()).join(" or ")}
            into that water, ignore the small nibbles, and reel in on the heavy tug.</p>
        </figcaption>
      </figure>
      <div class="fish-summary">
        <div class="fish-summary-head">
          ${alcoveHtml(fish, caught, true)}
          <div>
            <h2 class="dialog-title">${esc(fish.name)}</h2>
            ${caught ? `<p class="summary-caught">${icon("check")}Caught</p>` : ""}
          </div>
        </div>
        <p class="summary-location">${icon("pin")}<span>${esc(fish.location)}</span></p>
        <p class="summary-badges">
          ${fish.lures.map((lure) => `<span class="lure-badge"><img src="${LURE_ICON[lure]}" alt="" aria-hidden="true" width="20" height="20">${LURE_LABEL[lure]}</span>`).join("")}
          <span class="area-badge">${fish.area === "sea" ? "Sea of Sorrow" : "Base game"}</span>
        </p>
        ${fish.unconfirmed ? `<p class="unconfirmed-box">${icon("alert")}<span><strong>Stuck on this one?</strong> ${esc(fish.unconfirmed)}</span></p>` : ""}
      </div>
      <button type="button" class="btn ${caught ? "btn-outline" : ""} mark-btn" data-mark="${fish.id}" aria-pressed="${caught}">
        ${caught ? "Caught. Tap to untick" : "Mark as caught"}
      </button>
    </div>
  </div>`;
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
  dialog.querySelectorAll("[data-nav]").forEach((b) =>
    b.addEventListener("click", () => navigateFish(Number(b.dataset.nav))));
  dialog.querySelector("[data-mark]").addEventListener("click", () => {
    callbacks.onToggleFish(fish.id);
    renderFishDialog();
  });
}
function navigateFish(direction) {
  const index = FISH.findIndex((f) => f.id === selectedId);
  selectedId = FISH[(index + direction + FISH.length) % FISH.length].id;
  renderFishDialog();
}

/* ---------- Guide dialog ---------- */

let guideTab = "unlock";
let guidePage = 0;
function guidePageSize() { return window.innerWidth < 640 ? 3 : 4; }
function openGuideDialog() {
  renderGuideDialog();
  const dialog = document.getElementById("guide-dialog");
  if (!dialog.open) dialog.showModal();
}
function renderGuideDialog() {
  const dialog = document.getElementById("guide-dialog");
  if (!dialog) return;
  const caughtCount = store.state.caught.length;
  const next = MILESTONES.find((m) => caughtCount < m.count);
  const strip = MILESTONES.map((m) => {
    const hit = caughtCount >= m.count;
    const isNext = next && next.count === m.count;
    const rewardIcon = m.count === 12 ? "images/ui/memory-locket.webp"
      : m.count === 22 ? LURE_ICON.lava : m.count === 36 ? LURE_ICON.lifeblood : null;
    return `<li class="${hit ? "hit" : ""}${isNext ? " next" : ""}" title="${esc(m.reward)}">
      ${rewardIcon ? `<img src="${rewardIcon}" alt="" aria-hidden="true" width="28" height="28">` : ""}
      <span class="ms-count">${m.count}${hit ? icon("check") : ""}</span>
      <span class="ms-name">${esc(m.short)}</span></li>`;
  }).join("");
  const tabs = Object.entries(GUIDE).map(([id, tab]) =>
    `<button type="button" role="tab" data-guide-tab="${id}" aria-selected="${guideTab === id}">${tab.label}</button>`).join("");
  let panel = "";
  if (guideTab === "sources") {
    panel = `<div class="sources-panel">
      <p>Fan-made checklist, not affiliated with Team Cherry. Game art belongs to Team Cherry.
        Fish data, icons, screenshots and maps via Game Checklists. Launch-week guides disagree
        on three lures, those fish are flagged.</p>
      <p>Your ticks live in this browser only. Read my save decrypts your save file on your
        device, nothing is uploaded and your save is never modified.</p>
      <div class="sources-reset">
        <button type="button" class="btn btn-danger-outline" data-action="open-reset">Reset all progress</button>
        <p>Clears every tick. You can undo straight after.</p>
      </div>
    </div>`;
  } else {
    const tab = GUIDE[guideTab];
    const size = guidePageSize();
    const pageCount = Math.max(1, Math.ceil(tab.items.length / size));
    guidePage = Math.min(guidePage, pageCount - 1);
    const slice = tab.items.slice(guidePage * size, guidePage * size + size);
    const rows = slice.map((item, i) => {
      const index = guidePage * size + i;
      const checkId = tab.checkPrefix ? `${tab.checkPrefix}-${index}` : null;
      const done = checkId ? store.state.guideChecks.includes(checkId) : false;
      const inner = `
        ${checkId
          ? `<span class="guide-check" aria-hidden="true">${icon("check")}</span>`
          : `<span class="diamond guide-diamond" aria-hidden="true"></span>`}
        ${tab.numbered ? `<span class="guide-num">${index + 1}.</span>` : ""}
        <span class="guide-text">${esc(item)}</span>`;
      return checkId
        ? `<li><button type="button" class="panel guide-row${done ? " done" : ""}" data-guide-check="${checkId}"
            aria-pressed="${done}" aria-label="${done ? "Untick" : "Tick"} step ${index + 1}: ${esc(item)}">${inner}</button></li>`
        : `<li><div class="panel guide-row">${inner}</div></li>`;
    }).join("");
    panel = `<ol class="guide-list">${rows}</ol>
      ${pageCount > 1 ? `<div class="pager">
        <button type="button" class="btn btn-outline btn-icon" data-guide-page="-1" aria-label="Previous page" ${guidePage === 0 ? "disabled" : ""}>${icon("left")}</button>
        <span class="page-label">Page ${guidePage + 1} of ${pageCount}</span>
        <button type="button" class="btn btn-outline btn-icon" data-guide-page="1" aria-label="Next page" ${guidePage >= pageCount - 1 ? "disabled" : ""}>${icon("right")}</button>
      </div>` : ""}`;
  }
  dialog.innerHTML = `<div class="dialog-shell">
    <button type="button" class="btn btn-ghost btn-icon dialog-close" data-close aria-label="Close">${icon("x")}</button>
    <div class="guide-head">
      <img src="images/ui/hornet.webp" alt="" aria-hidden="true" width="142" height="134">
      <div>
        <h2 class="dialog-title">Guide and tips</h2>
        <p class="dialog-desc">Sea of Sorrow fishing in Hollow Knight: Silksong, all 60 Reelbugs.</p>
      </div>
    </div>
    <ul class="milestone-strip" aria-label="Milestone rewards">${strip}</ul>
    <div class="tabs">
      <div class="tab-list" role="tablist" aria-label="Guide sections">${tabs}</div>
      <div class="tab-panel" role="tabpanel">${panel}</div>
    </div>
  </div>`;
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
  dialog.querySelectorAll("[data-guide-tab]").forEach((b) =>
    b.addEventListener("click", () => { guideTab = b.dataset.guideTab; guidePage = 0; renderGuideDialog(); }));
  dialog.querySelectorAll("[data-guide-page]").forEach((b) =>
    b.addEventListener("click", () => { guidePage += Number(b.dataset.guidePage); renderGuideDialog(); }));
  dialog.querySelectorAll("[data-guide-check]").forEach((b) =>
    b.addEventListener("click", () => {
      const id = b.dataset.guideCheck;
      store.state.guideChecks = store.state.guideChecks.includes(id)
        ? store.state.guideChecks.filter((x) => x !== id) : [...store.state.guideChecks, id];
      saveState(); renderGuideDialog();
    }));
  const resetBtn = dialog.querySelector('[data-action="open-reset"]');
  if (resetBtn) resetBtn.addEventListener("click", () => { dialog.close(); openResetDialog(); });
}

/* ---------- Reset dialog ---------- */
function openResetDialog() {
  const dialog = document.getElementById("reset-dialog");
  dialog.innerHTML = `
    <h2 class="dialog-title">Reset all progress?</h2>
    <p class="dialog-desc">Every tick will be cleared. You can undo straight after, or import your save again any time.</p>
    <div class="reset-actions">
      <button type="button" class="btn" data-reset-yes>Yes, reset</button>
      <button type="button" class="btn btn-outline" data-close>Keep my fish</button>
    </div>`;
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
  dialog.querySelector("[data-reset-yes]").addEventListener("click", () => {
    store.undoCaught = [...store.state.caught];
    store.state.caught = [];
    store.state.lastImport = null;
    saveState();
    dialog.close();
    callbacks.onRerender();
  });
  if (!dialog.open) dialog.showModal();
}

/* ---------- AES-256 ECB decrypt (for save files) ----------
   Compact implementation written for this site. Tables are generated
   from the AES field math instead of copied, decrypt only. */

let importResult = null;
let importError = null;
let importBusy = false;
let importPage = 0;
let importChosen = {};
let confirmReplace = false;
let pathCopied = false;
function importPageSize() { return window.innerWidth < 640 ? 4 : 8; }
function openImportDialog() {
  renderImportDialog();
  const dialog = document.getElementById("import-dialog");
  if (!dialog.open) dialog.showModal();
}
async function handleSaveFile(file) {
  if (!file) return;
  importBusy = true; importError = null; renderImportDialog();
  try {
    if (file.size > 8 * 1024 * 1024) throw new Error("That file is over 8 MB. A Silksong save is well under that.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    importResult = parseSaveBytes(bytes, file.name, store.state.mappingCorrections);
    importPage = 0;
    importChosen = {};
    for (const entry of importResult.entries) {
      if (entry.fishId) importChosen[entry.codename] = entry.fishId;
    }
  } catch (e) {
    importResult = null;
    importError = e instanceof Error ? e.message : "That file could not be read.";
  } finally {
    importBusy = false;
    renderImportDialog();
  }
}
function applyImport(mode) {
  if (!importResult) return;
  const ids = [...new Set(Object.values(importChosen))];
  store.state.caught = mode === "replace" ? ids : [...new Set([...store.state.caught, ...ids])];
  for (const [codename, fishId] of Object.entries(importChosen)) {
    store.state.mappingCorrections[codename] = fishId;
  }
  store.state.lastImport = { at: new Date().toISOString(), slot: importResult.slotLabel, count: importResult.entries.length };
  saveState();
  importResult = null; importChosen = {}; confirmReplace = false;
  document.getElementById("import-dialog").close();
  callbacks.onRerender();
}
function renderImportDialog() {
  const dialog = document.getElementById("import-dialog");
  if (!dialog) return;
  let body = "";
  if (!importResult) {
    body = `
      <ol class="import-steps">
        <li>Quit the game first.</li>
        <li>Press Win+R and paste the save folder path.</li>
        <li>Open the numbered profile folder.</li>
        <li>Pick user1.dat for slot 1, user2.dat for slot 2, and so on.</li>
      </ol>
      <div class="save-path-row">
        <code class="save-path">${esc(SAVE_PATH)}</code>
        <button type="button" class="btn btn-outline" data-copy-path>${icon("copy")}${pathCopied ? "Copied" : "Copy path"}</button>
      </div>
      <button type="button" class="drop-zone" data-drop-zone ${importBusy ? "disabled" : ""}>
        ${icon("save")}
        <strong>${importBusy ? "Reading save..." : "Drop your save file here"}</strong>
        <span>or tap to pick a .dat, .bak, .json or .txt file</span>
      </button>
      ${importError ? `<p class="import-error" role="alert">${icon("alert")}${esc(importError)}</p>` : ""}`;
  } else {
    const r = importResult;
    const size = importPageSize();
    const pageCount = Math.max(1, Math.ceil(r.entries.length / size));
    importPage = Math.min(importPage, pageCount - 1);
    const pageEntries = r.entries.slice(importPage * size, importPage * size + size);
    const lavaHint = r.heldCount > 0 && r.depositedCount + r.heldCount >= 22 && !r.hasLavaLure
      ? ` Deposit the ${r.heldCount} in your bag at Saltbreak Manor to claim the Lava Lure.` : "";
    const rows = pageEntries.map((entry) => {
      const fishId = importChosen[entry.codename];
      const fish = fishId ? FISH_BY_ID.get(fishId) : null;
      const check = entry.confidence === "uncertain" || entry.confidence === "unmapped";
      const options = [`<option value="">Pick fish</option>`]
        .concat(FISH.map((f) => `<option value="${f.id}"${f.id === fishId ? " selected" : ""}>${f.num}. ${esc(f.name)}</option>`))
        .join("");
      return `<li class="panel import-row${check ? " uncertain" : ""}">
        ${fish ? `<img src="${fishIcon(fish)}" alt="" aria-hidden="true" width="36" height="36">`
               : `<span class="unknown" aria-hidden="true">?</span>`}
        <span class="import-row-text">
          <strong>${esc(entry.codename)}${entry.amount > 1 ? ` x${entry.amount}` : ""}</strong>
          <span>${entry.status === "deposited" ? "Deposited" : "In your bag"}${check ? " · check this one" : ""}</span>
        </span>
        <select class="import-select" data-import-select="${esc(entry.codename)}"
          aria-label="Which fish is ${esc(entry.codename)}?">${options}</select>
      </li>`;
    }).join("");
    body = `
      <p class="import-summary" aria-live="polite">
        <strong>Found ${r.entries.length} of 60 fish</strong> in ${esc(r.slotLabel)}
        ${r.playHours !== null ? ` · ${r.playHours.toFixed(1)} hours` : ""}
        ${r.version ? ` · version ${esc(r.version)}` : ""}
        ${r.completion !== null ? ` · ${r.completion}% completion` : ""}.
        ${r.depositedCount} deposited, ${r.heldCount} in your bag.${lavaHint}
      </p>
      ${r.warnings.map((w) => `<p class="import-warning">${esc(w)}</p>`).join("")}
      <ul class="import-list">${rows}</ul>
      ${pageCount > 1 ? `<div class="pager">
        <button type="button" class="btn btn-outline btn-icon" data-import-page="-1" aria-label="Previous page of imported fish" ${importPage === 0 ? "disabled" : ""}>${icon("left")}</button>
        <span class="page-label">Page ${importPage + 1} of ${pageCount}</span>
        <button type="button" class="btn btn-outline btn-icon" data-import-page="1" aria-label="Next page of imported fish" ${importPage >= pageCount - 1 ? "disabled" : ""}>${icon("right")}</button>
      </div>` : ""}
      ${confirmReplace ? `
      <div class="replace-confirm">
        <p>Replace your whole checklist with this save? Manual ticks not in the save will be removed.</p>
        <div class="row">
          <button type="button" class="btn" data-apply="replace">Yes, replace</button>
          <button type="button" class="btn btn-outline" data-cancel-replace>Keep my ticks</button>
        </div>
      </div>` : `
      <div class="import-actions">
        <button type="button" class="btn" data-apply="merge">Add to my checklist</button>
        <button type="button" class="btn btn-outline" data-confirm-replace>Replace checklist</button>
        <button type="button" class="btn btn-ghost" data-pick-another>Pick another file</button>
      </div>`}`;
  }
  dialog.innerHTML = `<div class="import-shell">
    <button type="button" class="btn btn-ghost btn-icon dialog-close" data-close aria-label="Close">${icon("x")}</button>
    <div>
      <h2 class="dialog-title import-title">
        <span class="save-tile" aria-hidden="true">${icon("save")}</span>Read my save
      </h2>
      <p class="dialog-desc">Import caught Reelbugs from your Silksong save. The file is decrypted in your browser
        only, never uploaded, and your save is never modified.</p>
    </div>
    ${body}
    <input type="file" id="save-file-input" accept=".dat,.bak,.json,.txt" class="sr-only"
      aria-label="Choose your Silksong save file">
  </div>`;
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
  const input = dialog.querySelector("#save-file-input");
  input.addEventListener("change", () => handleSaveFile(input.files[0]));
  const drop = dialog.querySelector("[data-drop-zone]");
  if (drop) {
    drop.addEventListener("click", () => input.click());
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("dragging"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("dragging"));
    drop.addEventListener("drop", (e) => {
      e.preventDefault(); drop.classList.remove("dragging");
      handleSaveFile(e.dataTransfer.files[0]);
    });
  }
  const copyBtn = dialog.querySelector("[data-copy-path]");
  if (copyBtn) copyBtn.addEventListener("click", () => {
    if (navigator.clipboard) navigator.clipboard.writeText(SAVE_PATH);
    pathCopied = true; renderImportDialog();
  });
  dialog.querySelectorAll("[data-import-select]").forEach((sel) =>
    sel.addEventListener("change", () => {
      importChosen[sel.dataset.importSelect] = sel.value;
      renderImportDialog();
    }));
  dialog.querySelectorAll("[data-import-page]").forEach((b) =>
    b.addEventListener("click", () => { importPage += Number(b.dataset.importPage); renderImportDialog(); }));
  dialog.querySelectorAll("[data-apply]").forEach((b) =>
    b.addEventListener("click", () => applyImport(b.dataset.apply)));
  const confirmBtn = dialog.querySelector("[data-confirm-replace]");
  if (confirmBtn) confirmBtn.addEventListener("click", () => { confirmReplace = true; renderImportDialog(); });
  const cancelBtn = dialog.querySelector("[data-cancel-replace]");
  if (cancelBtn) cancelBtn.addEventListener("click", () => { confirmReplace = false; renderImportDialog(); });
  const anotherBtn = dialog.querySelector("[data-pick-another]");
  if (anotherBtn) anotherBtn.addEventListener("click", () => {
    importResult = null; importChosen = {}; confirmReplace = false; renderImportDialog();
  });
}

/* ---------- Backdrop click closes, focus returns ---------- */

let dialogOpener = null;
function bindDialogBackdrop() {
  document.querySelectorAll("dialog.app-dialog").forEach((dialog) => {
    let downOutside = false;
    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    dialog.addEventListener("pointerdown", (e) => { downOutside = outside(e); });
    dialog.addEventListener("pointerup", (e) => {
      if (downOutside && outside(e) && dialog.open) dialog.close();
      downOutside = false;
    });
    dialog.addEventListener("close", () => {
      if (dialogOpener && document.contains(dialogOpener)) dialogOpener.focus();
      dialogOpener = null;
    });
  });
}

function isFishDialogOpen() {
  const dialog = document.getElementById("fish-dialog");
  return Boolean(dialog && dialog.open);
}
function setDialogOpener(element) { dialogOpener = element; }


// ======================================================================
// Wiring
// ======================================================================

function render() {
  document.getElementById("app").innerHTML = renderShell();
  bindEvents();
}

// Re-render after a tick or filter change without losing the player's
// place: keep the fish list scroll position and the search focus.
function rerenderKeepScroll() {
  const scroller = document.getElementById("fish-scroll");
  const scrollTop = scroller ? scroller.scrollTop : 0;
  const activeId = document.activeElement && document.activeElement.id;
  render();
  const next = document.getElementById("fish-scroll");
  if (next) next.scrollTop = scrollTop;
  if (activeId === "fish-search" || activeId === "fish-search-phone") {
    const input = document.getElementById(activeId);
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }
}

function toggleFish(id) {
  const caught = store.state.caught;
  store.state.caught = caught.includes(id)
    ? caught.filter((other) => other !== id)
    : [...caught, id];
  saveState();
  rerenderKeepScroll();
}

const ACTIONS = {
  "open-guide": (button) => { setDialogOpener(button); openGuideDialog(); },
  "open-import": (button) => { setDialogOpener(button); openImportDialog(); },
  "dismiss-hint": () => {
    store.state.hintDismissed = true;
    saveState();
    rerenderKeepScroll();
  },
  "show-all": () => {
    store.search = "";
    store.state.filter = "all";
    saveState();
    rerenderKeepScroll();
  },
  "toggle-phone-search": () => {
    store.phoneSearchOpen = !store.phoneSearchOpen;
    if (!store.phoneSearchOpen) store.search = "";
    rerenderKeepScroll();
    if (store.phoneSearchOpen) {
      const input = document.getElementById("fish-search-phone");
      if (input) input.focus();
    }
  },
  "undo-reset": () => {
    store.state.caught = store.undoCaught || [];
    store.undoCaught = null;
    saveState();
    rerenderKeepScroll();
  },
  "dismiss-undo": () => {
    store.undoCaught = null;
    rerenderKeepScroll();
  },
};

function bindEvents() {
  bindDialogBackdrop();
  document.querySelectorAll("[data-toggle]").forEach((button) =>
    button.addEventListener("click", () => toggleFish(button.dataset.toggle)));
  document.querySelectorAll("[data-open]").forEach((button) =>
    button.addEventListener("click", () => {
      setDialogOpener(button);
      openFishDialog(button.dataset.open);
    }));
  document.querySelectorAll("[data-filter]").forEach((button) =>
    button.addEventListener("click", () => {
      store.state.filter = button.dataset.filter;
      saveState();
      rerenderKeepScroll();
    }));
  document.querySelectorAll("[data-view]").forEach((button) =>
    button.addEventListener("click", () => {
      store.state.view = button.dataset.view;
      saveState();
      rerenderKeepScroll();
    }));
  document.querySelectorAll(".search-input").forEach((input) =>
    input.addEventListener("input", () => {
      store.search = input.value;
      rerenderKeepScroll();
    }));
  document.querySelectorAll("[data-action]").forEach((button) =>
    button.addEventListener("click", () => {
      const action = ACTIONS[button.dataset.action];
      if (action) action(button);
    }));
}

// Arrow keys walk the fish dialog; "/" jumps to search from anywhere,
// unless the player is already typing in a field.
document.addEventListener("keydown", (event) => {
  if (isFishDialogOpen()) {
    if (event.key === "ArrowRight") navigateFish(1);
    if (event.key === "ArrowLeft") navigateFish(-1);
    return;
  }
  if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target;
  const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" || target.isContentEditable);
  if (typing) return;
  event.preventDefault();
  if (window.innerWidth >= 1024) {
    const input = document.getElementById("fish-search");
    if (input) { input.focus(); input.select(); }
  } else {
    store.phoneSearchOpen = true;
    rerenderKeepScroll();
    const input = document.getElementById("fish-search-phone");
    if (input) input.focus();
  }
});

// Dialogs page their content by viewport width, so a resize re-pages them.
window.addEventListener("resize", () => {
  const guide = document.getElementById("guide-dialog");
  if (guide && guide.open) renderGuideDialog();
  const importer = document.getElementById("import-dialog");
  if (importer && importer.open) renderImportDialog();
});

initDialogs({ onToggleFish: toggleFish, onRerender: rerenderKeepScroll });
render();
