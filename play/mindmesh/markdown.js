/* MindMesh lightweight Markdown renderer (safe: all input is escaped first).
 * Supports: headings, bold, italic, strikethrough, inline code, links (http/https/mailto),
 * bullet & numbered lists, task-list checklists with progress, quotes, paragraphs. */
(function (root) {
  "use strict";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function inline(src) {
    let s = esc(src);
    const codes = [];
    s = s.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return "\u0000" + (codes.length - 1) + "\u0000"; });
    s = s.replace(/\[([^\]\n]+)\]\(([^\s]*?)\)(?=\s|$|[.,;!?])/g, (m, text, url) => {
      const clean = url.replace(/&amp;/g, "&");
      if (!/^(https?:\/\/|mailto:)/i.test(clean)) return "\u0001" + text + "\u0001";
      return '<a href="' + esc(clean) + '" target="_blank" rel="noopener noreferrer">' + text + "</a>";
    });
    s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (m, pre, url) => pre + '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + url + "</a>");
    s = s.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/__([^_\n]+)__/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, "$1<em>$2</em>");
    s = s.replace(/(^|[^_\w])_([^_\n]+)_(?!\w)/g, "$1<em>$2</em>");
    s = s.replace(/~~([^~\n]+)~~/g, "<del>$1</del>");
    s = s.replace(/\u0001/g, "");
    s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => "<code>" + codes[+i] + "</code>");
    return s;
  }

  const TASK = /^\s*[-*+]\s+\[( |x|X)\]\s?(.*)$/;
  const BULLET = /^\s*[-*+]\s+(.*)$/;
  const NUMBER = /^\s*\d+[.)]\s+(.*)$/;
  const HEADING = /^(#{1,4})\s+(.*)$/;
  const QUOTE = /^\s*>\s?(.*)$/;

  function checklistStats(src) {
    let total = 0, done = 0;
    String(src || "").split(/\r?\n/).forEach((line) => { const m = TASK.exec(line); if (m) { total++; if (m[1] !== " ") done++; } });
    return { total, done, ratio: total ? done / total : 0 };
  }

  /* Toggle the n-th task item in the markdown source. */
  function toggleTask(src, index) {
    let i = 0;
    return String(src || "").split(/\r?\n/).map((line) => {
      const m = TASK.exec(line);
      if (!m) return line;
      if (i++ !== index) return line;
      return line.replace(/\[( |x|X)\]/, m[1] === " " ? "[x]" : "[ ]");
    }).join("\n");
  }

  function render(src, opts) {
    opts = opts || {};
    const lines = String(src || "").split(/\r?\n/);
    const out = [];
    let list = null; // {type:'ul'|'ol'|'tasks'}
    let para = [];
    let taskIndex = 0;
    const closeList = () => { if (!list) return; out.push(list.type === "ol" ? "</ol>" : "</ul>"); list = null; };
    const flushPara = () => { if (para.length) { out.push("<p>" + para.map(inline).join("<br>") + "</p>"); para = []; } };
    const openList = (type) => { if (list && list.type !== type) closeList(); if (!list) { out.push(type === "ol" ? "<ol>" : type === "tasks" ? '<ul class="md-tasks">' : "<ul>"); list = { type }; } };
    lines.forEach((line) => {
      let m;
      if (!line.trim()) { flushPara(); closeList(); return; }
      if ((m = HEADING.exec(line))) { flushPara(); closeList(); const lvl = Math.min(4, m[1].length + 2); out.push("<h" + lvl + ">" + inline(m[2]) + "</h" + lvl + ">"); return; }
      if ((m = TASK.exec(line))) {
        flushPara(); openList("tasks");
        const checked = m[1] !== " ";
        const idx = taskIndex++;
        out.push('<li class="md-task' + (checked ? " done" : "") + '"><button type="button" class="md-check" data-task="' + idx + '" aria-pressed="' + checked + '" aria-label="Toggle checklist item"' + (opts.interactive === false ? " disabled" : "") + ">" + (checked ? "✓" : "") + "</button><span>" + inline(m[2]) + "</span></li>");
        return;
      }
      if ((m = BULLET.exec(line))) { flushPara(); openList("ul"); out.push("<li>" + inline(m[1]) + "</li>"); return; }
      if ((m = NUMBER.exec(line))) { flushPara(); openList("ol"); out.push("<li>" + inline(m[1]) + "</li>"); return; }
      if ((m = QUOTE.exec(line))) { flushPara(); closeList(); out.push("<blockquote>" + inline(m[1]) + "</blockquote>"); return; }
      closeList(); para.push(line);
    });
    flushPara(); closeList();
    const stats = checklistStats(src);
    if (stats.total && opts.progress !== false) {
      const pct = Math.round(stats.ratio * 100);
      out.push('<div class="md-progress" title="' + stats.done + " of " + stats.total + ' done"><div class="md-progress-bar"><i style="width:' + pct + '%"></i></div><span>' + stats.done + "/" + stats.total + "</span></div>");
    }
    return out.join("");
  }

  /* Plain text version (for search & outline). */
  function plain(src) {
    return String(src || "")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[*_~#>]/g, "")
      .replace(/^\s*[-+]\s+\[( |x|X)\]\s?/gm, "")
      .replace(/\s+/g, " ").trim();
  }

  const api = { render, inline, esc, plain, checklistStats, toggleTask };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.MindMeshMarkdown = api;
})(typeof window !== "undefined" ? window : globalThis);
