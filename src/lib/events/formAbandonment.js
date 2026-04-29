'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Form Abandonment Event
 * Fires when user starts a form but navigates away without submitting
 */
module.exports = function(settings, trigger) {
  var extensionSettings = turbine.getExtensionSettings();
  
  frictionCore.initialize(extensionSettings);
  
  frictionCore.initFormAbandonmentDetection({
    minFieldsTouched: settings.minFieldsTouched
  });
  
  frictionCore.registerEventCallback('form_abandonment', function(eventData) {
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
