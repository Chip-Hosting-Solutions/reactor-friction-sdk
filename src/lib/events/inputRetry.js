'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Input Retry Event
 * Fires when user clears and re-enters a form field
 */
module.exports = function(settings, trigger) {
  var extensionSettings = turbine.getExtensionSettings();
  
  frictionCore.initialize(extensionSettings);
  
  frictionCore.initInputRetryDetection({
    minCharsBeforeClear: settings.minCharsBeforeClear
  });
  
  frictionCore.registerEventCallback('input_retry', function(eventData) {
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
