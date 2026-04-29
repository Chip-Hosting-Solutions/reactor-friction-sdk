'use strict';

var frictionCore = require('../sharedModules/frictionCore');

module.exports = function(settings, trigger) {
  var frictionType = settings.frictionType || 'any';
  var extensionSettings = turbine.getExtensionSettings();

  frictionCore.init(extensionSettings);
  trigger = frictionCore.wrapTrigger(trigger);

  var backButtonWindow = extensionSettings.backButtonWindow || 10000;
  var scrollDepthThreshold = extensionSettings.scrollDepthThreshold || 75;

  function handleBackButtonFrustration() {
    var navigationHistory = [];
    var lastUrl = window.location.href;

    window.addEventListener('popstate', function() {
      var now = Date.now();
      navigationHistory.push(now);

      navigationHistory = navigationHistory.filter(function(time) {
        return now - time < backButtonWindow;
      });

      if (navigationHistory.length >= 2 && !frictionCore.shouldSuppressEvent('back-button-frustration', 'navigation')) {
        var eventData = frictionCore.logEvent('back-button-frustration', {
          backCount: navigationHistory.length,
          fromUrl: frictionCore.normalizeUrl(lastUrl),
          toUrl: frictionCore.normalizeUrl(window.location.href)
        });

        trigger({
          frictionType: 'back-button-frustration',
          element: 'navigation',
          detail: 'Back button pressed ' + navigationHistory.length + ' times rapidly',
          severity: frictionCore.getSeverity('back-button-frustration'),
          pageSection: 'navigation',
          frictionEvent: eventData
        });
      }

      lastUrl = window.location.href;
    });
  }

  function handleScrollWithoutAction() {
    var maxScrollDepth = 0;
    var hasInteracted = false;
    var ctaSelectors = 'a[href]:not([href^="#"]), button[type="submit"], .cta, .btn-primary, [role="button"]';

    document.addEventListener('scroll', frictionCore.throttle(function() {
      var scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
      var currentDepth = Math.round((window.scrollY / scrollHeight) * 100);
      maxScrollDepth = Math.max(maxScrollDepth, currentDepth);
    }, 100));

    document.addEventListener('click', function(event) {
      if (event.target.closest(ctaSelectors)) {
        hasInteracted = true;
      }
    });

    window.addEventListener('beforeunload', function() {
      if (maxScrollDepth >= scrollDepthThreshold && !hasInteracted) {
        var pagePath = frictionCore.normalizeUrl(window.location.href);
        if (!frictionCore.shouldSuppressEvent('scroll-without-action', pagePath)) {
          var bucket = Math.floor(maxScrollDepth / 10) * 10;
          var eventData = frictionCore.logEvent('scroll-without-action', {
            scrollDepth: bucket,
            threshold: scrollDepthThreshold
          });

          trigger({
            frictionType: 'scroll-without-action',
            element: pagePath,
            detail: 'Scrolled ' + bucket + '%+ without CTA interaction',
            severity: frictionCore.getSeverity('scroll-without-action'),
            pageSection: 'content',
            frictionEvent: eventData
          });
        }
      }
    });
  }

  function handleSlowInteraction() {
    if (typeof PerformanceObserver === 'undefined') return;

    var longTaskThreshold = extensionSettings.longTaskThreshold || 500;
    var inpThreshold = extensionSettings.inpThreshold || 300;

    function bucketDuration(d) {
      if (d < 500) return '<500ms';
      if (d < 1000) return '500-1000ms';
      if (d < 2000) return '1-2s';
      if (d < 5000) return '2-5s';
      return '5s+';
    }

    try {
      var longTaskObserver = new PerformanceObserver(function(list) {
        list.getEntries().forEach(function(entry) {
          if (entry.duration <= longTaskThreshold) return;
          var bucket = bucketDuration(entry.duration);
          var pagePath = frictionCore.normalizeUrl(window.location.href);

          if (frictionCore.shouldSuppressEvent('slow-interaction', 'long-task|' + pagePath + '|' + bucket)) return;

          var eventData = frictionCore.logEvent('slow-interaction', {
            duration: entry.duration,
            bucket: bucket,
            type: 'long-task'
          });

          trigger({
            frictionType: 'slow-interaction',
            element: 'main-thread',
            detail: 'Long task: ' + bucket,
            severity: entry.duration > 1000 ? 'high' : 'medium',
            pageSection: 'performance',
            frictionEvent: eventData
          });
        });
      });

      longTaskObserver.observe({ entryTypes: ['longtask'] });
    } catch (e) { /* not supported */ }

    try {
      var eventTimingObserver = new PerformanceObserver(function(list) {
        list.getEntries().forEach(function(entry) {
          var inp = entry.processingEnd - entry.startTime;
          if (inp <= inpThreshold) return;

          var elementSelector = entry.target ? frictionCore.getStableSelector(entry.target) : 'unknown';
          var bucket = bucketDuration(inp);

          if (frictionCore.shouldSuppressEvent('slow-interaction', 'inp|' + elementSelector + '|' + bucket)) return;

          var eventData = frictionCore.logEvent('slow-interaction', {
            duration: inp,
            bucket: bucket,
            type: 'inp',
            eventType: entry.name
          });

          trigger({
            frictionType: 'slow-interaction',
            element: elementSelector,
            detail: 'Slow ' + entry.name + ': ' + bucket,
            severity: inp > 500 ? 'high' : 'medium',
            pageSection: 'performance',
            frictionEvent: eventData
          });
        });
      });

      eventTimingObserver.observe({ entryTypes: ['event'] });
    } catch (e) { /* not supported */ }
  }

  if (frictionType === 'any' || frictionType === 'back-button-frustration') {
    handleBackButtonFrustration();
  }

  if (frictionType === 'any' || frictionType === 'scroll-without-action') {
    handleScrollWithoutAction();
  }

  if (frictionType === 'any' || frictionType === 'slow-interaction') {
    handleSlowInteraction();
  }
};
