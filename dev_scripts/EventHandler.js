'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.EventHandler = function()   {
    var enabled = false;
    var onEventCallbacks = {};

    var scope = this;

    scope.eventHandler_setEnabledInternal = function(isEnabled)   {
        enabled = isEnabled;
    }

    scope.eventHandler_getEnabledInternal = function()  {
        return enabled;
    }

    scope.eventHandler_addOnEventInternal = function(event, callbackFun, callBackID) {
        if (event == undefined || event == null || event == '' || callbackFun == undefined || callbackFun == null)
            return;

        if (onEventCallbacks[event] == undefined || onEventCallbacks[event] == null)
        {
            onEventCallbacks[event] = [];
        }

        onEventCallbacks[event].push({callbackFun: callbackFun, callBackID:callBackID});
    }

    scope.eventHandler_removeOnEventInternal = function(callbackFun) {
        if (callbackFun == null || callbackFun == undefined)    {
            console.error('Unable to remove callback function');
        }

        for (var event in onEventCallbacks)    {
            var callbacks = onEventCallbacks[event];
            var count = callbacks.length;
            var itemsToRemove = [];
            for (var i = 0; i < count; i++) {
                var currCallback = callbacks[i];
                if (currCallback.callbackFun == callbackFun)    {
                    itemsToRemove.push(i);
                }
            }

            count = itemsToRemove.length;
            for (var i = 0; i < count; i++) {
                callbacks.splice(itemsToRemove[i], 1);
            }
        }
    }

    scope.eventHandler_executeEventCallbacksInternal = function(event, eventData)   {
        if (enabled === false)  {
            return;
        }
        var callbacks = onEventCallbacks[event];
        if (callbacks)   {
            if (eventData == null || eventData == undefined)
                eventData = {};
            var count = callbacks.length;
            for (var i = 0; i < count; i++) {
                eventData['callBackID'] = callbacks[i].callBackID;
                callbacks[i].callbackFun(eventData);
            }
        }
    }

    scope.eventHandler_disposeInternal = function()  {
        onEventCallbacks = {};
    }
}

SmartVizX.EventHandler.prototype.update = function(delta_time)  {

}

SmartVizX.EventHandler.prototype.setEnabled = function(enabled) {
    this.eventHandler_setEnabledInternal(enabled);
}

SmartVizX.EventHandler.prototype.getEnabled = function() {
    return this.eventHandler_getEnabledInternal();
}

SmartVizX.EventHandler.prototype.addOnEvent = function(event, callbackFun, callBackID) {
    this.eventHandler_addOnEventInternal(event, callbackFun, callBackID);
}

SmartVizX.EventHandler.prototype.removeOnEvent = function(callbackFun) {
    this.eventHandler_removeOnEventInternal(callbackFun);
}

SmartVizX.EventHandler.prototype.executeEventCallbacks = function(event, eventData)   {
    this.eventHandler_executeEventCallbacksInternal(event, eventData);
}

SmartVizX.EventHandler.prototype.dispose = function() {
    this.eventHandler_disposeInternal();
}
