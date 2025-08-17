'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

(function() {

    var tempVec1 = new THREE.Vector3();
    var tempQuat1 = new THREE.Quaternion();
    var tempQuat2 = new THREE.Quaternion();
    var tempInd = 0;
    var tempEuler1 = new THREE.Euler();

    SmartVizX.CharacterController = function(phWorld, parentSceneNode, width, height, ipHandler)   {

        var maxPitchAngle = 60.0;
        var sensitivityX = 0.5;
        var sensitivityY = 0.5;

        var physicsWorld = phWorld;
        var inputHandler = ipHandler;
        var characterSceneNode;
        var localImpulse = new THREE.Vector3();
        var impulse = 2.0;
        var maxSpeed = 2.0;
        var dirtyImpulse = false;

        var rotationHead;

        var enabled = false;

        var currYaw = 0.0;
        var currPitch = 0.0;

        // ----------------------------------------------------------------------------------------------
        (function() {
            characterSceneNode = new SmartVizX.SceneNode(false, phWorld);
            characterSceneNode.setMaterialCount(1);

            var cylinderHeight = height - width * 2;

            var sphereOffset = new THREE.Vector3(0.0, width, 0.0);
            var cylinderOffset = new THREE.Vector3(0.0, cylinderHeight * 0.5 + width * 2, 0.0);

            var quat = new THREE.Quaternion();
            quat.setFromAxisAngle( new THREE.Vector3( 1, 0, 0 ), Math.PI / 2 );

            //'radius' if present, it is either a cylinder or sphere
            //'height' if present with 'radius' then a cylinder otherwise sphere
            //'width' if present without the above then a cube
            //'width' and 'height' box with 'width' and 'height' and depth same as 'height'
            //'width', 'height' and 'depth' is a box
            //'material' physics material of the body
            //'mass' mass of the body
            //'fixedRotation' for fixed rotation
            //'offset' is offset position
            //'rotOffset' is rotation offset in quaternion
            characterSceneNode.addPhysics({radius:width, material:SmartVizX.Settings.characterMaterial , mass:1.0, fixedRotation:true, offset:sphereOffset});
            characterSceneNode.addPhysics({radius:width, height:cylinderHeight, material:SmartVizX.Settings.characterMaterial , mass:1.0, fixedRotation:true, offset:cylinderOffset, rotOffset:quat});
            characterSceneNode.setPhysicsEnabled(true);
            characterSceneNode.setAllowSleep(false);
            characterSceneNode.setParent(parentSceneNode);
            characterSceneNode.setName('CharacterController' + tempInd);
            tempInd++;

            inputHandler.addOnEvent('onMoveForward', onMoveForward);
            inputHandler.addOnEvent('onMoveBackward', onMoveBackward);
            inputHandler.addOnEvent('onMoveLeft', onMoveLeft);
            inputHandler.addOnEvent('onMoveRight', onMoveRight);
            inputHandler.addOnEvent('onLookAround', onLookAround);
            localImpulse.set(0.0, 0.0, 0.0);

            rotationHead = new SmartVizX.SceneNode(false, phWorld);
            //var geometry = new THREE.CylinderGeometry( width * 0.5, 0.01, height * 0.25, 16 );
            //rotationHead.setGeometry(geometry);
            rotationHead.setParent(characterSceneNode);
            rotationHead.setPosition(new THREE.Vector3(0.0, height, 0.0));
        })();


        var scope = this;

        function onMoveForward(data)    {
            var worldRot = characterSceneNode.getWorldOrientation();
            tempVec1.set(0.0, 0.0, 1.0);
            //tempVec1.applyQuaternion(worldRot);
            tempVec1.setY(0.0);
            tempVec1.normalize();

            localImpulse.add(tempVec1);
            localImpulse.normalize();

            dirtyImpulse = true;
        }

        function onMoveBackward(data)   {
            var worldRot = characterSceneNode.getWorldOrientation();
            tempVec1.set(0.0, 0.0, -1.0);
            //tempVec1.applyQuaternion(worldRot);
            tempVec1.setY(0.0);
            tempVec1.normalize();

            localImpulse.add(tempVec1);
            localImpulse.normalize();

            dirtyImpulse = true;
        }

        function onMoveLeft(data)   {
            var worldRot = characterSceneNode.getWorldOrientation();
            tempVec1.set(1.0, 0.0, 0.0);
            //tempVec1.applyQuaternion(worldRot);
            tempVec1.setY(0.0);
            tempVec1.normalize();

            localImpulse.add(tempVec1);
            localImpulse.normalize();

            dirtyImpulse = true;
        }

        function onMoveRight(data)  {
            var worldRot = characterSceneNode.getWorldOrientation();
            tempVec1.set(-1.0, 0.0, 0.0);
            //tempVec1.applyQuaternion(worldRot);
            tempVec1.setY(0.0);
            tempVec1.normalize();

            localImpulse.add(tempVec1);
            localImpulse.normalize();

            dirtyImpulse = true;
        }

        function onLookAround( data ) {

    		if ( enabled === false || data == undefined || data == null) return;

    		var movementX = data['deltaX'];//event.movementX || event.mozMovementX || event.webkitMovementX || 0;
    		var movementY = data['deltaY'];//event.movementY || event.mozMovementY || event.webkitMovementY || 0;

            currYaw = currYaw - movementX * sensitivityX;
            currPitch += movementY * sensitivityY;
            currPitch = THREE.Math.clamp(currPitch, -maxPitchAngle, maxPitchAngle);

            updateRotation();
    	};

        function updateRotation()   {
            tempVec1.set(0.0, 1.0, 0.0);
            tempQuat1.setFromAxisAngle(tempVec1, THREE.Math.degToRad(currYaw));

            tempVec1.set(1.0, 0.0, 0.0);
            tempQuat2.setFromAxisAngle(tempVec1, THREE.Math.degToRad(currPitch));

            characterSceneNode.setOrientation(tempQuat1);
            rotationHead.setOrientation(tempQuat2);
        }

        // ----------------------------------------------------------------------------------------------
        scope.updateInternal = function(delta_time) {
            if (enabled == false)
                return;

            characterSceneNode.update(delta_time);

            var worldRot = characterSceneNode.getWorldOrientation();
            var worldPos = characterSceneNode.getWorldPosition();

            if (dirtyImpulse)  {
                localImpulse.multiplyScalar(impulse);
                characterSceneNode.applyLocalImpulse(localImpulse);
            }
            else {
                localImpulse.set(0.0, 0.0, 0.0);
                tempVec1.copy(localImpulse);
                characterSceneNode.setVelocity(tempVec1);
            }

            var vel = characterSceneNode.getVelocity();
            var speed = vel.length();
            if (speed > maxSpeed)  {
                tempVec1.copy(vel);
                tempVec1.multiplyScalar(1.0 / speed);
                tempVec1.multiplyScalar(maxSpeed);
                characterSceneNode.setVelocity(tempVec1);
            }

            dirtyImpulse = false;
        }

        scope.setPositionInternal = function(pos)    {
            characterSceneNode.setPosition(pos);
        }

        scope.setHeadPositionInternal = function(pos)   {
            var headCurrPos = rotationHead.getPosition();
            tempVec1.set(pos.x, pos.y - headCurrPos.y, pos.z);
            scope.setPositionInternal(tempVec1);
        }

        scope.setOrientationInternal = function(ort)    {
            tempEuler1.setFromQuaternion(ort, 'ZXY');
            currYaw = THREE.Math.radToDeg(tempEuler1.y);
            currPitch = THREE.Math.radToDeg(tempEuler1.x);
            currPitch = THREE.Math.clamp(currPitch, -maxPitchAngle, maxPitchAngle);
            updateRotation();
        }

        scope.updateMatrixWorldInternal = function(force)   {
            characterSceneNode.updateMatrixWorld(force);
            rotationHead.updateMatrixWorld(force);
        }

        scope.getCameraAttachNodeInternal = function()  {
            return rotationHead;
        }

        scope.setEnabledInternal = function(enbld)  {
            enabled = enbld;
            characterSceneNode.setPhysicsEnabled(enbld, enbld);
            characterSceneNode.setVisible(enbld);
        }

        scope.disposeInternal = function()   {
            inputHandler.removeOnEvent(onMoveForward);
            inputHandler.removeOnEvent(onMoveBackward);
            inputHandler.removeOnEvent(onMoveLeft);
            inputHandler.removeOnEvent(onMoveRight);
            inputHandler.removeOnEvent(onLookAround);
        }
    }

    SmartVizX.CharacterController.prototype.update = function(delta_time) {
        this.updateInternal(delta_time);
    }

    SmartVizX.CharacterController.prototype.setPosition = function(pos)    {
        this.setPositionInternal(pos);
    }

    SmartVizX.CharacterController.prototype.setOrientation = function(ort)    {
        this.setOrientationInternal(ort);
    }

    SmartVizX.CharacterController.prototype.setHeadPosition = function(pos)    {
        this.setHeadPositionInternal(pos);
    }

    SmartVizX.CharacterController.prototype.updateMatrixWorld = function(force)    {
        this.updateMatrixWorldInternal(force);
    }

    SmartVizX.CharacterController.prototype.getCameraAttachNode = function()    {
        return this.getCameraAttachNodeInternal();
    }

    SmartVizX.CharacterController.prototype.setEnabled = function(enabled)    {
        this.setEnabledInternal(enabled);
    }

    SmartVizX.CharacterController.prototype.dispose = function() {
        this.disposeInternal();
    };
})();
