/* Localisation (M4): English, German, French, Italian, Spanish, Portuguese.
 *
 * How it works: the app's source text is English and doubles as the lookup key. Translation tables are ROWS
 * [en, de, fr, it, es, pt] (js/i18n-*.js, registered with MG_I18N.add). A row's English text may hold placeholders {0} {1}...
 * which match any text (a number, a player name, a game's mode name...) and are re-used, in the translator's own word order.
 *   - DOM: a MutationObserver translates every text node and aria-label/title as it appears (and re-translates on a language change),
 *     so sheets, toasts and results need no per-string calls.
 *   - Canvas: U.text and the juice pop text call MG_I18N.tr(s) per draw (cached).
 *   - Code that builds a sentence: MG_I18N.t('Today\'s twist: {0}', name).
 * Game names, the brand and the publisher are never translated (MG_I18N.keep). Strings with no row fall back to English and are recorded
 * in MG_I18N.missing() — tests/i18n.test.js and tests/ui-m4-i18n.test.js fail on any visible string without a row. */
(function (root) {
  'use strict';
  var LANGS = [['en', 'English'], ['de', 'Deutsch'], ['fr', 'Français'], ['it', 'Italiano'], ['es', 'Español'], ['pt', 'Português']];
  var CODES = LANGS.map(function (l) { return l[0]; });
  var quiet = 0, rows = [], lang = 'en', maps = null, pats = null, cache = {}, miss = {}, keepSet = {}, obs = null, setting = 'auto';
  var HAS_LETTER = /[A-Za-zÀ-ÿ]{2}/;
  var PASS = /^(Minimuddle \d[\d.]*|©.*|\d[\d.,]*\s?(ms|s|%|x|×)?)$/, DATE = /^([A-Z][a-z]{2}) (\d{1,2}) ([A-Z][a-z]{2})$/;
  var WD = { en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], de: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], fr: ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'], it: ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'], es: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], pt: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] };
  var MON = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], de: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'], fr: ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'], it: ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'], es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] };

  function add(list) { for (var i = 0; i < list.length; i++) rows.push(list[i]); maps = null; cache = {}; }
  function keep(s) { (Array.isArray(s) ? s : [s]).forEach(function (x) { if (x) keepSet[String(x).trim()] = 1; }); }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function build() {
    maps = {}; pats = {}; cache = {};
    CODES.forEach(function (c) { maps[c] = {}; pats[c] = []; });
    rows.forEach(function (r) {
      var key = String(r[0]).trim(), isPat = /\{\d\}/.test(key);
      for (var i = 1; i < CODES.length; i++) {
        var c = CODES[i], v = r[i]; if (v == null || v === '') continue;
        if (!isPat) maps[c][key] = v;
        else {
          var lit = key.replace(/\{\d\}/g, '');
          pats[c].push({ key: key, v: v, lit: lit.length, re: new RegExp('^' + esc(key).replace(/\\\{(\d)\\\}/g, '(.+?)') + '$'), idx: (key.match(/\{(\d)\}/g) || []).map(function (m) { return +m[1]; }) });
        }
      }
    });
    CODES.forEach(function (c) { pats[c].sort(function (a, b) { return b.lit - a.lit; }); });
  }
  function exact(s, c) { var m = maps[c][s]; return m != null ? m : null; }
  /** pattern rows only; dotOnly = only patterns whose key contains " · " */
  function lookup(s, c, dotOnly) {
    var m = dotOnly ? null : maps[c][s]; if (m != null) return m;
    var P = pats[c];
    for (var i = 0; i < P.length; i++) {
      if (dotOnly && P[i].key.indexOf('·') < 0) continue;
      var x = P[i].re.exec(s); if (!x) continue;
      var args = []; for (var k = 0; k < P[i].idx.length; k++) { quiet++; try { args[P[i].idx[k]] = tr(x[k + 1]); } finally { quiet--; } }
      return P[i].v.replace(/\{(\d)\}/g, function (_, n) { return args[+n] == null ? '' : args[+n]; });
    }
    return null;
  }
  /** translate the parts of "a · b" / "a, b" (separators kept); null when no part has a row */
  function splitJoin(t, sep) {
    var parts = t.split(sep), any = false;
    if (parts.length < 3) return null;
    var out = parts.map(function (x, i) { if (i % 2) return x; if (!HAS_LETTER.test(x)) return x; var y = translate(x); if (y == null) return x; any = true; return y; });
    return any ? out.join('') : null;
  }
  /** one trimmed string -> translation or null. Tries the exact row / pattern row, then the text after a leading symbol
   * ("▶ Watch a video"), then each part of an "a · b · c" line. Records what has no row. */
  function translate(t) {
    if (keepSet[t]) return t;
    var r = exact(t, lang); if (r != null) return r;
    if (PASS.test(t)) return t;
    // "a · b · c" lines: a generic pattern such as "{0} of {1}" must not swallow the " · " separators
    // ("3 points · Out of dashes" used to become "3 Punkte · Out von dashes"). Patterns that contain " · " themselves still go first.
    if (/\s·\s/.test(t)) {
      var rp = lookup(t, lang, true); if (rp != null) return rp;
      var sg = splitJoin(t, /(\s*·\s*)/); if (sg) return sg;
    } else { var r0 = lookup(t, lang); if (r0 != null) return r0; }
    var dm = DATE.exec(t); if (dm && WD.en.indexOf(dm[1]) >= 0 && MON.en.indexOf(dm[3]) >= 0) return WD[lang][WD.en.indexOf(dm[1])] + ' ' + dm[2] + (lang === 'de' ? '.' : '') + ' ' + MON[lang][MON.en.indexOf(dm[3])];
    if (WD.en.indexOf(t) >= 0) return WD[lang][WD.en.indexOf(t)];
    var m = /^([^A-Za-zÀ-ÿ0-9(]+)(.+)$/.exec(t);
    if (m && HAS_LETTER.test(m[2])) { var r2 = lookup(m[2], lang); if (r2 != null) return m[1] + r2; }
    var tm = /^(.*[A-Za-zÀ-ÿ0-9)!?.])(\s*[^A-Za-zÀ-ÿ0-9()\s!?.…:'"+–-]+)$/.exec(t);
    if (tm && keepSet[tm[1]]) return t;
    if (tm && HAS_LETTER.test(tm[1])) { var r3 = lookup(tm[1], lang); if (r3 != null) return r3 + tm[2]; }
    var seg = splitJoin(t, /(\s*·\s*)/); if (seg) return seg;
    if (t.indexOf(', ') > 0) { var cs = splitJoin(t, /(,\s+)/); if (cs) return cs; }
    if (!keepSet[t] && !quiet) miss[t] = 1;
    return null;
  }
  /** translate one string (leading and trailing white space is kept) */
  function tr(s) {
    if (lang === 'en' || s == null) return s;
    s = String(s); var hit = quiet ? undefined : cache[s]; if (hit !== undefined) return hit;
    if (!maps) build();
    var t = s.trim(), out = s;
    if (t && HAS_LETTER.test(t)) {
      var r = translate(t);
      if (r != null) out = s.replace(t, function () { return r; });
    }
    if (Object.keys(cache).length > 4000) cache = {};
    if (!quiet) cache[s] = out; return out;
  }
  /** build a sentence with arguments: t('Round {0} of {1}', 2, 5) */
  function t(key) { var a = [].slice.call(arguments, 1), s = tr(String(key).replace(/\{(\d)\}/g, function (_, n) { return a[+n]; })); return s; }

  /* ---------- DOM ---------- */
  var ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'data-hold'], textRec = new WeakMap(), attrRec = new WeakMap();
  function doText(n) {
    var v = n.nodeValue, r = textRec.get(n);
    if (r && v === r.out) { if (r.lang === lang) return; v = r.en; }
    var out = tr(v); textRec.set(n, { en: v, out: out, lang: lang }); if (out !== n.nodeValue) n.nodeValue = out;
  }
  function doAttrs(el) {
    var rec = attrRec.get(el) || {}, any = false;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i], v = el.getAttribute && el.getAttribute(a); if (v == null) continue;
      var r = rec[a]; if (r && v === r.out) { if (r.lang === lang) continue; v = r.en; }
      var out = tr(v); rec[a] = { en: v, out: out, lang: lang }; any = true; if (out !== el.getAttribute(a)) el.setAttribute(a, out);
    }
    if (any) attrRec.set(el, rec);
  }
  function walk(n) {
    if (n.nodeType === 3) { if (n.parentNode && /^(SCRIPT|STYLE|CANVAS|TEXTAREA)$/.test(n.parentNode.nodeName)) return; doText(n); return; }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE|CANVAS)$/.test(n.nodeName)) return;
    doAttrs(n);
    for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  function apply(el) { if (typeof document === 'undefined') return; walk(el || document.body); if (!el || el === document.body) { document.documentElement.lang = lang; var d = document.querySelector('meta[name=description]'); if (d) { if (!d._en) d._en = d.content; d.content = tr(d._en); } } }
  function start() {
    if (obs || typeof MutationObserver === 'undefined') return;
    obs = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'childList') { for (var k = 0; k < m.addedNodes.length; k++) walk(m.addedNodes[k]); }
        else if (m.type === 'characterData') { if (m.target.parentNode && !/^(SCRIPT|STYLE)$/.test(m.target.parentNode.nodeName)) doText(m.target); }
        else if (m.type === 'attributes') doAttrs(m.target);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  /* ---------- language choice ---------- */
  function detect(list) {
    list = list || (root.navigator && (root.navigator.languages && root.navigator.languages.length ? root.navigator.languages : [root.navigator.language])) || [];
    for (var i = 0; i < list.length; i++) { var c = String(list[i] || '').toLowerCase().split(/[-_]/)[0]; if (CODES.indexOf(c) >= 0) return c; }
    return 'en';
  }
  /** code = 'auto' (follow the device) or one of en de fr it es pt */
  function setLang(code) {
    setting = code === 'auto' || CODES.indexOf(code) >= 0 ? code : 'auto';
    var next = setting === 'auto' ? detect() : setting; if (!maps) build();
    lang = next; cache = {}; if (typeof document !== 'undefined' && document.body) { apply(document.body); start(); }
    return lang;
  }
  keep(['Minimuddle', 'Jonidge', 'ms', 'English', 'Deutsch', 'Français', 'Italiano', 'Español', 'Português']);
  root.MG_I18N = { LANGS: LANGS, CODES: CODES, add: add, keep: keep, tr: tr, t: t, apply: apply, start: start, detect: detect, setLang: setLang,
    lang: function () { return lang; }, setting: function () { return setting; }, rows: function () { return rows; },
    missing: function () { return Object.keys(miss).filter(function (k) { return !keepSet[k]; }); }, clearMissing: function () { miss = {}; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MG_I18N;
})(typeof window !== 'undefined' ? window : globalThis);
