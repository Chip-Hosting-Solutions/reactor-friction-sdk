'use strict';

var frictionCore = require('../sharedModules/frictionCore');

module.exports = function (settings, trigger) {
  var frictionType = settings.frictionType || 'any';
  var extensionSettings = turbine.getExtensionSettings();

  frictionCore.init(extensionSettings);
  trigger = frictionCore.wrapTrigger(trigger);

  var rageClickThreshold = extensionSettings.rageClickThreshold || 3;
  var rageClickWindow = extensionSettings.rageClickWindow || 2000;
  var ctaSelectors = (extensionSettings.ctaSelectors || '.btn-primary, .btn__primary, .btn__secondary')
    .split(',').map(function (s) { return s.trim(); }).filter(function (s) { return s; });
  var deadClickIgnoreSelectors = (extensionSettings.deadClickIgnoreSelectors || '')
    .split(',').map(function (s) { return s.trim(); }).filter(function (s) { return s; });
  var clickTracker = {};
  var recentRageClickSelectors = {};

  function getEventComposedPath(event) {
    if (!event) return [];
    try {
      if (typeof event.composedPath === 'function') {
        var path = event.composedPath();
        return Array.isArray(path) ? path : [];
      }
    } catch (e) { /* ignore */ }
    return [];
  }

  function getMeaningfulEventTarget(event) {
    var target = event && event.target;
    var path = getEventComposedPath(event);
    if (!path.length) return target;

    for (var i = 0; i < path.length; i++) {
      var node = path[i];
      if (!node) continue;
      if (node.nodeType && node.nodeType !== 1) continue;
      if (!node.tagName) continue;
      var tagName = node.tagName.toUpperCase();
      if (tagName === 'HTML' || tagName === 'BODY') continue;
      return node;
    }
    return target;
  }

  function isCTAElement(element) {
    if (!element || !ctaSelectors.length) return false;
    for (var i = 0; i < ctaSelectors.length; i++) {
      try {
        if (element.matches && element.matches(ctaSelectors[i])) return true;
        if (element.closest && element.closest(ctaSelectors[i])) return true;
      } catch (e) { /* invalid selector */ }
    }
    return false;
  }

  function isInteractiveElement(element) {
    if (!element) return false;
    var tagName = element.tagName ? element.tagName.toUpperCase() : '';
    if (tagName === 'A' || tagName === 'BUTTON' || tagName === 'INPUT' ||
        tagName === 'SELECT' || tagName === 'TEXTAREA' || tagName === 'ION-BUTTON' ||
        tagName === 'ION-INPUT' || tagName === 'ION-SELECT' || tagName === 'ION-CHECKBOX' ||
        tagName === 'ION-RADIO' || tagName === 'ION-TOGGLE' || tagName === 'ION-SEARCHBAR') {
      return true;
    }
    if (element.closest && (element.closest('a') || element.closest('button') ||
        element.closest('ion-button') || element.closest('ion-item[button]'))) {
      return true;
    }
    if (element.onclick || (element.hasAttribute && element.hasAttribute('onclick'))) {
      return true;
    }
    try {
      if (window.getComputedStyle(element).cursor === 'pointer') return true;
    } catch (e) { /* element detached */ }
    return false;
  }

  function isInSwiperCarousel(element) {
    if (!element) return false;
    try {
      return !!(element.closest && (element.closest('.swiper') || element.closest('.swiper-slide') ||
        element.closest('swiper-container') || element.closest('swiper-slide')));
    } catch (e) {
      return false;
    }
  }

  function isInDeadClickIgnoreArea(element) {
    if (!element || !deadClickIgnoreSelectors.length) return false;
    for (var i = 0; i < deadClickIgnoreSelectors.length; i++) {
      var selector = deadClickIgnoreSelectors[i];
      try {
        if (element.matches && element.matches(selector)) return true;
        if (element.closest && element.closest(selector)) return true;
      } catch (e) { /* invalid */ }
    }
    return false;
  }

  function pathHasDeadClickIgnoreArea(event) {
    if (!deadClickIgnoreSelectors.length) return false;
    var path = getEventComposedPath(event);
    if (!path.length) return false;
    for (var i = 0; i < path.length; i++) {
      var node = path[i];
      if (!node || (node.nodeType && node.nodeType !== 1)) continue;
      if (isInDeadClickIgnoreArea(node)) return true;
    }
    return false;
  }

  function pathHasInteractiveElement(event) {
    var path = getEventComposedPath(event);
    if (!path.length) return false;
    for (var i = 0; i < path.length; i++) {
      var node = path[i];
      if (!node || (node.nodeType && node.nodeType !== 1)) continue;
      if (isInteractiveElement(node)) return true;
    }
    return false;
  }

  function handleRageClick(event) {
    var target = getMeaningfulEventTarget(event);
    var selector = frictionCore.getStableSelector(target);
    var now = Date.now();
    var isCTA = isCTAElement(target);

    if (isInDeadClickIgnoreArea(target) || pathHasDeadClickIgnoreArea(event)) return;

    if (!clickTracker[selector]) {
      clickTracker[selector] = { clicks: [], element: target, isCTA: isCTA };
    }

    clickTracker[selector].clicks = clickTracker[selector].clicks.filter(function (time) {
      return now - time < rageClickWindow;
    });
    clickTracker[selector].clicks.push(now);

    if (clickTracker[selector].clicks.length >= rageClickThreshold) {
      if (!frictionCore.shouldSuppressEvent('rage-click', selector)) {
        var severity = isCTA ? 'high' : frictionCore.getSeverity('rage-click');
        var eventData = frictionCore.logEvent('rage-click', {
          element: selector,
          clickCount: clickTracker[selector].clicks.length,
          timeWindow: rageClickWindow,
          isCTA: isCTA
        });

        trigger({
          frictionType: 'rage-click',
          element: selector,
          detail: 'Rage click: ' + clickTracker[selector].clicks.length + ' clicks' + (isCTA ? ' on CTA' : ''),
          severity: severity,
          pageSection: frictionCore.getPageSection(target),
          nativeEvent: event,
          frictionEvent: eventData
        });

        recentRageClickSelectors[selector] = Date.now();
      }
      clickTracker[selector].clicks = [];
    }
  }

  var windowFocused = true;
  var lastFocusTime = Date.now();

  window.addEventListener('focus', function () {
    windowFocused = true;
    lastFocusTime = Date.now();
  });
  window.addEventListener('blur', function () { windowFocused = false; });

  function handleDeadClick(event) {
    if (!windowFocused) return;
    if (Date.now() - lastFocusTime < 500) return;

    var selection = window.getSelection();
    if (selection && selection.toString().length > 0) return;

    var target = getMeaningfulEventTarget(event);
    var selector = frictionCore.getStableSelector(target);

    if (recentRageClickSelectors[selector] && (Date.now() - recentRageClickSelectors[selector] < 1000)) {
      return;
    }

    var targetTagName = target && target.tagName ? target.tagName.toUpperCase() : '';
    if (targetTagName === 'HTML' || targetTagName === 'BODY') return;

    if (isInSwiperCarousel(target)) return;
    if (isInDeadClickIgnoreArea(target) || pathHasDeadClickIgnoreArea(event)) return;
    if (isInteractiveElement(target) || pathHasInteractiveElement(event)) return;

    if (targetTagName === 'P' || targetTagName === 'SPAN' || targetTagName === 'H1' || targetTagName === 'H2' ||
        targetTagName === 'H3' || targetTagName === 'H4' || targetTagName === 'H5' || targetTagName === 'H6' ||
        targetTagName === 'LI' || targetTagName === 'TD' || targetTagName === 'TH' || targetTagName === 'LABEL' ||
        targetTagName === 'ION-LABEL' || targetTagName === 'ION-TEXT' || targetTagName === 'ION-NOTE' ||
        targetTagName === 'ION-CARD-TITLE' || targetTagName === 'ION-CARD-SUBTITLE') {
      return;
    }

    if (!frictionCore.shouldSuppressEvent('dead-click', selector)) {
      var eventData = frictionCore.logEvent('dead-click', {
        element: selector,
        tagName: target.tagName
      });

      trigger({
        frictionType: 'dead-click',
        element: selector,
        detail: 'Dead click on non-interactive element',
        severity: frictionCore.getSeverity('dead-click'),
        pageSection: frictionCore.getPageSection(target),
        nativeEvent: event,
        frictionEvent: eventData
      });
    }
  }

  if (frictionType === 'any' || frictionType === 'rage-click') {
    document.addEventListener('click', handleRageClick, true);
  }
  if (frictionType === 'any' || frictionType === 'dead-click') {
    document.addEventListener('click', handleDeadClick, true);
  }
};
