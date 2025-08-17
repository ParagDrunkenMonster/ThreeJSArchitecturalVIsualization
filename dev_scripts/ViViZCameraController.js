'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

(function() {
    SmartVizX.ViViZCameraController = function(cam)   {
          SmartVizX.CameraController.call(this, cam);

          // ***************************************
          // Handles event
          // 1. onTargetReached
          // ***************************************

          var scope = this;
          var stateMachine;
          var currentPosition = new THREE.Vector3();
          var currentOrientation = new THREE.Quaternion();
          var pathFollowState = null;

          (function() {
              InitializeLocal();
          })();

          function InitializeLocal() {
              if (stateMachine == undefined || stateMachine == null)  {
                  stateMachine = new SmartVizX.StateMachine();
                  stateMachine.addState(new SmartVizX.CameraMoveToTarget(scope.camera, scope));
                  pathFollowState = new SmartVizX.CameraPathFollowState(scope.camera, scope);
                  stateMachine.addState(pathFollowState);
                  stateMachine.addState(new SmartVizX.CameraAttachToNodeState(scope.camera, scope));
              }

              currentPosition.copy(scope.camera.position);
              currentOrientation.copy(scope.camera.quaternion);
          }

          scope.vivizCameraController_setEnabledInternal = function(enabled) {
              if (enabled)  {
                  scope.camera.position.copy(currentPosition);
                  scope.camera.quaternion.copy(currentOrientation);
                  scope.camera.updateMatrix();
              }
              else {
                  currentPosition.copy(scope.camera.position);
                  currentOrientation.copy(scope.camera.quaternion);
              }
          }

          scope.vivizCameraController_updateInternal = function(delta_time)   {
              stateMachine.update(delta_time);
          }

          scope.vivizCameraController_moveToPositionOrientationInternal = function(position, orientation)    {
              stateMachine.changeState('CameraMoveToTarget', {position:position, orientation:orientation});
          }

          scope.vivizCameraController_followPathInternal = function(transPath, options)   {
              stateMachine.changeState('CameraPathFollowState', {path:transPath, options:options});
          }

          scope.vivizCameraController_setPositionOrientationInternal = function(position, orientation)  {
              scope.camera.position.copy(position);
              scope.camera.quaternion.copy(orientation);
              scope.camera.updateMatrix();
          }

          scope.vivizCameraController_cameraAttachToNodeInternal = function(attachNode) {
              stateMachine.changeState('CameraAttachToNodeState', {attachNode:attachNode});
          }

          scope.vivizCameraController_getPathFollowerDataInternal = function()  {
              return pathFollowState.getPathFollowerData();
          }
    }

    SmartVizX.ViViZCameraController.prototype = Object.create( SmartVizX.CameraController.prototype );
    SmartVizX.ViViZCameraController.prototype.constructor = SmartVizX.ViViZCameraController;

    SmartVizX.ViViZCameraController.prototype.update = function(delta_time)  {
        this.vivizCameraController_updateInternal(delta_time);
    }

    SmartVizX.ViViZCameraController.prototype.dispose = function() {
        SmartVizX.CameraController.prototype.dispose.call(this);
    };

    SmartVizX.ViViZCameraController.prototype.setEnabled = function(enabled) {
        this.vivizCameraController_setEnabledInternal(enabled);
        SmartVizX.CameraController.prototype.setEnabled.call(this, enabled);
    };

    SmartVizX.ViViZCameraController.prototype.moveToPositionOrientation = function(position, orientation)  {
        this.vivizCameraController_moveToPositionOrientationInternal(position, orientation);
    }

    SmartVizX.ViViZCameraController.prototype.followPath = function(path, options)  {
        this.vivizCameraController_followPathInternal(path, options);
    }

    SmartVizX.ViViZCameraController.prototype.setPositionOrientation = function(position, orientation)  {
        this.vivizCameraController_setPositionOrientationInternal(position, orientation);
    }

    SmartVizX.ViViZCameraController.prototype.cameraAttachToNode = function(attachNode)  {
        this.vivizCameraController_cameraAttachToNodeInternal(attachNode);
    }

    SmartVizX.ViViZCameraController.prototype.getPathFollowerData = function()  {
        return this.vivizCameraController_getPathFollowerDataInternal();
    }

})();

