'use strict';

/**
 * Friction Detection Suite - Core Module
 * Provides shared functionality for friction detection events
 */

var FRAMEWORK_ID_PREFIXES = /^(mat|cdk|ion|ng|ember|react|radix|headlessui|select2|tippy|popper|tooltip|aria|chakra|mui|css)-?\w*-?\d+$/i;
var UUID_LIKE = /[0-9a-f]{8}-[0-9a-f]{4}/i;
var HASH_SUFFIX = /[-_][0-9a-f]{6,}$/i;
var STATE_PREFIX = /^(is|has|was|should|aria)-/;
var STATE_WORD = /^(active|loading|selected|hover|focus|focused|touched|untouched|dirty|pristine|invalid|valid|submitted|disabled|expanded|collapsed|open|opened|closed|hidden|visible|busy|checked|unchecked|error|success|warning|highlighted|hovered|pressed)$/i;
var IONIC_STATE = /^ion-(focused|activated|untouched|touched|pristine|dirty|valid|invalid|color|focusable)/i;
var FRAMEWORK_CLASS_PREFIX = /^(_ng|ng-|_v-|_nuxt|sc-|css-|emotion-)/i;
var FRAMEWORK_GENERATED_CLASS = /^(mat|cdk)-[a-z]+-\d+$/i;
var UTILITY_PREFIX = /^(btn|nav|col|row|mt|mb|ml|mr|pt|pb|pl|pr|p|m|h|w|d|flex|text|bg|border|grid|gap|justify|items|self|order|float|opacity|z|top|left|right|bottom|inset|font|leading|tracking|whitespace|break|truncate|cursor|select|pointer|resize|outline|ring|shadow|rounded|fill|stroke|transition|duration|ease|delay|animate|transform|scale|rotate|translate|skew|origin)/;
var UUID_FULL = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var HEX_HASH = /^[0-9a-f]{16,}$/i;
var ALPHANUM_TOKEN = /^[A-Za-z0-9]{20,}$/;

