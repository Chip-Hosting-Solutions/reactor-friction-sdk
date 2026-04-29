'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * JavaScript Error Event
 * Fires on uncaught exceptions and unhandled promise rejections
 */
module.exports = function(settings, trigger) {
  var extensionSettings = turbine.getExtensionSettings();
  
  frictionCore.initialize(extensionSettings);
  
  var ignorePatterns = settings.ignorePatterns ? 
    settings.ignorePatterns.split(',').map(function(s) { return s.trim(); }) : 
    undefined;
  
  frictionCore.initJSErrorDetection({
    includePromiseRejections: settings.includePromiseRejections,
    ignorePatterns: ignorePatterns
  });
  
  frictionCore.registerEventCallback('js_error', function(eventData) {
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