// ------------------------------------------------------------------------------------------------
// Camera Controller States
// ------------------------------------------------------------------------------------------------

(function() {
    SmartVizX.CameraMoveToTarget = function(camera, cameraController)   {
        SmartVizX.State.call(this, 'CameraMoveToTarget');

        var scope = this;

        var cameraController = cameraController;
        var camera = camera;
        var targetPosition = new THREE.Vector3();
        var targetDirection = new THREE.Vector3();
        var currDirection = new THREE.Vector3();
        var rotateQuat = new THREE.Quaternion();
        var startMoving = false;
        var currLerpT = 0.0;

        scope.cameraMoveToTarget_setTargetPositionOrientationInternal = function(position, orientation)   {
            targetPosition.copy(position);
            targetDirection.set(0.0, 0.0, 1.0);
            targetDirection.applyQuaternion(orientation);
            currDirection.set(0.0, 0.0, 1.0);
            currDirection.applyQuaternion(camera.quaternion);

            rotateQuat.copy(orientation);

            currLerpT = 0.0;

            startMoving = true;
        }

        scope.cameraMoveToTarget_updateInternal = function(delta_time)    {
            if (startMoving)    {
                camera.position.lerp(targetPosition, currLerpT);
                camera.quaternion.slerp(rotateQuat, currLerpT);

                var DIST_EPSILON = 0.01;
                var ANGLE_EPSILON = (1.0/100.0) * 0.0174533; // 0.01 degree

                if (checkDistAngle(DIST_EPSILON, ANGLE_EPSILON))    {
                    camera.position.copy(targetPosition);
                    camera.quaternion.copy(rotateQuat);
                    cameraController.executeEventCallbacks('onTargetReached', null);
                    startMoving = false;
                }

                var DIST_ALMOST_EPSILON = 5;
                var ANGLE_ALMOST_EPSILON = 5 * 0.0174533; // 5 degree

                if (checkDistAngle(DIST_ALMOST_EPSILON, ANGLE_ALMOST_EPSILON))  {
                    cameraController.executeEventCallbacks('onTargetAlmostReached', null);
                }

                var MAX_LERP_T = 0.1;
                currLerpT = currLerpT + (MAX_LERP_T - currLerpT) * 1.0 * delta_time;
                if (currLerpT > MAX_LERP_T)
                    currLerpT = MAX_LERP_T;
            }
        }

        function checkDistAngle(dist, angle)   {
            var positionReached = false;
            if (camera.position.distanceTo(targetPosition) <= dist) {
                positionReached = true;
            }

            currDirection.set(0.0, 0.0, 1.0);
            currDirection.applyQuaternion(camera.quaternion);

            if (currDirection.angleTo(targetDirection) <= angle)    {
                if (positionReached)    {
                    return true;
                }
            }

            return false;
        }
    }

    SmartVizX.CameraMoveToTarget.prototype.enterState = function(prvState, data)    {
        if (data)   {
            this.cameraMoveToTarget_setTargetPositionOrientationInternal(data['position'], data['orientation']);
        }
    }

    SmartVizX.CameraMoveToTarget.prototype.exitState = function(nextState)  {
    }

    SmartVizX.CameraMoveToTarget.prototype.update = function(delta_time)  {
        this.cameraMoveToTarget_updateInternal(delta_time);
    }

    SmartVizX.CameraMoveToTarget.prototype.isRunning = function()  {
        return startMoving;
    }
})();

// ------------------------------------------------------------------------------------------------
// Camera Path Follow State
// ------------------------------------------------------------------------------------------------

