// Bismillah — Storelink Native Bridge (Round 32 mobile-native layer).
// Loaded by every platform layout. When the web app runs inside the native
// shells (Capacitor Android/iOS from mobile-app/, or the Electron Windows
// shell), this activates NATIVE system-level capabilities:
//   - NORMAL local notifications (owner directive: "Normal notification
//     (Instead of Push)") — a daily store-pulse reminder + unread-bell
//     notifications mirrored natively, no push service needed.
//   - File System — download links are written through Capacitor Filesystem
//     to the device's Documents directory with a native toast.
//   - Haptics on primary taps, native Share for share buttons, status-bar
//     theming that follows the Nova light/dark mode.
// On the plain web this file is a no-op (feature detection throughout).
(function () {
  'use strict';
  var cap = window.Capacitor;

  // ============================================================
  // ELECTRON (Windows) branch — window.nvNative from the preload.
  // ============================================================
  if (!cap && window.nvNative) {
    document.documentElement.setAttribute('data-native-shell', 'windows');
    // Native system notifications.
    window.addEventListener('nv-native-notify', function (ev) {
      var d = ev.detail || {};
      window.nvNative.notify(d.title || 'Storelink', d.body || '');
    });
    // Real file system: download links open a native Save dialog.
    document.addEventListener('click', function (ev) {
      var a = ev.target && ev.target.closest && ev.target.closest('a[download], a[href$=".csv"], a[href$=".pdf"], a[href$=".zip"]');
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (/^(blob|data):/.test(href)) return;
      ev.preventDefault();
      fetch(href, { credentials: 'include' })
        .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.blob(); })
        .then(function (blob) { return blob.arrayBuffer(); })
        .then(function (buf) {
          var name = (a.getAttribute('download') || href.split('/').pop() || 'storelink-download').split('?')[0];
          var u8 = new Uint8Array(buf);
          var s = '';
          for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
          return window.nvNative.saveFile(name, btoa(s));
        })
        .then(function (res) {
          if (window.showToast) window.showToast(res && res.saved ? 'Saved to device.' : 'Save cancelled.', res && res.saved ? 'success' : 'info');
        })
        .catch(function () {
          if (window.showToast) window.showToast('Download failed — opening in browser.', 'error');
          window.open(href, '_blank');
        });
    }, true);
    return; // Capacitor path not applicable.
  }

  if (!cap) return;
  function plug(name) {
    try { return cap.Plugins ? cap.Plugins[name] : (window.Capacitor && window['Capacitor' + name]); } catch (e) { return null; }
  }

  // ---------- 1. Status bar follows Nova theme ----------
  var StatusBar = plug('StatusBar');
  function syncStatusBar() {
    if (!StatusBar) return;
    try {
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      StatusBar.setStyle({ style: dark ? 'DARK' : 'LIGHT' });
      if (StatusBar.setBackgroundColor) StatusBar.setBackgroundColor({ color: dark ? '#0F0F0F' : '#FAFAFA' });
    } catch (e) {}
  }
  syncStatusBar();
  new MutationObserver(syncStatusBar).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // ---------- 2. Normal local notifications (no push dependency) ----------
  var LocalNotifications = plug('LocalNotifications');
  async function initNotifications() {
    if (!LocalNotifications) return;
    try {
      var perm = await LocalNotifications.requestPermissions();
      if (!perm || perm.display !== 'granted') return;
      await LocalNotifications.createChannel({
        id: 'storelink-pulse',
        name: 'Storelink pulse',
        description: 'Daily store activity reminders',
        importance: 4,
        visibility: 1,
        vibration: true,
      });
      // Daily store-pulse at 09:05 local — schedule next 1 occurrence.
      var now = new Date();
      var at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 5, 0);
      if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1);
      var pending = await LocalNotifications.getPending();
      var already = (pending.notifications || []).some(function (n) { return n.id === 'nv-daily-pulse'; });
      if (!already) {
        await LocalNotifications.schedule({
          notifications: [{
            id: 'nv-daily-pulse',
            title: 'Storelink is on duty',
            body: 'Your store, agents and orders — one tap away.',
            schedule: { at: at.getTime(), allowWhileIdle: true },
            channelId: 'storelink-pulse',
          }],
        });
      }
      // Mirror merchant bell notifications natively when they stream in.
      window.addEventListener('nv-native-notify', function (ev) {
        var d = ev.detail || {};
        LocalNotifications.schedule({
          notifications: [{
            id: Math.floor(Date.now() / 1000) % 2000000000,
            title: String(d.title || 'Storelink'),
            body: String(d.body || ''),
            channelId: 'storelink-pulse',
          }],
        }).catch(function () {});
      });
    } catch (e) {}
  }
  initNotifications();

  // ---------- 3. File System — native downloads ----------
  var Filesystem = plug('Filesystem');
  var Directory = (cap.Plugins && cap.Plugins.Filesystem && cap.Plugins.Filesystem.Directory) || { Documents: 'DOCUMENTS' };
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest && ev.target.closest('a[download], a[href$=".csv"], a[href$=".pdf"], a[href$=".png"], a[href$=".jpg"], a[href$=".zip"]');
    if (!a || !Filesystem) return;
    var href = a.getAttribute('href') || '';
    if (/^blob:|^data:/.test(href)) return; // WebView handles these
    ev.preventDefault();
    fetch(href, { credentials: 'include' })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.blob(); })
      .then(function (blob) { return blob.arrayBuffer(); })
      .then(async function (buf) {
        var name = (a.getAttribute('download') || href.split('/').pop() || 'storelink-download').split('?')[0];
        var b64 = (function (u8) { var s = ''; var CH = 0x8000; for (var i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return btoa(s); })(new Uint8Array(buf));
        await Filesystem.writeFile({ path: name, data: b64, directory: Directory.Documents, recursive: true });
        if (window.showToast) window.showToast('Saved to device: ' + name, 'success');
      })
      .catch(function () {
        if (window.showToast) window.showToast('Download failed — opening in browser.', 'error');
        window.open(href, '_blank');
      });
  }, true);

  // ---------- 4. Haptics on primary interactions ----------
  var Haptics = plug('Haptics');
  if (Haptics) {
    document.addEventListener('click', function (ev) {
      var el = ev.target && ev.target.closest && ev.target.closest('button, a.btn-brand, a.btn-ember, .mobile-bottom-nav-item');
      if (el) { try { Haptics.impact({ style: 'LIGHT' }); } catch (e) {} }
    }, true);
  }

  // ---------- 5. Share API prefers native share sheet ----------
  var Share = plug('Share');
  if (Share) {
    document.addEventListener('click', function (ev) {
      var el = ev.target && ev.target.closest && ev.target.closest('[data-native-share]');
      if (!el) return;
      ev.preventDefault();
      Share.share({ title: el.getAttribute('data-share-title') || document.title, text: el.getAttribute('data-share-text') || '', url: el.getAttribute('data-share-url') || location.href, dialogTitle: 'Share' }).catch(function () {});
    }, true);
  }

  document.documentElement.setAttribute('data-native-shell', '1');
})();
