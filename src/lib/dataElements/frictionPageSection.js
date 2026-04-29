'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Friction Page Section Data Element
 * Returns the page section from the last friction event
 */
module.exports = function(settings) {
  var lastEvent = frictionCore.getLastFrictionEvent();
  return lastEvent ? lastEvent.frictionPageSection : '';
};
