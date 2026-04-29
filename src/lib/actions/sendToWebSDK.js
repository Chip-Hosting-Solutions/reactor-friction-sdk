'use strict';

/**
 * Send Friction Event via Adobe Experience Platform Web SDK (alloy).
 *
 * Two payload modes:
 *   - "analytics" (default): maps to _experience.analytics.* so the Edge Network
 *     forwards to Adobe Analytics (existing eVars/events/props keep working).
 *   - "xdm": writes to a custom XDM field group at the configured path. Use this
 *     if you have a custom schema for friction events.
 */

module.exports = function (settings, event) {
  var extensionSettings = turbine.getExtensionSettings();
  var frictionData = (event && (event.frictionEvent || event)) || {};

  var frictionType = frictionData.frictionType || (event && event.frictionType) || '';
  var frictionElement = frictionData.element || (event && event.element) || '';
  var frictionDetail = frictionData.detail || (event && event.detail) || '';
  var frictionSeverity = frictionData.severity || (event && event.severity) || '';
  var frictionSection = frictionData.pageSection || (event && event.pageSection) || '';
  var frictionPlatform = frictionData.platform || 'web';

  if (!frictionType) {
    turbine.logger.warn('[Friction WebSDK] No friction type on event; skipping send.');
    return;
  }

  var alloyName = settings.alloyInstanceName || extensionSettings.alloyInstanceName || 'alloy';
  var alloy = window[alloyName];
  if (typeof alloy !== 'function') {
    if (!settings._retryCount) settings._retryCount = 0;
    if (settings._retryCount < 3) {
      settings._retryCount++;
      turbine.logger.log('[Friction WebSDK] alloy("' + alloyName + '") not ready, retrying (' + settings._retryCount + '/3).');
      setTimeout(function () { module.exports(settings, event); }, 500);
      return;
    }
    turbine.logger.warn('[Friction WebSDK] alloy("' + alloyName + '") not found after retries. Make sure the Adobe Experience Platform Web SDK extension is configured.');
    return;
  }

  var mode = settings.payloadMode || extensionSettings.payloadMode || 'analytics';
  var eventNumber = String(settings.eventNumber || extensionSettings.analyticsEventNumber || '1');
  var eVarStart = parseInt(settings.eVarNumber || extensionSettings.analyticsEvarStart || '1', 10);
  var propNumber = parseInt(settings.propNumber || extensionSettings.analyticsPropNumber || '1', 10);

  var propValue = frictionType + '|' + frictionElement;
  if (propValue.length > 100) {
    var maxElement = 100 - frictionType.length - 1;
    propValue = frictionType + '|' + frictionElement.substring(0, maxElement);
  }

  var xdm = {
    eventType: 'web.webinteraction.friction',
    web: {
      webInteraction: {
        name: 'Friction: ' + frictionType,
        type: 'other',
        linkClicks: { value: 1 }
      }
    }
  };

  if (mode === 'analytics') {
    xdm._experience = {
      analytics: {
        events: makeEventBlock(eventNumber),
        customDimensions: {
          eVars: makeEvarBlock(eVarStart, [
            frictionType,
            frictionElement,
            frictionDetail,
            frictionSection,
            frictionSeverity
          ]),
          props: makePropBlock(propNumber, propValue)
        }
      }
    };
  } else if (mode === 'xdm') {
    var xdmPath = (settings.xdmPath || extensionSettings.xdmPath || '_friction').split('.');
    setNestedValue(xdm, xdmPath, {
      type: frictionType,
      element: frictionElement,
      detail: frictionDetail,
      severity: frictionSeverity,
      section: frictionSection,
      platform: frictionPlatform,
      timestamp: new Date().toISOString()
    });
  }

  var data = {
    friction: {
      type: frictionType,
      element: frictionElement,
      detail: frictionDetail,
      severity: frictionSeverity,
      section: frictionSection,
      platform: frictionPlatform
    }
  };

  turbine.logger.log('[Friction WebSDK] sending', { type: frictionType, element: frictionElement, mode: mode });

  try {
    var sendPromise = alloy('sendEvent', {
      xdm: xdm,
      data: data,
      type: 'friction'
    });
    if (sendPromise && typeof sendPromise.catch === 'function') {
      sendPromise.catch(function (err) {
        turbine.logger.warn('[Friction WebSDK] sendEvent rejected:', err && err.message ? err.message : err);
      });
    }
  } catch (e) {
    turbine.logger.warn('[Friction WebSDK] sendEvent threw:', e && e.message ? e.message : e);
  }
};

function makeEventBlock(eventNumber) {
  var key = 'event' + eventNumber;
  var out = {};
  out[key] = { value: 1 };
  return out;
}

function makeEvarBlock(start, values) {
  var out = {};
  for (var i = 0; i < values.length; i++) {
    if (values[i] != null && values[i] !== '') {
      out['eVar' + (start + i)] = String(values[i]);
    }
  }
  return out;
}

function makePropBlock(propNumber, value) {
  var out = {};
  if (value != null && value !== '') {
    out['prop' + propNumber] = String(value);
  }
  return out;
}

function setNestedValue(obj, pathArr, value) {
  var node = obj;
  for (var i = 0; i < pathArr.length - 1; i++) {
    var key = pathArr[i];
    if (!node[key] || typeof node[key] !== 'object') node[key] = {};
    node = node[key];
  }
  node[pathArr[pathArr.length - 1]] = value;
}
