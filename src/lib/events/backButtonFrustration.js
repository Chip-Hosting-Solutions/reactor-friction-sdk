'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Back Button Frustration Event
 * Fires when user navigates back within seconds of arriving
 */
module.exports = function(settings, trigger) {
  var extensionSettings = turbine.getExtensionSettings();
  
  frictionCore.initialize(extensionSettings);
  
  frictionCore.initBackButtonFrustrationDetection({
    threshold: settings.threshold
  });
  
  frictionCore.registerEventCallback('back_button_frustration', function(eventData) {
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
