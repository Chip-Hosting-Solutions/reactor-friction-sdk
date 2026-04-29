'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Friction Element Data Element
 * Returns the element identifier from the last friction event
 */
module.exports = function(settings) {
  var lastEvent = frictionCore.getLastFrictionEvent();
  return lastEvent ? lastEvent.frictionElement : '';
};
