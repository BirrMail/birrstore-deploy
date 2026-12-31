// Bismillah — Store runtime multilingual engine (client).
// Adapted from the platform Multilingual guide to plain JS for Astro SSR.
//
// - No page reload: switching language walks the DOM and translates text
//   nodes in place, then keeps watching via MutationObserver.
// - Multi-language at same instance: originals are kept in a WeakMap so
//   switching en -> ar -> fr always re-translates from the ORIGINAL text.
// - Caching: memory Map + localStorage per language (capped) to minimize
//   API calls. Server side adds a second cache layer.
// - RTL: ar/he/fa/ur set dir=rtl automatically.
// - Instant restore: translated nodes are tracked in an array, so switching
//   back to English restores originals immediately — still no reload.
//
// Usage:
//   <script src="/scripts/bs-i18n.js" defer></script>
//   window.BsI18n.setLanguage('ar')   // switch immediately, no reload
//   window.BsI18n.lang                // current language
(function () {
  var LS_KEY = 'bs-lang';
  var LS_CACHE_PREFIX = 'bs-i18n-cache-';
  var LS_CACHE_MAX = 600;
  // Bismillah — speed fix (owner directive: initial translation was slow):
  // batches of 40 (server allows 80) + up to 3 CONCURRENT batch requests
  // instead of one strict sequential chain; delay only applies between
  // follow-up batches. Server now does true single-request upstream batch.
  var BATCH = 40;
  var BATCH_DELAY = 25;
  var MAX_CONCURRENT = 3;

  var RTL = ['ar', 'he', 'fa', 'ur'];
  var LANGUAGES = [
    { code: 'en', name: 'English', native: 'English' },
    { code: 'ar', name: 'Arabic', native: 'العربية' },
    { code: 'fr', name: 'French', native: 'Français' },
    { code: 'es', name: 'Spanish', native: 'Español' },
    { code: 'de', name: 'German', native: 'Deutsch' },
    { code: 'it', name: 'Italian', native: 'Italiano' },
    { code: 'pt', name: 'Portuguese', native: 'Português' },
    { code: 'tr', name: 'Turkish', native: 'Türkçe' },
    { code: 'sw', name: 'Swahili', native: 'Kiswahili' },
    { code: 'ha', name: 'Hausa', native: 'Hausa' },
    { code: 'am', name: 'Amharic', native: 'አማርኛ' },
    { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
    { code: 'ur', name: 'Urdu', native: 'اردو' },
    { code: 'id', name: 'Indonesian', native: 'Bahasa Indonesia' },
    { code: 'zh', name: 'Chinese', native: '中文' },
    { code: 'ru', name: 'Russian', native: 'Русский' },
  ];

  var translated = [];          // registry of nodes we translated (for restore)
  var originals = new WeakMap(); // TextNode -> original text
  var pending = new WeakSet();   // nodes queued or in flight
  var queue = [];
  var processing = false;
  var inFlight = 0;
  var observer = null;
  var cache = {};                // lang -> {text: translation}
  var activeLang = null;         // generation guard for in-flight responses

  function currentLang() {
    try { return localStorage.getItem(LS_KEY) || 'en'; } catch (e) { return 'en'; }
  }

  function loadCache(lang) {
    if (cache[lang]) return cache[lang];
    var c = {};
    try {
      var raw = localStorage.getItem(LS_CACHE_PREFIX + lang);
      if (raw) c = JSON.parse(raw) || {};
    } catch (e) { c = {}; }
    cache[lang] = c;
    return c;
  }

  function saveCache(lang) {
    try {
      var c = cache[lang] || {};
      var keys = Object.keys(c);
      if (keys.length > LS_CACHE_MAX) {
        keys = keys.slice(keys.length - LS_CACHE_MAX);
        var trimmed = {};
        keys.forEach(function (k) { trimmed[k] = c[k]; });
        c = trimmed; cache[lang] = c;
      }
      localStorage.setItem(LS_CACHE_PREFIX + lang, JSON.stringify(c));
    } catch (e) { /* storage full — memory cache still works */ }
  }

  function isTranslatable(node) {
    if (!node || node.nodeType !== 3) return false;
    var parent = node.parentElement;
    if (!parent) return false;
    var tag = parent.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CODE' || tag === 'PRE' ||
        tag === 'TEXTAREA' || tag === 'NOSCRIPT' || tag === 'SVG') return false;
    if (parent.closest && parent.closest('[data-no-translate], [contenteditable="true"]')) return false;
    var text = (node.textContent || '').trim();
    if (text.length < 2 || text.length > 500) return false;
    if (!/[A-Za-z\u00C0-\u024F\u0400-\u04FF\u0600-\u06FF\u4E00-\u9FFF]/.test(text)) return false;
    if (/^(https?:|\/|mailto:|#|@)/.test(text)) return false;
    if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) return false;
    return true;
  }

  function enqueue(node) {
    if (pending.has(node)) return;
    var lang = currentLang();
    var text = (node.textContent || '').trim();
    var c = loadCache(lang);
    if (c[text] !== undefined && c[text] !== text) {
      if (!originals.has(node)) originals.set(node, node.textContent);
      track(node);
      node.textContent = c[text];
      return;
    }
    pending.add(node);
    queue.push(node);
  }

  function track(node) {
    if (translated.indexOf(node) === -1) {
      translated.push(node);
      if (translated.length > 12000) translated.splice(0, 2000);
    }
  }

  // Bismillah — REMNANT fix (owner directive): switching en -> ar -> en left
  // translations behind when (a) the tracking array had been trimmed, or
  // (b) nodes were tracked nowhere. restoreAll() sweeps the WHOLE document
  // and restores every node that has an original recorded — guaranteed clean.
  function restoreAll() {
    var nodes = null;
    try {
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
      nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
    } catch (e) { nodes = null; }
    if (nodes) {
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var orig = originals.get(n);
        if (orig !== undefined) n.textContent = orig;
      }
    } else {
      // Ancient engines: restore tracked nodes only.
      translated.forEach(function (node) {
        var orig = originals.get(node);
        if (orig !== undefined) node.textContent = orig;
      });
    }
    translated.length = 0;
  }

  function processQueue() {
    if (queue.length === 0) return;
    if (inFlight >= MAX_CONCURRENT) return;
    inFlight++;
    var lang = currentLang();
    var batch = queue.splice(0, BATCH);
    fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: batch.map(function (n) { return (n.textContent || '').trim(); }), target: lang, source: 'en' }),
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        var trs = (data && data.translations) || batch.map(function (n) { return (n.textContent || '').trim(); });
        var langNow = currentLang();
        batch.forEach(function (node, i) {
          pending.delete(node);
          // Bismillah — remnant fix: if the user switched languages while this
          // request was in flight, never paint a stale translation onto the
          // page (cache it only).
          if (langNow !== lang) {
            // Cache the result under the language it was REQUESTED for so the
            // work is not wasted, but never paint it onto the page.
            if (typeof trs[i] === 'string' && trs[i]) {
              var srcText = originals.get(node) !== undefined ? originals.get(node).trim() : (node.textContent || '').trim();
              var cStale = loadCache(lang);
              cStale[srcText] = trs[i];
            }
            return;
          }
          var translation = trs[i];
          var origText = originals.get(node);
          var sourceText = origText !== undefined ? origText : (node.textContent || '').trim();
          if (typeof translation === 'string' && translation && translation !== sourceText) {
            if (origText === undefined) originals.set(node, node.textContent);
            track(node);
            node.textContent = translation;
            var c = loadCache(lang);
            c[sourceText] = translation;
          }
        });
        saveCache(lang);
      })
      .catch(function () { batch.forEach(function (n) { pending.delete(n); }); })
      .then(function () {
        inFlight--;
        if (queue.length > 0) setTimeout(processQueue, BATCH_DELAY);
      });
  }

  function collect(root) {
    var out = [];
    try {
      var walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: function (node) { return isTranslatable(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; },
      });
      while (walker.nextNode()) out.push(walker.currentNode);
    } catch (e) { /* older engines */ }
    return out;
  }

  function walk(root) {
    if (currentLang() === 'en') return;
    var nodes = collect(root);
    nodes.forEach(function (n) {
      var orig = originals.get(n);
      if (orig !== undefined) {
        // Previously translated node — restore original first so we always
        // translate from the source language, then serve from cache/API.
        var cached = loadCache(currentLang())[orig.trim()];
        if (cached !== undefined && cached !== orig) {
          n.textContent = cached;
          track(n);
        } else {
          n.textContent = orig;
          enqueue(n);
        }
      } else {
        enqueue(n);
      }
    });
    processQueue();
  }

  function applyDirection(lang) {
    var dir = RTL.indexOf(lang) !== -1 ? 'rtl' : 'ltr';
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', lang);
  }

  function observe() {
    if (observer) return;
    observer = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'childList') {
          for (var j = 0; j < m.addedNodes.length; j++) {
            var n = m.addedNodes[j];
            if (n.nodeType === 3 && isTranslatable(n)) enqueue(n);
            else if (n.nodeType === 1 && !n.closest('[data-no-translate]')) walk(n);
          }
        }
      }
      processQueue();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function setLanguage(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) {}
    applyDirection(lang);
    // Bismillah — notify every mounted selector so button labels re-sync
    // (owner-reported: label kept showing the old language code after switch).
    try { document.dispatchEvent(new CustomEvent('bs-lang-changed', { detail: { lang: lang } })); } catch (e) {}
    if (lang === 'en') {
      // Instant, reload-free, FULL restore of every translated node.
      restoreAll();
      if (observer) { observer.disconnect(); observer = null; }
      queue.length = 0;
      return Promise.resolve('en');
    }
    walk(document.body);
    observe();
    return Promise.resolve(lang);
  }

  function init() {
    var lang = currentLang();
    applyDirection(lang);
    if (lang !== 'en') {
      walk(document.body);
      observe();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.BsI18n = {
    get lang() { return currentLang(); },
    languages: LANGUAGES,
    setLanguage: setLanguage,
    refresh: function () { walk(document.body); },
    isRTL: function (l) { return RTL.indexOf(l || currentLang()) !== -1; },
  };
})();
