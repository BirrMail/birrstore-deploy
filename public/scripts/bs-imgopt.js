// Bismillah — Store global image optimizer (client).
//
// Cloudinary free-tier scale protection (owner directive): rewrites EVERY
// Cloudinary image on ANY page (all 58 themes, dashboard, marketing) to the
// canonical transform chain f_auto,q_auto,w_<class>,dpr_auto,fl_immutable_cache
// using FIXED size classes so derivative caches stay tiny and hot, and adds
// lazy loading / async decoding. Runs before image fetch where possible and
// watches late-added nodes (MutationObserver) so carousels/drawers are
// covered too.
(function () {
  var SIZE_CLASSES = [200, 400, 800, 1200];

  function isCld(url) {
    return typeof url === 'string' && url.indexOf('res.cloudinary.com') !== -1 && url.indexOf('/image/upload/') !== -1;
  }
  function optimize(url, width) {
    if (!isCld(url) || /f_auto|q_auto/.test(url)) return null;
    var m = url.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(v\d+\/)?(.+)$/);
    if (!m) return null;
    // Bismillah — CRITICAL FIX (2026-09-19): the transform chain MUST come
    // BEFORE the version segment. The previous ordering
    // upload/v<ver>/<transforms>/<id> is rejected by Cloudinary with 404
    // (application/octet-stream), which broke EVERY product/store image on
    // every theme. Canonical order: upload/<transforms>/<v?/><id>.
    return m[1] + 'f_auto,q_auto,w_' + width + ',dpr_auto,fl_immutable_cache/' + (m[2] || '') + m[3];
  }
  function nearestClass(el) {
    var w = 0;
    try {
      var rect = el.getBoundingClientRect();
      w = Math.ceil((rect.width || 0) * (window.devicePixelRatio || 1));
    } catch (e) {}
    if (!w) w = 800;
    for (var i = 0; i < SIZE_CLASSES.length; i++) {
      if (w <= SIZE_CLASSES[i]) return SIZE_CLASSES[i];
    }
    return 1200;
  }
  function enhance(el) {
    var src = el.getAttribute('src');
    if (!src) return;
    var opt = optimize(src, nearestClass(el));
    if (opt) {
      el.setAttribute('src', opt);
      // Bismillah — resilience: if the optimized derivative ever fails to
      // load (transient CDN/cache miss, disabled transforms), fall back to
      // the original raw URL so a merchant image NEVER shows as broken.
      el.addEventListener('error', function onError() {
        el.removeEventListener('error', onError);
        if (el.getAttribute('src') !== src) el.setAttribute('src', src);
      });
    }
    if (!el.hasAttribute('loading')) el.setAttribute('loading', 'lazy');
    if (!el.hasAttribute('decoding')) el.setAttribute('decoding', 'async');
  }
  function scan(root) {
    var imgs = (root.querySelectorAll ? root.querySelectorAll('img[src]') : []);
    for (var i = 0; i < imgs.length; i++) enhance(imgs[i]);
    if (root.tagName === 'IMG' && root.getAttribute('src')) enhance(root);
  }

  function init() {
    scan(document);
    var mo = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        for (var j = 0; j < m.addedNodes.length; j++) {
          var n = m.addedNodes[j];
          if (n.nodeType === 1) scan(n);
        }
      }
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
