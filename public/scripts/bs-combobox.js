// Bismillah — Store searchable combobox (progressive enhancement).
//
// Upgrades any <select data-searchable> into a type-to-search dropdown while
// keeping the underlying <select> as the source of truth for form submits.
// Used by: signup currency + country, dashboard settings currency + country.
//
// Usage:
//   <select name="currency" data-searchable data-searchable-placeholder="Search currency…">…</select>
//   <script src="/scripts/bs-combobox.js" defer></script>
//   window.BsCombobox.refresh();  // after dynamically changing options
(function () {
  function upgrade(select) {
    if (select.dataset.cmbReady) return;
    select.dataset.cmbReady = '1';

    var wrap = document.createElement('div');
    wrap.setAttribute('data-cmb', '');
    wrap.style.position = 'relative';
    select.parentNode.insertBefore(wrap, select);
    // Keep the select functional but out of sight.
    select.style.display = 'none';
    wrap.appendChild(select);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-cmb-btn', '');
    btn.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:10px 12px;border:1px solid var(--border,#d7dde3);border-radius:10px;background:var(--bg,#fff);color:var(--text,#181F25);font:inherit;font-size:13.5px;text-align:left;cursor:pointer;';
    var label = document.createElement('span');
    var caret = document.createElement('span');
    caret.textContent = '▾';
    caret.style.opacity = '.55';
    btn.appendChild(label);
    btn.appendChild(caret);
    wrap.appendChild(btn);

    var list = document.createElement('div');
    list.setAttribute('data-cmb-list', '');
    list.style.cssText = 'display:none;position:absolute;z-index:60;top:calc(100% + 6px);left:0;right:0;max-height:260px;overflow-y:auto;background:var(--bg-elevated,#fff);border:1px solid var(--border,#d7dde3);border-radius:12px;box-shadow:0 18px 42px -18px rgba(0,0,0,.35);padding:6px;';
    wrap.appendChild(list);

    var search = document.createElement('input');
    search.type = 'text';
    search.placeholder = select.getAttribute('data-searchable-placeholder') || 'Search…';
    search.setAttribute('autocomplete', 'off');
    search.style.cssText = 'width:100%;box-sizing:border-box;padding:8px 10px;margin-bottom:6px;border:1px solid var(--border,#d7dde3);border-radius:8px;background:var(--bg,#fff);color:var(--text,#181F25);font:inherit;font-size:13px;outline:none;';
    list.appendChild(search);

    var optionsBox = document.createElement('div');
    list.appendChild(optionsBox);

    function optionLabel(opt) {
      return (opt.getAttribute('data-label') || opt.textContent || '').trim();
    }
    function syncLabel() {
      var opt = select.options[select.selectedIndex];
      label.textContent = opt ? optionLabel(opt) : (select.getAttribute('data-searchable-placeholder') || 'Select…');
    }
    function closeList() { list.style.display = 'none'; }
    function openList() {
      renderOptions('');
      list.style.display = 'block';
      search.value = '';
      search.focus();
    }
    function renderOptions(q) {
      q = (q || '').toLowerCase();
      optionsBox.innerHTML = '';
      var frag = document.createDocumentFragment();
      var count = 0;
      for (var i = 0; i < select.options.length; i++) {
        var opt = select.options[i];
        var lab = optionLabel(opt);
        var hay = (lab + ' ' + opt.value).toLowerCase();
        if (q && hay.indexOf(q) === -1) continue;
        if (++count > 400) break; // sanity cap while typing
        var row = document.createElement('button');
        row.type = 'button';
        var active = i === select.selectedIndex;
        row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:8px 10px;border:none;background:transparent;border-radius:8px;cursor:pointer;text-align:left;font:inherit;font-size:13px;color:var(--text,#181F25);' + (active ? 'background:color-mix(in srgb, var(--brand-1,#05B34D) 12%, transparent);font-weight:600;' : '');
        row.innerHTML = '<span>' + lab.replace(/[<>&]/g, function (c) { return c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&amp;'; }) + '</span>' + (active ? '<span style="color:var(--brand-1,#05B34D);font-weight:700">&#10003;</span>' : '');
        (function (idx) {
          row.addEventListener('click', function () {
            select.selectedIndex = idx;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            syncLabel();
            closeList();
          });
        })(i);
        frag.appendChild(row);
      }
      if (count === 0) {
        var empty = document.createElement('div');
        empty.textContent = 'No matches';
        empty.style.cssText = 'padding:10px;font-size:12px;color:var(--text-faint,#8a94a0);text-align:center;';
        frag.appendChild(empty);
      }
      optionsBox.appendChild(frag);
    }

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (list.style.display === 'block') closeList(); else openList();
    });
    search.addEventListener('input', function () { renderOptions(search.value); });
    search.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeList(); });
    list.addEventListener('click', function (e) { e.stopPropagation(); });
    document.addEventListener('click', function (e) {
      if (list.style.display === 'block' && !wrap.contains(e.target)) closeList();
    });

    // React to external changes of the underlying select.
    select.addEventListener('change', syncLabel);
    syncLabel();
  }

  function upgradeAll() {
    document.querySelectorAll('select[data-searchable]').forEach(upgrade);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', upgradeAll);
  else upgradeAll();
  window.BsCombobox = { refresh: upgradeAll };
})();
