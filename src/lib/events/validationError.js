'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Validation Error Event
 * Fires on form validation failures (native HTML5 and class-based)
 */
module.exports = function(settings, trigger) {
  var extensionSettings = turbine.getExtensionSettings();
  
  frictionCore.initialize(extensionSettings);
  
  frictionCore.initValidationErrorDetection({
    includeNativeValidation: settings.includeNativeValidation,
    includeClassBasedValidation: settings.includeClassBasedValidation
  });
  
  frictionCore.registerEventCallback('validation_error', function(eventData) {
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
