'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Scroll Without Action Event
 * Fires when user scrolls deep but doesn't engage with any CTA
 */
module.exports = function(settings, trigger) {
  var extensionSettings = turbine.getExtensionSettings();
  
  frictionCore.initialize(extensionSettings);
  
  frictionCore.initScrollWithoutActionDetection({
    scrollDepth: settings.scrollDepth,
    ctaSelectors: settings.ctaSelectors
  });
  
  frictionCore.registerEventCallback('scroll_without_action', function(eventData) {
    trigger({
      element: document,
      nativeEvent: null,
      frictionType: eventData.frictionType,
      frictionElement: eventData.frictionElement,
      frictionDetail: eventData.frictionDetail,
      frictionPageSection: eventData.frictionPageSection,
      frictionSeverity: eventData.frictionSeverity,
      frictionEventNumber: eventData.frictionEventNumber
    });
  });
};
