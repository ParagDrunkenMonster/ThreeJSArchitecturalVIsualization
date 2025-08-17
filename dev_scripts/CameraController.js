'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.CameraController = function(cam)   {
    SmartVizX.EventHandler.call(this);
    this.camera = cam;
}

SmartVizX.CameraController.prototype = Object.create( SmartVizX.EventHandler.prototype );
SmartVizX.CameraController.prototype.constructor = SmartVizX.CameraController;

SmartVizX.CameraController.prototype.update = function(delta_time)  {
    SmartVizX.EventHandler.prototype.update.call(this, delta_time);
}

SmartVizX.CameraController.prototype.setEnabled = function(enabled) {
    SmartVizX.EventHandler.prototype.setEnabled.call(this, enabled);
};

SmartVizX.CameraController.prototype.getEnabled = function() {
    return SmartVizX.EventHandler.prototype.getEnabled.call(this);
};

SmartVizX.CameraController.prototype.dispose = function() {
    SmartVizX.EventHandler.prototype.dispose.call(this);
};

SmartVizX.CameraController.prototype.getCamera = function() {
    return this.camera;
};
