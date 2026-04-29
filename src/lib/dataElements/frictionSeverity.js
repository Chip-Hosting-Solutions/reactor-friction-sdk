'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Friction Severity Data Element
 * Returns the severity from the last friction event
 */
module.exports = function(settings) {
  var lastEvent = frictionCore.getLastFrictionEvent();
  return lastEvent ? lastEvent.frictionSeverity : '';
};