(function(){
    SmartVizX.CameraPathFollowState = function(camera, cameraController)   {
        SmartVizX.State.call(this, 'CameraPathFollowState');

        var scope = this;

        var cameraController = cameraController;
        var camera = camera;
        var followerNode = new SmartVizX.SceneNode(); // this node needed since camera faces -z;
        var pathFollower = new SmartVizX.PathFollower();
        var transformPath = null;
        var startMoving = false;

        (function() {
            pathFollower.addOnEvent('onPathEnd', onPathEnd);
        })();

        scope.cameraPathFollow_setPathInternal = function(path, options)   {
            startMoving = true;
            transformPath = path;
            var ort = SmartVizX.Utils.getCameraRotationFromSceneNode(camera);
            followerNode.setWorldPositionOrientation(camera.getWorldPosition(), ort);

            options['followNode'] = followerNode;

            pathFollower.setEnabled(true);
            pathFollower.startFollowing(transformPath, options);
        }

        scope.cameraPathFollow_updateInternal = function(delta_time)    {
            if (pathFollower && startMoving)   {
                pathFollower.update(delta_time);

                var ort = SmartVizX.Utils.getCameraRotationFromSceneNode(followerNode);
                camera.position.copy(followerNode.getWorldPosition());
                camera.quaternion.copy(ort);
            }
        }

        scope.cameraPathFollow_getPathFollowerDataInternal = function() {
            return pathFollower.getCurrentData();
        }

        function onPathEnd(data)    {
            cameraController.executeEventCallbacks('onTargetReached', null);
            startMoving = false;
        }
    }

    SmartVizX.CameraPathFollowState.prototype.enterState = function(prvState, data)    {
        if (data && data['options'])   {
            this.cameraPathFollow_setPathInternal(data['path'], data['options']);
        }
    }

    SmartVizX.CameraPathFollowState.prototype.exitState = function(nextState)  {
    }

    SmartVizX.CameraPathFollowState.prototype.update = function(delta_time)  {
        this.cameraPathFollow_updateInternal(delta_time);
    }

    SmartVizX.CameraPathFollowState.prototype.isRunning = function()  {
        return startMoving;
    }

    SmartVizX.CameraPathFollowState.prototype.getPathFollowerData = function()  {
        return this.cameraPathFollow_getPathFollowerDataInternal();
    }
})();

// ------------------------------------------------------------------------------------------------
// Camera AttachToNodeState
// ------------------------------------------------------------------------------------------------

(function(){
    SmartVizX.CameraAttachToNodeState = function(camera, cameraController)   {
        SmartVizX.State.call(this, 'CameraAttachToNodeState');

        var scope = this;

        var cameraController = cameraController;
        var camera = camera;
        var attachNode = null;

        (function() {

        })();

        scope.cameraAttachToNode_setAttachNodeInternal = function(node)    {
            attachNode = node;
            setCameraPositionToNode();
        }

        scope.cameraAttachToNode_updateInternal = function(delta_time)    {
            setCameraPositionToNode();
        }

        function setCameraPositionToNode()  {
            var ort = SmartVizX.Utils.getCameraRotationFromSceneNode(attachNode);
            //console.log('ORT X : ' + ort.x + ', Y : ' + ort.y + ', Z : ' + ort.z + ', W : ' + ort.w);
            camera.position.copy(attachNode.getWorldPosition());
            camera.quaternion.copy(ort);
            camera.updateMatrix();
        }
    }

    SmartVizX.CameraAttachToNodeState.prototype.enterState = function(prvState, data)    {
        if (data)   {
            var attachNode = data['attachNode']?data['attachNode']:null;
            this.cameraAttachToNode_setAttachNodeInternal(attachNode);
        }
    }

    SmartVizX.CameraAttachToNodeState.prototype.exitState = function(nextState)  {
    }

    SmartVizX.CameraAttachToNodeState.prototype.update = function(delta_time)  {
        this.cameraAttachToNode_updateInternal(delta_time);
    }

})();
