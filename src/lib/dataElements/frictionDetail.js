'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Friction Detail Data Element
 * Returns the detail message from the last friction event
 */
module.exports = function(settings) {
  var lastEvent = frictionCore.getLastFrictionEvent();
  return lastEvent ? lastEvent.frictionDetail : '';
};
