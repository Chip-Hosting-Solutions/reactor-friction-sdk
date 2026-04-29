'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Dead Click Event
 * Fires when user clicks on something that looks clickable but isn't interactive
 */
module.exports = function(settings, trigger) {
  var extensionSettings = turbine.getExtensionSettings();
  
  frictionCore.initialize(extensionSettings);
  
  frictionCore.initDeadClickDetection({
    includeTouchEvents: settings.includeTouchEvents
  });
  
  frictionCore.registerEventCallback('dead_click', function(eventData) {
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
