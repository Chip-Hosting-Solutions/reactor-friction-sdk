'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Network Error Event
 * Fires on failed or slow network requests (passive monitoring)
 */
module.exports = function(settings, trigger) {
  var extensionSettings = turbine.getExtensionSettings();
  
  frictionCore.initialize(extensionSettings);
  
  frictionCore.initNetworkMonitoring({
    includeSlowRequests: settings.includeSlowRequests,
    slowThreshold: settings.slowThreshold
  });
  
  // Register for both network_error and slow_network
  frictionCore.registerEventCallback('network_error', function(eventData) {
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
  
  if (settings.includeSlowRequests !== false) {
    frictionCore.registerEventCallback('slow_network', function(eventData) {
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
  }
};
