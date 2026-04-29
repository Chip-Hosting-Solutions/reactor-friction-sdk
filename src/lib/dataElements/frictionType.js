'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Friction Type Data Element
 * Returns the friction type from the last friction event
 */
module.exports = function(settings) {
  var lastEvent = frictionCore.getLastFrictionEvent();
  return lastEvent ? lastEvent.frictionType : '';
};
