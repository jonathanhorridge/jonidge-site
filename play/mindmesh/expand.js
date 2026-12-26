/* MindMesh expansion: templates 6 -> 30 (expand-content.js), layouts 5 -> 8 (timeline, matrix, fishbone),
   node kinds 7 -> 14, icon library, 12 themes, presentation autoplay, outline export, backlinks panel,
   tags dashboard, lessons, board share codes, Friend Pack. Jonidge. */
(() => {
  "use strict";
  const A = window.MindMesh && window.MindMesh.api;
  if (!A) return;
  const { clamp, uid, clone } = A;
  const $ = (s, r = document) => r.querySelector(s.startsWith("#") || s.startsWith(".") || s.includes(" ") ? s : "#" + s, r);
  const SLUG = "mindmesh";
  const LS = { friend: "jonidge.mindmesh.friendPack", lessons: "jonidge.mindmesh.lessons", theme: "jonidge.mindmesh.theme" };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* quota */ } };
  const toast = (m) => A.toast(m);
  const board = () => A.board();

  /* ================= layouts: timeline, matrix, fishbone ================= */
  function visible() { return A.layoutNodes().filter((n) => n.type !== "group"); }
  function layoutTimeline() {
    const ns = visible().slice().sort((a, b) => a.x - b.x);
    if (ns.length < 2) { toast("Add more nodes for a timeline"); return; }
    const pos = {};
    ns.forEach((n, i) => { pos[n.id] = { x: i * 300, y: i % 2 ? 180 : -180 }; });
    A.pushHistory(); A.applyPositions(pos, true); toast("Timeline layout applied");
  }
  function layoutMatrix() {
    const ns = visible();
    if (ns.length < 2) { toast("Add more nodes for a matrix"); return; }
    const cols = Math.ceil(Math.sqrt(ns.length));
    const pos = {};
    ns.slice().sort((a, b) => a.y - b.y || a.x - b.x).forEach((n, i) => { pos[n.id] = { x: (i % cols) * 300, y: Math.floor(i / cols) * 200 }; });
    A.pushHistory(); A.applyPositions(pos, true); toast("Matrix layout applied");
  }
  function layoutFishbone() {
    const ns = visible();
    if (ns.length < 2) { toast("Add more nodes for a fishbone"); return; }
    // head = node with most outgoing? use first node by x as tail root; head is rightmost
    const sorted = ns.slice().sort((a, b) => a.x - b.x);
    const head = sorted[sorted.length - 1];
    const rest = sorted.slice(0, -1);
    const pos = {};
    const span = Math.max(1, Math.ceil(rest.length / 2));
    pos[head.id] = { x: span * 260 + 200, y: 0 };
    rest.forEach((n, i) => {
      const k = Math.floor(i / 2) + 1;
      const up = i % 2 === 0;
      pos[n.id] = { x: k * 260, y: up ? -120 - (k % 2) * 60 : 120 + (k % 2) * 60 };
    });
    A.pushHistory(); A.applyPositions(pos, true); toast("Fishbone layout applied");
  }
  function addLayoutItems() {
    const m = document.getElementById("layoutMenu");
    if (!m || m.querySelector("[data-jx-layout]")) return;
    const sep = document.createElement("div"); sep.className = "menu-sep"; sep.dataset.jxLayout = "1";
    const title = document.createElement("div"); title.className = "menu-title"; title.textContent = "More layouts";
    m.appendChild(sep); m.appendChild(title);
    [["timeline", "━", "Timeline", "Nodes in sequence, alternating above and below", layoutTimeline],
     ["matrix", "▦", "Matrix", "Even rows and columns", layoutMatrix],
     ["fishbone", "🐟", "Fishbone", "Causes branching off a central spine", layoutFishbone]].forEach(([id, icon, name, desc, fn]) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "menu-item"; b.dataset.jxLayout = id;
      b.innerHTML = '<span class="mi-icon">' + icon + '</span><span>' + name + "<small>" + desc + "</small></span>";
      b.addEventListener("click", () => { m.hidden = true; fn(); });
      m.appendChild(b);
    });
  }
  document.getElementById("layoutBtn") && document.getElementById("layoutBtn").addEventListener("click", () => setTimeout(addLayoutItems, 0));

  /* ================= node kinds (7 -> 14) & icons ================= */
  const KINDS = [
    ["question", "❓", "Question", "Open question to answer"],
    ["quote", "❝", "Quote", "Quoted text"],
    ["link", "🔗", "Link card", "Reference to a resource"],
    ["checklist", "☑", "Checklist", "Items with check marks"],
    ["milestone", "🏁", "Milestone", "Key date or checkpoint"],
    ["person", "👤", "Person", "Owner or contact"]
  ];
  const ICONS = ["⭐", "🔥", "✅", "❗", "💡", "📌", "🎯", "🚀", "📅", "🧠", "🧩", "🔍", "💬", "📎", "🏆", "❤️", "🌱", "🎵", "📷", "🧪", "🛠️", "📦", "🏷️", "⏱️"];
  function addKindItems() {
    const m = document.getElementById("addMenu");
    if (!m || m.querySelector("[data-jx-kind]")) return;
    const title = document.createElement("div"); title.className = "menu-title"; title.textContent = "More node kinds"; title.dataset.jxKind = "1";
    m.appendChild(title);
    KINDS.forEach(([id, icon, name, desc]) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "menu-item"; b.dataset.jxKind = id;
      b.innerHTML = '<span class="mi-icon">' + icon + '</span><span>' + name + "<small>" + desc + "</small></span>";
      b.addEventListener("click", () => {
        m.hidden = true;
        const base = id === "quote" ? "note" : id === "checklist" ? "idea" : id === "milestone" ? "metric" : "idea";
        const before = new Set(board().nodes.map((x) => x.id));
        A.addNode(base);
        const n = board().nodes.find((x) => !before.has(x.id));
        if (!n) return;
        n.jxKind = id; n.jxIcon = icon; n.title = name;
        if (id === "checklist") n.body = "- [ ] First item\n- [ ] Second item";
        if (id === "milestone") { n.progress = 0; n.status = "planned"; }
        A.renderAll(); A.save();
      });
      m.appendChild(b);
    });
  }
  document.getElementById("addBtn") && document.getElementById("addBtn").addEventListener("click", () => setTimeout(addKindItems, 0));
  function decorateNodes() {
    board().nodes.forEach((n) => {
      if (!n.jxIcon && !n.jxKind) return;
      const elm = document.querySelector('.node[data-id="' + CSS.escape(n.id) + '"]');
      if (!elm) return;
      if (n.jxKind) elm.dataset.jxKind = n.jxKind;
      const t = elm.querySelector(".n-title");
      if (t && n.jxIcon && !t.querySelector(".jx-node-icon")) { const s = document.createElement("span"); s.className = "jx-node-icon"; s.textContent = n.jxIcon + " "; t.insertBefore(s, t.firstChild); }
    });
  }
  const layer = document.getElementById("nodeLayer");
  if (layer) new MutationObserver(() => decorateNodes()).observe(layer, { childList: true });
  setTimeout(decorateNodes, 100);
  function setIcon(icon) {
    const ids = [...A.sel];
    if (!ids.length) { toast("Select a node first"); return; }
    A.pushHistory();
    ids.forEach((id) => { const n = A.nodeById(id); if (n) n.jxIcon = icon; });
    A.renderAll(); A.save(); decorateNodes(); toast(icon ? "Icon set" : "Icon removed");
  }

  /* ================= themes (12) ================= */
  const THEMES = [
    ["midnight", "Midnight", { bg: "#0f1220", bg2: "#151930", bg3: "#1c2138", text: "#e8eaf6", accent: "#8b7cf6" }],
    ["paper", "Paper", { bg: "#f6f4ee", bg2: "#ffffff", bg3: "#ece8dc", text: "#23202b", accent: "#6c5ce7" }],
    ["forest", "Forest", { bg: "#0e1a14", bg2: "#14261c", bg3: "#1d3528", text: "#e6f4ea", accent: "#4caf7d" }],
    ["ocean", "Ocean", { bg: "#071a2b", bg2: "#0c2740", bg3: "#123554", text: "#e3f2fd", accent: "#38bdf8" }],
    ["sunset", "Sunset", { bg: "#24121a", bg2: "#331a24", bg3: "#45232f", text: "#fff1e6", accent: "#fb923c" }],
    ["lavender", "Lavender", { bg: "#f3efff", bg2: "#ffffff", bg3: "#e6ddff", text: "#2a2140", accent: "#8b5cf6" }],
    ["slate", "Slate", { bg: "#111827", bg2: "#1f2937", bg3: "#374151", text: "#f3f4f6", accent: "#94a3b8" }],
    ["rose", "Rose", { bg: "#fff1f5", bg2: "#ffffff", bg3: "#ffe0ea", text: "#3b1f2b", accent: "#f472b6" }],
    ["sand", "Sand", { bg: "#fbf3e4", bg2: "#fffaf0", bg3: "#f1e3c8", text: "#3a2e1e", accent: "#c08a3e" }],
    ["neon", "Neon", { bg: "#05050f", bg2: "#0d0d24", bg3: "#16163a", text: "#f5f5ff", accent: "#ff4fd8" }],
    ["mint", "Mint", { bg: "#ecfdf5", bg2: "#ffffff", bg3: "#d1fae5", text: "#12352a", accent: "#10b981" }],
    ["friend", "Friend Aurora", { bg: "#120a24", bg2: "#1d1138", bg3: "#2a1a4d", text: "#f6efff", accent: "#e0a8ff" }, true]
  ];
  function applyTheme(id) {
    const t = THEMES.find((x) => x[0] === id);
    const rootEl = document.documentElement;
    if (!t) { ["--bg", "--bg2", "--bg3", "--text", "--accent"].forEach((k) => rootEl.style.removeProperty(k)); lsSet(LS.theme, null); return; }
    if (t[3] && !friendUnlocked()) { toast("Friend Pack theme: share an invite or redeem a friend code to unlock."); return; }
    Object.keys(t[2]).forEach((k) => rootEl.style.setProperty("--" + k, t[2][k]));
    lsSet(LS.theme, id);
  }
  const savedTheme = lsGet(LS.theme, null);

  /* ================= presentation autoplay ================= */
  let autoTimer = 0;
  function autoplay(on) {
    clearInterval(autoTimer);
    if (!on) return;
    if (!window.MindMesh.isPresenting()) { const b = document.getElementById("presentBtn"); if (b) b.click(); }
    if (!window.MindMesh.isPresenting()) return;
    autoTimer = setInterval(() => { const n = document.getElementById("presNext"); if (n && window.MindMesh.isPresenting()) n.click(); else clearInterval(autoTimer); }, 3500);
    toast("Presentation autoplay on");
  }

  /* ================= backlinks & tags ================= */
  function backlinksFor(id) {
    const b = board();
    return b.edges.filter((e) => e.to === id || e.from === id).map((e) => { const other = e.to === id ? e.from : e.to; return { node: A.nodeById(other), dir: e.to === id ? "in" : "out", label: e.label || "" }; }).filter((x) => x.node);
  }
  function tagCounts() {
    const counts = {};
    board().nodes.forEach((n) => (n.tags || []).forEach((t) => { counts[t] = (counts[t] || 0) + 1; }));
    return counts;
  }

  /* ================= share ================= */
  function b64urlEncode(str) { const bytes = new TextEncoder().encode(str); let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64urlDecode(s) { if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new Error("bad"); let b = s.replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder("utf-8", { fatal: true }).decode(u); }
  function makeShareCode() { const b = board(); return "MM1." + b64urlEncode(JSON.stringify({ name: b.name, nodes: b.nodes, edges: b.edges })); }
  function parseShareCode(input) {
    let s = String(input || "").trim();
    if (!s || s.length > 6000000) return null;
    const m = s.match(/[?&]challenge=([A-Za-z0-9_.%-]+)/); if (m) { try { s = decodeURIComponent(m[1]); } catch (e) { return null; } }
    s = s.trim(); if (!s.startsWith("{") && !s.startsWith("[")) s = s.replace(/\s+/g, ""); // keep spaces inside raw JSON projects
    try {
      const o = s.startsWith("MM1.") ? JSON.parse(b64urlDecode(s.slice(4))) : JSON.parse(s);
      const src = o && o.board ? o.board : o;
      if (!src || !Array.isArray(src.nodes)) return null;
      return { name: typeof src.name === "string" ? src.name.slice(0, 60) : "Shared board", nodes: src.nodes, edges: Array.isArray(src.edges) ? src.edges : [] };
    } catch (e) { return null; }
  }
  let pendingImport = null, pendingImportText = "";

  /* ================= Friend Pack ================= */
  const FRIEND_ITEMS = ["Friend Aurora theme", "Friend icon set", "Friend template: thank-you board"];
  function friendUnlocked() { try { return localStorage.getItem(LS.friend) === "1" || localStorage.getItem("jonidge.invite.friendPack." + SLUG) === "1"; } catch (e) { return false; } }
  function syncFriend() {
    if (!friendUnlocked()) return;
    const T = A.TPL;
    if (T && !T.templates.some((t) => t.id === "friend-thanks")) T.templates.push({ id: "friend-thanks", name: "Friend Thank-you Board", icon: "🎁", desc: "A small board for thank-you notes.", free: true, build() { const nodes = [], edges = []; const r = T.makeNode("idea", "Thank you!", -110, -60, { color: "#e0a8ff" }); nodes.push(r); ["For the help", "For the ideas", "For the time"].forEach((t, i) => { const n = T.makeNode("note", t, -300 + i * 260, 160); nodes.push(n); edges.push(T.makeEdge(r, n)); }); return { nodes, edges }; } });
    if (!ICONS.includes("🎁")) ICONS.push("🎁", "🦄", "🌈");
  }
  syncFriend();
  if (savedTheme) applyTheme(savedTheme);

  /* ================= UI ================= */
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function button(label, fn, cls) { const b = el("button", "jx-btn" + (cls ? " " + cls : ""), label); b.type = "button"; b.addEventListener("click", fn); return b; }
  const overlay = el("div", "jx-overlay"); overlay.hidden = true; overlay.id = "jxOverlay";
  overlay.innerHTML = '<div class="jx-panel" role="dialog" aria-modal="true" aria-labelledby="jxTitle"><div class="jx-head"><h2 id="jxTitle">Studio tools</h2><button type="button" class="jx-close" aria-label="Close studio tools">✕</button></div><div class="jx-tabs" role="tablist"></div><div class="jx-body" id="jxBody"></div></div>';
  document.body.appendChild(overlay);
  const fab = el("button", "jx-fab", "✦ Studio"); fab.type = "button"; fab.id = "jxFab"; fab.title = "Studio tools: layouts, icons, themes, backlinks, tags, share, lessons";
  // Dock ✦ Studio in the top toolbar (before Settings) instead of a floating bottom-right pill.
  fab.classList.add("jx-fab-docked");
  fab.setAttribute("aria-label", "Studio tools");
  fab.innerHTML = '<span class="jx-fab-ico" aria-hidden="true">✦</span><span class="jx-fab-txt" aria-hidden="true"> Studio</span>';
  const fabHost = document.querySelector("header .top-actions");
  const fabBefore = document.getElementById("settingsBtn");
  if (fabHost) fabHost.insertBefore(fab, fabBefore && fabBefore.parentNode === fabHost ? fabBefore : null); else document.body.appendChild(fab);
  const TABS = [["layouts", "Layouts"], ["icons", "Icons"], ["themes", "Themes"], ["links", "Backlinks"], ["tags", "Tags"], ["present", "Present"], ["library", "Templates"], ["share", "Share"], ["lessons", "Lessons"]];
  let tab = "layouts";
  const tabsEl = overlay.querySelector(".jx-tabs");
  TABS.forEach(([id, label]) => { const b = el("button", null, label); b.type = "button"; b.dataset.tab = id; b.setAttribute("role", "tab"); b.addEventListener("click", () => { tab = id; renderTab(); }); tabsEl.appendChild(b); });
  function openPanel(t) { if (t) tab = t; overlay.hidden = false; renderTab(); }
  function closePanel() { overlay.hidden = true; }
  fab.addEventListener("click", () => openPanel());
  overlay.querySelector(".jx-close").addEventListener("click", closePanel);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closePanel(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !overlay.hidden) closePanel(); });
  const settingsModal = document.getElementById("settingsModal");
  if (settingsModal) { const m = settingsModal.querySelector(".modal"); const b = button("✦ Studio tools, share codes & lessons", () => { settingsModal.hidden = true; openPanel(); }, "primary"); b.id = "jxSettingsOpen"; m.insertBefore(b, m.querySelector(".info-links")); }
  function sec(title) { const s = el("section", "jx-sec"); s.appendChild(el("h3", null, title)); return s; }
  function row(...kids) { const r = el("div", "jx-row"); kids.forEach((k) => r.appendChild(k)); return r; }
  function renderTab() {
    Array.from(overlay.querySelectorAll(".jx-tabs button")).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
    const body = $("#jxBody"); body.innerHTML = "";
    ({ layouts: tabLayouts, icons: tabIcons, themes: tabThemes, links: tabLinks, tags: tabTags, present: tabPresent, library: tabLibrary, share: tabShare, lessons: tabLessons })[tab](body);
  }

  function tabLayouts(body) {
    const s = sec("Layouts (8)");
    s.appendChild(el("p", "jx-muted", "Built-in: radial, hierarchy top-down, hierarchy left-right, force-directed, grid tidy. New:"));
    s.appendChild(row(button("Timeline", () => { layoutTimeline(); closePanel(); }, "primary"), button("Matrix", () => { layoutMatrix(); closePanel(); }), button("Fishbone", () => { layoutFishbone(); closePanel(); })));
    body.appendChild(s);
    const k = sec("Node kinds (14)");
    k.appendChild(el("p", "jx-muted", "Built-in: idea, process, decision, start/end, data, note, group frame, metric. New kinds are in the Add menu under “More node kinds”: " + KINDS.map((x) => x[2]).join(", ") + "."));
    body.appendChild(k);
  }
  function tabIcons(body) {
    const s = sec("Icon library");
    s.appendChild(el("p", "jx-muted", A.sel.size + " node(s) selected. Pick an icon to add it to the selected nodes."));
    const g = el("div", "jx-grid");
    ICONS.forEach((ic) => { const b = el("button"); b.type = "button"; b.append(el("span", null, ic)); b.style.fontSize = "22px"; b.addEventListener("click", () => { setIcon(ic); renderTab(); }); g.appendChild(b); });
    s.appendChild(g);
    s.appendChild(button("Remove icon", () => { setIcon(""); renderTab(); }));
    body.appendChild(s);
  }
  function tabThemes(body) {
    const s = sec("Themes (" + THEMES.filter((t) => !t[3] || friendUnlocked()).length + ")");
    const cur = lsGet(LS.theme, null);
    const g = el("div", "jx-grid");
    THEMES.forEach((t) => {
      if (t[3] && !friendUnlocked()) return;
      const b = el("button"); b.type = "button"; b.dataset.jxTheme = t[0];
      const sw = el("span"); sw.style.cssText = "display:block;width:100%;height:28px;border-radius:6px;background:linear-gradient(135deg," + t[2].bg + "," + t[2].accent + ")";
      b.append(sw, el("span", null, (cur === t[0] ? "● " : "") + t[1]));
      b.addEventListener("click", () => { applyTheme(t[0]); renderTab(); });
      g.appendChild(b);
    });
    s.appendChild(g);
    s.appendChild(button("Reset theme", () => { applyTheme(null); renderTab(); }));
    body.appendChild(s);
  }
  function tabLinks(body) {
    const s = sec("Backlinks");
    const ids = [...A.sel];
    if (ids.length !== 1) s.appendChild(el("p", "jx-muted", "Select one node to see the nodes linked to and from it."));
    else {
      const n = A.nodeById(ids[0]);
      s.appendChild(el("p", null, "Links for “" + (n ? n.title : "") + "”"));
      const ul = el("ul", "jx-list");
      backlinksFor(ids[0]).forEach((l) => { const li = el("li"); li.append(button((l.dir === "in" ? "← " : "→ ") + (l.node.title || "Untitled") + (l.label ? " (" + l.label + ")" : ""), () => { A.sel.clear(); A.sel.add(l.node.id); A.centerOn(l.node, Math.max(A.view.k, 0.8)); A.renderAll(); closePanel(); })); ul.appendChild(li); });
      if (!ul.children.length) ul.appendChild(el("li", "jx-muted", "No links yet."));
      s.appendChild(ul);
    }
    body.appendChild(s);
    const o = sec("Outline");
    o.appendChild(el("p", "jx-muted", "The outline view is in the top bar. Export it as Markdown text:"));
    o.appendChild(button("Export outline as Markdown", () => {
      const b = board();
      const lines = ["# " + b.name, ""];
      const children = new Map(); const hasParent = new Set();
      b.edges.forEach((e) => { if (!children.has(e.from)) children.set(e.from, []); children.get(e.from).push(e.to); hasParent.add(e.to); });
      const seen = new Set();
      const walk = (id, depth) => { if (seen.has(id) || depth > 12) return; seen.add(id); const n = A.nodeById(id); if (!n) return; lines.push("  ".repeat(depth) + "- " + (n.jxIcon ? n.jxIcon + " " : "") + (n.title || "Untitled")); (children.get(id) || []).forEach((c) => walk(c, depth + 1)); };
      b.nodes.filter((n) => !hasParent.has(n.id)).forEach((n) => walk(n.id, 0));
      b.nodes.forEach((n) => walk(n.id, 0));
      A.download(new Blob([lines.join("\n")], { type: "text/markdown" }), A.safeName(b.name) + "-outline.md");
      toast("Outline exported");
    }));
    body.appendChild(o);
  }
  function tabTags(body) {
    const s = sec("Tags dashboard");
    const counts = tagCounts();
    const keys = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    if (!keys.length) s.appendChild(el("p", "jx-muted", "No tags on this board yet. Add tags when editing a node."));
    const ul = el("ul", "jx-list");
    keys.forEach((t) => { const li = el("li"); li.append(button("#" + t + " · " + counts[t], () => { const inp = document.getElementById("searchInput"); if (inp) { inp.value = t; inp.dispatchEvent(new Event("input", { bubbles: true })); } closePanel(); })); ul.appendChild(li); });
    s.appendChild(ul);
    const kinds = {};
    board().nodes.forEach((n) => { const k = n.jxKind || n.type; kinds[k] = (kinds[k] || 0) + 1; });
    s.appendChild(el("p", "jx-muted", "Nodes: " + board().nodes.length + " · Links: " + board().edges.length + " · " + Object.keys(kinds).map((k) => k + " " + kinds[k]).join(", ")));
    body.appendChild(s);
  }
  function tabPresent(body) {
    const s = sec("Presentation");
    s.appendChild(el("p", "jx-muted", "Start presenting, then let it advance automatically every 3.5 seconds."));
    s.appendChild(row(button("Start presentation", () => { const b = document.getElementById("presentBtn"); closePanel(); if (b) b.click(); }, "primary"), button("Autoplay", () => { closePanel(); autoplay(true); }), button("Stop autoplay", () => autoplay(false))));
    body.appendChild(s);
  }
  function tabLibrary(body) {
    const s = sec("Templates (" + A.TPL.templates.length + ")");
    s.appendChild(el("p", "jx-muted", "Open the Templates button in the toolbar to browse all templates. Quick create:"));
    const g = el("div", "jx-row");
    A.TPL.templates.forEach((t) => g.appendChild(button(t.icon + " " + t.name + (!t.free && !A.isPro() ? " · Pro" : ""), () => {
      if (!t.free && !A.isPro()) { closePanel(); A.openPaywall("The " + t.name + " template"); return; }
      const nb = A.newBoard(t.name, t.build());
      if (nb) { closePanel(); toast("Created “" + t.name + "”"); }
    })));
    s.appendChild(g);
    body.appendChild(s);
  }
  function tabShare(body) {
    const s = sec("Share this board by code");
    const out = el("textarea", "jx-code"); out.rows = 3; out.readOnly = true; out.id = "jxShareOut"; out.placeholder = "Your share code appears here"; out.setAttribute("aria-label", "Share code");
    s.appendChild(row(button("Create share code", () => { out.value = makeShareCode(); toast("Share code created"); }, "primary"), button("Copy code", () => { if (!out.value) out.value = makeShareCode(); if (navigator.clipboard) navigator.clipboard.writeText(out.value).then(() => toast("Share code copied"), () => { out.select(); toast("Select and copy the code"); }); else { out.select(); toast("Select and copy the code"); } })));
    s.appendChild(out);
    body.appendChild(s);
    const i = sec("Import a friend's board");
    const inp = el("textarea", "jx-code"); inp.rows = 2; inp.id = "jxShareIn"; inp.placeholder = "Paste a friend's code or link"; inp.setAttribute("aria-label", "Friend's code");
    const prev = el("p", "jx-muted"); prev.id = "jxSharePreview"; prev.setAttribute("aria-live", "polite");
    const preview = () => { pendingImport = parseShareCode(inp.value); prev.textContent = pendingImport ? "Preview: “" + pendingImport.name + "” · " + pendingImport.nodes.length + " node(s) · " + pendingImport.edges.length + " link(s). Import adds it as a new board." : (inp.value.trim() ? "This code could not be read." : ""); };
    i.appendChild(inp);
    i.appendChild(row(button("Preview code", preview), button("Import as copy", () => { preview(); if (!pendingImport) return; const ok = A.importJSONText(JSON.stringify({ board: { name: (pendingImport.name + " (shared)").slice(0, 60), nodes: clone(pendingImport.nodes), edges: clone(pendingImport.edges) } })); if (ok) closePanel(); }, "primary")));
    i.appendChild(prev);
    if (pendingImportText) { inp.value = pendingImportText; pendingImportText = ""; preview(); }
    body.appendChild(i);
    const f = sec("Friend Pack");
    f.appendChild(el("p", "jx-muted", friendUnlocked() ? "🎁 Friend Pack unlocked: " + FRIEND_ITEMS.join(", ") + "." : "Friend Pack: share an invite or redeem a friend code to unlock 3 bonus items: " + FRIEND_ITEMS.join(", ") + "."));
    body.appendChild(f);
  }
  const LESSONS = [
    ["Create nodes", "Use Add to create idea cards, then double-click a node to edit its title and Markdown body."],
    ["Connect ideas", "Drag from a node's edge port to another node to create a link."],
    ["Layouts", "Try Timeline, Matrix and Fishbone in Studio tools → Layouts."],
    ["Organise", "Use tags, icons and themes, then check the Tags dashboard and Backlinks panel."],
    ["Present & share", "Present your board with autoplay, export it, and share it by code."]
  ];
  let lessonIdx = 0;
  function tabLessons(body) {
    const done = lsGet(LS.lessons, []);
    const s = sec("Interactive tutorial · lesson " + (lessonIdx + 1) + " of " + LESSONS.length);
    s.appendChild(el("h3", null, LESSONS[lessonIdx][0]));
    s.appendChild(el("p", "jx-lesson-step", LESSONS[lessonIdx][1]));
    s.appendChild(row(button("◀ Previous", () => { lessonIdx = Math.max(0, lessonIdx - 1); renderTab(); }), button(done.includes(lessonIdx) ? "✓ Done" : "Mark done", () => { if (!done.includes(lessonIdx)) done.push(lessonIdx); lsSet(LS.lessons, done); renderTab(); }), button("Next ▶", () => { lessonIdx = Math.min(LESSONS.length - 1, lessonIdx + 1); renderTab(); }, "primary")));
    const ul = el("ul", "jx-list");
    LESSONS.forEach((l, i) => { const li = el("li", null, (done.includes(i) ? "✓ " : "○ ") + (i + 1) + ". " + l[0]); li.style.cursor = "pointer"; li.addEventListener("click", () => { lessonIdx = i; renderTab(); }); ul.appendChild(li); });
    s.appendChild(ul);
    body.appendChild(s);
  }

