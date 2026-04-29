'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Slow Interaction Event
 * Fires on long tasks and poor INP scores
 */
module.exports = function(settings, trigger) {
  var extensionSettings = turbine.getExtensionSettings();
  
  frictionCore.initialize(extensionSettings);
  
  frictionCore.initSlowInteractionDetection({
    longTaskThreshold: settings.longTaskThreshold,
    inpThreshold: settings.inpThreshold
  });
  
  frictionCore.registerEventCallback('slow_interaction', function(eventData) {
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
