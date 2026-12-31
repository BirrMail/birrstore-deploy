// Bismillah — Store language + currency selector UI (client).
//
// Renders themed dropdown panels for:
//   - Language switching (window.BsI18n) — no reload, instant.
//   - Currency switching (window.BsCurrency) — persistent across the store.
//
// Mounting (all optional — panels attach to buttons if no mount exists):
//   [data-bs-lang-selector]      -> inline language dropdown on platform pages
//   [data-bs-currency-selector]  -> inline currency dropdown
//   #lang-btn / #currency-btn    -> storefront icon buttons (each theme's
//                                   header ships them with its own styling;
//                                   the panel below uses the store palette).
//
// Bismillah (owner directive) — full ISO-4217 currency list + type-to-search
// panel + live label sync: switching currency now updates every selector
// glyph immediately (no reload needed). The list is the free populator:
// static, key-less, always available; FX rates still come from the
// platform's cached open.er-api.com endpoint.
(function () {
  var LANGS = (window.BsI18n && window.BsI18n.languages) || [];
  // Full active ISO-4217 list (code, name) — mirrors src/lib/currencies.ts.
  var CURRENCIES = [['AED','UAE Dirham'],['AFN','Afghan Afghani'],['ALL','Albanian Lek'],['AMD','Armenian Dram'],['ANG','Neth. Antillean Guilder'],['AOA','Angolan Kwanza'],['ARS','Argentine Peso'],['AUD','Australian Dollar'],['AWG','Aruban Florin'],['AZN','Azerbaijani Manat'],['BAM','Bosnia Conv. Mark'],['BBD','Barbadian Dollar'],['BDT','Bangladeshi Taka'],['BGN','Bulgarian Lev'],['BHD','Bahraini Dinar'],['BIF','Burundian Franc'],['BMD','Bermudian Dollar'],['BND','Brunei Dollar'],['BOB','Bolivian Boliviano'],['BRL','Brazilian Real'],['BSD','Bahamian Dollar'],['BTN','Bhutanese Ngultrum'],['BWP','Botswanan Pula'],['BYN','Belarusian Ruble'],['BZD','Belize Dollar'],['CAD','Canadian Dollar'],['CDF','Congolese Franc'],['CHF','Swiss Franc'],['CLP','Chilean Peso'],['CNY','Chinese Yuan'],['COP','Colombian Peso'],['CRC','Costa Rican Colón'],['CUP','Cuban Peso'],['CVE','Cape Verdean Escudo'],['CZK','Czech Koruna'],['DJF','Djiboutian Franc'],['DKK','Danish Krone'],['DOP','Dominican Peso'],['DZD','Algerian Dinar'],['EGP','Egyptian Pound'],['ERN','Eritrean Nakfa'],['ETB','Ethiopian Birr'],['EUR','Euro'],['FJD','Fijian Dollar'],['FKP','Falkland Is. Pound'],['GBP','British Pound'],['GEL','Georgian Lari'],['GHS','Ghanaian Cedi'],['GIP','Gibraltar Pound'],['GMD','Gambian Dalasi'],['GNF','Guinean Franc'],['GTQ','Guatemalan Quetzal'],['GYD','Guyanaese Dollar'],['HKD','Hong Kong Dollar'],['HNL','Honduran Lempira'],['HRK','Croatian Kuna'],['HTG','Haitian Gourde'],['HUF','Hungarian Forint'],['IDR','Indonesian Rupiah'],['ILS','Israeli New Shekel'],['INR','Indian Rupee'],['IQD','Iraqi Dinar'],['IRR','Iranian Rial'],['ISK','Icelandic Króna'],['JMD','Jamaican Dollar'],['JOD','Jordanian Dinar'],['JPY','Japanese Yen'],['KES','Kenyan Shilling'],['KGS','Kyrgystani Som'],['KHR','Cambodian Riel'],['KMF','Comorian Franc'],['KRW','South Korean Won'],['KWD','Kuwaiti Dinar'],['KYD','Cayman Is. Dollar'],['KZT','Kazakhstani Tenge'],['LAK','Laotian Kip'],['LBP','Lebanese Pound'],['LKR','Sri Lankan Rupee'],['LRD','Liberian Dollar'],['LSL','Lesotho Loti'],['LYD','Libyan Dinar'],['MAD','Moroccan Dirham'],['MDL','Moldovan Leu'],['MGA','Malagasy Ariary'],['MKD','Macedonian Denar'],['MMK','Myanmar Kyat'],['MNT','Mongolian Tugrik'],['MOP','Macanese Pataca'],['MRU','Mauritanian Ouguiya'],['MUR','Mauritian Rupee'],['MVR','Maldivian Rufiyaa'],['MWK','Malawian Kwacha'],['MXN','Mexican Peso'],['MYR','Malaysian Ringgit'],['MZN','Mozambican Metical'],['NAD','Namibian Dollar'],['NGN','Nigerian Naira'],['NIO','Nicaraguan Córdoba'],['NOK','Norwegian Krone'],['NPR','Nepalese Rupee'],['NZD','New Zealand Dollar'],['OMR','Omani Rial'],['PAB','Panamanian Balboa'],['PEN','Peruvian Sol'],['PGK','Papua New Guinean Kina'],['PHP','Philippine Peso'],['PKR','Pakistani Rupee'],['PLN','Polish Złoty'],['PYG','Paraguayan Guaraní'],['QAR','Qatari Rial'],['RON','Romanian Leu'],['RSD','Serbian Dinar'],['RUB','Russian Ruble'],['RWF','Rwandan Franc'],['SAR','Saudi Riyal'],['SBD','Solomon Is. Dollar'],['SCR','Seychellois Rupee'],['SDG','Sudanese Pound'],['SEK','Swedish Krona'],['SGD','Singapore Dollar'],['SHP','St. Helena Pound'],['SLE','Sierra Leonean Leone'],['SOS','Somali Shilling'],['SRD','Surinamese Dollar'],['SSP','South Sudanese Pound'],['STN','São Tomé Dobra'],['SVC','Salvadoran Colón'],['SYP','Syrian Pound'],['SZL','Swazi Lilangeni'],['THB','Thai Baht'],['TJS','Tajikistani Somoni'],['TMT','Turkmenistani Manat'],['TND','Tunisian Dinar'],['TOP','Tongan Paʻanga'],['TRY','Turkish Lira'],['TTD','Trinidad & Tobago Dollar'],['TWD','New Taiwan Dollar'],['TZS','Tanzanian Shilling'],['UAH','Ukrainian Hryvnia'],['UGX','Ugandan Shilling'],['USD','US Dollar'],['UYU','Uruguayan Peso'],['UZS','Uzbekistani Som'],['VES','Venezuelan Bolívar'],['VND','Vietnamese Đồng'],['VUV','Vanuatu Vatu'],['WST','Samoan Tala'],['XAF','Central African CFA'],['XCD','East Caribbean Dollar'],['XOF','West African CFA'],['XPF','CFP Franc'],['YER','Yemeni Rial'],['ZAR','South African Rand'],['ZMW','Zambian Kwacha'],['ZWL','Zimbabwean Dollar']];

  var openPanel = null;

  function closePanel() {
    if (openPanel) { openPanel.remove(); openPanel = null; }
    document.removeEventListener('click', onDocClick, true);
  }
  function onDocClick(e) {
    if (openPanel && !openPanel.contains(e.target)) closePanel();
  }

  function esc(s) { return String(s).replace(/[<>&]/g, function (c) { return c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&amp;'; }); }

  // Bismillah — panel with optional type-to-search (search shown when items > 8).
  function panel(anchor, items, current, onPick, alignRight) {
    closePanel();
    var p = document.createElement('div');
    p.setAttribute('data-bs-selector-panel', '');
    p.setAttribute('data-no-translate', '');
    p.style.cssText = [
      'position:absolute', 'z-index:9999', 'min-width:210px', 'max-width:280px', 'max-height:340px', 'overflow-y:auto',
      'background:var(--store-surface,#ffffff)', 'border:1px solid var(--store-border,#e2e8f0)',
      'border-radius:max(var(--store-radius,12px),8px)', 'padding:6px', 'box-shadow:0 18px 42px -18px rgba(0,0,0,.35)',
      'font-family:var(--store-font,inherit)', 'font-size:13px', 'color:var(--store-text,#181F25)',
    ].join(';');

    var search = null;
    if (items.length > 8) {
      search = document.createElement('input');
      search.type = 'text';
      search.placeholder = 'Search…';
      search.setAttribute('autocomplete', 'off');
      search.setAttribute('data-no-translate', '');
      search.style.cssText = 'width:100%;box-sizing:border-box;padding:7px 9px;margin-bottom:6px;border:1px solid var(--store-border,#e2e8f0);border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:12.5px;outline:none;';
      p.appendChild(search);
    }

    var box = document.createElement('div');
    p.appendChild(box);

    function renderItems(q) {
      q = (q || '').toLowerCase();
      box.innerHTML = '';
      var shown = 0;
      items.forEach(function (it) {
        if (q && ((it.label + ' ' + (it.sub || '')).toLowerCase().indexOf(q) === -1)) return;
        if (++shown > 300) return;
        var row = document.createElement('button');
        row.type = 'button';
        var active = it.value === current;
        row.style.cssText = [
          'display:flex', 'align-items:center', 'justify-content:space-between', 'gap:10px', 'width:100%',
          'padding:8px 10px', 'border:none', 'background:transparent', 'border-radius:8px', 'cursor:pointer',
          'text-align:left', 'font:inherit', 'color:inherit',
        ].join(';');
        if (active) row.style.background = 'color-mix(in srgb, var(--store-primary,#05B34D) 12%, transparent)';
        row.innerHTML = '<span style="display:flex;flex-direction:column;align-items:flex-start;line-height:1.2">' +
          '<span style="font-weight:600">' + esc(it.label) + '</span>' +
          (it.sub ? '<span style="font-size:11px;opacity:.65">' + esc(it.sub) + '</span>' : '') +
          '</span>' + (active ? '<span style="color:var(--store-primary,#05B34D);font-weight:700">&#10003;</span>' : '');
        row.addEventListener('click', function (ev) {
          ev.stopPropagation();
          closePanel();
          onPick(it.value);
        });
        box.appendChild(row);
      });
      if (shown === 0) {
        var empty = document.createElement('div');
        empty.textContent = 'No matches';
        empty.style.cssText = 'padding:10px;font-size:12px;opacity:.6;text-align:center;';
        box.appendChild(empty);
      }
    }
    renderItems('');
    if (search) {
      search.addEventListener('input', function () { renderItems(search.value); });
      search.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePanel(); });
    }

    var rect = anchor.getBoundingClientRect();
    p.style.top = (rect.bottom + window.scrollY + 6) + 'px';
    p.style.left = Math.max(8, Math.min(rect.right + window.scrollX - 230, window.scrollX + window.innerWidth - 290)) + 'px';
    document.body.appendChild(p);
    openPanel = p;
    document.addEventListener('click', onDocClick, true);
    if (search) search.focus();
  }

  var GLOBE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';

  function langItems() {
    return LANGS.map(function (l) { return { value: l.code, label: l.native, sub: l.name }; });
  }

  function currencyItems() {
    return CURRENCIES.map(function (c) { return { value: c[0], label: c[0], sub: c[1] }; });
  }

  // Bismillah — live label sync: when the currency changes, refresh every
  // selector button + glyph immediately (owner-reported bug: the switcher
  // kept showing the old currency until reload).
  function syncCurrencyLabels() {
    if (!window.BsCurrency) return;
    var cur = window.BsCurrency.currency;
    document.querySelectorAll('[data-currency-label]').forEach(function (el) { el.textContent = cur; });
    document.querySelectorAll('[data-bs-currency-selector] [data-cmb-cur]').forEach(function (el) {
      el.textContent = cur;
    });
    var glyph = document.getElementById('currency-btn');
    if (glyph && glyph.querySelector('[data-currency-label]')) {
      glyph.querySelector('[data-currency-label]').textContent = cur;
    } else if (glyph && !glyph.querySelector('svg')) {
      glyph.textContent = cur;
    }
  }
  document.addEventListener('bs-currency-changed', syncCurrencyLabels);

  // Bismillah — live label sync for language selector buttons: when the
  // language changes, refresh every mounted lang button's code label.
  // Bismillah (owner directive 2026-10-02): platform + dashboard selectors
  // are ICON-ONLY now — no abbreviation span is rendered, so this keeps
  // updating only the accessible title/aria-label (and any legacy span).
  function syncLangLabels() {
    var cur = (window.BsI18n && window.BsI18n.lang) || 'en';
    var label = String(cur).toUpperCase();
    document.querySelectorAll('[data-bs-lang-selector] button').forEach(function (btn) {
      var span = btn.querySelector('span');
      if (span) span.textContent = label;
      var name = (LANGS.filter(function (l) { return l.code === cur; })[0] || {}).name || 'English';
      btn.setAttribute('aria-label', 'Change language — current: ' + name);
      btn.setAttribute('title', 'Language: ' + name + ' (' + label + ')');
    });
  }
  document.addEventListener('bs-lang-changed', syncLangLabels);

  function mountSelectors() {
    // Inline mounts (platform pages)
    // Bismillah (owner directive 2026-10-02, ICON-ONLY): the language trigger
    // renders the globe glyph ONLY — no language abbreviation text — on the
    // platform public header and the merchant dashboard header. The dropdown
    // panel keeps the full labeled list; the current language stays discover
    // -able via the accessible aria-label/title and the panel's own checkmark.
    document.querySelectorAll('[data-bs-lang-selector]').forEach(function (mount) {
      if (mount.dataset.bsReady) return;
      mount.dataset.bsReady = '1';
      var btn = document.createElement('button');
      btn.type = 'button';
      var current = (window.BsI18n && window.BsI18n.lang) || 'en';
      var cur = LANGS.filter(function (l) { return l.code === current; })[0];
      var curName = (cur && cur.name) || 'English';
      var curCode = cur ? cur.code.toUpperCase() : 'EN';
      btn.setAttribute('data-bs-lang-icon-only', '1');
      btn.setAttribute('aria-label', 'Change language — current: ' + curName);
      btn.setAttribute('title', 'Language: ' + curName + ' (' + curCode + ')');
      btn.innerHTML = GLOBE;
      btn.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;padding:0;border-radius:10px;border:1px solid var(--bs-border,#e2e8f0);background:var(--bs-bg,transparent);color:var(--bs-fg,inherit);cursor:pointer;font:inherit;position:relative';
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (openPanel) { closePanel(); return; }
        var cur2 = (window.BsI18n && window.BsI18n.lang) || 'en';
        panel(btn, langItems(), cur2, function (v) { window.BsI18n.setLanguage(v); }, false);
      });
      mount.appendChild(btn);
    });

    document.querySelectorAll('[data-bs-currency-selector]').forEach(function (mount) {
      if (mount.dataset.bsReady) return;
      mount.dataset.bsReady = '1';
      if (!window.BsCurrency) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      var cur = window.BsCurrency.currency;
      btn.innerHTML = '<span data-cmb-cur style="font-weight:700">' + cur + '</span>';
      btn.style.cssText = 'display:inline-flex;align-items:center;padding:7px 12px;border-radius:10px;border:1px solid var(--bs-border,#e2e8f0);background:var(--bs-bg,transparent);color:var(--bs-fg,inherit);cursor:pointer;font:inherit;font-size:13px;position:relative';
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (openPanel) { closePanel(); return; }
        panel(btn, currencyItems(), window.BsCurrency.currency, function (v) {
          window.BsCurrency.set(v);
        }, false);
      });
      mount.appendChild(btn);
    });

    // Storefront icon buttons (per-theme headers ship these with native classes)
    var langBtn = document.getElementById('lang-btn');
    if (langBtn && !langBtn.dataset.bsReady) {
      langBtn.dataset.bsReady = '1';
      langBtn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (openPanel) { closePanel(); return; }
        var cur = (window.BsI18n && window.BsI18n.lang) || 'en';
        panel(langBtn, langItems(), cur, function (v) { window.BsI18n.setLanguage(v); }, true);
      });
    }
    var curBtn = document.getElementById('currency-btn');
    if (curBtn && !curBtn.dataset.bsReady && window.BsCurrency) {
      curBtn.dataset.bsReady = '1';
      curBtn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (openPanel) { closePanel(); return; }
        panel(curBtn, currencyItems(), window.BsCurrency.currency, function (v) { window.BsCurrency.set(v); }, true);
      });
    }
    // Bismillah — mobile selector pill triggers (shared Shell): attribute-based
    // binding so any element can open the same panels.
    document.querySelectorAll('[data-bs-lang-trigger]').forEach(function (btn) {
      if (btn.dataset.bsReady) return;
      btn.dataset.bsReady = '1';
      btn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (openPanel) { closePanel(); return; }
        var cur = (window.BsI18n && window.BsI18n.lang) || 'en';
        panel(btn, langItems(), cur, function (v) { window.BsI18n.setLanguage(v); }, true);
      });
    });
    document.querySelectorAll('[data-bs-currency-trigger]').forEach(function (btn) {
      if (btn.dataset.bsReady || !window.BsCurrency) return;
      btn.dataset.bsReady = '1';
      btn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (openPanel) { closePanel(); return; }
        panel(btn, currencyItems(), window.BsCurrency.currency, function (v) { window.BsCurrency.set(v); }, true);
      });
    });
    syncCurrencyLabels();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountSelectors);
  } else {
    mountSelectors();
  }
})();
