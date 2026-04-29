'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Any Friction Event
 * Fires for any friction event (optionally filtered by type or severity)
 */
module.exports = function(settings, trigger) {
  var extensionSettings = turbine.getExtensionSettings();
  
  frictionCore.initialize(extensionSettings);
  
  // Initialize all detectors
  frictionCore.initRageClickDetection();
  frictionCore.initDeadClickDetection();
  frictionCore.initJSErrorDetection();
  frictionCore.initFormAbandonmentDetection();
  frictionCore.initSlowInteractionDetection();
  frictionCore.initBackButtonFrustrationDetection();
  frictionCore.initScrollWithoutActionDetection();
  frictionCore.initInputRetryDetection();
  frictionCore.initNetworkMonitoring();
  frictionCore.initErrorUIDetection();
  frictionCore.initValidationErrorDetection();
  frictionCore.initResourceErrorDetection();
  
  // Parse friction types filter
  var frictionTypes = settings.frictionTypes || [];
  if (typeof frictionTypes === 'string') {
    frictionTypes = frictionTypes.split(',').map(function(s) { return s.trim(); });
  }
  
  // Register callback for all events
  frictionCore.registerEventCallback('any', function(eventData) {
    // Filter by type if specified
    if (frictionTypes.length > 0 && frictionTypes.indexOf(eventData.frictionType) === -1) {
      return;
    }
    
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
  }, {
    minSeverity: settings.minSeverity
  });
};
