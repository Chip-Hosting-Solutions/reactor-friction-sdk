'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Rage Click Event
 * Fires when user clicks/taps same element multiple times rapidly
 */
module.exports = function(settings, trigger) {
  var extensionSettings = turbine.getExtensionSettings();
  
  // Initialize core if not already done
  frictionCore.initialize(extensionSettings);
  
  // Initialize the detector
  frictionCore.initRageClickDetection({
    threshold: settings.threshold,
    window: settings.window
  });
  
  // Register callback to trigger the rule
  frictionCore.registerEventCallback('rage_click', function(eventData) {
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
