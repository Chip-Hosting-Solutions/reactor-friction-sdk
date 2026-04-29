'use strict';

var frictionCore = require('../sharedModules/frictionCore');

/**
 * Initialize Friction Tracking Action
 * Call this to initialize the friction core with extension settings
 */
module.exports = function(settings) {
  var extensionSettings = turbine.getExtensionSettings();
  
  frictionCore.init(extensionSettings);
  
  turbine.logger.log('Friction tracking initialized');
};