var frictionCore = {
  config: {},
  events: [],
  isInitialized: false,
  platform: 'web',
  lastEvent: null,
  _dedupeMap: {},
  _maxEventsBuffered: 200,

  /**
   * Returns the most recently-triggered friction event, normalized for
   * data-element consumption. Returns null until first event fires.
   */
  getLastFrictionEvent: function () {
    return this.lastEvent;
  },

  /**
   * Wraps a Reactor `trigger` function so that the latest payload is captured
   * into `lastEvent` before triggering. Use at the top of an event module:
   *
   *   trigger = frictionCore.wrapTrigger(trigger);
   *
   * Subsequent `trigger(payload)` calls auto-populate `lastEvent`.
   */
  wrapTrigger: function (trigger) {
    var self = this;
    return function (payload) {
      payload = payload || {};
      self.lastEvent = {
        frictionType: payload.frictionType || '',
        frictionElement: payload.element || '',
        frictionDetail: payload.detail || '',
        frictionSeverity: payload.severity || '',
        frictionPageSection: payload.pageSection || '',
        frictionEventNumber: String(self.config.analyticsEventNumber || '1'),
        timestamp: Date.now()
      };
      if (typeof trigger === 'function') return trigger(payload);
    };
  },

  detectPlatform: function () {
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
      return window.Capacitor.getPlatform ? window.Capacitor.getPlatform() + '-app' : 'mobile-app';
    }
    if (window.webkit && window.webkit.messageHandlers) {
      return 'ios-app';
    }
    if (window.Android || window.JSInterface) {
      return 'android-app';
    }
    if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) && window.navigator.standalone) {
      return 'pwa';
    }
    return 'web';
  },

  isMobileApp: function () {
    return this.platform !== 'web' && this.platform !== 'pwa';
  },

  init: function (config) {
    if (this.isInitialized) return;

    this.config = config || {};
    this.isInitialized = true;
    this.platform = this.detectPlatform();

    this.config.rageClickThreshold = this.config.rageClickThreshold || 3;
    this.config.rageClickWindow = this.config.rageClickWindow || 2000;
    this.config.debug = this.config.debug || false;
    this.config.sessionDedupeWindow = this.config.sessionDedupeWindow != null
      ? Number(this.config.sessionDedupeWindow)
      : 300000;

    if (this.config.debug) {
      turbine.logger.log('Friction Core initialized with config:', this.config);
      turbine.logger.log('Detected platform:', this.platform);
    }
  },

  logEvent: function (eventType, details) {
    var event = {
      type: eventType,
      timestamp: Date.now(),
      details: details || {},
      url: window.location.href,
      platform: this.platform
    };

    this.events.push(event);
    if (this.events.length > this._maxEventsBuffered) {
      this.events.splice(0, this.events.length - this._maxEventsBuffered);
    }

    if (this.config.debug) {
      turbine.logger.log('Friction Event:', event);
    }

    return event;
  },

  getSeverity: function (eventType) {
    var severityMap = {
      'rage-click': 'high',
      'dead-click': 'medium',
      'js-error': 'critical',
      'form-abandonment': 'medium',
      'slow-interaction': 'low',
      'back-button-frustration': 'medium',
      'scroll-without-action': 'low',
      'input-retry': 'medium',
      'network-error': 'high',
      'validation-error': 'medium',
      'error-displayed': 'high'
    };

    return severityMap[eventType] || 'medium';
  },

  getPageSection: function (element) {
    if (!element) return 'unknown';

    try {
      var section = element.closest && element.closest('header, nav, main, section, article, aside, footer');
      if (section) {
        return section.tagName.toLowerCase();
      }
    } catch (e) { /* closest unsupported */ }

    return 'body';
  },

  throttle: function (func, delay) {
    var lastCall = 0;
    return function () {
      var now = Date.now();
      if (now - lastCall >= delay) {
        lastCall = now;
        return func.apply(this, arguments);
      }
    };
  },

  checkRateLimit: function () {
    var maxEventsPerMinute = this.config.maxEventsPerMinute || 30;
    var now = Date.now();
    var oneMinuteAgo = now - 60000;

    var count = 0;
    for (var i = this.events.length - 1; i >= 0; i--) {
      if (this.events[i].timestamp > oneMinuteAgo) count++;
      else break;
    }

    return count < maxEventsPerMinute;
  },

  /**
   * Combined gate: rate limit + per-(type, element) session dedupe.
   * Returns true if event should be suppressed.
   */
  shouldSuppressEvent: function (eventType, elementKey) {
    if (!this.checkRateLimit()) return true;

    var dedupeWindow = this.config.sessionDedupeWindow != null
      ? Number(this.config.sessionDedupeWindow)
      : 300000;

    if (dedupeWindow <= 0) return false;

    var key = eventType + '|' + (elementKey || 'unknown');
    var now = Date.now();
    var last = this._dedupeMap[key];

    if (last && (now - last) < dedupeWindow) {
      if (this.config.debug) {
        turbine.logger.log('[Friction] Suppressed duplicate:', key);
      }
      return true;
    }

    this._dedupeMap[key] = now;

    var keys = Object.keys(this._dedupeMap);
    if (keys.length > 500) {
      var cutoff = now - dedupeWindow;
      for (var i = 0; i < keys.length; i++) {
        if (this._dedupeMap[keys[i]] < cutoff) {
          delete this._dedupeMap[keys[i]];
        }
      }
    }

    return false;
  },

  /**
   * Normalize a DOM element into a low-cardinality, stable selector string.
   * Priority: explicit tracking attrs > aria-label > [name] > stable id >
   *           tag[role] > tag + dominant semantic class > tag.
   */
  getStableSelector: function (element) {
    if (!element || element.nodeType !== 1) return 'unknown';

    var trackAttrs = ['data-track-id', 'data-tracking-id', 'data-test-id', 'data-testid', 'data-analytics-id', 'data-qa', 'data-cy'];
    for (var i = 0; i < trackAttrs.length; i++) {
      var v = element.getAttribute && element.getAttribute(trackAttrs[i]);
      if (v) return this._truncate(String(v).trim().toLowerCase(), 80);
    }

    var ariaLabel = element.getAttribute && element.getAttribute('aria-label');
    if (ariaLabel) {
      var labelNorm = String(ariaLabel).trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9_-]/g, '').substring(0, 40);
      if (labelNorm) {
        return this._truncate((element.tagName || '').toLowerCase() + '[aria=' + labelNorm + ']', 80);
      }
    }

    if (element.name && typeof element.name === 'string') {
      return this._truncate('[name=' + element.name.toLowerCase() + ']', 80);
    }

    if (element.id && this._isStableId(element.id)) {
      return this._truncate('#' + element.id.toLowerCase(), 80);
    }

    var role = element.getAttribute && element.getAttribute('role');
    var tag = (element.tagName || '').toLowerCase();
    if (role) {
      return tag + '[role=' + role.toLowerCase() + ']';
    }

    var stableClass = this._dominantStableClass(element);
    if (stableClass) {
      return this._truncate(tag + '.' + stableClass, 80);
    }

    var type = element.getAttribute && element.getAttribute('type');
    if (tag === 'input' && type) {
      return tag + '[type=' + type.toLowerCase() + ']';
    }
    if (tag === 'button' && type) {
      return tag + '[type=' + type.toLowerCase() + ']';
    }

    return tag || 'unknown';
  },

  _truncate: function (str, n) {
    str = String(str || '').trim();
    return str.length > n ? str.substring(0, n) : str;
  },

  _isStableId: function (id) {
    if (!id || typeof id !== 'string') return false;
    if (id.length > 60) return false;
    if (FRAMEWORK_ID_PREFIXES.test(id)) return false;
    if (/^\d+$/.test(id)) return false;
    if (UUID_FULL.test(id)) return false;
    if (UUID_LIKE.test(id)) return false;
    if (HASH_SUFFIX.test(id)) return false;
    if (HEX_HASH.test(id)) return false;
    return true;
  },

  _isStableClass: function (c) {
    if (!c) return false;
    if (c.length > 30) return false;
    if (c.charAt(0) === '_') return false;
    if (FRAMEWORK_CLASS_PREFIX.test(c)) return false;
    if (FRAMEWORK_GENERATED_CLASS.test(c)) return false;
    if (c === 'hydrated') return false;
    if (IONIC_STATE.test(c)) return false;
    if (STATE_PREFIX.test(c)) return false;
    if (STATE_WORD.test(c)) return false;
    if (UUID_FULL.test(c)) return false;
    if (HEX_HASH.test(c)) return false;
    if (UTILITY_PREFIX.test(c)) {
      return /^btn(-[a-z]+)*$/i.test(c) || /^nav-[a-z]+/i.test(c);
    }
    var digits = (c.match(/\d/g) || []).length;
    if (digits > 0 && digits / c.length > 0.4) return false;
    if (ALPHANUM_TOKEN.test(c)) return false;
    return true;
  },

  _dominantStableClass: function (element) {
    var className = element.className;
    if (className && typeof className === 'object' && 'baseVal' in className) {
      className = className.baseVal;
    }
    if (!className || typeof className !== 'string') return null;

    var raw = className.split(/\s+/);
    var preferred = ['cta', 'submit', 'primary'];
    var stable = [];

    for (var i = 0; i < raw.length; i++) {
      var c = raw[i];
      if (this._isStableClass(c)) stable.push(c);
    }

    if (!stable.length) return null;

    for (var p = 0; p < preferred.length; p++) {
      for (var s = 0; s < stable.length; s++) {
        if (stable[s].indexOf(preferred[p]) !== -1) return stable[s];
      }
    }

    return stable[0];
  },

  /**
   * Normalize a URL into a low-cardinality form: drop query/fragment,
   * replace numeric / UUID / token path segments with placeholders.
   */
  normalizeUrl: function (url) {
    if (!url) return 'unknown';
    var raw = '';
    try {
      raw = typeof url === 'string' ? url : (url && url.url) || String(url);
    } catch (e) { return 'unknown'; }

    try {
      var parsed = new URL(raw, window.location.origin);
      var origin = parsed.origin === window.location.origin ? '' : parsed.origin;
      var path = parsed.pathname || '/';

      var segments = path.split('/').map(function (seg) {
        if (!seg) return seg;
        if (/^\d+$/.test(seg)) return ':id';
        if (UUID_FULL.test(seg)) return ':uuid';
        if (UUID_LIKE.test(seg)) return ':uuid';
        if (HEX_HASH.test(seg)) return ':hash';
        if (ALPHANUM_TOKEN.test(seg)) return ':token';
        if (/\d/.test(seg) && /[a-z]/i.test(seg) && seg.length > 12) return ':token';
        return seg;
      });

      return this._truncate(origin + segments.join('/'), 80);
    } catch (e) {
      var qIdx = raw.indexOf('?');
      if (qIdx > -1) raw = raw.substring(0, qIdx);
      var hIdx = raw.indexOf('#');
      if (hIdx > -1) raw = raw.substring(0, hIdx);
      return this._truncate(raw, 80);
    }
  }
};

module.exports = frictionCore;
