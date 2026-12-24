/* Viral City: cookie consent banner + optional TikTok Pixel.
   Consent is stored in localStorage under "viralcity_ads" (12 months).
   The TikTok pixel loads ONLY after "Accepter" and only when a pixel ID is configured below.
   "Cookies" in the footer reopens the banner. No payment or commercial tracking is used on this site. */
(function () {
  'use strict';
  var ID = '';                         // TikTok Pixel ID (empty = no pixel is loaded, even after consent)
  var KEY = 'viralcity_ads', MAX_AGE = 365 * 864e5;
  var TT = /^[A-Z0-9]{10,30}$/.test(ID);
  var loaded = false;

  function choice() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (v && v.v === 1 && typeof v.ok === 'boolean' && Date.now() - v.t < MAX_AGE) return v.ok;
    } catch (e) {}
    return null;
  }
  function remember(ok) {
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, ok: ok, t: Date.now() })); } catch (e) {}
  }
  function loadPixel() {
    if (loaded || !TT) return;
    loaded = true;
    (function (w, d, t) {
      w.TiktokAnalyticsObject = t; var ttq = w[t] = w[t] || [];
      ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie'];
      ttq.setAndDefer = function (obj, method) { obj[method] = function () { obj.push([method].concat(Array.prototype.slice.call(arguments, 0))); }; };
      for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
      ttq.load = function (id, opt) { var s = d.createElement('script'); s.type = 'text/javascript'; s.async = true; s.src = 'https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=' + id + '&lib=' + t; var f = d.getElementsByTagName('script')[0]; f.parentNode.insertBefore(s, f); };
      ttq.page();
    })(window, document, 'ttq');
    window.ttq.load(ID, {});
    window.ttq.page();
  }
  function clearTikTokCookies() {
    var host = location.hostname;
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (/^_ttp|^tt_|^ttclid/i.test(name)) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=.' + host;
      }
    });
  }
  function show() { var b = document.getElementById('cookie'); if (b) b.classList.add('on'); }
  function hide() { var b = document.getElementById('cookie'); if (b) b.classList.remove('on'); }

  function boot() {
    var banner = document.getElementById('cookie');
    if (!banner) return;
    var c = choice();
    if (c === true) { loadPixel(); hide(); }
    else if (c === false) { clearTikTokCookies(); hide(); }
    else show();
    banner.querySelectorAll('[data-cookie-accept]').forEach(function (b) { b.addEventListener('click', function () { remember(true); loadPixel(); hide(); }); });
    banner.querySelectorAll('[data-cookie-decline]').forEach(function (b) { b.addEventListener('click', function () { remember(false); clearTikTokCookies(); hide(); }); });
    document.querySelectorAll('[data-cookie-settings]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); show(); }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
