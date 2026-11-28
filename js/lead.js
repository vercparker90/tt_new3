/* ============================================================================
   Lead — one shared conversion event for Meta Pixel and dataLayer.
   Called only by the APK button handler in js/get.js.
   ========================================================================== */

(function () {
  'use strict';

  var CFG = window.APP_CONFIG || {};
  var defaults = {
    name: 'Lead',
    params: {
      content_name: 'TikTok 18+ — Android APK',
      content_category: 'download',
      content_type: 'product'
    },
    value: 0,
    currency: 'EUR',
    addToCart: false
  };

  var cfg = Object.assign({}, defaults, CFG.leadEvent || {});
  cfg.params = Object.assign({}, defaults.params, (CFG.leadEvent && CFG.leadEvent.params) || {});

  function fbqReady() {
    return typeof window.fbq === 'function';
  }

  // UTM labels must survive the landing → get.html jump and land in the
  // Lead payload, otherwise the event says "Lead" but not which ad made it.
  // Fixed keys + get(): compatible with older Android WebViews.
  var TRACKING_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var STORAGE_KEY = 'tt18_tracking_v1';

  function trackingParams() {
    var out = {};
    try {
      var here = new URLSearchParams(window.location.search);
      TRACKING_KEYS.forEach(function (key) {
        var value = here.get(key);
        if (value) out[key] = value;
      });
      if (Object.keys(out).length) {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(out));
      } else {
        var raw = window.sessionStorage.getItem(STORAGE_KEY);
        var stored = raw ? JSON.parse(raw) || {} : {};
        TRACKING_KEYS.forEach(function (key) {
          if (stored[key]) out[key] = stored[key];
        });
      }
    } catch (e) { /* ignore */ }
    return out;
  }

  function track(source) {
    var params = Object.assign({}, cfg.params, trackingParams());
    if (cfg.value) {
      params.value = cfg.value;
      if (cfg.currency) params.currency = cfg.currency;
    }

    var payload = {
      event: cfg.name || 'Lead',
      params: params,
      source: source || 'button',
      at: new Date().toISOString()
    };

    if (fbqReady()) {
      try {
        if (cfg.addToCart) window.fbq('track', 'AddToCart', params);
        window.fbq('track', cfg.name || 'Lead', params, {
          eventID: 'lead_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)
        });
      } catch (e) {
        console.warn('[TT18 lead] pixel error', e);
      }
    } else {
      console.info('[TT18 lead] pixel is not connected; event payload:', payload);
    }

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: 'lead',
      lead_source: payload.source,
      lead_event: payload.event,
      lead_params: params
    });
    document.dispatchEvent(new CustomEvent('app:lead', { detail: payload }));
    return payload;
  }

  window.TT18Lead = { track: track, event: cfg };
})();
