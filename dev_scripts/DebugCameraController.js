'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.DebugCameraController = function(cam, domElement)   {
    SmartVizX.CameraController.call(this, cam);

    this.domElement = ( domElement !== undefined ) ? domElement : document;
    this.currCameraPosition = new THREE.Vector3(cam.position.x, cam.position.y, cam.position.z);
    this.currCameraRotation = new THREE.Quaternion(cam.quaternion.x, cam.quaternion.y, cam.quaternion.z, cam.quaternion.w);

    this.rotationSpeed = 30.0;
    this.maxPitchAngle = 60.0;
    this.translateSpeed = 10.0;

    var currYaw = 0.0;
    var currPitch = 0.0;

    //
	// internals
	//

    var scope = this;
    var yawQuaternion = new THREE.Quaternion();
    var pitchQuaternion = new THREE.Quaternion();
    var upAxis = new THREE.Vector3(0.0, 1.0, 0.0);
    var rightAxis = new THREE.Vector3(1.0, 0.0, 0.0);
    var forwardAxis = new THREE.Vector3(0.0, 0.0, 1.0);
    var currRightAxis = new THREE.Vector3(0.0, 0.0, 0.0);
    var currTranslateAxis = new THREE.Vector3(0.0, 0.0, 0.0);

    var keys = { LEFT: 65, RIGHT: 68, FORWARD: 87, BACKWARD: 83, UP: 33, DOWN: 34, TURN_LEFT:37, TURN_RIGHT:39, TURN_UP:38, TURN_DOWN:40 };
    var FLAGS = {
        NONE: 0,
        LEFT: 1 << 0,
        RIGHT: 1 << 1,
        FORWARD: 1 << 2,
        BACKWARD: 1 << 3,
        UP: 1 << 4,
        DOWN: 1 << 5,
        TURN_LEFT: 1 << 6,
        TURN_RIGHT: 1 << 7,
        TURN_UP: 1 << 8,
        TURN_DOWN: 1 << 9
    }

    var currFlags = FLAGS.NONE;

    function onKeyDown( event ) {

		if ( scope.enabled === false )
            return;

        //console.log( 'Left keycode : ' + scope.keys.LEFT + ', Event Keycode : ' + event.keyCode );
        //{ LEFT: 65, RIGHT: 68, FORWARD: 87, BACKWARD: 83, TURN_LEFT:37, TURN_RIGHT:39, TURN_UP:38, TURN_DOWN:40 };
		switch ( event.keyCode ) {

			case keys.LEFT:  currFlags |= FLAGS.LEFT;    break;
            case keys.RIGHT:  currFlags |= FLAGS.RIGHT;    break;
            case keys.FORWARD:  currFlags |= FLAGS.FORWARD;    break;
            case keys.BACKWARD:  currFlags |= FLAGS.BACKWARD;    break;
            case keys.UP:  currFlags |= FLAGS.UP;    break;
            case keys.DOWN:  currFlags |= FLAGS.DOWN;    break;
            case keys.TURN_LEFT:    currFlags |= FLAGS.TURN_LEFT; break;
            case keys.TURN_RIGHT:   currFlags |= FLAGS.TURN_RIGHT; break;
            case keys.TURN_UP:  currFlags |= FLAGS.TURN_UP; break;
            case keys.TURN_DOWN:    currFlags |= FLAGS.TURN_DOWN; break;
		}
	}

    function onKeyUp( event ) {

		if ( scope.enabled === false )
            return;

        switch ( event.keyCode ) {

            case keys.LEFT:  currFlags &= ~FLAGS.LEFT;    break;
            case keys.RIGHT:  currFlags &= ~FLAGS.RIGHT;    break;
            case keys.FORWARD:  currFlags &= ~FLAGS.FORWARD;    break;
            case keys.BACKWARD:  currFlags &= ~FLAGS.BACKWARD;    break;
            case keys.UP:  currFlags &= ~FLAGS.UP;    break;
            case keys.DOWN:  currFlags &= ~FLAGS.DOWN;    break;
            case keys.TURN_LEFT:    currFlags &= ~FLAGS.TURN_LEFT; break;
            case keys.TURN_RIGHT:   currFlags &= ~FLAGS.TURN_RIGHT; break;
            case keys.TURN_UP:  currFlags &= ~FLAGS.TURN_UP; break;
            case keys.TURN_DOWN:    currFlags &= ~FLAGS.TURN_DOWN; break;
        }
	}

    function moveTowardsAxis(axis, dist)    {
        axis.multiplyScalar(dist);
        scope.camera.position.add(axis);
        scope.camera.updateMatrix();
    }

    function UpdateRotation()
    {
        var currYawRadians = THREE.Math.degToRad(currYaw);
        yawQuaternion.setFromAxisAngle(upAxis, currYawRadians);

        var currPitchRadians = THREE.Math.degToRad(currPitch);

        currRightAxis.copy(rightAxis);
        currRightAxis = currRightAxis.applyQuaternion(yawQuaternion);

        pitchQuaternion.setFromAxisAngle(currRightAxis, currPitchRadians);
        var finalRot = pitchQuaternion.multiply(yawQuaternion);

        scope.camera.quaternion.copy(finalRot);
        scope.camera.updateMatrix();
    }

    window.addEventListener( 'keydown', onKeyDown, false );
    window.addEventListener( 'keyup', onKeyUp, false );

    function checkFlag(flag)    {
        if ((currFlags & flag) == flag)
            return true;

        return false;
    }

    scope.updateInput = function(delta_time)    {
        if (checkFlag(FLAGS.LEFT)) {
            currTranslateAxis.copy(rightAxis);
            currTranslateAxis.applyQuaternion(scope.camera.quaternion);
            moveTowardsAxis(currTranslateAxis, -scope.translateSpeed * delta_time);
        }

        if (checkFlag(FLAGS.RIGHT)) {
            currTranslateAxis.copy(rightAxis);
            currTranslateAxis.applyQuaternion(scope.camera.quaternion);
            moveTowardsAxis(currTranslateAxis, scope.translateSpeed * delta_time);
        }

        if (checkFlag(FLAGS.FORWARD)) {
            currTranslateAxis.copy(forwardAxis);
            currTranslateAxis.applyQuaternion(scope.camera.quaternion);
            moveTowardsAxis(currTranslateAxis, -scope.translateSpeed * delta_time);
        }

        if (checkFlag(FLAGS.BACKWARD)) {
            currTranslateAxis.copy(forwardAxis);
            currTranslateAxis.applyQuaternion(scope.camera.quaternion);
            moveTowardsAxis(currTranslateAxis, scope.translateSpeed * delta_time);
        }

        if (checkFlag(FLAGS.UP)) {
            currTranslateAxis.copy(upAxis);
            currTranslateAxis.applyQuaternion(scope.camera.quaternion);
            moveTowardsAxis(currTranslateAxis, scope.translateSpeed * delta_time);
        }

        if (checkFlag(FLAGS.DOWN)) {
            currTranslateAxis.copy(upAxis);
            currTranslateAxis.applyQuaternion(scope.camera.quaternion);
            moveTowardsAxis(currTranslateAxis, -scope.translateSpeed * delta_time);
        }

        if (checkFlag(FLAGS.TURN_LEFT)) {
            currYaw += scope.rotationSpeed * delta_time;
            UpdateRotation();
        }

        if (checkFlag(FLAGS.TURN_RIGHT)) {
            currYaw -= scope.rotationSpeed * delta_time;
            UpdateRotation();
        }

        if (checkFlag(FLAGS.TURN_UP)) {
            currPitch += scope.rotationSpeed * delta_time;
            currPitch = THREE.Math.clamp(currPitch, -scope.maxPitchAngle, scope.maxPitchAngle);
            UpdateRotation();
        }

        if (checkFlag(FLAGS.TURN_DOWN)) {
            currPitch -= scope.rotationSpeed * delta_time;
            currPitch = THREE.Math.clamp(currPitch, -scope.maxPitchAngle, scope.maxPitchAngle);
            UpdateRotation();
        }
    }

    scope.resetFlags = function()   {
        currFlags = FLAGS.NONE;
    }

    scope.debugCameraController_setEnabledInternal = function(enabled)   {
        scope.resetFlags();

        var camEuler = new THREE.Euler();
        camEuler.setFromQuaternion(this.camera.quaternion, 'YXZ');

        if (enabled)    {
            currYaw = THREE.Math.radToDeg(camEuler.y);
            currPitch = THREE.Math.radToDeg(camEuler.x);
            UpdateRotation();
        }
    }
}

SmartVizX.DebugCameraController.prototype = Object.create( SmartVizX.CameraController.prototype );
SmartVizX.DebugCameraController.prototype.constructor = SmartVizX.DebugCameraController;

SmartVizX.DebugCameraController.prototype.update = function(delta_time)  {
    this.updateInput(delta_time);
}

SmartVizX.DebugCameraController.prototype.dispose = function() {
    SmartVizX.EventHandler.prototype.dispose.call(this);
    window.removeEventListener( 'keydown', onKeyDown, false );
    window.removeEventListener( 'keyup', onKeyUp, false );
};

SmartVizX.DebugCameraController.prototype.setEnabled = function(enabled) {
    this.debugCameraController_setEnabledInternal(enabled);
    SmartVizX.CameraController.prototype.setEnabled.call(this, enabled);
};
