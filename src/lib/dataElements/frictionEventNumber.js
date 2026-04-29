'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Friction Event Number Data Element
 * Returns the event number from the last friction event
 */
module.exports = function(settings) {
  var lastEvent = frictionCore.getLastFrictionEvent();
  return lastEvent ? lastEvent.frictionEventNumber : '';
};
