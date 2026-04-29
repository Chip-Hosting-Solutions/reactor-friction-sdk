'use strict';

var frictionCore = require('../sharedModules/frictionCore');

module.exports = function(settings, trigger) {
  var frictionType = settings.frictionType || 'any';
  var extensionSettings = turbine.getExtensionSettings();

  frictionCore.init(extensionSettings);
  trigger = frictionCore.wrapTrigger(trigger);

  var formState = {};
  var inputHistory = {};

  function getFormKey(form) {
    if (form.id && frictionCore._isStableId(form.id)) return '#' + form.id.toLowerCase();
    if (form.getAttribute && form.getAttribute('name')) return '[name=' + form.getAttribute('name').toLowerCase() + ']';
    var stable = frictionCore.getStableSelector(form);
    return stable || 'form';
  }

  function handleFormAbandonment() {
    document.querySelectorAll('form').forEach(function(form) {
      var formKey = getFormKey(form);
      formState[formKey] = { touched: 0, submitted: false };

      form.addEventListener('input', function() {
        formState[formKey].touched++;
      });

      form.addEventListener('submit', function() {
        formState[formKey].submitted = true;
      });
    });

    window.addEventListener('beforeunload', function() {
      Object.keys(formState).forEach(function(formKey) {
        var state = formState[formKey];
        if (state.touched > 0 && !state.submitted) {
          if (!frictionCore.shouldSuppressEvent('form-abandonment', formKey)) {
            var eventData = frictionCore.logEvent('form-abandonment', {
              formId: formKey,
              fieldsTouched: state.touched
            });

            trigger({
              frictionType: 'form-abandonment',
              element: formKey,
              detail: 'Form abandoned after touching ' + state.touched + ' fields',
              severity: frictionCore.getSeverity('form-abandonment'),
              pageSection: 'form',
              frictionEvent: eventData
            });
          }
        }
      });
    });
  }

  function handleInputRetry() {
    document.addEventListener('input', function(event) {
      var target = event.target;
      if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') return;

      var selector = frictionCore.getStableSelector(target);
      var currentValue = target.value;

      if (!inputHistory[selector]) {
        inputHistory[selector] = { lastValue: '', clearCount: 0 };
      }

      var history = inputHistory[selector];

      if (history.lastValue.length >= 5 && currentValue.length === 0) {
        history.clearCount++;

        if (history.clearCount >= 1 && !frictionCore.shouldSuppressEvent('input-retry', selector)) {
          var eventData = frictionCore.logEvent('input-retry', {
            element: selector,
            clearedLength: history.lastValue.length
          });

          trigger({
            frictionType: 'input-retry',
            element: selector,
            detail: 'Input cleared after ' + history.lastValue.length + ' characters',
            severity: frictionCore.getSeverity('input-retry'),
            pageSection: frictionCore.getPageSection(target),
            nativeEvent: event,
            frictionEvent: eventData
          });
        }
      }

      history.lastValue = currentValue;
    });
  }

  function handleValidationError() {
    var interactedElements = {};
    var firedElements = {};

    function isElementVisible(el) {
      if (!el) return false;
      var rect = el.getBoundingClientRect();
      var style = window.getComputedStyle(el);
      return rect.width > 0 && 
             rect.height > 0 && 
             style.visibility !== 'hidden' && 
             style.display !== 'none' &&
             style.opacity !== '0';
    }

    function isFormElement(el) {
      if (!el || !el.tagName) return false;
      var tag = el.tagName.toLowerCase();
      return tag === 'input' || tag === 'select' || tag === 'textarea' ||
             tag === 'ion-input' || tag === 'ion-select' || tag === 'ion-textarea' ||
             tag === 'ion-checkbox' || tag === 'ion-radio' || tag === 'ion-toggle' ||
             tag === 'ion-datetime' || tag === 'ion-searchbar';
    }

    document.addEventListener('focus', function(event) {
      var target = event.target;
      if (isFormElement(target)) {
        var selector = frictionCore.getStableSelector(target);
        interactedElements[selector] = true;
      }
    }, true);

    document.addEventListener('invalid', function(event) {
      var target = event.target;
      var selector = frictionCore.getStableSelector(target);

      if (!isElementVisible(target)) return;

      if (!frictionCore.shouldSuppressEvent('validation-error', selector)) {
        var eventData = frictionCore.logEvent('validation-error', {
          element: selector,
          message: target.validationMessage
        });

        trigger({
          frictionType: 'validation-error',
          element: selector,
          detail: target.validationMessage || 'Validation failed',
          severity: frictionCore.getSeverity('validation-error'),
          pageSection: frictionCore.getPageSection(target),
          nativeEvent: event,
          frictionEvent: eventData
        });
      }
    }, true);

    var observer = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
          var target = mutation.target;
          
          if (!isFormElement(target)) return;
          if (!isElementVisible(target)) return;

          var selector = frictionCore.getStableSelector(target);

          if (!interactedElements[selector]) return;
          if (firedElements[selector]) return;
          
          var classList = target.className || '';
          var oldClasses = mutation.oldValue || '';
          
          var errorPatterns = [
            'ng-invalid',
            'is-invalid', 
            'has-error',
            'be-error',
            'ion-invalid',
            'ion-touched'
          ];
          
          function hasErrorClass(classString) {
            for (var i = 0; i < errorPatterns.length; i++) {
              if (classString.indexOf(errorPatterns[i]) !== -1) return true;
            }
            if (classString.match(/\berror\b/)) return true;
            return false;
          }
          
          var hadError = hasErrorClass(oldClasses);
          var hasError = hasErrorClass(classList);
          
          if (hasError && !hadError) {
            firedElements[selector] = true;

            if (!frictionCore.shouldSuppressEvent('validation-error', selector)) {
              var eventData = frictionCore.logEvent('validation-error', {
                element: selector,
                type: 'class-based'
              });

              trigger({
                frictionType: 'validation-error',
                element: selector,
                detail: 'Class-based validation error',
                severity: frictionCore.getSeverity('validation-error'),
                pageSection: frictionCore.getPageSection(target),
                frictionEvent: eventData
              });
            }

            setTimeout(function() {
              firedElements[selector] = false;
            }, 2000);
          }
        }
      });
    });

    observer.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ['class'],
      attributeOldValue: true
    });
  }

  if (frictionType === 'any' || frictionType === 'form-abandonment') {
    handleFormAbandonment();
  }

  if (frictionType === 'any' || frictionType === 'input-retry') {
    handleInputRetry();
  }

  if (frictionType === 'any' || frictionType === 'validation-error') {
    handleValidationError();
  }
};
