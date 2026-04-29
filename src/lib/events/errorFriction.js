'use strict';

var frictionCore = require('../sharedModules/frictionCore');

module.exports = function(settings, trigger) {
  var frictionType = settings.frictionType || 'any';
  var extensionSettings = turbine.getExtensionSettings();

  frictionCore.init(extensionSettings);
  trigger = frictionCore.wrapTrigger(trigger);

  var ignorePatterns = (extensionSettings.ignorePatterns || 'ResizeObserver loop, Script error., Loading chunk').split(',').map(function(p) {
    return p.trim();
  });

  var slowNetworkThreshold = extensionSettings.slowNetworkThreshold || 5000;
  var errorUISelectors = extensionSettings.errorUISelectors || '.error-message, .alert-danger, .alert-error, .toast-error';

  function shouldIgnoreError(message) {
    return ignorePatterns.some(function(pattern) {
      return message && message.indexOf(pattern) !== -1;
    });
  }

  function handleJsError() {
    window.addEventListener('error', function(event) {
      if (shouldIgnoreError(event.message)) return;

      var element = frictionCore.normalizeUrl(event.filename || 'inline') + ':' + (event.lineno || 0);

      if (!frictionCore.shouldSuppressEvent('js-error', element)) {
        var eventData = frictionCore.logEvent('js-error', {
          message: event.message,
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno
        });

        trigger({
          frictionType: 'js-error',
          element: element,
          detail: event.message,
          severity: frictionCore.getSeverity('js-error'),
          pageSection: 'script',
          nativeEvent: event,
          frictionEvent: eventData
        });
      }
    });

    window.addEventListener('unhandledrejection', function(event) {
      var reason = event.reason ? (event.reason.message || String(event.reason)) : 'Unknown promise rejection';

      if (shouldIgnoreError(reason)) return;

      var dedupeKey = 'promise:' + (reason || '').substring(0, 60);

      if (!frictionCore.shouldSuppressEvent('js-error', dedupeKey)) {
        var eventData = frictionCore.logEvent('js-error', {
          message: reason,
          type: 'unhandledrejection'
        });

        trigger({
          frictionType: 'js-error',
          element: 'promise',
          detail: reason,
          severity: frictionCore.getSeverity('js-error'),
          pageSection: 'script',
          nativeEvent: event,
          frictionEvent: eventData
        });
      }
    });
  }

  function handleNetworkError() {
    var originalFetch = window.fetch;
    
    window.fetch = function() {
      var startTime = Date.now();
      var url = arguments[0];
      var normalizedUrl = frictionCore.normalizeUrl(url);

      return originalFetch.apply(this, arguments)
        .then(function(response) {
          var duration = Date.now() - startTime;

          if (!response.ok) {
            var statusBucket = Math.floor(response.status / 100) + 'xx';
            var key = normalizedUrl + '|' + statusBucket;
            if (!frictionCore.shouldSuppressEvent('network-error', key)) {
              var eventData = frictionCore.logEvent('network-error', {
                url: normalizedUrl,
                status: response.status,
                duration: duration
              });

              trigger({
                frictionType: 'network-error',
                element: normalizedUrl,
                detail: 'HTTP ' + statusBucket,
                severity: frictionCore.getSeverity('network-error'),
                pageSection: 'network',
                frictionEvent: eventData
              });
            }
          } else if (duration > slowNetworkThreshold) {
            if (!frictionCore.shouldSuppressEvent('network-error', normalizedUrl + '|slow')) {
              var slowEventData = frictionCore.logEvent('network-error', {
                url: normalizedUrl,
                duration: duration,
                type: 'slow'
              });

              trigger({
                frictionType: 'network-error',
                element: normalizedUrl,
                detail: 'Slow request',
                severity: 'medium',
                pageSection: 'network',
                frictionEvent: slowEventData
              });
            }
          }

          return response;
        })
        .catch(function(error) {
          if (!frictionCore.shouldSuppressEvent('network-error', normalizedUrl + '|fail')) {
            var eventData = frictionCore.logEvent('network-error', {
              url: normalizedUrl,
              error: error.message
            });

            trigger({
              frictionType: 'network-error',
              element: normalizedUrl,
              detail: error.message,
              severity: frictionCore.getSeverity('network-error'),
              pageSection: 'network',
              frictionEvent: eventData
            });
          }
          throw error;
        });
    };
  }

  function handleErrorDisplayed() {
    var selectorList = errorUISelectors.split(',').map(function(s) { return s.trim(); }).filter(function(s) { return s; });

    function checkAndTriggerError(node) {
      if (!node || node.nodeType !== 1) return;

      var errorText = (node.textContent || '').trim().substring(0, 100);
      if (!errorText) return;

      var element = frictionCore.getStableSelector(node);
      var dedupeKey = element + '|' + errorText.substring(0, 30).toLowerCase();

      if (frictionCore.shouldSuppressEvent('error-displayed', dedupeKey)) return;

      var eventData = frictionCore.logEvent('error-displayed', {
        element: element,
        text: errorText
      });

      trigger({
        frictionType: 'error-displayed',
        element: element,
        detail: errorText,
        severity: frictionCore.getSeverity('error-displayed'),
        pageSection: frictionCore.getPageSection(node),
        frictionEvent: eventData
      });
    }

    var observer = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        mutation.addedNodes.forEach(function(node) {
          if (node.nodeType !== 1) return;
          
          selectorList.forEach(function(selector) {
            try {
              if (node.matches && node.matches(selector)) {
                checkAndTriggerError(node);
              }
              if (node.querySelectorAll) {
                var errorElements = node.querySelectorAll(selector);
                errorElements.forEach(function(el) {
                  checkAndTriggerError(el);
                });
              }
            } catch (e) {}
          });
        });
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  if (frictionType === 'any' || frictionType === 'js-error') {
    handleJsError();
  }

  if (frictionType === 'any' || frictionType === 'network-error') {
    handleNetworkError();
  }

  if (frictionType === 'any' || frictionType === 'error-displayed') {
    handleErrorDisplayed();
  }
};