/* LZSS: flag byte + 8 items; literal byte; match = 2 bytes [ (len-3)<<4 | (off-1)>>8 , (off-1)&255 ], len 3..18, off 1..4096 */
function lzCompress(src) {
  const out = []; const n = src.length;
  const head = new Map();
  const key = (i) => src[i] | (src[i+1] << 8) | (src[i+2] << 16);
  let i = 0;
  while (i < n) {
    const flagPos = out.length; out.push(0); let flags = 0;
    for (let bit = 0; bit < 8 && i < n; bit++) {
      let bestLen = 0, bestOff = 0;
      if (i + 2 < n) {
        const k = key(i); const list = head.get(k);
        if (list) {
          for (let c = list.length - 1, tries = 0; c >= 0 && tries < 64; c--, tries++) {
            const j = list[c]; const off = i - j; if (off > 4096) break;
            let l = 0; while (l < 18 && i + l < n && src[j + l] === src[i + l]) l++;
            if (l > bestLen) { bestLen = l; bestOff = off; if (l === 18) break; }
          }
        }
      }
      const adv = bestLen >= 3 ? bestLen : 1;
      if (bestLen >= 3) {
        flags |= 1 << bit;
        const o = bestOff - 1;
        out.push(((bestLen - 3) << 4) | (o >> 8), o & 255);
      } else out.push(src[i]);
      for (let a = 0; a < adv; a++) {
        if (i + a + 2 < n) { const k = key(i + a); let list = head.get(k); if (!list) { list = []; head.set(k, list); } list.push(i + a); if (list.length > 256) list.shift(); }
      }
      i += adv;
    }
    out[flagPos] = flags;
  }
  return Uint8Array.from(out);
}
function lzDecompress(src, maxOut) {
  const out = []; let i = 0;
  while (i < src.length) {
    const flags = src[i++];
    for (let bit = 0; bit < 8 && i < src.length; bit++) {
      if (flags & (1 << bit)) {
        if (i + 1 >= src.length) throw new Error('trunc');
        const b0 = src[i++], b1 = src[i++];
        const len = (b0 >> 4) + 3, off = (((b0 & 15) << 8) | b1) + 1;
        if (off > out.length) throw new Error('bad off');
        for (let k = 0; k < len; k++) out.push(out[out.length - off]);
      } else out.push(src[i++]);
      if (out.length > maxOut) throw new Error('too big');
    }
  }
  return Uint8Array.from(out);
}

  function bytesToB64url(bytes) { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64urlToBytes(s) { if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new Error("bad"); let b = s.replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }

  /* Invite links carry the project as compact LZ-compressed data (prefix MMZ1.) instead of a base64 share code, so the link stays short. */
  function packInviteData() { return "MMZ1." + bytesToB64url(lzCompress(new TextEncoder().encode(JSON.stringify((() => { const b = board(); return { name: b.name, nodes: b.nodes, edges: b.edges }; })())))); }
  function unpackInviteData(z) {
    if (typeof z !== "string" || !z.startsWith("MMZ1.") || z.length > 200000) return null;
    try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(lzDecompress(b64urlToBytes(z.slice(5)), 6000000))); } catch (e) { return null; }
  }
  window.JonidgeAppShare = {
    getSharePayload: () => ({ label: "Board: " + (board().name || "Untitled") + " (" + board().nodes.length + " nodes)", data: { z: packInviteData() } }),
    applyChallenge: (payload) => {
      try {
        let code = payload;
        if (payload && typeof payload === "object") {
          const d = payload.data && typeof payload.data === "object" ? payload.data : payload;
          if (typeof d.z === "string") { const o = unpackInviteData(d.z); if (!o) return false; code = JSON.stringify(o); }
          else if (d.board && typeof d.board === "object") code = JSON.stringify(d.board);
          else if (Array.isArray(d.nodes)) code = JSON.stringify(d);
          else code = payload.code || (payload.data && payload.data.code) || payload.challenge || "";
        }
        if (typeof code === "string" && code.startsWith("MMZ1.")) { const o = unpackInviteData(code); if (!o) return false; code = JSON.stringify(o); }
        if (typeof code !== "string" || !parseShareCode(code)) return false;
        pendingImportText = code; openPanel("share"); return true;
      } catch (e) { return false; }
    },
    friendPackItems: FRIEND_ITEMS,
    onFriendPackUnlocked: () => { try { localStorage.setItem(LS.friend, "1"); } catch (e) { /* ignore */ } syncFriend(); if (!overlay.hidden) renderTab(); toast("Friend Pack unlocked: 3 bonus items."); }
  };
  try { const q = new URLSearchParams(location.search).get("challenge"); if (q && !window.JonidgeInvite) window.JonidgeAppShare.applyChallenge(q); } catch (e) { /* ignore */ }
  window.MindMeshExpand = { counts: () => ({ templates: A.TPL.templates.length, layouts: 8, kinds: Object.keys(A.TYPE_NAMES).length + KINDS.length, themes: THEMES.length, icons: ICONS.length, lessons: LESSONS.length }), makeShareCode, parseShareCode, friendUnlocked, layoutTimeline, layoutMatrix, layoutFishbone };
})();
